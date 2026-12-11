export interface StudioSample {
  id: string;
  title: string;
  category: string;
  aspect: string;
  src: string;
  prompt: string;
  recommendedPreset: string;
}

export const STUDIO_SAMPLES: StudioSample[] = [
  {
    id: "prism-sculpture",
    title: "Obsidian Light Prisms",
    category: "Architectural Still Life",
    aspect: "16:9",
    src: "/src/assets/images/hero_prism_sculpture_1796952862189.jpg",
    prompt: "Smoked obsidian glass prisms refracting amber and cobalt light beams on dark slate",
    recommendedPreset: "amber-cobalt",
  },
  {
    id: "kyoto-rain",
    title: "Kyoto Rain Reflections",
    category: "Street Photography",
    aspect: "4:3",
    src: "/src/assets/images/studio_tokyo_rain_1796952862466.jpg",
    prompt: "Rain-slicked Kyoto alleyway at twilight with warm paper lantern reflections on stone",
    recommendedPreset: "kodachrome",
  },
  {
    id: "nordic-pavilion",
    title: "Nordic Ridge Pavilion",
    category: "Minimalist Architecture",
    aspect: "4:3",
    src: "/src/assets/images/studio_alpine_minimal_1796952863488.jpg",
    prompt: "Minimalist brutalist concrete pavilion overlooking misty Nordic alpine peaks at dawn",
    recommendedPreset: "cinestill",
  },
  {
    id: "botanical-macro",
    title: "Dewdrop Monstera Study",
    category: "Botanical Macro",
    aspect: "1:1",
    src: "/src/assets/images/studio_botanical_macro_1796952862665.jpg",
    prompt: "Deep emerald botanical leaves with water droplets lit by warm golden rim light",
    recommendedPreset: "emerald-gold",
  },
];

export const PROMPT_SUGGESTIONS: string[] = [
  "Sunlit brutalist glass atrium with long geometric shadows",
  "Misty coastal basalt cliffs under silver twilight sky",
  "Minimalist ceramic vessel on warm travertine stone",
  "Rain-washed neon reflections across dark wet asphalt",
];
