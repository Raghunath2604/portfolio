# Raghunathareddy GR — Portfolio

Source repository for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

A single, minimal spatial 3D portfolio inspired by **6g-studio.com**:

- **Spatial Studio (`StudioRoomCanvas.jsx`):** Bright `#FFFFFF` barrel-warped perspective grid room centered around a custom full-body 3D clone avatar (`avatar-clone.png`) in mid-air pose with bold crimson sneakers, seamlessly morphing into a white-clay twin (`avatar-clay.png`) as you scroll into `ABOUT` and `CONTACT`.
- **Real Live Website Orbit:** Five real deployed website captures (`mlopsde.me`, `bluestock-analytics.vercel.app`, `reviewpilot-gamma-indol.vercel.app`, `ppo-vs-sac.vercel.app`, `hirepilot-two.vercel.app`) orbit on a wide curved plane with subtle scroll-velocity flex, hover focus, category filters, blurred-glass case study modal, and a **`ZERO GRAVITY`** drift switch.
- **Audio (`lib/ambientAudio.js`):** Muted-by-default `SOUND OFF / ON` toggle running an original royalty-free nocturnal ambient synth loop (or automatically playing a licensed `/public/audio/ambient.mp3` if provided), alongside an official Spotify link to *The Weeknd & Playboi Carti — Timeless*.
- **Open-Source Pipelines:** Listed cleanly under `ABOUT` (`cv-inference-k8s`, `txn-feature-pipeline`, `ticket-classification-mlops`).

## Checks & Build

```bash
npm install
npm run lint
npm run build
```
