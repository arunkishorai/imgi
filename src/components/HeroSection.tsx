import { ArrowRight, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useState, type PointerEvent } from "react";
import { STUDIO_SAMPLES } from "../data/studioSamples";

interface HeroSectionProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onStartStudio: () => void;
  onLoadHeroSample: (presetId: string) => void;
}

const HERO_PREVIEW_FILTERS: { id: string; label: string; cssFilter: string }[] = [
  { id: "original", label: "Original", cssFilter: "none" },
  { id: "noir", label: "Silver Noir", cssFilter: "grayscale(1) contrast(1.35) brightness(0.96)" },
  { id: "kodachrome", label: "Amber Film", cssFilter: "sepia(0.28) saturate(1.35) contrast(1.15)" },
  { id: "cinestill", label: "Tungsten", cssFilter: "hue-rotate(-14deg) saturate(1.2) contrast(1.18)" },
];

export function HeroSection({
  theme,
  onToggleTheme,
  onStartStudio,
  onLoadHeroSample,
}: HeroSectionProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50 });
  const [activeLook, setActiveLook] = useState(HERO_PREVIEW_FILTERS[0]);
  const heroSample = STUDIO_SAMPLES[0];

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 14;
    const rx = -(py - 0.5) * 12;
    setTilt({ rx, ry, glareX: px * 100, glareY: py * 100 });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50 });
  };

  return (
    <section className="relative mx-auto max-w-[1280px] px-6 pt-12 pb-16 lg:pt-18 lg:pb-24">
      {/* Compact Workspace Utility Row above hero split (Theme Switcher + Metadata) */}
      <div className="mb-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
          <span className="whitespace-nowrap">Zero Login Required</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">Live Canvas Engine</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline whitespace-nowrap">60fps Local Grading</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white/75 px-3 py-1.5 text-xs font-medium text-slate-700 backdrop-blur-md transition-colors duration-150 hover:bg-white hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/12 dark:bg-zinc-900/75 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-slate-700" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </div>

      <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-center lg:col-span-5"
        >
          <h1
            className="font-display font-semibold tracking-tight text-slate-950 dark:text-zinc-50"
            style={{
              fontSize: "clamp(2.25rem, 4vw, 3.75rem)",
              lineHeight: 1.06,
              textWrap: "balance",
            }}
          >
            Generate imagery. Sculpt light in real time.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-zinc-300">
            Create images directly from a text prompt with no account or signup wall, then grade
            exposure, color, chromatic dispersion, and film texture instantaneously in your browser
            without making another API call.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartStudio}
              className="inline-flex items-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 active:scale-[0.98] dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Create &amp; Edit Now</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onLoadHeroSample(activeLook.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300/80 bg-white/65 px-5 py-3 text-sm font-medium text-slate-800 backdrop-blur-md transition-colors duration-150 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-zinc-900/65 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Edit Sample in Studio</span>
            </button>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-200/80 pt-6 dark:border-white/10">
            <div>
              <div className="font-mono text-lg font-semibold tabular-nums text-slate-950 dark:text-white">
                0 ms
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                API lag while editing
              </div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold tabular-nums text-slate-950 dark:text-white">
                16+
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                Live optical controls
              </div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold tabular-nums text-slate-950 dark:text-white">
                100%
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                Browser-side export
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right 3D Interactive Glassmorphic Viewport */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:col-span-7"
        >
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
            className="group relative flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/60 p-4 shadow-xl backdrop-blur-2xl transition-transform duration-200 ease-out dark:border-white/12 dark:bg-zinc-900/60"
            style={{
              transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transformStyle: "preserve-3d",
            }}
          >
            {/* Dynamic glass specular reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.22), transparent 55%)`,
              }}
            />

            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-zinc-900">
              <img
                src={heroSample.src}
                alt={heroSample.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-all duration-300"
                style={{ filter: activeLook.cssFilter }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-zinc-300">
                    {heroSample.category} · Interactive 3D Preview
                  </div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-white">
                    {heroSample.title}
                  </div>
                </div>
                <div className="font-mono text-xs tabular-nums text-amber-300">
                  Preset: {activeLook.label}
                </div>
              </div>
            </div>

            {/* Interactive 1-click Live Look Switcher bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100/80 p-1 dark:bg-zinc-800/80">
                {HERO_PREVIEW_FILTERS.map((preset) => {
                  const active = activeLook.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setActiveLook(preset)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-white text-slate-950 shadow-sm dark:bg-zinc-950 dark:text-amber-400"
                          : "text-slate-600 hover:text-slate-950 dark:text-zinc-300 dark:hover:text-white"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-slate-500 dark:text-zinc-400">
                Move pointer across card for 3D tilt
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
