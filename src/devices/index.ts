import type { HidProfile } from '../adapters/webhid.ts';
import { rongyuanGeneric } from '../protocols/rongyuan.ts';
import { m75 } from './m75.ts';

export { m75 };

/** Every verified board. New device: add its file in this folder and one entry here. */
export const profiles: HidProfile[] = [m75];

/**
 * Catch-all profiles for boards without a dedicated one. Opt-in only: may misname keys or send a
 * command the board does not expect. Put them after `profiles`; the first match wins:
 * `WebHIDAdapter.request([...profiles, ...experimentalProfiles])`.
 */
export const experimentalProfiles: HidProfile[] = [rongyuanGeneric];
