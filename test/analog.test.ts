import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Analog, type DepthListener } from '../src/analog.ts';

test('shape: deadzone, saturation, curve', () => {
  const a = new Analog({ deadzone: 0.1, saturation: 0.9, curve: 2 });
  assert.equal(a.shape(0.05), 0);
  assert.equal(a.shape(0.1), 0);
  assert.equal(a.shape(0.95), 1);
  assert.equal(a.shape(0.5), 0.25); // (0.5-0.1)/0.8 = 0.5, squared
});

test('adapter values flow to depth() and onChange, swap resets', async () => {
  let emit!: DepthListener;
  let stopped = false;
  const fake = { start: (e: DepthListener) => { emit = e; }, stop: () => { stopped = true; } };
  const a = new Analog({ deadzone: 0, saturation: 1 });
  const seen: [string, number][] = [];
  a.onChange((c, d) => seen.push([c, d]));

  await a.use(fake);
  emit('KeyW', 0.5);
  emit('KeyW', 0.5); // no change, no event
  emit('KeyD', 2); // clamped
  assert.equal(a.depth('KeyW'), 0.5);
  assert.equal(a.depth('KeyD'), 1);
  assert.equal(a.depth('KeyX'), 0);

  await a.use({ start() {}, stop() {} });
  assert.ok(stopped);
  assert.equal(a.depth('KeyW'), 0);
  assert.deepEqual(seen, [['KeyW', 0.5], ['KeyD', 1], ['KeyW', 0], ['KeyD', 0]]);
});
