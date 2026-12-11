import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { STUDIO_SAMPLES, type StudioSample } from "../data/studioSamples";

interface ShowcaseGalleryProps {
  onSelectSample: (sample: StudioSample) => void;
}

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Describe or drop a frame",
    detail:
      "Type a prompt to generate via the free backend proxy, click Instant Synth for offline procedural compositions, or upload any local photo.",
  },
  {
    step: "02",
    title: "Grade live without API calls",
    detail:
      "Apply film presets, split-tone duotones, chromatic dispersion, and exposure curves directly on your browser's Canvas pixel buffer.",
  },
  {
    step: "03",
    title: "Compare and export full resolution",
    detail:
      "Scrub the before-and-after curtain, inspect details with fluid zoom and 3D tilt, then download a crisp PNG or JPEG.",
  },
];

export function ShowcaseGallery({ onSelectSample }: ShowcaseGalleryProps) {
  return (
    <>
      <section
        id="gallery"
        className="mx-auto max-w-[1280px] px-6 py-14 lg:py-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-slate-950 dark:text-zinc-50">
              Studio Presets &amp; Sample Negatives
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
              Select any photograph below to load it straight into the studio with its paired color grade.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STUDIO_SAMPLES.map((sample, idx) => (
            <motion.div
              key={sample.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/65 backdrop-blur-xl transition-transform duration-200 hover:-translate-y-1 dark:border-white/10 dark:bg-zinc-900/60"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-900">
                <img
                  src={sample.src}
                  alt={sample.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-zinc-200">
                  <span>{sample.category}</span>
                  <span className="font-mono tabular-nums">{sample.aspect}</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-950 dark:text-zinc-50">
                    {sample.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                    {sample.prompt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSample(sample)}
                  className="mt-4 inline-flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-900 hover:text-white dark:border-white/12 dark:bg-zinc-800/75 dark:text-zinc-100 dark:hover:bg-amber-500 dark:hover:text-zinc-950 cursor-pointer"
                >
                  <span>Open in Studio</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section
        id="workflow"
        className="mx-auto max-w-[1280px] px-6 py-14 lg:py-20"
      >
        <div className="rounded-3xl border border-slate-200/80 bg-white/60 p-7 backdrop-blur-xl sm:p-10 dark:border-white/10 dark:bg-zinc-900/55">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-zinc-50">
            Three steps from prompt to finished frame
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="border-t border-slate-200/80 pt-5 dark:border-white/10"
              >
                <div className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                  {item.step}.
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-950 dark:text-zinc-50">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/70 py-10 dark:border-white/10">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-zinc-400">
          <span className="font-display text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Lumière Atelier
          </span>
          <div className="flex items-center gap-6">
            <a href="#studio" className="hover:text-slate-900 dark:hover:text-white">
              Studio
            </a>
            <a href="#capabilities" className="hover:text-slate-900 dark:hover:text-white">
              Capabilities
            </a>
            <a href="#gallery" className="hover:text-slate-900 dark:hover:text-white">
              Gallery
            </a>
          </div>
          <span>Client-side image grading · No account required</span>
        </div>
      </footer>
    </>
  );
}
