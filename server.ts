import dotenv from "dotenv";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ASPECT_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "1:1": { width: 1024, height: 1024 },
  "16:9": { width: 1280, height: 720 },
  "4:3": { width: 1152, height: 864 },
  "3:4": { width: 864, height: 1152 },
};

const STYLE_MODIFIERS: Record<string, string> = {
  photorealistic: "ultra-detailed editorial photography, natural directional lighting, 35mm lens",
  editorial: "minimalist architectural magazine photography, balanced composition, clean tones",
  cinematic: "anamorphic cinema still, atmospheric depth, dramatic rim lighting, rich contrast",
  minimalist: "clean sculptural minimalism, diffused studio light, refined negative space",
  cybernetic: "sleek dark obsidian and amber optical refraction, precision geometric reflections",
  abstract: "tactile fluid light sculpture, translucent glass textures, soft depth of field",
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/generate-image", async (req, res) => {
    const rawPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    const aspectRatio = typeof req.body?.aspectRatio === "string" ? req.body.aspectRatio : "4:3";
    const style = typeof req.body?.style === "string" ? req.body.style : "photorealistic";
    const rawSeed = Number(req.body?.seed);
    const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? Math.floor(rawSeed) : Math.floor(Math.random() * 999999) + 1;

    if (!rawPrompt) {
      res.status(400).json({ error: "Please enter a prompt describing the image you want to create.", code: "INVALID_PROMPT" });
      return;
    }

    if (rawPrompt.length > 500) {
      res.status(400).json({ error: "Prompt must be 500 characters or fewer.", code: "PROMPT_TOO_LONG" });
      return;
    }

    const dims = ASPECT_DIMENSIONS[aspectRatio] ?? ASPECT_DIMENSIONS["4:3"];
    const styleSuffix = STYLE_MODIFIERS[style] ?? STYLE_MODIFIERS.photorealistic;
    const fullPrompt = `${rawPrompt}, ${styleSuffix}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000);

    try {
      // Optional own Hugging Face free-tier key via environment Secrets
      if (process.env.HUGGINGFACE_API_KEY) {
        const hfResponse = await fetch(
          "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              inputs: fullPrompt,
              parameters: {
                width: dims.width,
                height: dims.height,
                seed,
              },
            }),
            signal: controller.signal,
          }
        );

        if (hfResponse.ok) {
          const arrayBuffer = await hfResponse.arrayBuffer();
          const contentType = hfResponse.headers.get("content-type") || "image/jpeg";
          const base64 = Buffer.from(arrayBuffer).toString("base64");
          clearTimeout(timeoutId);
          res.json({
            imageUrl: `data:${contentType};base64,${base64}`,
            provider: "huggingface",
            width: dims.width,
            height: dims.height,
            seed,
          });
          return;
        }
      }

      // Free keyless public endpoint (supports optional POLLINATIONS_API_KEY env var)
      const encodedPrompt = encodeURIComponent(fullPrompt);
      const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${dims.width}&height=${dims.height}&seed=${seed}&nologo=true&model=flux`;
      const headers: Record<string, string> = {};
      if (process.env.POLLINATIONS_API_KEY) {
        headers.Authorization = `Bearer ${process.env.POLLINATIONS_API_KEY}`;
      }

      const upstream = await fetch(pollinationsUrl, {
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!upstream.ok) {
        res.status(502).json({
          error: `Free image service returned status ${upstream.status}. You can switch to Instant Synth or upload a local photo to keep editing offline.`,
          code: "UPSTREAM_ERROR",
        });
        return;
      }

      const contentType = upstream.headers.get("content-type") || "image/jpeg";
      if (!contentType.startsWith("image/")) {
        res.status(502).json({
          error: "Free image service did not return an image payload. Try Instant Synth or a curated studio preset.",
          code: "INVALID_UPSTREAM_PAYLOAD",
        });
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");

      res.json({
        imageUrl: `data:${contentType};base64,${base64}`,
        provider: "pollinations",
        width: dims.width,
        height: dims.height,
        seed,
      });
    } catch (error) {
      clearTimeout(timeoutId);
      const isAbort = error instanceof Error && error.name === "AbortError";
      res.status(isAbort ? 504 : 502).json({
        error: isAbort
          ? "Image generation timed out. Switch to Instant Synth for immediate local generation or pick a studio sample."
          : "Free cloud image service is unreachable right now. Use Instant Synth or upload your own photo to edit offline.",
        code: isAbort ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNREACHABLE",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
