# analogkb

Per-key analog depth (0..1) from Hall Effect keyboards, for the web.

```ts
import { Analog, DigitalKeyboardAdapter, WebHIDAdapter, m75 } from 'analogkb';

const analog = new Analog({ deadzone: 0.05, saturation: 0.95, curve: 1 });
await analog.use(new DigitalKeyboardAdapter()); // works with any keyboard (0/1 ramped)

connectBtn.onclick = async () => analog.use(await WebHIDAdapter.request(m75)); // real depth

function frame() {
  const steer = analog.depth('KeyD') - analog.depth('KeyA');
  const throttle = analog.depth('KeyW');
  requestAnimationFrame(frame);
}
analog.onChange((code, depth) => console.log(code, depth));
```

## Adapters

| Adapter | Source | Browsers |
|---|---|---|
| `DigitalKeyboardAdapter` | keydown/keyup, smoothed ramp | all |
| `WebHIDAdapter` + `HidProfile` | raw USB input reports | Chrome/Edge |

New keyboard = new `HidProfile` in `src/devices/` (`filters`, optional `init`/`stop`, `parse`).

Supported: **MechLands M75** (`m75`, RongYuan protocol, see [docs/protocol-rongyuan.md](docs/protocol-rongyuan.md)).
While connected the board streams depth and does not type; `analog.use(otherAdapter)` or closing the tab gives typing back.

Live check: `npm run probe`, then http://localhost:5174/depth.html in Chrome.

## Mapping a keyboard's protocol

```
npm run probe
```

Open http://localhost:5174 in **Chrome**, click *Conectar*, pick every interface of the keyboard.
Press a key slowly: a byte that climbs gradually = depth. Export the log and use it to write `parse`.
Nothing moves? The board likely needs an activation command: capture the official software with Wireshark + USBPcap and put it in `init`.

## Dev

```
npm test     # node:test, runs .ts directly (Node 24)
npm run build
```
