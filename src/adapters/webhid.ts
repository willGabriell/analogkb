import type { Adapter, DepthListener, KeyCode } from '../analog.ts';

/** Everything keyboard-specific lives here. One profile per keyboard model. */
export interface HidProfile {
  name: string;
  /** Passed to navigator.hid.requestDevice. Narrow it to the analog interface when known. */
  filters: HIDDeviceFilter[];
  /** Optional activation command (some boards only stream depth after a vendor feature/output report). */
  init?(device: HIDDevice): Promise<void>;
  /** Turn one input report into [code, depth 0..1] pairs. Return nothing for reports you don't care about. */
  parse(reportId: number, data: DataView, device: HIDDevice): Iterable<[KeyCode, number]>;
}

/**
 * Reads analog depth straight from USB input reports via WebHID (Chrome/Edge).
 * A keyboard shows up as several HIDDevice objects (one per interface); all are opened,
 * the profile decides which reports matter.
 */
export class WebHIDAdapter implements Adapter {
  readonly profile: HidProfile;
  readonly devices: HIDDevice[];
  #emit: DepthListener = () => {};

  constructor(profile: HidProfile, devices: HIDDevice[]) {
    this.profile = profile;
    this.devices = devices;
  }

  static get supported(): boolean {
    return typeof navigator !== 'undefined' && 'hid' in navigator;
  }

  /** Shows the browser picker. Must run inside a user gesture (click handler). */
  static async request(profile: HidProfile): Promise<WebHIDAdapter> {
    const devices = await navigator.hid.requestDevice({ filters: profile.filters });
    if (!devices.length) throw new Error('No device selected');
    return new WebHIDAdapter(profile, devices);
  }

  /** Reconnect without a picker to devices the user already granted on this origin. */
  static async granted(profile: HidProfile): Promise<WebHIDAdapter | null> {
    const devices = (await navigator.hid.getDevices()).filter((d) =>
      profile.filters.length === 0 ||
      profile.filters.some((f) =>
        (f.vendorId === undefined || f.vendorId === d.vendorId) &&
        (f.productId === undefined || f.productId === d.productId)));
    return devices.length ? new WebHIDAdapter(profile, devices) : null;
  }

  async start(emit: DepthListener): Promise<void> {
    this.#emit = emit;
    for (const d of this.devices) {
      if (!d.opened) await d.open();
      d.addEventListener('inputreport', this.#onReport);
      await this.profile.init?.(d);
    }
  }

  stop(): void {
    for (const d of this.devices) {
      d.removeEventListener('inputreport', this.#onReport);
      d.close().catch(() => {});
    }
  }

  #onReport = (e: HIDInputReportEvent) => {
    for (const [code, depth] of this.profile.parse(e.reportId, e.data, e.device)) this.#emit(code, depth);
  };
}
