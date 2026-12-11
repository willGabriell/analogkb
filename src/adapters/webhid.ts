/// <reference types="w3c-web-hid" preserve="true" />
import type { Adapter, DepthListener, KeyCode } from '../analog.ts';

/** Everything keyboard-specific lives here. One profile per keyboard model. */
export interface HidProfile {
  name: string;
  /** Passed to navigator.hid.requestDevice. Narrow it to the analog interface when known. */
  filters: HIDDeviceFilter[];
  /** Optional activation command (some boards only stream depth after a vendor feature/output report). */
  init?(device: HIDDevice): Promise<void>;
  /** Optional deactivation, run before close (e.g. give typing back to the user). */
  stop?(device: HIDDevice): Promise<void>;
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

  /**
   * Shows the browser picker. Must run inside a user gesture (click handler).
   * Pass several profiles (e.g. `profiles` from the registry) to let the user pick any supported board.
   */
  static async request(profiles: HidProfile | HidProfile[]): Promise<WebHIDAdapter> {
    const list = [profiles].flat();
    const devices = await navigator.hid.requestDevice({ filters: list.flatMap((p) => p.filters) });
    const adapter = WebHIDAdapter.#pick(list, devices);
    if (!adapter) throw new Error('No supported device selected');
    return adapter;
  }

  /** Reconnect without a picker to a board the user already granted on this origin. */
  static async granted(profiles: HidProfile | HidProfile[]): Promise<WebHIDAdapter | null> {
    return WebHIDAdapter.#pick([profiles].flat(), await navigator.hid.getDevices());
  }

  // First device that matches a profile decides the profile; keep that board's other interfaces.
  static #pick(profiles: HidProfile[], devices: HIDDevice[]): WebHIDAdapter | null {
    for (const d of devices) {
      const profile = profiles.find((p) => matches(p, d));
      if (profile) return new WebHIDAdapter(profile, devices.filter((x) => matches(profile, x)));
    }
    return null;
  }

  async start(emit: DepthListener): Promise<void> {
    this.#emit = emit;
    let ok = 0;
    for (const d of this.devices) {
      // The browser refuses some interfaces of a keyboard (the standard typing one). Skip those.
      try { if (!d.opened) await d.open(); } catch { continue; }
      d.addEventListener('inputreport', this.#onReport);
      await this.profile.init?.(d);
      ok++;
    }
    if (!ok) throw new Error(`${this.profile.name}: no interface could be opened`);
    // Best effort: leave the board usable if the tab closes mid-session.
    addEventListener('pagehide', this.#onPageHide);
  }

  stop(): void {
    removeEventListener('pagehide', this.#onPageHide);
    for (const d of this.devices) {
      d.removeEventListener('inputreport', this.#onReport);
      if (!d.opened) continue;
      Promise.resolve(this.profile.stop?.(d)).catch(() => {}).finally(() => d.close().catch(() => {}));
    }
  }

  #onPageHide = () => this.stop();

  #onReport = (e: HIDInputReportEvent) => {
    for (const [code, depth] of this.profile.parse(e.reportId, e.data, e.device)) this.#emit(code, depth);
  };
}

/** vid/pid check against a profile's filters (usage filters are left to the picker). */
export function matches(profile: HidProfile, d: HIDDevice): boolean {
  return profile.filters.length === 0 || profile.filters.some((f) =>
    (f.vendorId === undefined || f.vendorId === d.vendorId) &&
    (f.productId === undefined || f.productId === d.productId));
}
