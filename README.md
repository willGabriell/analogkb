# analogkb

Per-key analog depth (0..1) from Hall Effect keyboards, for the web.

```ts
import { Analog, DigitalKeyboardAdapter, WebHIDAdapter, profiles } from 'analogkb';

const analog = new Analog({ deadzone: 0.05, saturation: 0.95, curve: 1 });
await analog.use(new DigitalKeyboardAdapter()); // any keyboard: 0/1 with a smooth ramp

// Real depth. Must run in a click handler; picker lists every supported board.
connectBtn.onclick = async () => analog.use(await WebHIDAdapter.request(profiles));

function frame() {
  const steer = analog.depth('KeyD') - analog.depth('KeyA');
  const throttle = analog.depth('KeyW');
  requestAnimationFrame(frame);
}
analog.onChange((code, depth) => console.log(code, depth));
```

Keys are `KeyboardEvent.code` strings, so the same code runs on analog and plain keyboards.

## Supported keyboards

| Keyboard | Profile | Protocol | Verified |
|---|---|---|---|
| MechLands M75 | `m75` | [RongYuan](docs/protocol-rongyuan.md) | yes |

### Untested boards (experimental)

Many brands (MonsGeek, Epomaker, Akko, AttackShark...) ship RongYuan boards on VID `0x3151`.
`experimentalProfiles` has a catch-all for them. Offer it as an opt-in, after the verified profiles:

```ts
import { profiles, experimentalProfiles } from 'analogkb';
WebHIDAdapter.request([...profiles, ...experimentalProfiles]); // first match wins
```

It may name keys wrong on other chip families, and it sends the travel command to boards that were
never tested. If it works on yours, please [add a profile](CONTRIBUTING.md#adding-a-keyboard).

Own a different Hall Effect board? [Adding one](CONTRIBUTING.md#adding-a-keyboard) is usually a small file,
and boards on a known protocol family are a few lines.

**Note:** RongYuan boards stop typing while streaming depth (vendor firmware behavior).
`analog.use(otherAdapter)` or closing the tab gives typing back.

## API

| | |
|---|---|
| `new Analog({ deadzone, saturation, curve })` | `deadzone`: raw ≤ this reads 0. `saturation`: raw ≥ this reads 1 (calibration knob). `curve`: exponent or `(x) => y`. |
| `analog.use(adapter)` | Swap the source at runtime. |
| `analog.depth(code)` / `rawDepth(code)` | Shaped / unshaped value 0..1. |
| `analog.onChange(fn)` | `(code, depth)` on every change. Returns unsubscribe. |
| `WebHIDAdapter.request(profiles)` | Browser picker (user gesture). Picks the matching profile. |
| `WebHIDAdapter.granted(profiles)` | Reconnect to an already granted board, no picker. |
| `DigitalKeyboardAdapter({ riseMs, fallMs })` | Fallback for any keyboard. |

Browsers: WebHID needs Chrome or Edge on HTTPS or localhost. The digital fallback works everywhere.

## Dev

```
npm install
npm test        # node:test, runs .ts directly (Node 24+)
npm run probe   # http://localhost:5174 (raw HID probe), /depth.html (live bars through the lib)
npm run build
```

## License

MIT
