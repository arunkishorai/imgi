import {
  Download,
  FlipHorizontal,
  FlipVertical,
  ImagePlus,
  Layers,
  Loader2,
  Move3d,
  RefreshCw,
  RotateCw,
  Sliders,
  Sparkles,
  SplitSquareHorizontal,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { motion } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";
import { PROMPT_SUGGESTIONS, STUDIO_SAMPLES } from "../data/studioSamples";
import {
  applyPixelEffects,
  computeHistogram,
  createDefaultSettings,
  FILTER_PRESETS,
  hasActiveAdjustments,
  mergePreset,
  type DuotoneMode,
  type FilterSettings,
  type HistogramBins,
} from "../utils/imageFilters";
import { renderProceduralArtwork, type SynthStyle } from "../utils/proceduralArt";

interface ImageStudioProps {
  externalSampleRequest: { src: string; title: string; presetId?: string; nonce: number } | null;
}

type GenerationEngine = "cloud" | "synth";
type AspectOption = "4:3" | "16:9" | "1:1" | "3:4";
type InspectorTab = "presets" | "adjust" | "effects";

const ASPECT_OPTIONS: { value: AspectOption; label: string; dims: [number, number] }[] = [
  { value: "4:3", label: "4:3", dims: [1152, 864] },
  { value: "16:9", label: "16:9", dims: [1280, 720] },
  { value: "1:1", label: "1:1", dims: [1024, 1024] },
  { value: "3:4", label: "3:4", dims: [864, 1152] },
];

const STYLE_OPTIONS: { value: SynthStyle; label: string }[] = [
  { value: "photorealistic", label: "Photorealistic" },
  { value: "editorial", label: "Editorial" },
  { value: "cinematic", label: "Cinematic" },
  { value: "minimalist", label: "Minimalist" },
  { value: "cybernetic", label: "Cybernetic" },
  { value: "abstract", label: "Abstract" },
];

const DUOTONE_OPTIONS: { value: DuotoneMode; label: string }[] = [
  { value: "none", label: "Off" },
  { value: "amber-cobalt", label: "Amber / Cobalt" },
  { value: "emerald-gold", label: "Emerald / Gold" },
  { value: "crimson-ink", label: "Crimson / Ink" },
  { value: "silver-slate", label: "Silver / Slate" },
];

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
  onReset: () => void;
}

function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  onReset,
}: SliderControlProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-medium text-slate-700 dark:text-zinc-300"
        >
          {label}
        </label>
        <button
          type="button"
          onClick={onReset}
          title={`Reset ${label}`}
          className="font-mono text-xs tabular-nums text-slate-500 transition-colors hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400 cursor-pointer"
        >
          {value > 0 && min < 0 ? `+${value}` : value}
          {unit}
        </button>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider h-5 w-full"
      />
    </div>
  );
}

export function ImageStudio({ externalSampleRequest }: ImageStudioProps) {
  const [prompt, setPrompt] = useState(
    "Sunlit obsidian glass prisms refracting warm amber beams on brushed slate"
  );
  const [engine, setEngine] = useState<GenerationEngine>("cloud");
  const [aspectRatio, setAspectRatio] = useState<AspectOption>("4:3");
  const [style, setStyle] = useState<SynthStyle>("photorealistic");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState("Obsidian Light Prisms");

  // Image source URL (data URL, uploaded blob URL, or local asset URL)
  const [imageSrc, setImageSrc] = useState<string>(STUDIO_SAMPLES[0].src);
  const [imageDims, setImageDims] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });

  // Real-time local editing state
  const [settings, setSettings] = useState<FilterSettings>(() => createDefaultSettings());
  const [activePresetId, setActivePresetId] = useState<string>("original");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("presets");
  const [histogram, setHistogram] = useState<HistogramBins | null>(null);

  // Fluid gesture & viewport inspection state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [compareMode, setCompareMode] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [tilt3dEnabled, setTilt3dEnabled] = useState(false);
  const [stageTilt, setStageTilt] = useState({ rx: 0, ry: 0 });
  const [isExporting, setIsExporting] = useState(false);

  // Refs for offscreen high-speed canvas rendering
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const editedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingPanRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const draggingSplitRef = useRef(false);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const rafIdRef = useRef<number | null>(null);

  // Load image into memory whenever imageSrc changes
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      sourceImgRef.current = img;
      setImageDims({ width: img.naturalWidth, height: img.naturalHeight });
      renderToCanvases(img, settings);
    };
    img.onerror = () => {
      if (cancelled) return;
      setErrorMessage("Could not load that image into the canvas. Try another sample or upload.");
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  // Respond to external sample load requests from Hero or Gallery
  useEffect(() => {
    if (!externalSampleRequest) return;
    setErrorMessage(null);
    setImageSrc(externalSampleRequest.src);
    setSourceLabel(externalSampleRequest.title);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    if (externalSampleRequest.presetId) {
      const next = mergePreset(externalSampleRequest.presetId);
      setSettings(next);
      setActivePresetId(externalSampleRequest.presetId);
    } else {
      setSettings(createDefaultSettings());
      setActivePresetId("original");
    }
  }, [externalSampleRequest]);

  const renderToCanvases = useCallback((img: HTMLImageElement, currentSettings: FilterSettings) => {
    const origCanvas = originalCanvasRef.current;
    const editCanvas = editedCanvasRef.current;
    if (!origCanvas || !editCanvas || img.naturalWidth === 0) return;

    // Limit interactive working buffer to 900px max edge for instant 60fps local edits
    const maxEdge = 900;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const baseW = Math.max(1, Math.round(img.naturalWidth * scale));
    const baseH = Math.max(1, Math.round(img.naturalHeight * scale));

    const rotated90 = currentSettings.rotate === 90 || currentSettings.rotate === 270;
    const outW = rotated90 ? baseH : baseW;
    const outH = rotated90 ? baseW : baseH;

    if (origCanvas.width !== outW || origCanvas.height !== outH) {
      origCanvas.width = outW;
      origCanvas.height = outH;
    }
    if (editCanvas.width !== outW || editCanvas.height !== outH) {
      editCanvas.width = outW;
      editCanvas.height = outH;
    }

    const origCtx = origCanvas.getContext("2d", { willReadFrequently: true });
    const editCtx = editCanvas.getContext("2d", { willReadFrequently: true });
    if (!origCtx || !editCtx) return;

    // Draw geometry-transformed base onto originalCanvas
    origCtx.save();
    origCtx.clearRect(0, 0, outW, outH);
    origCtx.translate(outW / 2, outH / 2);
    origCtx.rotate((currentSettings.rotate * Math.PI) / 180);
    origCtx.scale(currentSettings.flipH ? -1 : 1, currentSettings.flipV ? -1 : 1);
    origCtx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH);
    origCtx.restore();

    // Draw blurred or clean source onto editCtx before pixel pass
    editCtx.save();
    editCtx.clearRect(0, 0, outW, outH);
    if (currentSettings.blur > 0) {
      editCtx.filter = `blur(${(currentSettings.blur * scale).toFixed(2)}px)`;
    } else {
      editCtx.filter = "none";
    }
    editCtx.translate(outW / 2, outH / 2);
    editCtx.rotate((currentSettings.rotate * Math.PI) / 180);
    editCtx.scale(currentSettings.flipH ? -1 : 1, currentSettings.flipV ? -1 : 1);
    editCtx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH);
    editCtx.restore();

    const imgData = editCtx.getImageData(0, 0, outW, outH);
    const processed = applyPixelEffects(imgData.data, outW, outH, currentSettings);
    const outImageData = new ImageData(new Uint8ClampedArray(processed), outW, outH);
    editCtx.putImageData(outImageData, 0, 0);

    setHistogram(computeHistogram(processed, 24, 6));
  }, []);

  // Re-render whenever filter settings change, coalesced via requestAnimationFrame
  useEffect(() => {
    const img = sourceImgRef.current;
    if (!img) return;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      renderToCanvases(img, settings);
    });
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [settings, renderToCanvases]);

  const generateWithProceduralSynth = useCallback(
    (targetPrompt: string) => {
      const dims = ASPECT_OPTIONS.find((a) => a.value === aspectRatio)?.dims ?? [1152, 864];
      const offscreen = document.createElement("canvas");
      offscreen.width = dims[0];
      offscreen.height = dims[1];
      const ctx = offscreen.getContext("2d");
      if (!ctx) return;

      const seed = Math.floor(Math.random() * 999999) + 1;
      renderProceduralArtwork(ctx, dims[0], dims[1], targetPrompt, style, seed);
      const dataUrl = offscreen.toDataURL("image/png");
      setImageSrc(dataUrl);
      setSourceLabel(`Synth · ${targetPrompt.slice(0, 28)}`);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setErrorMessage(null);
    },
    [aspectRatio, style]
  );

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setErrorMessage("Enter a descriptive prompt before generating.");
      return;
    }

    setErrorMessage(null);

    if (engine === "synth") {
      generateWithProceduralSynth(trimmed);
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          aspectRatio,
          style,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.imageUrl) {
        setErrorMessage(
          data?.error ||
            "Free cloud generation is unavailable right now. Switch to Instant Synth or pick a sample below."
        );
        return;
      }
      setImageSrc(data.imageUrl);
      setSourceLabel(`Generated · ${trimmed.slice(0, 26)}`);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } catch {
      setErrorMessage(
        "Unable to reach the image generation endpoint. Switch to Instant Synth to create locally."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a PNG, JPEG, or WebP image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageSrc(reader.result);
        setSourceLabel(file.name.replace(/\.[^.]+$/, ""));
        setErrorMessage(null);
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const updateSetting = <K extends keyof FilterSettings>(key: K, value: FilterSettings[K]) => {
    setActivePresetId("custom");
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyPreset = (presetId: string) => {
    setActivePresetId(presetId);
    setSettings((prev) =>
      mergePreset(presetId, {
        rotate: prev.rotate,
        flipH: prev.flipH,
        flipV: prev.flipV,
      })
    );
  };

  const handleResetAll = () => {
    setActivePresetId("original");
    setSettings(createDefaultSettings());
  };

  const handleExport = (format: "png" | "jpeg") => {
    const img = sourceImgRef.current;
    if (!img) return;
    setIsExporting(true);

    requestAnimationFrame(() => {
      try {
        const rotated90 = settings.rotate === 90 || settings.rotate === 270;
        const fullW = rotated90 ? img.naturalHeight : img.naturalWidth;
        const fullH = rotated90 ? img.naturalWidth : img.naturalHeight;

        const exportCanvas = document.createElement("canvas");
        exportCanvas.width = fullW;
        exportCanvas.height = fullH;
        const ctx = exportCanvas.getContext("2d");
        if (!ctx) return;

        ctx.save();
        if (settings.blur > 0) {
          ctx.filter = `blur(${settings.blur}px)`;
        }
        ctx.translate(fullW / 2, fullH / 2);
        ctx.rotate((settings.rotate * Math.PI) / 180);
        ctx.scale(settings.flipH ? -1 : 1, settings.flipV ? -1 : 1);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        ctx.restore();

        const rawData = ctx.getImageData(0, 0, fullW, fullH);
        const graded = applyPixelEffects(rawData.data, fullW, fullH, settings);
        ctx.putImageData(new ImageData(new Uint8ClampedArray(graded), fullW, fullH), 0, 0);

        const mime = format === "png" ? "image/png" : "image/jpeg";
        const url = exportCanvas.toDataURL(mime, 0.94);
        const link = document.createElement("a");
        const safeSlug = sourceLabel
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        link.download = `${safeSlug || "lumiere-edit"}.${format === "png" ? "png" : "jpg"}`;
        link.href = url;
        link.click();
      } finally {
        setIsExporting(false);
      }
    });
  };

  // Fluid gesture handlers (pan, pinch-to-zoom, 3D tilt, split compare drag)
  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartDistRef.current = dist;
      pinchStartZoomRef.current = zoom;
      draggingPanRef.current.active = false;
      return;
    }

    if (!draggingSplitRef.current) {
      draggingPanRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
    }
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (draggingSplitRef.current && stageContainerRef.current) {
      const rect = stageContainerRef.current.getBoundingClientRect();
      const pct = Math.min(98, Math.max(2, ((e.clientX - rect.left) / rect.width) * 100));
      setSplitPercent(Math.round(pct));
      return;
    }

    if (activePointersRef.current.size === 2 && pinchStartDistRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextZoom = Math.min(3.5, Math.max(0.5, pinchStartZoomRef.current * (dist / pinchStartDistRef.current)));
      setZoom(Number(nextZoom.toFixed(2)));
      return;
    }

    if (draggingPanRef.current.active) {
      const dx = e.clientX - draggingPanRef.current.startX;
      const dy = e.clientY - draggingPanRef.current.startY;
      setPan({
        x: draggingPanRef.current.origX + dx,
        y: draggingPanRef.current.origY + dy,
      });
      return;
    }

    if (tilt3dEnabled && stageContainerRef.current) {
      const rect = stageContainerRef.current.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      setStageTilt({
        rx: -(py - 0.5) * 14,
        ry: (px - 0.5) * 16,
      });
    }
  };

  const handleStagePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
    }
    draggingPanRef.current.active = false;
    draggingSplitRef.current = false;
  };

  const handleStageWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
      // Only intercept wheel zoom when hovering inside the canvas stage and Shift/Ctrl or already zoomed
      if (e.ctrlKey || e.metaKey || zoom !== 1) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.14 : -0.14;
        setZoom((z) => Number(Math.min(3.5, Math.max(0.5, z + delta)).toFixed(2)));
      }
    }
  };

  const activeEffectsCount = useMemo(() => {
    const def = createDefaultSettings();
    let count = 0;
    (Object.keys(def) as (keyof FilterSettings)[]).forEach((k) => {
      if (k !== "duotoneIntensity" && settings[k] !== def[k]) count++;
    });
    return count;
  }, [settings]);

  const histogramSvgPaths = useMemo(() => {
    if (!histogram) return null;
    const toPath = (bins: number[]) => {
      const w = 240;
      const h = 44;
      const step = w / Math.max(1, bins.length - 1);
      const pts = bins.map((v, idx) => `${(idx * step).toFixed(1)},${(h - v * (h - 4)).toFixed(1)}`);
      return `M 0,${h} L ${pts.join(" L ")} L ${w},${h} Z`;
    };
    return {
      luma: toPath(histogram.luma),
      red: toPath(histogram.red),
      green: toPath(histogram.green),
      blue: toPath(histogram.blue),
    };
  }, [histogram]);

  return (
    <section
      id="studio"
      className="mx-auto max-w-[1280px] px-6 py-10 lg:py-14"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-3xl border border-slate-200/80 bg-white/70 p-5 shadow-2xl backdrop-blur-2xl sm:p-7 dark:border-white/12 dark:bg-zinc-900/70"
      >
        {/* Studio Header & Engine Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-5 dark:border-white/10">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-950 dark:text-zinc-50">
              Interactive Creation &amp; Filter Studio
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
              Generate an artwork or upload a photo, then refine every adjustment live in-browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Generation Engine Switch */}
            <div
              role="group"
              aria-label="Image generation mode"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-zinc-800/90"
            >
              <button
                type="button"
                onClick={() => setEngine("cloud")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  engine === "cloud"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-950 dark:text-amber-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Free Cloud API</span>
              </button>
              <button
                type="button"
                onClick={() => setEngine("synth")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  engine === "synth"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-950 dark:text-amber-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white"
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Instant Synth</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
              aria-label="Upload local image"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-white dark:border-white/12 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Upload Photo</span>
            </button>
          </div>
        </div>

        {/* Prompt & Aspect Bar */}
        <form onSubmit={handleGenerate} className="mt-5 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <label htmlFor="studio-prompt-input" className="sr-only">
                Image prompt
              </label>
              <input
                id="studio-prompt-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe an architectural scene, portrait, or abstract light study..."
                className="w-full rounded-xl border border-slate-200 bg-white/85 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-white/12 dark:bg-zinc-950/75 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="studio-style-select" className="sr-only">
                Visual style
              </label>
              <select
                id="studio-style-select"
                value={style}
                onChange={(e) => setStyle(e.target.value as SynthStyle)}
                className="rounded-xl border border-slate-200 bg-white/85 px-3 py-3 text-xs font-medium text-slate-800 focus:border-amber-500 focus:outline-none dark:border-white/12 dark:bg-zinc-950/75 dark:text-zinc-100"
              >
                {STYLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div
                role="group"
                aria-label="Aspect ratio"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/75 p-1 dark:border-white/12 dark:bg-zinc-950/75"
              >
                {ASPECT_OPTIONS.map((ratio) => (
                  <button
                    key={ratio.value}
                    type="button"
                    onClick={() => setAspectRatio(ratio.value)}
                    className={`rounded-lg px-2.5 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      aspectRatio === ratio.value
                        ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-zinc-950"
                        : "text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
                    }`}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:bg-slate-800 disabled:opacity-60 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>{engine === "cloud" ? "Generate Image" : "Synthesize Canvas"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Prompt Fillers & Instant Studio Samples */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Try prompt:
              </span>
              {PROMPT_SUGGESTIONS.slice(0, 3).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setPrompt(suggestion)}
                  className="rounded-lg border border-slate-200/80 bg-white/60 px-2.5 py-1 text-xs text-slate-600 transition-colors hover:border-amber-500/40 hover:text-slate-950 dark:border-white/10 dark:bg-zinc-800/50 dark:text-zinc-300 dark:hover:text-white cursor-pointer"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => {
                  setEngine("synth");
                  generateWithProceduralSynth(prompt.trim() || "obsidian prism light");
                }}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Generate with Instant Synth
              </button>
            </div>
          )}
        </form>

        {/* Main 2-Column Studio Workspace: Canvas Stage (Left) + Real-Time Inspector (Right) */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          {/* Left Canvas Stage (7 cols) */}
          <div className="space-y-3 lg:col-span-7">
            {/* Viewport Gesture Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/75 bg-slate-100/70 px-3 py-2 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/60">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCompareMode((v) => !v)}
                  aria-pressed={compareMode}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    compareMode
                      ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-zinc-950"
                      : "text-slate-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <SplitSquareHorizontal className="h-3.5 w-3.5" />
                  <span>Before / After</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTilt3dEnabled((v) => !v);
                    setStageTilt({ rx: 0, ry: 0 });
                  }}
                  aria-pressed={tilt3dEnabled}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tilt3dEnabled
                      ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-zinc-950"
                      : "text-slate-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <Move3d className="h-3.5 w-3.5" />
                  <span>3D Tilt</span>
                </button>

                <button
                  type="button"
                  aria-label="Rotate 90 degrees"
                  onClick={() =>
                    updateSetting("rotate", ((settings.rotate + 90) % 360) as 0 | 90 | 180 | 270)
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Flip horizontal"
                  onClick={() => updateSetting("flipH", !settings.flipH)}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    settings.flipH
                      ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                      : "text-slate-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <FlipHorizontal className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Flip vertical"
                  onClick={() => updateSetting("flipV", !settings.flipV)}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    settings.flipV
                      ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                      : "text-slate-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <FlipVertical className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Number(Math.max(0.5, z - 0.25).toFixed(2)))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="rounded-lg px-2 py-1 font-mono text-xs tabular-nums text-slate-700 transition-colors hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Number(Math.min(3.5, z + 0.25).toFixed(2)))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Canvas Viewport */}
            <div
              ref={stageContainerRef}
              data-testid="studio-canvas-stage"
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={handleStagePointerUp}
              onPointerLeave={() => {
                draggingPanRef.current.active = false;
                if (tilt3dEnabled) setStageTilt({ rx: 0, ry: 0 });
              }}
              onDoubleClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              onWheel={handleStageWheel}
              className="relative flex aspect-[4/3] w-full touch-none select-none items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950/95 shadow-inner dark:border-white/10"
              style={{
                cursor: draggingPanRef.current.active ? "grabbing" : "grab",
                transform: tilt3dEnabled
                  ? `perspective(1200px) rotateX(${stageTilt.rx}deg) rotateY(${stageTilt.ry}deg)`
                  : undefined,
                transition: tilt3dEnabled ? "transform 160ms ease-out" : undefined,
              }}
            >
              {/* Transform Wrapper for Pan & Pinch/Wheel Zoom */}
              <div
                className="relative flex h-full w-full items-center justify-center transition-transform duration-75 ease-out"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
              >
                {/* Original ungraded canvas (visible beneath in Before/After compare mode) */}
                <canvas
                  ref={originalCanvasRef}
                  data-testid="original-canvas"
                  className={`max-h-full max-w-full object-contain ${
                    compareMode ? "block" : "hidden"
                  }`}
                />

                {/* Live graded canvas */}
                <canvas
                  ref={editedCanvasRef}
                  data-testid="edited-canvas"
                  className={`max-h-full max-w-full object-contain ${
                    compareMode ? "absolute inset-0 m-auto" : "block"
                  }`}
                  style={
                    compareMode
                      ? { clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }
                      : undefined
                  }
                />
              </div>

              {/* Draggable Split-Comparison Curtain Handle */}
              {compareMode && (
                <>
                  <span className="pointer-events-none absolute top-3 left-3 z-20 rounded-md bg-black/70 px-2.5 py-1 font-mono text-[11px] text-amber-300 backdrop-blur-sm">
                    Edited
                  </span>
                  <span className="pointer-events-none absolute top-3 right-3 z-20 rounded-md bg-black/70 px-2.5 py-1 font-mono text-[11px] text-zinc-200 backdrop-blur-sm">
                    Original
                  </span>
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Before and after split comparison position"
                    aria-valuemin={2}
                    aria-valuemax={98}
                    aria-valuenow={splitPercent}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft") setSplitPercent((p) => Math.max(2, p - 4));
                      if (e.key === "ArrowRight") setSplitPercent((p) => Math.min(98, p + 4));
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      draggingSplitRef.current = true;
                    }}
                    className="absolute top-0 bottom-0 z-20 w-0.5 cursor-ew-resize bg-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.7)]"
                    style={{ left: `${splitPercent}%` }}
                  >
                    <div className="absolute top-1/2 -left-4 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-zinc-950/90 text-amber-400 shadow-lg backdrop-blur-md">
                      <SplitSquareHorizontal className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </>
              )}

              {isGenerating && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-zinc-950/75 backdrop-blur-md">
                  <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
                  <p className="text-xs font-medium text-zinc-200">
                    Rendering prompt via free image service...
                  </p>
                </div>
              )}
            </div>

            {/* Canvas Metadata & Instant Sample Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-zinc-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-800 dark:text-zinc-200">{sourceLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {imageDims.width} × {imageDims.height}
                </span>
                <span aria-hidden="true">·</span>
                <span>Drag to pan · Double-click to reset</span>
              </div>

              <div className="flex items-center gap-1.5">
                {STUDIO_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setImageSrc(sample.src);
                      setSourceLabel(sample.title);
                      setErrorMessage(null);
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    title={`Load ${sample.title}`}
                    className={`h-9 w-12 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                      imageSrc === sample.src
                        ? "border-amber-500 ring-2 ring-amber-500/30"
                        : "border-slate-300/70 opacity-75 hover:opacity-100 dark:border-white/15"
                    }`}
                  >
                    <img
                      src={sample.src}
                      alt={sample.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Real-Time Filter & Effect Inspector (5 cols) */}
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white/75 p-4 backdrop-blur-xl sm:p-5 lg:col-span-5 dark:border-white/12 dark:bg-zinc-950/65">
            {/* Live Histogram + Reset + Export Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-3.5 dark:border-white/10">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  Real-Time Inspector
                </div>
                <div className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-zinc-400">
                  {activeEffectsCount} active adjustments · 0 API calls
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetAll}
                disabled={!hasActiveAdjustments(settings)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-white/12 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reset All</span>
              </button>
            </div>

            {/* Live RGB/Luma Histogram SVG */}
            {histogramSvgPaths && (
              <div className="mt-3 rounded-xl border border-slate-200/70 bg-slate-950/90 p-2.5 dark:border-white/10">
                <svg
                  viewBox="0 0 240 44"
                  className="h-11 w-full overflow-visible"
                  aria-label="Live color histogram"
                >
                  <path d={histogramSvgPaths.red} fill="rgba(239, 68, 68, 0.28)" />
                  <path d={histogramSvgPaths.green} fill="rgba(34, 197, 94, 0.25)" />
                  <path d={histogramSvgPaths.blue} fill="rgba(59, 130, 246, 0.28)" />
                  <path
                    d={histogramSvgPaths.luma}
                    fill="rgba(255, 255, 255, 0.22)"
                    stroke="rgba(255, 255, 255, 0.55)"
                    strokeWidth="1"
                  />
                </svg>
              </div>
            )}

            {/* Inspector Category Tabs */}
            <div
              role="tablist"
              aria-label="Editing categories"
              className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100/90 p-1 dark:bg-zinc-900"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "presets"}
                onClick={() => setInspectorTab("presets")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  inspectorTab === "presets"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-amber-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Presets</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "adjust"}
                onClick={() => setInspectorTab("adjust")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  inspectorTab === "adjust"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-amber-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Color</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === "effects"}
                onClick={() => setInspectorTab("effects")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  inspectorTab === "effects"
                    ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-800 dark:text-amber-400"
                    : "text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Custom FX</span>
              </button>
            </div>

            {/* Tab Content Area */}
            <div className="mt-4 max-h-[380px] overflow-y-auto pr-1">
              {inspectorTab === "presets" && (
                <div className="grid grid-cols-2 gap-2.5">
                  {FILTER_PRESETS.map((preset) => {
                    const selected = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset.id)}
                        className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-150 cursor-pointer ${
                          selected
                            ? "border-amber-500 bg-amber-500/10 dark:border-amber-400 dark:bg-amber-500/15"
                            : "border-slate-200/80 bg-white/60 hover:border-slate-300 dark:border-white/10 dark:bg-zinc-900/60 dark:hover:border-white/25"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-8 w-8 shrink-0 rounded-lg border border-black/10 dark:border-white/15"
                          style={{
                            background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                          }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                            {preset.name}
                          </span>
                          <span className="block truncate text-[11px] text-slate-500 dark:text-zinc-400">
                            {preset.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {inspectorTab === "adjust" && (
                <div className="space-y-3.5">
                  <SliderControl
                    id="ctrl-exposure"
                    label="Exposure"
                    value={settings.exposure}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("exposure", v)}
                    onReset={() => updateSetting("exposure", 0)}
                  />
                  <SliderControl
                    id="ctrl-contrast"
                    label="Contrast"
                    value={settings.contrast}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("contrast", v)}
                    onReset={() => updateSetting("contrast", 0)}
                  />
                  <SliderControl
                    id="ctrl-highlights"
                    label="Highlights"
                    value={settings.highlights}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("highlights", v)}
                    onReset={() => updateSetting("highlights", 0)}
                  />
                  <SliderControl
                    id="ctrl-shadows"
                    label="Shadows"
                    value={settings.shadows}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("shadows", v)}
                    onReset={() => updateSetting("shadows", 0)}
                  />
                  <SliderControl
                    id="ctrl-saturation"
                    label="Saturation"
                    value={settings.saturation}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("saturation", v)}
                    onReset={() => updateSetting("saturation", 0)}
                  />
                  <SliderControl
                    id="ctrl-temperature"
                    label="Warmth / Temperature"
                    value={settings.temperature}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("temperature", v)}
                    onReset={() => updateSetting("temperature", 0)}
                  />
                  <SliderControl
                    id="ctrl-tint"
                    label="Green / Magenta Tint"
                    value={settings.tint}
                    min={-100}
                    max={100}
                    onChange={(v) => updateSetting("tint", v)}
                    onReset={() => updateSetting("tint", 0)}
                  />
                  <SliderControl
                    id="ctrl-hue"
                    label="Hue Shift"
                    value={settings.hue}
                    min={-180}
                    max={180}
                    unit="°"
                    onChange={(v) => updateSetting("hue", v)}
                    onReset={() => updateSetting("hue", 0)}
                  />
                  <SliderControl
                    id="ctrl-fade"
                    label="Matte Fade"
                    value={settings.fade}
                    min={0}
                    max={100}
                    onChange={(v) => updateSetting("fade", v)}
                    onReset={() => updateSetting("fade", 0)}
                  />
                </div>
              )}

              {inspectorTab === "effects" && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Duotone Split Grade
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DUOTONE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateSetting("duotone", opt.value)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            settings.duotone === opt.value
                              ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-zinc-950"
                              : "border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {settings.duotone !== "none" && (
                    <SliderControl
                      id="ctrl-duotone-intensity"
                      label="Duotone Mix"
                      value={settings.duotoneIntensity}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(v) => updateSetting("duotoneIntensity", v)}
                      onReset={() => updateSetting("duotoneIntensity", 70)}
                    />
                  )}

                  <SliderControl
                    id="ctrl-ca"
                    label="Chromatic Aberration"
                    value={settings.chromaticAberration}
                    min={0}
                    max={100}
                    onChange={(v) => updateSetting("chromaticAberration", v)}
                    onReset={() => updateSetting("chromaticAberration", 0)}
                  />
                  <SliderControl
                    id="ctrl-grain"
                    label="Film Grain"
                    value={settings.grain}
                    min={0}
                    max={100}
                    onChange={(v) => updateSetting("grain", v)}
                    onReset={() => updateSetting("grain", 0)}
                  />
                  <SliderControl
                    id="ctrl-vignette"
                    label="Radial Vignette"
                    value={settings.vignette}
                    min={0}
                    max={100}
                    onChange={(v) => updateSetting("vignette", v)}
                    onReset={() => updateSetting("vignette", 0)}
                  />
                  <SliderControl
                    id="ctrl-sharpen"
                    label="Edge Sharpen"
                    value={settings.sharpen}
                    min={0}
                    max={100}
                    onChange={(v) => updateSetting("sharpen", v)}
                    onReset={() => updateSetting("sharpen", 0)}
                  />
                  <SliderControl
                    id="ctrl-blur"
                    label="Optical Blur"
                    value={settings.blur}
                    min={0}
                    max={20}
                    unit="px"
                    onChange={(v) => updateSetting("blur", v)}
                    onReset={() => updateSetting("blur", 0)}
                  />
                  <SliderControl
                    id="ctrl-pixelate"
                    label="Mosaic Pixelate"
                    value={settings.pixelate}
                    min={0}
                    max={100}
                    onChange={(v) => updateSetting("pixelate", v)}
                    onReset={() => updateSetting("pixelate", 0)}
                  />
                </div>
              )}
            </div>

            {/* Export Actions Footer */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-200/70 pt-4 dark:border-white/10">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleExport("png")}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleExport("jpeg")}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white disabled:opacity-50 dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download JPEG</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
