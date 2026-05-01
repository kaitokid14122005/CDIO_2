#pragma once

// Copy this file to config.h and fill real values.

namespace Config {
// Wi-Fi
constexpr const char* WIFI_SSID = "YOUR_WIFI_SSID";
constexpr const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Backend API
constexpr const char* API_BASE_URL = "http://192.168.22.25:3000";
constexpr const char* API_INGEST_PATH = "/api/iot/ingest";
constexpr const char* API_KEY = "your-secret-key-123";

// Device identity
constexpr const char* DEVICE_ID = "ESP32-AO01";
constexpr const char* POND_ID = "24c76608-0339-4bd0-b647-7cd05d1a56fe";

// Telemetry interval
constexpr uint32_t SEND_INTERVAL_MS = 60 * 1000;

// Request timeout and retry behavior
constexpr uint16_t HTTP_TIMEOUT_MS = 8000;
constexpr uint8_t MAX_RETRY = 3;
constexpr uint16_t RETRY_BASE_DELAY_MS = 1200;

// NTP timezone
constexpr const char* TZ_INFO = "ICT-7";
}  // namespace Config
