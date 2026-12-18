# Raghunathareddy GR — Portfolio

Source repository for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

A single, minimal spatial 3D portfolio inspired by **6g-studio.com**:

- **Spatial Studio (`StudioRoomCanvas.jsx`):** Barrel-warped perspective grid room with seamless **`STUDIO` (white) ↔ `NOIR` (midnight obsidian + crimson)** lighting modes, dual metallic/crimson orbital halo rings, 140-particle depth dust field, kinetic background wordmarks, shader-lit rim-glow avatar clone (`avatar-clone.png`) morphing through a crimson scan-band into the white-clay twin (`avatar-clay.png`), and drag-to-orbit momentum.
- **Real Live Website Orbit:** Five real deployed website captures (`mlopsde.me`, `bluestock-analytics.vercel.app`, `reviewpilot-gamma-indol.vercel.app`, `ppo-vs-sac.vercel.app`, `hirepilot-two.vercel.app`) orbit on a wide curved plane with specular hover sheen, scroll-velocity flex, category filters, blurred-glass case study modal, custom magnetic cursor, and a **`ZERO GRAVITY`** drift switch.
- **Audio (`lib/ambientAudio.js` + `MusicDock.jsx`):** Real-time 118 BPM original nocturnal synth-trap instrumental (saturated 808s, sweeping pads, stereo reverb/delay bell arpeggios, trap hats) piped through an `AnalyserNode` that drives live equalizer bars and audio-reactive 3D visuals (or plays `/public/audio/ambient.mp3` if provided). Clicking **`TIMELESS`** opens the collapsible in-page **official Spotify player** for *The Weeknd & Playboi Carti — Timeless*.
- **Open-Source Pipelines:** Listed cleanly under `ABOUT` (`cv-inference-k8s`, `txn-feature-pipeline`, `ticket-classification-mlops`).

## Checks & Build

```bash
npm install
npm run lint
npm run build
```
