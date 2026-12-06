# ESP32 IoT Client for AquaTrace

Firmware mau theo huong production-ready de gui telemetry pH/DO/nhiet do/do man ve API:

- `POST /api/iot/ingest`
- Header `x-api-key`
- Retry voi backoff neu loi mang
- Dong bo gio qua NTP
- Log day du qua serial monitor

## 1) Yeu cau

- VSCode + PlatformIO extension
- ESP32 dev board
- Backend AquaTrace dang chay trong cung LAN

## 2) Cau hinh

1. Copy file:
   - Tu: `include/config.example.h`
   - Thanh: `include/config.h`
2. Dien thong tin:
   - Wi-Fi SSID/password
   - `API_BASE_URL` (VD: `http://192.168.22.25:3000`)
   - `API_KEY` trung voi `IOT_INGEST_API_KEY` ben backend
   - `DEVICE_ID`, `POND_ID`

## 3) Build va flash

Trong thu muc firmware nay, chay:

```bash
pio run -t upload
pio device monitor
```

## 4) Payload gui len API

Firmware tu tao payload theo format:

```json
{
  "deviceId": "ESP32-AO01",
  "pondId": "24c76608-0339-4bd0-b647-7cd05d1a56fe",
  "measuredAt": "2026-04-20T10:00:00Z",
  "ph": 7.62,
  "dissolvedOxygen": 5.8,
  "temperature": 28.4,
  "salinity": 12.1,
  "battery": 87.5,
  "signalRssi": -62,
  "qualityFlag": "good",
  "bootCounter": 1
}
```

## 5) Kiem tra nhanh

1. Chay backend: `npm run dev`
2. Mo trang dashboard IoT: `/iot`
3. Xem serial monitor:
   - `[TELEMETRY] Sent successfully...`
4. Neu loi 401:
   - Kiem tra `x-api-key` trong `config.h`
   - Kiem tra `.env.local` co `IOT_INGEST_API_KEY`

## 6) Che do cam bien that & An toan dien duoi nuoc

Trong `include/config.h` va `src/main.cpp`:

- Dat `USE_MOCK_SENSORS = false` khi da dau noi dau do that qua mach cach ly Galvanic.
- Firmware dong/ngat nguon kich thich tuan tu (`PIN_PWR_PH`, `PIN_PWR_DO`, `PIN_PWR_EC`) trong `acquireSafeTelemetry()` de triet tieu dong ro DC giua cac dau do trong nuoc ao.
- Do % pin 12V SELV that qua cau phan ap `PIN_ADC_BATTERY`, tu dong tinh `qualityFlag` (`good` / `suspect` / `error`).
- Khi mat WiFi, du lieu duoc luu dem vao `LittleFS` (`/offline_queue.jsonl`) va tu dong gui bu FIFO khi co mang lai.
