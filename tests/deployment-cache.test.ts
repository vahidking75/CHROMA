import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isCurrentReport } from "../src/analysis";
test("versioned demo is schema compatible and identical to original", () => {
  const original = readFileSync("public/demo.json");
  const versioned = readFileSync("public/release-0.4/demo.json");
  assert.deepEqual(versioned, original);
  const current = JSON.parse(original.toString());
  assert.equal(isCurrentReport(current), true);
  const {grid, windows, cues, phrases, beats, hop, ...legacy} = current;
  assert.equal(isCurrentReport(legacy), false);
  const {hits, ...previousRelease} = current;
  assert.equal(isCurrentReport(previousRelease), false);
  assert.equal(isCurrentReport({...current, hop: 0}), false);
});
