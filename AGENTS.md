# AI Agent Instructions

## Next.js version

This project uses **Next.js 16.2.6** — breaking changes exist vs. older versions.
Heed deprecation notices and keep React Compiler compatibility clean.

## Key project architecture & constraints

- **Continuous scroll (Lenis + GSAP ScrollTrigger).** Native scroll snapping and wheel-hijacking (`goTo(idx)`) are retired. Smooth scrolling runs through `Lenis` wired to `ScrollTrigger.update()` in `app/page.js`.
- **Three.js 3D world (`components/three/`):** Loaded with `dynamic(..., { ssr: false })`. Use `THREE.Timer` (not deprecated `THREE.Clock`) and dispose all geometries, materials, and textures cleanly on unmount.
- **CSS Modules only** for component styling (`styles/ui/`, `styles/sections/`).
- **GSAP from `@/lib/gsap`** — ensures `ScrollTrigger` is registered once.
- **All portfolio content lives in `data/profile.json`** — do not hardcode names, roles, metrics, or links in components.
- **`app/globals.css`** defines design tokens (`#f4f1ea` ivory, `#11100e` archival ink, `#c93b2b` vermilion accent).
- **`lib/siteConfig.js`** exports `SITE_URL` for metadata, OG image, sitemap, and JSON-LD.
- **No synthetic AI videos, click gates, or floating chatbot widgets.**
