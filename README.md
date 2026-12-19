# Raghunathareddy GR — Portfolio & Cascade RecSys Console

Source repository for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

A 5-act scroll-choreographed spatial 3D portfolio and interactive recommender-systems console:

- **Spatial 3D Scroll Tunnel (`StudioRoomCanvas.jsx`):** Continuous monochrome `#FFFFFF` (`LIGHT`) and `#09090B` (`DARK`) barrel-warped architectural grid with scrolling depth frames, camera dolly, 6 orbiting live website/dashboard plates, and a likeness avatar ([avatar-clone.png](public/assets/avatar-clone.png)) that shifts into the sculpted white-alabaster twin ([avatar-clay.png](public/assets/avatar-clay.png)) in `EXPERIENCE` and `CONTACT`.
- **5-Act Editorial Narrative (`StudioStage.jsx`):**
  1. `WORKS` — 3D orbital hero with identity block, domain filters, live CTAs, and 4 key engineering metrics.
  2. `WORK` — Alternating featured case-study spreads (`Cascade RecSys`, `Bluestock Analytics`, `mlopsde.me`, `Sim-to-Real Robustness`) with real browser-framed previews, `PROBLEM` / `ARCHITECTURE` notes, and 3D hover tilt.
  3. `EXPERIENCE` — Resume timeline (`Bluestock Jun–Dec 2026`, `MLOps.dev`, `career-ops PR #5404`, `REVA University B.Tech AI/ML`) and leadership alongside the floating clay twin.
  4. `INDEX` — Filterable 10-project hairline ledger, 4-column technical skills matrix, and 8 verified certifications.
  5. `CONTACT` — Direct email, phone, social links, and *All The Stars* playback controls.
- **Interactive Recommender Console (`/cascade`):** Live UI/UX console & storefront demo (`CascadeConsole.jsx`, Slotwise + Parcel design grammar) covering Overview, seeded Thompson Sampling Playground, Exploration, A/B Experiments, Off-Policy Evaluation (IPS / SNIPS / Doubly-Robust), Models & Data, Operations latency histogram, Settings reset flow, and Parcel storefront. Note: `Raghunath2604/cascade-recsys` is private, so `/cascade` runs a client-side seeded simulation grounded in the documented resume metrics.
- **Audio (`lib/musicPlayer.js` + `MusicDock.jsx`):** Real HTML5 playback of *Kendrick Lamar & SZA — All The Stars* via official Apple CDN stream on direct click, plus an optional YouTube VEVO embed and Spotify link for the full track.

## Checks & Build

```bash
npm install
npm run lint
npm run build
```
