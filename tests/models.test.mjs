import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estimateApp,
  appCalcDefault,
  estimateCloud,
  pricing,
  delivery,
} from "../content/tools.ts";
import { WP, MONETIZATION } from "../content/models.ts";
test("default and minimum", () => {
  assert.deepEqual(estimateApp(appCalcDefault), {
    lo: 2500,
    hi: 3500,
    weeks: 6,
    custom: false,
    schedule: delivery.lean,
  });
  assert.equal(
    estimateApp({ ...appCalcDefault, features: [] }).lo,
    pricing.lean,
  );
});
test("all app option combinations", () => {
  for (let i = 0; i < 81; i++)
    for (let bits = 0; bits < 1024; bits++) {
      const features = Array.from(
        { length: 10 },
        (_, k) => !!(bits & (1 << k)),
      );
      const r = estimateApp({
        features,
        stage: i % 3,
        platform: Math.floor(i / 3) % 3,
        design: Math.floor(i / 9) % 3,
        backend: Math.floor(i / 27),
      });
      assert.ok(
        r.lo >= (features[6] ? pricing.ai : pricing.lean) &&
          r.hi >= r.lo &&
          Number.isFinite(r.hi),
      );
      if (i % 3 === 2 || r.weeks > 16) assert.ok(r.custom);
    }
});
test("cloud ranges", () => {
  for (const spend of [0, 1000, 15000, 250000, -1, NaN, Infinity])
    for (let i = 0; i < 64; i++) {
      const r = estimateCloud(
        spend,
        Array.from({ length: 6 }, (_, j) => !!(i & (1 << j))),
      );
      assert.ok(
        Object.values(r).every((n) => Number.isFinite(n) && n >= 0) &&
          r.saveHi >= r.saveLo &&
          r.bar <= 100,
      );
    }
});
for (const model of Object.values({ ...MONETIZATION, ...WP }))
  test(model.name, () => {
    for (const key of ["min", "max", "v", "mix"]) {
      const v = Object.fromEntries(
        model.inputs.map((i, k) => [
          i.k,
          i[key === "mix" ? (k % 2 ? "max" : "min") : key],
        ]),
      );
      const result = [model.calc(v)].flat();
      assert.ok(result.every((n) => Number.isFinite(n) && n >= 0));
      if (result.length === 2) assert.ok(result[1] >= result[0]);
    }
  });
