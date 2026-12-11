import { test } from 'node:test';
import assert from 'node:assert/strict';
import { m75 } from '../src/devices/m75.ts';
import { rongyuanCmd } from '../src/protocols/rongyuan.ts';

const parse = (reportId: number, bytes: number[]) =>
  [...m75.parse(reportId, new DataView(new Uint8Array(bytes).buffer), {} as HIDDevice)];

test('rongyuanCmd: BIT7 checksum', () => {
  assert.deepEqual([...rongyuanCmd(0x1b, 1).slice(0, 8)], [0x1b, 1, 0, 0, 0, 0, 0, 0xe3]);
});

test('m75 parse: real captured reports (A, W, D)', () => {
  assert.deepEqual(parse(5, [0x1b, 0x5e, 0x01, 9, 0]), [['KeyA', 1]]); // 350 = bottom
  assert.deepEqual(parse(5, [0x1b, 0xaf, 0x00, 14, 0]), [['KeyW', 0.5]]); // 175
  assert.deepEqual(parse(5, [0x1b, 0x00, 0x00, 21, 0]), [['KeyD', 0]]);
  assert.deepEqual(parse(1, [0x1b, 0x5e, 0x01, 9]), []); // other report
  assert.deepEqual(parse(5, [0x1b, 0x5e, 0x01, 10]), []); // empty matrix slot
});

test('generic RongYuan: matches any 0x3151 board, loses to a specific profile', async () => {
  const { matches } = await import('../src/adapters/webhid.ts');
  const { profiles, experimentalProfiles } = await import('../src/devices/index.ts');
  const dev = (productId: number) => ({ vendorId: 0x3151, productId }) as HIDDevice;
  const [generic] = experimentalProfiles;
  assert.equal(generic.filters[0].productId, undefined);
  assert.ok(matches(generic, dev(0x5029)));
  assert.ok(!matches(generic, { vendorId: 0x1234, productId: 0x502d } as HIDDevice));
  const first = (d: HIDDevice) => [...profiles, ...experimentalProfiles].find((p) => matches(p, d))!.name;
  assert.equal(first(dev(0x502d)), 'MechLands M75');
  assert.equal(first(dev(0x5029)), generic.name);
});
