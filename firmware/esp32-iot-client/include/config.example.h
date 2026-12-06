#pragma once

// Copy this file to config.h and fill real values.

namespace Config {
// Wi-Fi
constexpr const char* WIFI_SSID = "YOUR_WIFI_SSID";
constexpr const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Backend API
constexpr const char* API_BASE_URL = "http://192.168.22.25:3001";
constexpr const char* API_INGEST_PATH = "/api/iot/ingest";
// Use unique per-device key registered in /iot-maintenance (revocable per station)
constexpr const char* API_KEY = "esp32-ao01-unique-device-key";

// Device identity (supports multiple stations per pond, e.g. ESP32-AO01-P1, ESP32-AO01-P2)
constexpr const char* DEVICE_ID = "ESP32-AO01-P1";
constexpr const char* POND_ID = "A01";

// Sensor mode: set false when real isolated ADC / RS485 probes are wired
constexpr bool USE_MOCK_SENSORS = false;

// Isolated Sequential Power-Gating Pins (prevents DC ground-loop leakage in pond water)
constexpr int PIN_PWR_PH = 25;
constexpr int PIN_PWR_DO = 26;
constexpr int PIN_PWR_EC = 27;

// ADC1 Pins (ADC1 works concurrently with Wi-Fi on ESP32)
constexpr int PIN_ADC_PH = 32;
constexpr int PIN_ADC_DO = 33;
constexpr int PIN_ADC_EC = 34;
constexpr int PIN_ADC_TEMP = 35;
constexpr int PIN_ADC_BATTERY = 36;  // 12V SELV battery divider -> 3.3V

// Probe 2-point calibration parameters (update after buffer calibration)
constexpr float PH_SLOPE = -5.70f;
constexpr float PH_OFFSET = 21.34f;
constexpr float DO_SLOPE = 6.20f;
constexpr float DO_OFFSET = 0.00f;
constexpr float EC_SLOPE = 12.50f;
constexpr float EC_OFFSET = 0.00f;

// Battery divider (e.g., 12V LiFePO4: 10.5V = 0%, 13.8V = 100%, divider ratio 4.54)
constexpr float BATT_DIVIDER_RATIO = 4.54f;
constexpr float BATT_MIN_VOLTS = 10.5f;
constexpr float BATT_MAX_VOLTS = 13.8f;

// Offline Store-and-Forward Flash Buffer (LittleFS)
constexpr const char* OFFLINE_QUEUE_PATH = "/offline_queue.jsonl";
constexpr size_t MAX_OFFLINE_RECORDS = 240;  // 4 hours @ 1-min interval

// Telemetry interval
constexpr uint32_t SEND_INTERVAL_MS = 60 * 1000;

// Request timeout and retry behavior
constexpr uint16_t HTTP_TIMEOUT_MS = 8000;
constexpr uint8_t MAX_RETRY = 3;
constexpr uint16_t RETRY_BASE_DELAY_MS = 1200;

// NTP timezone
constexpr const char* TZ_INFO = "ICT-7";
}  // namespace Config
