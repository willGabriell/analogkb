# Contributing

The most useful contribution is **support for another keyboard**. This guide gets you from
"I own a Hall Effect board" to a merged profile. No reverse-engineering background needed for the first steps.

## Setup

Node 24+, Chrome or Edge (WebHID).

```
npm install
npm test
npm run probe   # http://localhost:5174
```

## Adding a keyboard

### 1. Does your board already work?

Open http://localhost:5174/depth.html, click *Conectar teclado analógico*.
If your board shows up and bars move, it's already covered. Open a PR adding it to the supported list in the README anyway.

Not found? Tick *incluir perfis experimentais* and try again. If it connects through `RongYuan (generic, experimental)`
and the right bars move for the right keys, it only needs a device file (step 2) to become verified.
If bars move but under the wrong key names, it needs its own `matrix`.

### 2. Is it a known protocol family?

| Family | Hint | File |
|---|---|---|
| RongYuan | VID `0x3151`, vendor software with `iot_driver.exe` | `src/protocols/rongyuan.ts` |

If yes, your device file is a few lines (different `productId`, maybe a different `matrix`):

```ts
// src/devices/monsgeek-fun75.ts
import { rongyuanProfile } from '../protocols/rongyuan.ts';
export const fun75 = rongyuanProfile({ name: 'MonsGeek FUN75', productId: 0x5029 });
```

Then add it to `profiles` in `src/devices/index.ts`. Done.

### 3. Unknown board: find the protocol

1. Close the vendor software. Open http://localhost:5174, *Conectar teclado*, select **all** interfaces.
2. Press a key slowly. A byte that climbs gradually is depth. If one does, export the log and skip to step 4.
3. Nothing moves? The board needs an activation command, which the vendor software sends. Find it:
   - **Electron app** (folder has `resources/app` or `app.asar`): the protocol is plain JavaScript. Search the bundle for
     words like `travel`, `magnet`, `hall`, `report`, `feature`. That's how the RongYuan protocol was found;
     see `docs/protocol-rongyuan.md` for a worked example.
   - **Native app**: capture USB traffic with Wireshark + USBPcap while the vendor app shows live key travel.
4. With the activation command and the report layout, write a profile.

### 4. Write the profile

A profile is the only keyboard-specific code (`src/adapters/webhid.ts`):

```ts
interface HidProfile {
  name: string;
  filters: HIDDeviceFilter[];                      // vendorId/productId
  init?(device: HIDDevice): Promise<void>;         // activation command, if any
  stop?(device: HIDDevice): Promise<void>;         // undo it (give typing back)
  parse(reportId, data: DataView, device): Iterable<[KeyboardEvent.code, depth 0..1]>;
}
```

- New protocol family: `src/protocols/<family>.ts` exporting a `<family>Profile(opts)` factory, plus `docs/protocol-<family>.md`.
- Device: `src/devices/<brand>-<model>.ts`, register it in `src/devices/index.ts`.
- Map key indices to `KeyboardEvent.code` through HID usages (`src/hid-usage.ts`) when you can.

### 5. Test it

Add `test/<model>.test.ts` that feeds **real captured report bytes** to `parse` and checks the output
(see `test/m75.test.ts`). Then check by hand on `depth.html`, including two keys held together.

## PR checklist

- [ ] `npm test` and `npx tsc --noEmit` pass
- [ ] Parse test with real captured bytes
- [ ] Tested on the physical board (say which firmware/software version if known)
- [ ] README supported list updated
- [ ] Protocol notes in `docs/` for a new family

## Ground rules

- Keep the core (`src/analog.ts`) device-agnostic. Keyboard quirks live in profiles.
- No runtime dependencies.
- Don't commit vendor binaries or large chunks of vendor code. Document what you learned instead.
