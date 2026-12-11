import test from "node:test";
import assert from "node:assert/strict";
import {
  applyPixelEffects,
  computeHistogram,
  createDefaultSettings,
  hasActiveAdjustments,
  mergePreset,
} from "./imageFilters";

test("default settings produce identical pixels when no effects are active", () => {
  const src = new Uint8ClampedArray([
    120, 80, 40, 255,
    200, 150, 100, 255,
    30, 60, 90, 255,
    255, 255, 255, 255,
  ]);
  const out = applyPixelEffects(src, 2, 2, createDefaultSettings());
  assert.deepEqual(Array.from(out), Array.from(src));
  assert.equal(hasActiveAdjustments(createDefaultSettings()), false);
});

test("saturation -100 converts color pixels to monochrome luma", () => {
  const src = new Uint8ClampedArray([220, 40, 80, 255]);
  const settings = { ...createDefaultSettings(), saturation: -100 };
  const out = applyPixelEffects(src, 1, 1, settings);
  assert.equal(out[0], out[1]);
  assert.equal(out[1], out[2]);
  assert.equal(out[3], 255);
});

test("exposure +55 brightens midtones without overflowing byte range", () => {
  const src = new Uint8ClampedArray([100, 100, 100, 255, 240, 240, 240, 255]);
  const settings = { ...createDefaultSettings(), exposure: 55 };
  const out = applyPixelEffects(src, 2, 1, settings);
  assert.equal(out[0], 200);
  assert.equal(out[4], 255);
});

test("mergePreset applies preset values and preserves geometry flags when provided", () => {
  const merged = mergePreset("noir", { rotate: 90, flipH: true, flipV: false });
  assert.equal(merged.saturation, -100);
  assert.equal(merged.rotate, 90);
  assert.equal(merged.flipH, true);
  assert.equal(hasActiveAdjustments(merged), true);
});

test("computeHistogram normalizes bin counts cleanly between 0 and 1", () => {
  const src = new Uint8ClampedArray([
    0, 0, 0, 255,
    128, 128, 128, 255,
    255, 255, 255, 255,
  ]);
  const hist = computeHistogram(src, 8, 1);
  assert.equal(hist.luma.length, 8);
  assert.ok(hist.luma.every((v) => v >= 0 && v <= 1));
});
