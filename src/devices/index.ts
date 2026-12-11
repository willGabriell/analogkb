import type { HidProfile } from '../adapters/webhid.ts';
import { m75 } from './m75.ts';

export { m75 };

/** Every supported board. New device: add its file in this folder and one entry here. */
export const profiles: HidProfile[] = [m75];
