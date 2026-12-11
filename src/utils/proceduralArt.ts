export type SynthStyle =
  | "photorealistic"
  | "editorial"
  | "cinematic"
  | "minimalist"
  | "cybernetic"
  | "abstract";

export interface SynthPalette {
  bgStart: string;
  bgEnd: string;
  primary: string;
  secondary: string;
  accent: string;
}

export function hashPrompt(text: string, seedOffset = 0): number {
  let h = 2166136261 ^ seedOffset;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function derivePaletteFromPrompt(
  prompt: string,
  style: SynthStyle,
  seed: number
): SynthPalette {
  const lower = prompt.toLowerCase();

  if (lower.includes("ocean") || lower.includes("sea") || lower.includes("ice") || lower.includes("nordic") || lower.includes("blue")) {
    return {
      bgStart: "#081426",
      bgEnd: "#0f2942",
      primary: "#38bdf8",
      secondary: "#1e40af",
      accent: "#e0f2fe",
    };
  }
  if (lower.includes("forest") || lower.includes("leaf") || lower.includes("emerald") || lower.includes("botanical") || lower.includes("moss")) {
    return {
      bgStart: "#051914",
      bgEnd: "#0b2e23",
      primary: "#10b981",
      secondary: "#065f46",
      accent: "#fde68a",
    };
  }
  if (lower.includes("sunset") || lower.includes("desert") || lower.includes("amber") || lower.includes("gold") || lower.includes("dusk")) {
    return {
      bgStart: "#180d07",
      bgEnd: "#381c0c",
      primary: "#f59e0b",
      secondary: "#b45309",
      accent: "#fef3c7",
    };
  }
  if (lower.includes("noir") || lower.includes("mono") || lower.includes("concrete") || lower.includes("shadow")) {
    return {
      bgStart: "#09090b",
      bgEnd: "#1f2937",
      primary: "#9ca3af",
      secondary: "#374151",
      accent: "#f9fafb",
    };
  }
  if (style === "cybernetic") {
    return {
      bgStart: "#090d16",
      bgEnd: "#131c31",
      primary: "#f59e0b",
      secondary: "#1d4ed8",
      accent: "#f8fafc",
    };
  }

  const rand = mulberry32(seed);
  const hue = Math.floor(rand() * 360);
  const hue2 = (hue + 145) % 360;
  return {
    bgStart: `hsl(${hue}, 38%, 8%)`,
    bgEnd: `hsl(${hue2}, 32%, 16%)`,
    primary: `hsl(${hue}, 78%, 56%)`,
    secondary: `hsl(${hue2}, 64%, 44%)`,
    accent: `hsl(${(hue + 35) % 360}, 92%, 78%)`,
  };
}

/**
 * Generates deterministic high-resolution layered architectural/prism artwork
 * directly onto an HTML5 Canvas2D context without external network dependency.
 */
export function renderProceduralArtwork(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  prompt: string,
  style: SynthStyle,
  seed: number
): void {
  const combinedSeed = hashPrompt(prompt || "lumiere prism", seed);
  const rand = mulberry32(combinedSeed);
  const palette = derivePaletteFromPrompt(prompt, style, combinedSeed);

  // 1. Deep atmospheric backdrop gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette.bgStart);
  bg.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft volumetric light blooms
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) {
    const cx = width * (0.15 + rand() * 0.7);
    const cy = height * (0.15 + rand() * 0.7);
    const radius = Math.max(width, height) * (0.28 + rand() * 0.34);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    const color = i % 2 === 0 ? palette.primary : palette.secondary;
    grad.addColorStop(0, color);
    grad.addColorStop(0.45, color + "55");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.35 + rand() * 0.25;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Architectural translucent prism geometry / organic wave strata
  ctx.save();
  const layers = style === "minimalist" ? 5 : 10;
  for (let i = 0; i < layers; i++) {
    const x = width * (0.12 + rand() * 0.76);
    const y = height * (0.12 + rand() * 0.76);
    const size = Math.min(width, height) * (0.14 + rand() * 0.28);
    const angle = (rand() - 0.5) * Math.PI * 0.85;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const facetGrad = ctx.createLinearGradient(-size, -size, size, size);
    facetGrad.addColorStop(0, palette.accent + "66");
    facetGrad.addColorStop(0.5, palette.primary + "33");
    facetGrad.addColorStop(1, "rgba(255,255,255,0.03)");

    ctx.fillStyle = facetGrad;
    ctx.strokeStyle = palette.accent + "55";
    ctx.lineWidth = Math.max(1, width * 0.0018);

    ctx.beginPath();
    if (style === "abstract" || i % 3 === 0) {
      ctx.arc(0, 0, size * 0.68, 0, Math.PI * 2);
    } else {
      const sides = 3 + (i % 4);
      for (let s = 0; s < sides; s++) {
        const theta = (s / sides) * Math.PI * 2;
        const px = Math.cos(theta) * size * 0.78;
        const py = Math.sin(theta) * size * 0.78;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 4. Precision horizon light beam & fine horizon grid
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const beamY = height * (0.35 + rand() * 0.3);
  const beam = ctx.createLinearGradient(0, beamY - height * 0.1, width, beamY + height * 0.1);
  beam.addColorStop(0, "rgba(255,255,255,0)");
  beam.addColorStop(0.5, palette.accent + "44");
  beam.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = beam;
  ctx.fillRect(0, beamY - 2, width, 4);
  ctx.restore();

  // 5. Subtle tactile micro-texture vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.25,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.75
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}
