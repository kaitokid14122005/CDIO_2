#include <Arduino.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <esp_system.h>
#include <time.h>

#include "config.h"

namespace {
uint32_t g_lastSendAt = 0;
uint32_t g_bootCounter = 0;

String buildEndpoint() {
  String endpoint = Config::API_BASE_URL;
  endpoint += Config::API_INGEST_PATH;
  return endpoint;
}

void connectWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(Config::WIFI_SSID, Config::WIFI_PASSWORD);

  Serial.printf("[WIFI] Connecting to %s", Config::WIFI_SSID);
  uint32_t startedAt = millis();
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");

    if (millis() - startedAt > 25000) {
      Serial.println("\n[WIFI] Timeout. Rebooting...");
      delay(1500);
      ESP.restart();
    }
  }

  Serial.printf("\n[WIFI] Connected. IP: %s\n", WiFi.localIP().toString().c_str());
}

void initTime() {
  setenv("TZ", Config::TZ_INFO, 1);
  tzset();
  configTime(7 * 3600, 0, "pool.ntp.org", "time.google.com");

  Serial.print("[NTP] Syncing time");
  time_t now = time(nullptr);
  uint8_t retries = 0;
  while (now < 1700000000 && retries < 20) {
    delay(500);
    Serial.print(".");
    now = time(nullptr);
    retries++;
  }
  Serial.println();

  if (now >= 1700000000) {
    struct tm timeinfo;
    localtime_r(&now, &timeinfo);
    Serial.printf(
        "[NTP] Synced. Local time: %04d-%02d-%02d %02d:%02d:%02d\n",
        timeinfo.tm_year + 1900, timeinfo.tm_mon + 1, timeinfo.tm_mday,
        timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
  } else {
    Serial.println("[NTP] Failed to sync. Will still send using millis fallback.");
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

// Replace with real sensor drivers later.
float mockPh() {
  return 7.2f + ((esp_random() % 100) / 100.0f) * 1.2f;
}

float mockDissolvedOxygen() {
  return 5.0f + ((esp_random() % 100) / 100.0f) * 3.0f;
}

float mockTemperature() {
  return 26.0f + ((esp_random() % 100) / 100.0f) * 5.0f;
}

float mockSalinity() {
  return 10.0f + ((esp_random() % 100) / 100.0f) * 8.0f;
}

int mockSignalRssi() {
  long rssi = WiFi.RSSI();
  if (rssi == 0) return -75;
  return static_cast<int>(rssi);
}

float mockBattery() {
  return 70.0f + ((esp_random() % 100) / 100.0f) * 30.0f;
}

String buildPayload() {
  JsonDocument doc;
  doc["deviceId"] = Config::DEVICE_ID;
  doc["pondId"] = Config::POND_ID;
  doc["measuredAt"] = nowIso8601();
  doc["ph"] = mockPh();
  doc["dissolvedOxygen"] = mockDissolvedOxygen();
  doc["temperature"] = mockTemperature();
  doc["salinity"] = mockSalinity();
  doc["battery"] = mockBattery();
  doc["signalRssi"] = mockSignalRssi();
  doc["qualityFlag"] = "good";
  doc["bootCounter"] = g_bootCounter;

  String payload;
  serializeJson(doc, payload);
  return payload;
}

bool postTelemetry(const String& payload) {
  HTTPClient http;
  http.setConnectTimeout(Config::HTTP_TIMEOUT_MS);
  http.setTimeout(Config::HTTP_TIMEOUT_MS);

  const String endpoint = buildEndpoint();
  if (!http.begin(endpoint)) {
    Serial.println("[HTTP] Failed to begin request");
    return false;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", Config::API_KEY);

  const int statusCode = http.POST(payload);
  const String responseBody = http.getString();
  http.end();

  Serial.printf("[HTTP] POST %s => %d\n", endpoint.c_str(), statusCode);
  if (responseBody.length() > 0) {
    Serial.printf("[HTTP] Response: %s\n", responseBody.c_str());
  }

  return statusCode >= 200 && statusCode < 300;
}

void sendWithRetry() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WIFI] Lost connection. Reconnecting...");
    connectWifi();
  }

  const String payload = buildPayload();
  Serial.printf("[TELEMETRY] Payload: %s\n", payload.c_str());

  for (uint8_t attempt = 1; attempt <= Config::MAX_RETRY; ++attempt) {
    if (postTelemetry(payload)) {
      Serial.printf("[TELEMETRY] Sent successfully on attempt %u\n", attempt);
      return;
    }

    const uint16_t backoff = Config::RETRY_BASE_DELAY_MS * attempt;
    Serial.printf("[TELEMETRY] Attempt %u failed. Retry in %u ms\n", attempt,
                  backoff);
    delay(backoff);
  }

  Serial.println("[TELEMETRY] Failed after max retries");
}
}  // namespace

void setup() {
  Serial.begin(115200);
  delay(250);
  g_bootCounter++;

  Serial.println();
  Serial.println("=======================================");
  Serial.println("AquaTrace ESP32 IoT Client Started");
  Serial.printf("Device: %s | Pond: %s\n", Config::DEVICE_ID, Config::POND_ID);
  Serial.println("=======================================");

  connectWifi();
  initTime();
  sendWithRetry();
  g_lastSendAt = millis();
}

void loop() {
  const uint32_t now = millis();
  if (now - g_lastSendAt >= Config::SEND_INTERVAL_MS) {
    sendWithRetry();
    g_lastSendAt = now;
  }

  delay(20);
}
