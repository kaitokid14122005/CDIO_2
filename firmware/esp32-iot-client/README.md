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

## 6) Chuyen sang cam bien that

Trong `src/main.cpp`, thay cac ham:

- `mockPh()`
- `mockDissolvedOxygen()`
- `mockTemperature()`
- `mockSalinity()`

bang doc tu driver cam bien that (Atlas Scientific, Gravity, RS485 Modbus, ...).
