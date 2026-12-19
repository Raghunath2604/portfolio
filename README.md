# Raghunathareddy GR — Portfolio

Source repository for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

A minimal spatial 3D portfolio inspired by **6g-studio.com**:

- **Spatial Studio (`StudioRoomCanvas.jsx`):** Architectural bright `#FFFFFF` (`LIGHT`) and obsidian `#09090B` (`DARK`) barrel-warped perspective grid room centered on [avatar-clone.png](public/assets/avatar-clone.png) morphing into [avatar-clay.png](public/assets/avatar-clay.png) in `ABOUT`.
- **Real Live Website Orbit & Editorial Index (`StudioStage.jsx`):** Five deployed web apps (`mlopsde.me`, `bluestock-analytics.vercel.app`, `reviewpilot-gamma-indol.vercel.app`, `ppo-vs-sac.vercel.app`, `hirepilot-two.vercel.app`) orbit with drag-to-orbit and `ZERO GRAVITY` drift, backed by a clean hairline ledger indexing all 8 engineering systems, experience (`mlopsde.me`, `REVA University`), and 8 verified credentials.
- **Audio (`lib/musicPlayer.js` + `MusicDock.jsx`):** Real HTML5 playback of *Kendrick Lamar & SZA — All The Stars* via official Apple CDN stream (or `/public/audio/ambient.mp3` if supplied locally) on direct click, plus an optional YouTube VEVO embed and Spotify link for the full track. No synthetic beat generator.

## Checks & Build

```bash
npm install
npm run lint
npm run build
```
