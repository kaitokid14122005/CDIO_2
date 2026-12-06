#include <Arduino.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <LittleFS.h>
#include <WiFi.h>
#include <esp_system.h>
#include <math.h>
#include <time.h>

#include "config.h"

namespace {
uint32_t g_lastSendAt = 0;
uint32_t g_bootCounter = 0;
bool g_fsMounted = false;

struct SensorSample {
  float ph;
  float dissolvedOxygen;
  float temperature;
  float salinity;
  float batteryPct;
  int signalRssi;
  const char* qualityFlag;
};

SensorSample g_prevSample = {0, 0, 0, 0, 0, 0, "good"};
bool g_hasPrevSample = false;

String buildEndpoint() {
  String endpoint = Config::API_BASE_URL;
  endpoint += Config::API_INGEST_PATH;
  return endpoint;
}

bool connectWifiNonFatal(uint32_t timeoutMs = 15000) {
  if (WiFi.status() == WL_CONNECTED) return true;
  WiFi.mode(WIFI_STA);
  WiFi.begin(Config::WIFI_SSID, Config::WIFI_PASSWORD);

  Serial.printf("[WIFI] Connecting to %s", Config::WIFI_SSID);
  uint32_t startedAt = millis();
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
    if (millis() - startedAt > timeoutMs) {
      Serial.println("\n[WIFI] Offline — switching to LittleFS Store-and-Forward.");
      return false;
    }
  }
  Serial.printf("\n[WIFI] Connected. IP: %s\n", WiFi.localIP().toString().c_str());
  return true;
}

void initTime() {
  setenv("TZ", Config::TZ_INFO, 1);
  tzset();
  configTime(7 * 3600, 0, "pool.ntp.org", "time.google.com");

  time_t now = time(nullptr);
  uint8_t retries = 0;
  while (now < 1700000000 && retries < 15) {
    delay(400);
    now = time(nullptr);
    retries++;
  }
}

String nowIso8601() {
  time_t now = time(nullptr);
  struct tm timeinfo;
  gmtime_r(&now, &timeinfo);
  char buffer[28];
  strftime(buffer, sizeof(buffer), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  return String(buffer);
}

// Read averaged voltage on ESP32 12-bit ADC (returns -1.0f if open/short fault)
float readIsolatedAdcVolts(int adcPin, int pwrPin) {
  if (pwrPin >= 0) {
    digitalWrite(pwrPin, HIGH);
    delay(350);  // Allow galvanic isolator & analog front-end to settle
  }

  uint32_t sum = 0;
  int rawMin = 4095;
  int rawMax = 0;
  constexpr int SAMPLES = 16;
  for (int i = 0; i < SAMPLES; ++i) {
    int raw = analogRead(adcPin);
    sum += raw;
    if (raw < rawMin) rawMin = raw;
    if (raw > rawMax) rawMax = raw;
    delay(10);
  }

  // Immediately cut probe excitation power so no DC current leaks into pond water!
  if (pwrPin >= 0) {
    digitalWrite(pwrPin, LOW);
  }

  float avgRaw = static_cast<float>(sum) / SAMPLES;
  if (avgRaw <= 8.0f || avgRaw >= 4087.0f) {
    return -1.0f;  // Disconnected cable or shorted probe
  }
  return (avgRaw / 4095.0f) * 3.3f;
}

float readBatteryPercent() {
  if (Config::USE_MOCK_SENSORS) {
    return 75.0f + ((esp_random() % 100) / 100.0f) * 25.0f;
  }
  float adcV = readIsolatedAdcVolts(Config::PIN_ADC_BATTERY, -1);
  if (adcV < 0) return 0.0f;
  float packVolts = adcV * Config::BATT_DIVIDER_RATIO;
  float pct = ((packVolts - Config::BATT_MIN_VOLTS) /
               (Config::BATT_MAX_VOLTS - Config::BATT_MIN_VOLTS)) *
              100.0f;
  if (pct < 0.0f) pct = 0.0f;
  if (pct > 100.0f) pct = 100.0f;
  return pct;
}

SensorSample acquireSafeTelemetry() {
  SensorSample s{};
  bool hardwareFault = false;

  if (Config::USE_MOCK_SENSORS) {
    s.ph = 7.2f + ((esp_random() % 100) / 100.0f) * 1.1f;
    s.dissolvedOxygen = 5.0f + ((esp_random() % 100) / 100.0f) * 2.8f;
    s.temperature = 27.0f + ((esp_random() % 100) / 100.0f) * 4.0f;
    s.salinity = 12.0f + ((esp_random() % 100) / 100.0f) * 6.0f;
  } else {
    // Sequential power-gated sampling prevents ground-loop current between pH, DO & EC
    float vTemp = readIsolatedAdcVolts(Config::PIN_ADC_TEMP, -1);
    float vPh = readIsolatedAdcVolts(Config::PIN_ADC_PH, Config::PIN_PWR_PH);
    delay(80);
    float vDo = readIsolatedAdcVolts(Config::PIN_ADC_DO, Config::PIN_PWR_DO);
    delay(80);
    float vEc = readIsolatedAdcVolts(Config::PIN_ADC_EC, Config::PIN_PWR_EC);

    if (vPh < 0 || vDo < 0 || vEc < 0 || vTemp < 0) {
      hardwareFault = true;
    }

    s.temperature = (vTemp < 0) ? 28.0f : (vTemp * 15.0f + 5.0f);
    s.ph = (vPh < 0) ? 0.0f : (Config::PH_SLOPE * vPh + Config::PH_OFFSET);
    s.dissolvedOxygen = (vDo < 0) ? 0.0f : (Config::DO_SLOPE * vDo + Config::DO_OFFSET);
    s.salinity = (vEc < 0) ? 0.0f : (Config::EC_SLOPE * vEc + Config::EC_OFFSET);
  }

  s.batteryPct = readBatteryPercent();
  long rssi = WiFi.RSSI();
  s.signalRssi = (rssi == 0) ? -90 : static_cast<int>(rssi);

  // Dynamic on-device quality diagnostics (replaces hardcoded "good")
  if (hardwareFault || s.ph <= 2.0f || s.ph >= 12.5f || s.dissolvedOxygen <= 0.05f) {
    s.qualityFlag = "error";
  } else if (g_hasPrevSample &&
             (fabsf(s.ph - g_prevSample.ph) >= 1.2f ||
              fabsf(s.dissolvedOxygen - g_prevSample.dissolvedOxygen) >= 4.5f)) {
    // Sudden pH/DO jump often indicates stray AC/DC ground-loop interference in water
    s.qualityFlag = "suspect";
  } else if (s.batteryPct < 15.0f) {
    s.qualityFlag = "suspect";
  } else {
    s.qualityFlag = "good";
  }

  g_prevSample = s;
  g_hasPrevSample = true;
  return s;
}

String serializeSample(const SensorSample& s) {
  JsonDocument doc;
  doc["deviceId"] = Config::DEVICE_ID;
  doc["pondId"] = Config::POND_ID;
  doc["measuredAt"] = nowIso8601();
  doc["ph"] = s.ph;
  doc["dissolvedOxygen"] = s.dissolvedOxygen;
  doc["temperature"] = s.temperature;
  doc["salinity"] = s.salinity;
  doc["battery"] = s.batteryPct;
  doc["signalRssi"] = s.signalRssi;
  doc["qualityFlag"] = s.qualityFlag;
  doc["bootCounter"] = g_bootCounter;

  String payload;
  serializeJson(doc, payload);
  return payload;
}

bool postTelemetry(const String& payload) {
  if (WiFi.status() != WL_CONNECTED) return false;

  HTTPClient http;
  http.setConnectTimeout(Config::HTTP_TIMEOUT_MS);
  http.setTimeout(Config::HTTP_TIMEOUT_MS);

  const String endpoint = buildEndpoint();
  if (!http.begin(endpoint)) return false;

  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", Config::API_KEY);

  const int statusCode = http.POST(payload);
  http.end();

  Serial.printf("[HTTP] POST %s => %d\n", endpoint.c_str(), statusCode);
  return statusCode >= 200 && statusCode < 300;
}

void enqueueOfflinePayload(const String& payload) {
  if (!g_fsMounted) return;

  // Count existing buffered lines to cap flash usage
  size_t lineCount = 0;
  if (LittleFS.exists(Config::OFFLINE_QUEUE_PATH)) {
    File rf = LittleFS.open(Config::OFFLINE_QUEUE_PATH, "r");
    while (rf && rf.available()) {
      if (rf.read() == '\n') lineCount++;
    }
    if (rf) rf.close();
  }

  if (lineCount >= Config::MAX_OFFLINE_RECORDS) {
    Serial.println("[OUTBOX] Offline buffer full, rotating oldest batch.");
    LittleFS.remove(Config::OFFLINE_QUEUE_PATH);
  }

  File f = LittleFS.open(Config::OFFLINE_QUEUE_PATH, "a");
  if (f) {
    f.println(payload);
    f.close();
    Serial.printf("[OUTBOX] Buffered offline record (%u stored)\n",
                  static_cast<unsigned>(lineCount + 1));
  }
}

void replayOfflineQueue() {
  if (!g_fsMounted || !LittleFS.exists(Config::OFFLINE_QUEUE_PATH)) return;
  if (WiFi.status() != WL_CONNECTED) return;

  File f = LittleFS.open(Config::OFFLINE_QUEUE_PATH, "r");
  if (!f) return;

  String remaining = "";
  uint16_t replayed = 0;
  while (f.available()) {
    String line = f.readStringUntil('\n');
    line.trim();
    if (line.length() == 0) continue;

    if (postTelemetry(line)) {
      replayed++;
      delay(150);  // Rate-limit replay to protect backend
    } else {
      remaining += line + "\n";
    }
  }
  f.close();

  if (remaining.length() == 0) {
    LittleFS.remove(Config::OFFLINE_QUEUE_PATH);
    Serial.printf("[OUTBOX] Replayed all %u offline records!\n", replayed);
  } else {
    File wf = LittleFS.open(Config::OFFLINE_QUEUE_PATH, "w");
    if (wf) {
      wf.print(remaining);
      wf.close();
    }
  }
}

void sendOrBuffer() {
  const SensorSample sample = acquireSafeTelemetry();
  const String payload = serializeSample(sample);
  Serial.printf("[TELEMETRY] %s\n", payload.c_str());

  if (!connectWifiNonFatal(10000)) {
    enqueueOfflinePayload(payload);
    return;
  }

  for (uint8_t attempt = 1; attempt <= Config::MAX_RETRY; ++attempt) {
    if (postTelemetry(payload)) {
      replayOfflineQueue();
      return;
    }
    delay(Config::RETRY_BASE_DELAY_MS * attempt);
  }

  // Never drop telemetry on server/network outage — persist to LittleFS!
  enqueueOfflinePayload(payload);
}
}  // namespace

void setup() {
  Serial.begin(115200);
  delay(250);
  g_bootCounter++;

  pinMode(Config::PIN_PWR_PH, OUTPUT);
  pinMode(Config::PIN_PWR_DO, OUTPUT);
  pinMode(Config::PIN_PWR_EC, OUTPUT);
  digitalWrite(Config::PIN_PWR_PH, LOW);
  digitalWrite(Config::PIN_PWR_DO, LOW);
  digitalWrite(Config::PIN_PWR_EC, LOW);

  g_fsMounted = LittleFS.begin(true);
  Serial.printf("[FS] LittleFS mounted: %s\n", g_fsMounted ? "OK" : "FAILED");

  if (connectWifiNonFatal()) {
    initTime();
  }
  sendOrBuffer();
  g_lastSendAt = millis();
}

void loop() {
  const uint32_t now = millis();
  if (now - g_lastSendAt >= Config::SEND_INTERVAL_MS) {
    sendOrBuffer();
    g_lastSendAt = now;
  }
  delay(20);
}
