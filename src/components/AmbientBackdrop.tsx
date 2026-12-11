import { motion, useScroll, useTransform } from "motion/react";

export function AmbientBackdrop() {
  const { scrollYProgress } = useScroll();
  const yShiftA = useTransform(scrollYProgress, [0, 1], ["0vh", "-14vh"]);
  const yShiftB = useTransform(scrollYProgress, [0, 1], ["0vh", "12vh"]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-50 transition-colors duration-300 dark:bg-zinc-950"
    >
      {/* Subtle architectural radial gradient base */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.08),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.11),transparent_55%)]" />

      {/* Scroll-linked & drifting ambient glass orbs (compositor-only transform/opacity) */}
      <motion.div
        style={{ y: yShiftA }}
        className="absolute -top-32 -left-24 h-[34rem] w-[34rem] rounded-full bg-amber-300/20 blur-[110px] animate-ambient-a dark:bg-amber-500/12"
      />
      <motion.div
        style={{ y: yShiftB }}
        className="absolute top-[32%] -right-32 h-[38rem] w-[38rem] rounded-full bg-sky-300/20 blur-[120px] animate-ambient-b dark:bg-blue-600/12"
      />
      <div className="absolute -bottom-40 left-[22%] h-[30rem] w-[30rem] rounded-full bg-slate-300/25 blur-[100px] animate-ambient-c dark:bg-amber-700/10" />

      {/* Fine precision dot-grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(100, 116, 139, 0.28) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
    </div>
  );
}
