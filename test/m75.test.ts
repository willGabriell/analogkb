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
