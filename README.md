# Generative Art Playground

A browser-based creative workspace for algorithmic artwork. The project is built
with React, Vite, JavaScript, CSS, and the HTML Canvas API.

## Run locally

```sh
npm install
npm run dev
```

Use `npm run build` to create the production bundle and `npm run lint` to check
the source. `npm test` runs deterministic generator and rendering tests.

## Architecture

- `src/components/layout/` contains the top bar, workspace navigation,
  properties panel, and status bar.
- `src/components/home/` provides the welcome workspace and a live procedural
  preview rendered with the existing pattern engine.
- `src/components/home/LandingNav.jsx` provides the Home-only upper navigation,
  including a keyboard-accessible mobile menu.
- `src/components/home/AboutSection.jsx` presents the system, capabilities,
  and centralized editable creator placeholder content.
- `src/components/home/HexagonalBackground.jsx` renders a separate canvas
  honeycomb layer with cached geometry, nearby-cell illumination, and
  reduced-motion/static fallbacks.
- `src/components/onboarding/` contains the optional six-step guide, which
  highlights existing controls and navigates to the workspace each step uses.
- `src/components/canvas/` contains the canvas workspace and its toolbar.
- `src/hooks/useCanvasViewport.js` shares ResizeObserver-driven, animation-frame
  coalesced sizing across pattern, particle, and fractal canvases.
- `src/components/controls/` contains schema-driven parameter controls and the
  editable palette editor.
- `src/components/settings/` contains persisted application preferences.
- `src/components/workflow/` contains the local preset gallery and the save,
  randomization, and export dialogs.
- `src/engine/canvas.js` owns canvas sizing, logical coordinate scaling, and
  high-density backing-store setup.
- `src/engine/renderer.js` centralizes background clearing and dispatches the
  selected pattern generator.
- `src/generators/patterns/` contains independent spiral, wave, geometric, and
  mandala renderers with a shared configuration registry.
- `src/generators/particles/` contains seeded particle initialization,
  mathematical flow fields, bounded force integration, and orbit simulation.
- `src/generators/fractals/` contains recursive tree and geometric renderers,
  plus escape-time Mandelbrot and Julia calculations.
- `src/components/canvas/ParticleCanvas.jsx` owns the particle animation
  lifecycle and pointer interaction; simulation updates and drawing stay in
  the particle engine modules.
- `src/components/canvas/FractalCanvas.jsx` cancels obsolete fractal jobs,
  renders escape-time pixels in a Web Worker, and falls back to chunked
  main-thread rendering when workers are unavailable.
- `src/engine/colors.js` resolves single-color, palette, and gradient styles,
  including direction, interpolation, distribution, and opacity variation.
- `src/utils/palette.js` provides built-in palettes and reusable color
  interpolation and sampling utilities.
- `src/utils/random.js` provides the seeded PRNG used by every generator.
- `src/utils/configuration.js` normalizes workspace settings and validates
  versioned preset configurations.
- `src/utils/randomize.js` applies seeded full or category-controlled
  randomization while respecting each generator's parameter ranges.
- `src/utils/renderQuality.js` defines persisted performance, balanced, and
  high-quality preview profiles. The profiles constrain canvas pixel density,
  fractal sample budgets, and effective particle counts without changing the
  saved generator parameters.
- `src/utils/onboarding.js` stores guide completion and dismissal preferences
  locally without automatically reopening the guide.
- `src/utils/hexGrid.js` creates reusable honeycomb geometry and resolves
  nearby grid candidates for cursor illumination.
- `src/utils/particleResetScheduler.js` batches slider edit completion and
  commits immediate control changes into one particle-system reinitialization.
- `src/content/landingContent.js` centralizes landing feature copy and creator
  placeholder information.
- `src/utils/presets.js` validates and persists the local preset collection;
  thumbnails are rendered from artwork and stored as compact JPEG data URLs.
- `src/utils/exportArtwork.js` renders patterns, particles, and fractals
  independently of the interface for PNG export, with transparent-background
  support and dimension/pixel limits.
- `src/hooks/useAppState.js` validates and persists versioned workspace
  settings, generator configurations, string or numeric seeds, and appearance
  preferences in local storage. Legacy unversioned and version 2 workspace data
  are migrated to version 3.
- `src/hooks/usePresets.js` manages local preset creation, rename, duplicate,
  deletion, and storage-quota errors.
- `src/styles/` separates design tokens, global rules, and workspace layout.

Canvas dimensions are expressed in logical pixels; the backing store is scaled
for device pixel ratio and bounded to avoid excessive memory use. CSS controls
the displayed canvas size and zoom while preserving its configured aspect ratio.
Interactive escape-time rendering uses quality-dependent budgets from 450,000
to 1.5 million sample pixels and is capped at 300 iterations to keep large
views responsive; worker jobs are terminated when their inputs change. Preview
quality settings adjust the sample budget, while exports render independently
at their selected dimensions and are capped at 12 million pixels. Escape-time
coloring uses a precomputed palette lookup table; exports use a worker when
available and chunked main-thread rendering otherwise. Particle simulations
advance in fixed steps so identical seeds and step counts reproduce the same
sequence.
Generator algorithms receive the context, logical dimensions, parameters,
colors, seed, and rendering configuration; they do not depend on React.

## Implementation status

- **Phase 1 — Application foundation:** Complete. The canvas workspace,
  navigation, settings, responsive layout, local persistence, and reusable
  rendering infrastructure are implemented.
- **Phase 2 — Pattern generation:** Complete. Spiral, wave, geometric, and
  mandala variations render mathematically generated artwork with
  generator-specific controls, color modes, and reproducible seeds.
- **Phase 3 — Creative controls:** Complete. Generator controls are
  schema-driven, grouped, resettable, and rendered with frame-batched updates.
  The palette editor supports editable/reorderable stops, 16 categorized
  presets, color modes, interpolation, distribution, opacity, and background.
- **Phase 4 — Advanced generators:** Complete. Flow-field, attraction/repulsion,
  and orbiting particle systems support seeded positions, trails, pointer
  forces, pause/restart, and reduced motion. Fractal trees, Mandelbrot and
  Julia escape-time sets, and recursive geometric forms use dedicated
  mathematical renderers with pan/zoom navigation and worker fallback.
- **Phase 5 — Creative workflow:** Complete. Numeric and text seeds can be
  edited, copied, and regenerated. Full and controlled randomization preserve
  valid ranges. Versioned local presets support rendered thumbnails, search,
  load, rename, duplicate, and confirmed deletion. PNG export supports canvas,
  preset, and custom dimensions, independent high-resolution rendering, and
  transparent backgrounds.
- **Phase 6 — Final polish:** Complete. Added persisted rendering-quality
  profiles that affect preview pixel density, fractal sampling, and particle
  counts; fit-to-workspace controls; keyboard panning for escape-time fractals;
  modal focus management and Escape handling; visible storage/rendering errors;
  subtle workspace and dialog transitions; and optimized fractal palette
  sampling. Existing responsive breakpoints and reduced-motion behavior remain
  in place.
- **Welcome and onboarding extension:** Complete. First-time users start at
  a full-screen Home landing page without the studio header, sidebar, or status
  bar. It showcases a locally rendered procedural artwork preview, workspace
  links, and a creator watermark. The optional guide can be opened from Home
  or the top bar, highlights actual interface elements, and remembers guide
  completion and dismissal locally. The Presets workspace remains available.
- **Landing page enhancement:** Complete. Home now has a dedicated upper
  navigation, a responsive About section with editable creator placeholders,
  and an isolated cursor-reactive honeycomb canvas. The effect uses cached
  geometry, nearby-cell lookup, requestAnimationFrame batching, DPR limits,
  static touch/mobile fallback, and reduced-motion handling. Existing studio
  navigation and sidebar behavior remain unchanged.
- **Phase 8 — Responsive UI and particle stability:** Complete. Responsive
  control, label, palette, preset, modal, settings, and landing-page layout
  rules now preserve readable text and prevent horizontal overflow. Particle
  parameter edits update the live configuration while dragging, then schedule
  one deterministic reinitialization after the interaction settles. Select,
  toggle, reset, and numeric commit actions reinitialize immediately. Particle
  animation callbacks are generation-safe and canceled on restart, pause,
  workspace switch, or unmount.
