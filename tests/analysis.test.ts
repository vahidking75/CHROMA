import test from "node:test";
import assert from "node:assert/strict";
import { analyze, interpret } from "../src/analysis";
import { random } from "../src/model";
const rate = 22050;
function fixture(sample: (t: number) => number) {
  return analyze(
    Float32Array.from({ length: rate * 12 }, (_, i) => sample(i / rate)),
    rate,
  );
}
test("quiet input does not produce invented tempo or voice", () => {
  const quiet = fixture(() => 0);
  assert.equal(quiet.bpm, 0);
  assert.equal(Math.max(...quiet.voice), 0);
  assert.ok(quiet.wave.every((v) => v === 0));
});
test("regular low pulses and sustained tones drive different signals", () => {
  const pulse = fixture(
    (t) => 0.8 * Math.exp(-32 * (t % 0.5)) * Math.sin(t * 2 * Math.PI * 100),
  );
  const pad = fixture((t) => 0.1 * Math.sin(2 * Math.PI * 440 * t));
  assert.ok(Math.abs(pulse.bpm - 120) <= 2, String(pulse.bpm));
  assert.ok(Math.abs(pad.pitch[50] - 440) < 7);
  assert.ok(pulse.range > pad.range + 20);
  assert.ok(pulse.bass[22] > pad.bass[22]);
  const a = interpret(pulse, 2, 12, [0.8, 0.9, 0.05, 0], 0.2, 0.7),
    b = interpret(pad, 2, 12, [0, 0, 0.5, 0.1], 0.07, 0);
  assert.ok(a.aggression > b.aggression && a.movement > b.movement);
});
test("seeded generation repeats and varies", () => {
  const a = random(23),
    b = random(23),
    c = random(24);
  for (let i = 0; i < 500; i++) {
    const n = a();
    assert.equal(n, b());
    assert.notEqual(n, c());
  }
});
