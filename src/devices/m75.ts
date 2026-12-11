import { rongyuanProfile } from '../protocols/rongyuan.ts';

/**
 * MechLands M75 (ry5088, Outemu Amethyst HE). Verified on hardware.
 * PID 0x502D is shared by other ry5088 boards; they likely work with this profile too.
 */
export const m75 = rongyuanProfile({ name: 'MechLands M75', productId: 0x502d });
