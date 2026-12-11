import { motion } from "motion/react";

const CAPABILITIES = [
  {
    index: "01",
    title: "Zero-Login Prompt & Local Synth Creation",
    description:
      "Start creating immediately with zero signup forms. Generate scenes through our free API proxy or switch to Instant Synth to synthesize deterministic layered artwork offline in milliseconds.",
    meta: "Free API Proxy · Offline Synth · Local Upload",
    span: "lg:col-span-2",
  },
  {
    index: "02",
    title: "60fps Client-Side Grading",
    description:
      "Every slider—exposure, highlights, chromatic shift, duotone, film grain—executes directly on local Canvas pixel buffers without touching a server.",
    meta: "0 Network Requests · Live Histogram",
    span: "lg:col-span-1",
  },
  {
    index: "03",
    title: "Fluid Gestures & 3D Inspection",
    description:
      "Drag to pan, pinch or scroll to zoom into fine grain, tilt the glass stage in 3D perspective, and scrub the split divider between raw and graded frames.",
    meta: "Multi-Touch · Pointer Tilt · Split Curtain",
    span: "lg:col-span-1",
  },
  {
    index: "04",
    title: "Full-Resolution Lossless Export",
    description:
      "Interactive edits preview cleanly on a fast working buffer, then render pixel-for-pixel at your image's native dimensions when saving PNG or JPEG.",
    meta: "Native Resolution · Instant Download",
    span: "lg:col-span-2",
  },
];

export function CapabilitiesSection() {
  return (
    <section
      id="capabilities"
      className="mx-auto max-w-[1280px] px-6 py-16 lg:py-22"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-2xl"
      >
        <h2
          className="font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-zinc-50"
          style={{ textWrap: "balance" }}
        >
          Built for instant iteration after the image appears.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-zinc-400">
          Most generators stop at the download button. Lumière keeps your image in an interactive
          glassmorphic darkroom so color and texture take seconds, not re-prompts.
        </p>
      </motion.div>

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {CAPABILITIES.map((cap, idx) => (
          <motion.article
            key={cap.index}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
            className={`${cap.span} flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/65 p-6 backdrop-blur-xl transition-transform duration-200 hover:-translate-y-0.5 dark:border-white/10 dark:bg-zinc-900/60`}
          >
            <div>
              <div className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                {cap.index}.
              </div>
              <h3 className="mt-2 font-display text-xl font-semibold tracking-tight text-slate-950 dark:text-zinc-50">
                {cap.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                {cap.description}
              </p>
            </div>
            <div className="mt-6 border-t border-slate-200/70 pt-3.5 text-xs text-slate-500 dark:border-white/10 dark:text-zinc-400">
              {cap.meta}
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
