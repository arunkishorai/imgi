import { MotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { AmbientBackdrop } from "./components/AmbientBackdrop";
import { CapabilitiesSection } from "./components/CapabilitiesSection";
import { HeroSection } from "./components/HeroSection";
import { ImageStudio } from "./components/ImageStudio";
import { ShowcaseGallery } from "./components/ShowcaseGallery";
import { TopBar } from "./components/TopBar";
import { STUDIO_SAMPLES, type StudioSample } from "./data/studioSamples";

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof document !== "undefined") {
      return document.documentElement.classList.contains("dark") ? "dark" : "light";
    }
    return "dark";
  });

  const [sampleRequest, setSampleRequest] = useState<{
    src: string;
    title: string;
    presetId?: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("lumiere-theme", theme);
    } catch {
      // Ignore storage failures in private contexts
    }
  }, [theme]);

  const scrollToStudio = () => {
    const el = document.getElementById("studio");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleLoadHeroSample = (presetId: string) => {
    const hero = STUDIO_SAMPLES[0];
    setSampleRequest({
      src: hero.src,
      title: hero.title,
      presetId,
      nonce: Date.now(),
    });
    scrollToStudio();
  };

  const handleSelectGallerySample = (sample: StudioSample) => {
    setSampleRequest({
      src: sample.src,
      title: sample.title,
      presetId: sample.recommendedPreset,
      nonce: Date.now(),
    });
    scrollToStudio();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen text-slate-900 transition-colors duration-300 dark:text-zinc-100">
        <AmbientBackdrop />
        <TopBar onJumpToStudio={scrollToStudio} />
        <main>
          <HeroSection
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            onStartStudio={scrollToStudio}
            onLoadHeroSample={handleLoadHeroSample}
          />
          <ImageStudio externalSampleRequest={sampleRequest} />
          <CapabilitiesSection />
          <ShowcaseGallery onSelectSample={handleSelectGallerySample} />
        </main>
      </div>
    </MotionConfig>
  );
}
