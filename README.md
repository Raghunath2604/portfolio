# Raghunathareddy GR — Portfolio

Source repository for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

A single, minimal spatial 3D portfolio inspired by **6g-studio.com**:

- **Spatial Studio & 3D Animated Guide (`StudioRoomCanvas.jsx` + `MiniGuideRig.js`):** Barrel-warped perspective grid room with **`STARS` (`All The Stars` obsidian + burnished gold starfield & constellation), `STUDIO` (light), and `NOIR` (crimson dark)** modes. Opens on the volumetric 2.5D likeness avatar (`avatar-clone.png`), hands off on scroll to an articulated **3D Mini-Raghunath guide** walking through Experience, All 8 Systems, and 8 Credentials, reveals the white-clay twin (`avatar-clay.png`) in `ABOUT`, and waves beside `CONTACT`.
- **Real Live Website Orbit & Infrastructure Dossier:** Five real deployed website captures (`mlopsde.me`, `bluestock-analytics.vercel.app`, `reviewpilot-gamma-indol.vercel.app`, `ppo-vs-sac.vercel.app`, `hirepilot-two.vercel.app`) orbit on wide curved plates, alongside an interactive tabbed dossier surfacing engineering experience, REVA University B.Tech AI/ML coursework, 8 verified credentials, and architecture specs for all 8 projects (`CaseModal.jsx`).
- **Audio (`lib/ambientAudio.js` + `MusicDock.jsx`):** Original 98 BPM cosmic synth-soul instrumental piped through an `AnalyserNode` driving equalizer bars and reactive 3D shaders (or `/public/audio/ambient.mp3` if supplied). Clicking **`ALL THE STARS`** opens the collapsible in-page **official Spotify player** for *Kendrick Lamar & SZA — All The Stars*.
- **Open-Source Pipelines:** Listed cleanly under `ABOUT` (`cv-inference-k8s`, `txn-feature-pipeline`, `ticket-classification-mlops`).

## Checks & Build

```bash
npm install
npm run lint
npm run build
```
