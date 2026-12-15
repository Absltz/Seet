import test from "node:test";
import assert from "node:assert/strict";
import {
  frame,
  stops,
  rowFlight,
  total,
  peak,
  peakDay,
  values,
} from "../src/components/press/story.mjs";

test("the homepage report and its interactive chart share one set of figures", () => {
  assert.deepEqual(
    [total, peakDay, peak, total / values.length],
    [1260, "周六", 280, 180],
  );
});
test("the chapter buttons land on the assembled data, open AI chamber and released paper", () => {
  const [rows, chamber, report] = stops.map((p) => frame(p));
  assert.deepEqual([rows.chapter, chamber.chapter, report.chapter], [0, 1, 2]);
  for (let i = 0; i < values.length; i++) {
    assert.equal(rowFlight(rows.p, i), 0);
    assert.equal(rowFlight(chamber.p, i), 1);
  }
  assert.equal(chamber.open, 1);
  assert.equal(chamber.pressY, 0);
  assert.equal(chamber.feed, 0);
  assert.equal(report.release, 1);
  assert.equal(report.printLength, 5.95);
});
test("scrubbing back retraces the same row order, keeping paper at the rollers until released", () => {
  for (const extra of [0, 3, 7]) {
    const frames = Array.from({ length: 1001 }, (_, i) =>
      frame(i / 1000, extra),
    );
    for (const state of frames.reverse()) {
      const { p, printLength, pressY, release } = state;
      assert.deepEqual(frame(p, extra), state);
      if (printLength > 0 && release === 0) assert.equal(pressY, printLength);
      for (let i = 1; i < values.length; i++)
        assert.ok(rowFlight(p, i) >= rowFlight(p, i - 1));
    }
  }
});
