import test from "node:test";
import assert from "node:assert/strict";
import { derivePaletteFromPrompt, hashPrompt, mulberry32 } from "./proceduralArt";

test("hashPrompt and mulberry32 are deterministic for identical inputs", () => {
  const h1 = hashPrompt("arctic obsidian prism", 42);
  const h2 = hashPrompt("arctic obsidian prism", 42);
  assert.equal(h1, h2);

  const r1 = mulberry32(h1);
  const r2 = mulberry32(h2);
  assert.equal(r1(), r2());
  assert.equal(r1(), r2());
});

test("derivePaletteFromPrompt maps thematic keywords to distinct palettes", () => {
  const ocean = derivePaletteFromPrompt("misty ocean waves", "photorealistic", 10);
  const desert = derivePaletteFromPrompt("golden desert dusk", "photorealistic", 10);
  assert.notEqual(ocean.primary, desert.primary);
});
