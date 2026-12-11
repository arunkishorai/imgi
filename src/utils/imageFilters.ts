export type DuotoneMode =
  | "none"
  | "amber-cobalt"
  | "emerald-gold"
  | "crimson-ink"
  | "silver-slate";

export interface FilterSettings {
  exposure: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  fade: number; // 0 to 100
  hue: number; // -180 to 180
  blur: number; // 0 to 20
  vignette: number; // 0 to 100
  grain: number; // 0 to 100
  chromaticAberration: number; // 0 to 100
  duotone: DuotoneMode;
  duotoneIntensity: number; // 0 to 100
  pixelate: number; // 0 to 100
  sharpen: number; // 0 to 100
  rotate: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
}

export interface FilterPreset {
  id: string;
  name: string;
  subtitle: string;
  swatch: [string, string];
  settings: Partial<FilterSettings>;
}

export function createDefaultSettings(): FilterSettings {
  return {
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
    fade: 0,
    hue: 0,
    blur: 0,
    vignette: 0,
    grain: 0,
    chromaticAberration: 0,
    duotone: "none",
    duotoneIntensity: 70,
    pixelate: 0,
    sharpen: 0,
    rotate: 0,
    flipH: false,
    flipV: false,
  };
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: "original",
    name: "Original",
    subtitle: "Unmodified",
    swatch: ["#94a3b8", "#e2e8f0"],
    settings: {},
  },
  {
    id: "noir",
    name: "Silver Noir",
    subtitle: "High-contrast B&W",
    swatch: ["#09090b", "#d4d4d8"],
    settings: {
      saturation: -100,
      contrast: 34,
      highlights: 12,
      shadows: -14,
      fade: 8,
      grain: 26,
      vignette: 34,
    },
  },
  {
    id: "kodachrome",
    name: "Amber Film",
    subtitle: "Warm 35mm stock",
    swatch: ["#92400e", "#fbbf24"],
    settings: {
      temperature: 26,
      tint: 4,
      contrast: 18,
      saturation: 16,
      shadows: 12,
      fade: 10,
      grain: 18,
      vignette: 22,
    },
  },
  {
    id: "cinestill",
    name: "Tungsten Night",
    subtitle: "Cool halation shift",
    swatch: ["#0f172a", "#38bdf8"],
    settings: {
      temperature: -28,
      tint: 10,
      contrast: 22,
      highlights: -14,
      chromaticAberration: 24,
      vignette: 30,
      grain: 14,
    },
  },
  {
    id: "pastel-haze",
    name: "Soft Matte",
    subtitle: "Lifted editorial haze",
    swatch: ["#cbd5e1", "#fde68a"],
    settings: {
      exposure: 12,
      contrast: -16,
      saturation: -18,
      highlights: -22,
      shadows: 18,
      fade: 36,
    },
  },
  {
    id: "amber-cobalt",
    name: "Prism Split",
    subtitle: "Cobalt & amber grade",
    swatch: ["#1e3a8a", "#f59e0b"],
    settings: {
      duotone: "amber-cobalt",
      duotoneIntensity: 78,
      contrast: 22,
      vignette: 20,
    },
  },
  {
    id: "emerald-gold",
    name: "Botanical Tone",
    subtitle: "Deep moss & gilt",
    swatch: ["#064e3b", "#eab308"],
    settings: {
      duotone: "emerald-gold",
      duotoneIntensity: 72,
      contrast: 16,
      vignette: 24,
    },
  },
  {
    id: "prism-glitch",
    name: "Optic Shift",
    subtitle: "RGB dispersion & crisp",
    swatch: ["#dc2626", "#2563eb"],
    settings: {
      chromaticAberration: 58,
      contrast: 24,
      saturation: 18,
      sharpen: 40,
    },
  },
];

export function mergePreset(
  presetId: string,
  preserveGeometry?: Pick<FilterSettings, "rotate" | "flipH" | "flipV">
): FilterSettings {
  const base = createDefaultSettings();
  const preset = FILTER_PRESETS.find((p) => p.id === presetId);
  return {
    ...base,
    ...(preset ? preset.settings : {}),
    ...(preserveGeometry ?? {}),
  };
}

export function clamp(val: number, min: number, max: number): number {
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

export function clampByte(val: number): number {
  if (val <= 0) return 0;
  if (val >= 255) return 255;
  return val | 0;
}

export function hasActiveAdjustments(settings: FilterSettings): boolean {
  const def = createDefaultSettings();
  return (
    settings.exposure !== def.exposure ||
    settings.contrast !== def.contrast ||
    settings.saturation !== def.saturation ||
    settings.temperature !== def.temperature ||
    settings.tint !== def.tint ||
    settings.highlights !== def.highlights ||
    settings.shadows !== def.shadows ||
    settings.fade !== def.fade ||
    settings.hue !== def.hue ||
    settings.blur !== def.blur ||
    settings.vignette !== def.vignette ||
    settings.grain !== def.grain ||
    settings.chromaticAberration !== def.chromaticAberration ||
    settings.duotone !== def.duotone ||
    settings.pixelate !== def.pixelate ||
    settings.sharpen !== def.sharpen ||
    settings.rotate !== def.rotate ||
    settings.flipH !== def.flipH ||
    settings.flipV !== def.flipV
  );
}

const DUOTONE_PALETTES: Record<
  Exclude<DuotoneMode, "none">,
  { shadow: [number, number, number]; highlight: [number, number, number] }
> = {
  "amber-cobalt": {
    shadow: [16, 36, 92],
    highlight: [248, 190, 82],
  },
  "emerald-gold": {
    shadow: [8, 48, 36],
    highlight: [244, 212, 112],
  },
  "crimson-ink": {
    shadow: [22, 14, 28],
    highlight: [232, 74, 95],
  },
  "silver-slate": {
    shadow: [24, 28, 36],
    highlight: [226, 232, 240],
  },
};

function rotateRgbHue(
  r: number,
  g: number,
  b: number,
  degrees: number
): [number, number, number] {
  if (degrees === 0) return [r, g, b];
  const rad = (degrees * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const k = 1 / 3;
  const sq = Math.sqrt(k);
  const m00 = cosA + (1 - cosA) * k;
  const m01 = k * (1 - cosA) - sq * sinA;
  const m02 = k * (1 - cosA) + sq * sinA;
  const m10 = k * (1 - cosA) + sq * sinA;
  const m11 = cosA + k * (1 - cosA);
  const m12 = k * (1 - cosA) - sq * sinA;
  const m20 = k * (1 - cosA) - sq * sinA;
  const m21 = k * (1 - cosA) + sq * sinA;
  const m22 = cosA + k * (1 - cosA);

  return [
    clampByte(r * m00 + g * m01 + b * m02),
    clampByte(r * m10 + g * m11 + b * m12),
    clampByte(r * m20 + g * m21 + b * m22),
  ];
}

/**
 * Pure pixel-level filter & effect pipeline.
 * Runs 100% locally on ImageData RGBA bytes with zero network/API calls.
 */
export function applyPixelEffects(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  settings: FilterSettings
): Uint8ClampedArray {
  const totalPixels = width * height;
  if (totalPixels === 0) return new Uint8ClampedArray(0);

  let working = new Uint8ClampedArray(source);

  // 1. Optional Pixelate (spatial block sampling before grading)
  if (settings.pixelate > 0) {
    const blockSize = Math.max(2, Math.round(1 + (settings.pixelate / 100) * 28));
    const pixelated = new Uint8ClampedArray(working.length);
    for (let by = 0; by < height; by += blockSize) {
      const sampleY = Math.min(height - 1, by + (blockSize >> 1));
      for (let bx = 0; bx < width; bx += blockSize) {
        const sampleX = Math.min(width - 1, bx + (blockSize >> 1));
        const sIdx = (sampleY * width + sampleX) * 4;
        const r = working[sIdx];
        const g = working[sIdx + 1];
        const b = working[sIdx + 2];
        const a = working[sIdx + 3];
        const yEnd = Math.min(height, by + blockSize);
        const xEnd = Math.min(width, bx + blockSize);
        for (let y = by; y < yEnd; y++) {
          for (let x = bx; x < xEnd; x++) {
            const idx = (y * width + x) * 4;
            pixelated[idx] = r;
            pixelated[idx + 1] = g;
            pixelated[idx + 2] = b;
            pixelated[idx + 3] = a;
          }
        }
      }
    }
    working = pixelated;
  }

  // 2. Optional Chromatic Aberration (horizontal R/B channel offset)
  if (settings.chromaticAberration > 0) {
    const shift = Math.max(1, Math.round((settings.chromaticAberration / 100) * Math.max(4, width * 0.018)));
    const shifted = new Uint8ClampedArray(working.length);
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        const rx = clamp(x - shift, 0, width - 1);
        const bx = clamp(x + shift, 0, width - 1);
        const dst = (rowOffset + x) * 4;
        shifted[dst] = working[(rowOffset + rx) * 4];
        shifted[dst + 1] = working[dst + 1];
        shifted[dst + 2] = working[(rowOffset + bx) * 4 + 2];
        shifted[dst + 3] = working[dst + 3];
      }
    }
    working = shifted;
  }

  // 3. Optional Unsharp/Sharpen 3x3 kernel
  if (settings.sharpen > 0) {
    const amount = (settings.sharpen / 100) * 1.4;
    const sharp = new Uint8ClampedArray(working.length);
    for (let y = 0; y < height; y++) {
      const yPrev = y > 0 ? y - 1 : 0;
      const yNext = y < height - 1 ? y + 1 : height - 1;
      for (let x = 0; x < width; x++) {
        const xPrev = x > 0 ? x - 1 : 0;
        const xNext = x < width - 1 ? x + 1 : width - 1;
        const c = (y * width + x) * 4;
        const top = (yPrev * width + x) * 4;
        const bot = (yNext * width + x) * 4;
        const left = (y * width + xPrev) * 4;
        const right = (y * width + xNext) * 4;

        for (let ch = 0; ch < 3; ch++) {
          const center = working[c + ch];
          const avgNeighbors =
            (working[top + ch] + working[bot + ch] + working[left + ch] + working[right + ch]) * 0.25;
          sharp[c + ch] = clampByte(center + (center - avgNeighbors) * amount);
        }
        sharp[c + 3] = working[c + 3];
      }
    }
    working = sharp;
  }

  // 4. Unified Per-Pixel Grading + Vignette + Deterministic Film Grain
  const exposureMult = Math.pow(2, settings.exposure / 55);
  const contrastFactor = Math.pow((settings.contrast + 100) / 100, 1.5);
  const satMult = 1 + settings.saturation / 100;
  const tempShift = settings.temperature * 0.45;
  const tintShift = settings.tint * 0.35;
  const fadeLift = (settings.fade / 100) * 44;
  const shadowAdj = settings.shadows * 0.55;
  const highlightAdj = settings.highlights * 0.55;
  const vigStrength = (settings.vignette / 100) * 0.85;
  const grainAmp = (settings.grain / 100) * 42;
  const duotonePalette =
    settings.duotone !== "none" ? DUOTONE_PALETTES[settings.duotone] : null;
  const duotoneMix = clamp(settings.duotoneIntensity / 100, 0, 1);

  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const invHalfW = halfW > 0 ? 1 / halfW : 1;
  const invHalfH = halfH > 0 ? 1 / halfH : 1;

  for (let y = 0; y < height; y++) {
    const dy = (y - halfH) * invHalfH;
    const dySq = dy * dy;
    const rowBase = y * width;

    for (let x = 0; x < width; x++) {
      const idx = (rowBase + x) * 4;
      let r = working[idx];
      let g = working[idx + 1];
      let b = working[idx + 2];

      // Exposure
      if (settings.exposure !== 0) {
        r *= exposureMult;
        g *= exposureMult;
        b *= exposureMult;
      }

      // White balance: Temperature & Tint
      if (settings.temperature !== 0 || settings.tint !== 0) {
        r += tempShift + tintShift * 0.5;
        g -= tintShift * 0.6;
        b -= tempShift - tintShift * 0.5;
      }

      // Shadows & Highlights recovery
      if (settings.shadows !== 0 || settings.highlights !== 0) {
        const lumNorm = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1);
        const shadowWeight = Math.pow(1 - lumNorm, 2);
        const highlightWeight = Math.pow(lumNorm, 2);
        const delta = shadowAdj * shadowWeight + highlightAdj * highlightWeight;
        r += delta;
        g += delta;
        b += delta;
      }

      // Contrast around mid-grey 128
      if (settings.contrast !== 0) {
        r = (r - 128) * contrastFactor + 128;
        g = (g - 128) * contrastFactor + 128;
        b = (b - 128) * contrastFactor + 128;
      }

      // Hue rotation
      if (settings.hue !== 0) {
        [r, g, b] = rotateRgbHue(r, g, b, settings.hue);
      }

      // Saturation
      if (settings.saturation !== 0) {
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        r = luma + (r - luma) * satMult;
        g = luma + (g - luma) * satMult;
        b = luma + (b - luma) * satMult;
      }

      // Fade / Matte black lift
      if (fadeLift > 0) {
        const scale = (255 - fadeLift) / 255;
        r = r * scale + fadeLift;
        g = g * scale + fadeLift;
        b = b * scale + fadeLift;
      }

      // Duotone split-toning
      if (duotonePalette && duotoneMix > 0) {
        const lumaNorm = clamp((0.299 * r + 0.587 * g + 0.114 * b) / 255, 0, 1);
        const dr =
          duotonePalette.shadow[0] +
          (duotonePalette.highlight[0] - duotonePalette.shadow[0]) * lumaNorm;
        const dg =
          duotonePalette.shadow[1] +
          (duotonePalette.highlight[1] - duotonePalette.shadow[1]) * lumaNorm;
        const db =
          duotonePalette.shadow[2] +
          (duotonePalette.highlight[2] - duotonePalette.shadow[2]) * lumaNorm;
        r = r * (1 - duotoneMix) + dr * duotoneMix;
        g = g * (1 - duotoneMix) + dg * duotoneMix;
        b = b * (1 - duotoneMix) + db * duotoneMix;
      }

      // Radial Vignette
      if (vigStrength > 0) {
        const dx = (x - halfW) * invHalfW;
        const distSq = dx * dx + dySq;
        const falloff = clamp(1 - Math.max(0, distSq - 0.32) * vigStrength * 0.72, 0.12, 1);
        r *= falloff;
        g *= falloff;
        b *= falloff;
      }

      // Deterministic hash-based film grain (fast & zero-flicker)
      if (grainAmp > 0) {
        let h = ((x + 1) * 374761393 + (y + 1) * 668265263) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        const n = (((h ^ (h >>> 16)) >>> 0) / 4294967295) - 0.5;
        const noise = n * grainAmp * 2;
        r += noise;
        g += noise;
        b += noise;
      }

      working[idx] = clampByte(r);
      working[idx + 1] = clampByte(g);
      working[idx + 2] = clampByte(b);
    }
  }

  return working;
}

export interface HistogramBins {
  luma: number[];
  red: number[];
  green: number[];
  blue: number[];
}

export function computeHistogram(
  pixels: Uint8ClampedArray,
  binsCount = 24,
  sampleStride = 4
): HistogramBins {
  const luma = new Array<number>(binsCount).fill(0);
  const red = new Array<number>(binsCount).fill(0);
  const green = new Array<number>(binsCount).fill(0);
  const blue = new Array<number>(binsCount).fill(0);

  const step = Math.max(1, sampleStride) * 4;
  let maxCount = 1;

  for (let i = 0; i + 3 < pixels.length; i += step) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

    const rBin = Math.min(binsCount - 1, Math.floor((r / 256) * binsCount));
    const gBin = Math.min(binsCount - 1, Math.floor((g / 256) * binsCount));
    const bBin = Math.min(binsCount - 1, Math.floor((b / 256) * binsCount));
    const lBin = Math.min(binsCount - 1, Math.floor((l / 256) * binsCount));

    red[rBin]++;
    green[gBin]++;
    blue[bBin]++;
    luma[lBin]++;

    if (luma[lBin] > maxCount) maxCount = luma[lBin];
  }

  for (let i = 0; i < binsCount; i++) {
    luma[i] = Math.min(1, luma[i] / maxCount);
    red[i] = Math.min(1, red[i] / maxCount);
    green[i] = Math.min(1, green[i] / maxCount);
    blue[i] = Math.min(1, blue[i] / maxCount);
  }

  return { luma, red, green, blue };
}
