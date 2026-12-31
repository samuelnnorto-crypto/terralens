import assert from "node:assert/strict";
import fs from "node:fs";
import { ndvi, report, parseGrid } from "../core.js";
assert.equal(ndvi(1, 3), 0.5);
assert.equal(ndvi(-1, 2), null);
assert.equal(ndvi(0, 0), null);
assert.throws(() => parseGrid({ width: 2, height: 2, metres: 30 }));
const g = parseGrid(
  JSON.parse(fs.readFileSync(new URL("../landsat.json", import.meta.url))),
);
const r = report(g, [0, 0, 245, 176], 0.2);
assert.equal(r.n, 34524);
assert.equal(r.drops, 1225);
assert.equal(r.ha, 110.25);
assert.ok(Math.abs(r.a - 0.5948332217401424) < 1e-10);
assert.ok(Math.abs(r.b - 0.5809231708139586) < 1e-10);
assert.equal(
  r.bins.reduce((a, b) => a + b),
  r.n,
);
