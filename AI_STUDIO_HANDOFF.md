# AI Studio Handoff — Hybrid 2.5D Three.js Video Replication System

This repository contains the complete, reproducible Three.js (`three@0.186.1`) 2.5D video generation pipeline built to replicate the viral **2D ink-outlined stickman + painted-textured 3D environment** YouTube Shorts format.

---

## 1. Project Architecture (`Style 1`)

| File | Purpose |
|---|---|
| `index.html` | 9:16 vertical stage (`aspect-ratio: 9/16`), bold black-stroked pop-in caption overlay (`top: 74%`), vignette, interactive scrubber & `?clean=1&paused=1` headless export flags |
| `src/storyData.js` | 20-shot Hindi narrative of **Lord Rishabhanatha (Adinatha)** (`257.04s` calibrated to natural unhurried narration), eased camera start/end coordinates, impact shakes, and synced 1–3 word captions |
| `src/paintedTextures.js` | Deterministic seeded `CanvasTexture` generator (`sandstone`, `marble`, `wood`, `foliage`, `soilStrata`, `checkered`, `brush`), diegetic 3D sign/tablet textures, and soft additive god-ray texture |
| `src/stickmanRig.js` | 2D ink-outlined stickmen inside 3D space with swappable expressions (`serene`, `shocked`, `determined`, `joy`, `meditate`), articulated arms, sitting/standing poses, exact `footOffset` grounding, and real 3D cast shadows via `customDepthMaterial` |
| `src/lightingRig.js` | 3-layer lighting rig (`HemisphereLight` + `2048x2048 PCFSoftShadowMap` `DirectionalLight` + rim `DirectionalLight`), additive volumetric god-rays, and `EffectComposer` (`RenderPass` -> `UnrealBloomPass` threshold `1.05` -> `OutputPass`) |
| `src/scenesBuilder.js` | Six painted-textured 3D sets: Ayodhya palace/14 dreams/open cradle, Kalpa-vriksha & 2×3 Livelihoods tablets/Brahmi-Sundari/workshop, Royal Court & Nilanjana dance, 400-day tapas/Akshaya Tritiya sugarcane offering/Kevala Jnana, Samavasarana/Ahimsa/Aparigraha/Anekantavada elephant/Bahubali, and Mount Ashtapada *Nirvana* Sun-mandala + *Siddhashila* |
| `src/main.js` | Deterministic timeline engine exposing `window.renderAtTime(t)` for frame-accurate capture |
| `build_hindi_audio.py` | Synthesizes calm Hindi narration (`edge-tts` `hi-IN-MadhurNeural`, `rate=-6%`, `pitch=-4Hz`), auto-calibrates `src/storyData.js` shot timings with zero `atempo` speedup, and mixes subtle tanpura pad + transition SFX into `audio_mix_hindi.wav` |
| `render_video.py` | Multi-worker Playwright hardware-GPU frame renderer (`1080x1920 @ 30fps`) + `ffmpeg` H.264/AAC encoder outputting `rishabhanatha_short_hindi.mp4` |

---

## 2. Local Commands

```bash
npm install
npm run dev                  # Interactive browser preview at http://127.0.0.1:5173
python build_hindi_audio.py  # Synthesize calm Hindi audio + calibrate shot timings
python render_video.py       # Export 1080x1920 @ 30fps MP4 locally
```

*(Large binary media outputs `*.mp4` and `*.wav` are excluded from git via `.gitignore`.)*

---

## 3. Master Prompt Used to Study & Replicate the 1-of-1 Style (For AI Studio / Gemini)

Use this prompt alongside any new story idea when continuing work in AI Studio (e.g., with Gemini Neon):

> Build a deterministic, timeline-driven Three.js (`three@0.186`) WebGL application rendering a `9:16` vertical short video (`1080x1920`, `30 fps`) in a **1-of-1 hybrid 2.5D style**: 2D ink-outlined cartoon stickman characters performing inside richly lit, painted-textured 3D environments.
>
> **1. Story & Pacing:** Structure into 5 narrative beats (Hook mid-action -> Rule/Motive -> Action/Escalation -> Cutaway/Mechanism -> Twist/Payoff). Never squeeze narration speed (`atempo`); calibrate shot lengths directly to natural voiceover durations with ~0.8s breathing pauses.
>
> **2. 2D Stickmen in 3D Space:** Build characters as layered camera-facing planes (`alphaTest: 0.45`, `customDepthMaterial` so they cast real 3D shadows onto floors). Bold `#111216` ink strokes, `#eef1f6` circular head with subtle inner radial rim shading, pill-shaped colored torso with costume details, articulated arm pivots, swappable expressions, and exact `footOffset` alignment (`y = 0` at exact pixel bottom of feet/seated legs so characters never sink into floors or pedestals).
>
> **3. Painted 3D Environments & Strict 9:16 Safe-Zone Framing:** Low-to-mid poly beveled geometry with procedural gouache/brush-stroke `CanvasTexture` (`SRGBColorSpace`), `MeshStandardMaterial` (`roughness: 0.65-0.88`). Keep all multi-character groups and diegetic 3D signs inside the narrow `9:16` horizontal frustum (`halfWidth ≈ distance * 0.2159` at `FOV 42°`) using vertical `2x3` grids instead of wide horizontal rows.
>
> **4. Lighting & Post-Processing:** `ACESFilmicToneMapping` (`1.08`), `PCFSoftShadowMap` (`2048x2048`), colored `HemisphereLight` + angled key `DirectionalLight` + rear rim `DirectionalLight` + additive volumetric god-ray cones + `EffectComposer` with `UnrealBloomPass` (`threshold: 1.05` so emissive lights/stars/sun-mandalas bloom without washing out white stickman faces) + `OutputPass`.
>
> **5. Camera & Verification:** Zero static frames—every shot has smoothly eased push-ins, lateral trucks, orbital sweeps, or crane-ups, plus `window.renderAtTime(t)` for deterministic Playwright + FFmpeg export and visual inspection of every shot.
