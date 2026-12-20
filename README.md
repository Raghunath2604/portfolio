# Raghunathareddy GR — Portfolio & Cascade RecSys Demo

Source code for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

- **3D Falling Vortex (`StudioRoomCanvas.jsx`):** Two-pass Three.js WebGL scene (`WebGLRenderTarget` → fisheye barrel lens with RGB chromatic aberration and top/bottom edge motion blur), 10 project plates looping in a vertical helical vortex, `ZERO GRAVITY` drift mode, and a 4-angle 360° free-falling avatar (`fall-front.png`, `fall-side.png`, `fall-back.png`, `fall-clay.png`).
- **Stage (`StudioStage.jsx`):** `WORKS` (240vh falling runway), open `ABOUT` with centered white-clay render and bare floating text, `WORK` (4 project breakdowns), `INDEX` (10-project table, experience, certificates, skills), and `CONTACT`.
- **Cascade RecSys Demo (`/cascade`):** Interactive client-side recommender UI (`Overview`, `Playground` with seeded Thompson Sampling, `Exploration`, `Experiments`, `Evaluation` IPS/SNIPS/DR toggle, `Models`, `Ops`, `Settings`, `Parcel` storefront) grounded in resume metrics (`Raghunath2604/cascade-recsys` is private).
- **Audio (`lib/musicPlayer.js` + `MusicDock.jsx`):** Direct HTML5 playback of *Kendrick Lamar & SZA — All The Stars* plus optional YouTube VEVO embed and Spotify link.

## Checks & Build

```bash
npm install
npm run lint
npm run build
```
