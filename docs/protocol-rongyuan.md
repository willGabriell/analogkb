# RongYuan HE protocol (MechLands M75 and siblings)

Source: MechLands Driver 2.1.91 (Electron UI `resources/app/dist/static/js/main_*.js` + native `iot_driver.exe`
exposing gRPC-web on `127.0.0.1:3814`, service `driver.DriverGrpc`: `sendRawFeature`, `readRawFeature`, `watchVender`).

## Device

- VID `0x3151`, M75 PID `0x502D` (shared by many `ry5088_*` boards; app tells them apart by a device id read over HID).
- Config interface: usagePage `0xFFFF`, usage `0x02`, feature report id 0, 64 data bytes (65 with id).

## Feature command frame

```
byte 0   command
byte 1.. args
byte 7   checksum "BIT7" = 0xFF - (sum(bytes 0..6) & 0xFF)
```
(`BIT8` variant puts it in byte 8; not seen for magnetism cmds.)

## Commands seen

| cmd | name in app | args |
|---|---|---|
| 0x1A (26) | FEA_CMD_SET_MAGNETISM_MODE | |
| 0x1B (27) | FEA_CMD_SET_MAGNETISM_REPOR | [1] = 1 on / 0 off |
| 0x1D (29) | FEA_CMD_SET_KEY_MAGNETISM_MODE | |

## Travel report (cmd 0x1B ON)

Vendor input report, app reads `msg[1..3]`:
- `msg[1] == 0x1B` -> travel event
- app type `keyboard` (ry5088): uses `msg[2]` only (single byte)
- app type `keyboard3123`: `uint16 LE` at `msg[2..3]`, key matrix index at `msg[4]`
- `msg[1..3] == 0F 01 00` start, `0F 00 00` stop

While ON the board stops typing (official UI warns about it). Send OFF to restore, or replug.

TODO: confirm with real captures which bytes carry key index + depth on the M75, and travel range (app config says max ~3.4 mm).
