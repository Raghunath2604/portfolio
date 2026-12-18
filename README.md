# Raghunathareddy GR — Portfolio

Source repository for [raghunath-portfolio-beta.vercel.app](https://raghunath-portfolio-beta.vercel.app).

Built with **Next.js 16**, **Three.js**, **GSAP ScrollTrigger**, **Lenis**, and custom **GLSL** shaders.

## Structure

- **Chapter 1 · Orbital Works Stage (`WorksOverlay` + `PortfolioCanvas`):** Curved architectural grid studio framing a procedural Edge Inference Core (anodized gyroscope rings, refractive glass icosahedron, and breathing signal filament) surrounded by 8 curved 3D telemetry project plates. Supports domain filtering (`EDGE & MLOPS`, `K8S & DATA`, `APPLIED AI & RL`), raycast focus hover, a **`ZERO GRAVITY`** free-drift physics switch, and a blurred-glass Case Study modal (`Previous` / `Next`, keyboard navigation).
- **Chapter 2 · Thesis & Portrait (`AboutSection`):** Continuous scroll-scrubbed word reveal paired with a `clip-path` aperture framing the studio portrait cutout (warm archival monochrome crossfading into color) over live concentric contour rings, measured system highlights, experience, stack, and an expandable `[CREDENTIALS]` drawer.
- **Chapter 3 · Archival Ink & Contact (`ContactSection` + `ManifestoShader`):** Full-bleed WebGL fragment shader (5-octave domain-warped fBm + dual-source wave isoline contours on an 8-second breath cycle) with one-click email copy and direct links.
- **Optional Acoustic Audio (`lib/audioEngine.js`):** Pure Web Audio API Karplus-Strong plucked-string synthesizer with synthetic stereo reverb. Off by default; toggled via `SOUND OFF / ON`.

## Key Files

```text
app/
  layout.js               # Instrument Serif, Space Grotesk & Geist Mono fonts, SEO & JSON-LD
  globals.css             # Stone-ivory (#f4f1ea) ↔ archival ink (#11100e) tokens
  opengraph-image.jsx     # Dynamic OG card using portrait cutout
  page.js                 # Lenis + ScrollTrigger orchestrator & chapter state
components/
  three/
    PortfolioCanvas.jsx   # Curved grid, Edge Inference Core, 8 bent project plates, zero-gravity drift
    ManifestoShader.jsx   # Domain-warped GLSL isoline closing background
  sections/
    WorksOverlay.jsx      # Title, domain filters, hover readout, index fallback
    AboutSection.jsx      # Word reveal, portrait aperture, halo canvas, experience & stack
    ContactSection.jsx    # Closing shader section & copy-email CTA
    ProjectModal.jsx      # Blurred-glass case study viewer
    CredentialsDrawer.jsx # Slide-over verified credentials ledger
  ui/
    StudioHud.jsx         # Fixed micro-HUD, IST live clock, audio toggle, ZERO GRAVITY switch
data/profile.json         # Single source of truth for projects, stats, stack, and credentials
lib/
  audioEngine.js          # Web Audio API Karplus-Strong synthesizer
  gsap.js                 # Shared GSAP + ScrollTrigger registration
  siteConfig.js           # Canonical SITE_URL
```

## Local Development

```bash
npm install
npm run dev
```

## Checks & Production Build

```bash
npm run lint
npm run build
```

All media plates under `public/assets/` are generated from verified repository benchmarks and the authentic studio portrait cutout. No synthetic stock videos or third-party trackers beyond Vercel Analytics are included.
