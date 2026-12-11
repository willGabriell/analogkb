import type { HidProfile } from '../adapters/webhid.ts';

/**
 * MechLands M75 (Outemu Amethyst Hall Effect).
 * ponytail: protocol not mapped yet. Run `npm run probe`, press keys slowly, fill in below.
 *   - filters: vendorId/productId + the vendor usagePage (0xFF00+) that carries depth
 *   - init: activation report, if depth only streams after the official software sends one
 *   - parse: report layout -> key index -> KeyboardEvent.code, raw value -> 0..1
 */
export const m75: HidProfile = {
  name: 'MechLands M75',
  filters: [], // TODO: [{ vendorId: 0x????, productId: 0x????, usagePage: 0xff?? }]
  parse() {
    return []; // TODO
  },
};
