import type { HidProfile } from '../adapters/webhid.ts';
import type { KeyCode } from '../analog.ts';
import { HID_USAGE_TO_CODE } from '../hid-usage.ts';

/**
 * RongYuan HE protocol, used by many boards on VID 0x3151 (MechLands, MonsGeek, Epomaker, Akko...).
 * Notes and how it was found: docs/protocol-rongyuan.md
 *
 * Travel stream: feature cmd 0x1B on/off. While on, the board does NOT type; profile.stop turns it off.
 * Input report id 5: [0x1B, travel lo, travel hi, matrix index, ...], travel in 0.01 mm.
 */

/** Matrix index -> HID usage, from the official app's ry5088 default matrix (0 = none / non-keyboard). */
export const RY5088_MATRIX = [41, 53, 43, 57, 225, 224, 58, 30, 20, 4, 0, 0, 59, 31, 26, 22, 29, 227, 60, 32, 8, 7, 27, 226, 61, 33, 21, 9, 6, 0, 62, 34, 23, 10, 25, 0, 63, 35, 28, 11, 5, 44, 64, 36, 24, 13, 17, 0, 65, 37, 12, 14, 16, 0, 66, 38, 18, 15, 54, 230, 67, 39, 19, 51, 55, 0, 68, 45, 47, 52, 56, 228, 69, 46, 48, 0, 229, 80, 76, 42, 49, 40, 82, 81, 73, 74, 75, 78, 77, 79, 72, 74, 77, 0, 89, 79, 0, 75, 78, 0, 90, 98, 0, 83, 95, 92, 91, 99, 0, 84, 96, 93, 87, 88, 0, 85, 97, 94, 86];

const CMD_MAGNETISM_REPORT = 0x1b;
const TRAVEL_REPORT_ID = 5;

/** RongYuan feature frame: 64 bytes, byte 7 = 0xFF - sum(bytes 0..6) ("BIT7" checksum). */
export function rongyuanCmd(...args: number[]): Uint8Array<ArrayBuffer> {
  const buf = new Uint8Array(64);
  buf.set(args);
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += buf[i];
  buf[7] = 0xff - (sum & 0xff);
  return buf;
}

// Vendor interface(s) with feature reports take commands (rule verified on M75 hardware).
const isConfigIface = (d: HIDDevice) =>
  d.collections.some((c) => (c.usagePage ?? 0) >= 0xff00 && (c.featureReports?.length ?? 0) > 0);

const setReport = async (d: HIDDevice, on: boolean) => {
  if (isConfigIface(d)) await d.sendFeatureReport(0, rongyuanCmd(CMD_MAGNETISM_REPORT, on ? 1 : 0));
};

export interface RongyuanOptions {
  name: string;
  /** Omit to match every board of the vendor (see rongyuanGeneric). */
  productId?: number;
  vendorId?: number;
  /** Matrix index -> HID usage. Default: ry5088 matrix. */
  matrix?: number[];
  /** Full travel in 0.01 mm. Default 350 (3.5 mm). Analog.saturation fine-tunes per unit. */
  travelMax?: number;
}

export function rongyuanProfile(opts: RongyuanOptions): HidProfile {
  const matrix = opts.matrix ?? RY5088_MATRIX;
  const travelMax = opts.travelMax ?? 350;
  return {
    name: opts.name,
    // vid/pid only: grant every interface, parse() picks the travel reports wherever they arrive.
    filters: [opts.productId === undefined
      ? { vendorId: opts.vendorId ?? 0x3151 }
      : { vendorId: opts.vendorId ?? 0x3151, productId: opts.productId }],
    init: (d) => setReport(d, true),
    stop: (d) => setReport(d, false),
    *parse(reportId, data) {
      if (reportId !== TRAVEL_REPORT_ID || data.byteLength < 4 || data.getUint8(0) !== CMD_MAGNETISM_REPORT) return;
      const code: KeyCode | undefined = HID_USAGE_TO_CODE[matrix[data.getUint8(3)]];
      if (code) yield [code, data.getUint16(1, true) / travelMax];
    },
  };
}

/**
 * EXPERIMENTAL catch-all for any VID 0x3151 board without a dedicated profile.
 * Assumes the ry5088 matrix: keys on other chips (yc3121, pan1086) may come out under the wrong code.
 * Sends cmd 0x1B to the board; on a RongYuan device that is not Hall Effect that byte may mean
 * something else, so apps should only offer this when the user opts in.
 */
export const rongyuanGeneric = rongyuanProfile({ name: 'RongYuan (generic, experimental)' });
