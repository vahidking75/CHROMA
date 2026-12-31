# CHROMA

CHROMA is a local-first music player and generative visual studio. Start with **Play** to hear *Solar Drift*, an original 84-second instrumental generated with Sound for this build. The player uses a locally encoded MP3 with a four-second fade at the end. Its waveform and analysis are precomputed with the same engine used for imports.

## Running the studio

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev`. Open the address Vite prints. Use localhost or HTTPS for AudioWorklet and IndexedDB caching with Web Crypto. For static hosting, run `npm run build` and serve the contents of `dist/` at the domain root or a subdirectory such as `/CHROMA/`. Opening the HTML file directly does not provide a module server.

## Playing and creating

- Click a thumbnail to change scenes or click the current scene name to open the animated gallery. The heart favorites a world. **Presets** stores named configurations, including palette, seed and framing.
- Drag through liquid, steer through the dreamscape, grow flowers, draw out tendrils, paint on the canvas or touch a performer. Hold to sustain an effect. Use two fingers to zoom. In the player, drag the waveform to seek.
- Use **Auto** for music-responsive parameters and **Discover** for a new combination. Use the side toolbar for fine control, color, analysis, framing and fullscreen. Space toggles playback, left and right change scenes, F toggles fullscreen and Escape closes a panel or exits fullscreen. The browser may reserve some shortcuts.
- For video, set the composition and seek to the start. Choose **Export**, a length, then **Start recording**. Keep the tab visible and interact directly with the art during capture. Preview and download the result before closing the dialog. If there is too little track remaining, the start moves earlier. The monitor volume does not affect recorded levels.
- Only import or export tracks you have the rights to use. Files stay on the device. Decoded audio is temporary. Local browser storage holds saved looks, favorites and a bounded analysis cache. Clear site data to remove these. Presets do not bundle a song or restore a live performance.

## Implementation

The React shell owns controls and transport. The engine renders into one compositing canvas. Each world implements a draw method and optionally disposes resources. To add one, register a factory and default palette in src/engine.ts, add its name and interaction hint to src/model.ts, add gallery imagery and update the navigation counts.

- **Liquid Consciousness** uses GLSL domain warping, layered pigment ridges, GPU dust and a damped, advected pressure grid on devices with floating-point render targets. This is a stylized wave model.
- **Infinite Dreamscape** uses Three.js perspective, lit instanced islands and stairways, procedural terrain, animated rings and manta-like gliders.
- **The Living Forest** draws recursive vegetation, spores, blooms and breathing fungi. **Cosmic Organism** builds nested radial membranes, organs and responsive filament bundles.
- **Synesthetic Canvas** accumulates bristle strokes and splatter in a separate canvas. **The Dancing Dimension** blends procedural poses on articulated vector skeletons and aligns weight shifts with estimated beats.

The Web Audio analyser and AudioWorklet meter feed a shared signal frame. Imported audio is decoded at 22.05 kHz and passed to an FFT worker for energy percentiles, spectral flux, pitch-class energy, tonal peaks, frequency balance and beat-period correlation. A stable track profile and smoothed local signals drive motion and color. The inspector displays estimated tempo, band levels, section windows, live response, frame rate and resolution.

The graphics path uses Three.js and WebGL2, plus Canvas 2D for drawing and fallback. The fallback versions of the first two scenes are simpler. This release does not include WebGPU, WASM analysis, source separation or offline video encoding. Runtime dependencies are React, Three.js, fft.js, idb-keyval and Lucide, with locally packaged Manrope and Space Grotesk variable fonts. See public/THIRD-PARTY-NOTICES.txt for licenses.

## Scope and limitations

Tempo may be missing, half-time or double-time. Beat phase assumes a stable tempo. Sections are energy-based windows. The strongest spectral peak may be a harmonic. Voice activity estimates use mid-band energy and tonal prominence, and can respond to instruments. Mood values are artistic mappings. No lyrics or speaker information are extracted.

A seed reproduces generator parameters. Time, live gestures, device resolution, frame timing and real-time audio prevent pixel-identical replay. The adaptive renderer adjusts its pixel and object budgets. Smooth 60 or 30 FPS is a target, not a guarantee. Paused frames rest when idle. Reduced motion and softened flashes reduce stimulation but cannot guarantee safety for photosensitive viewers.

Import is capped at 150 MB and limited by browser codecs and available decode memory. Short exports use MediaRecorder, the current canvas size and the original stereo mix, requesting 30 FPS. Codec support varies across browsers. The recording path uses WebM or MP4 when supported. Framing has an even-pixel rounding tolerance. Slow devices may drop frames. Guides are preview-only. Fixed-resolution offline rendering, trimming, editable text, lyrics, stickers and a layer timeline are future work.

## Verification

Run `npm test` for signal and seed tests. With the dev server running, `npm run test:browser` checks scene rendering, persistence, playback, seeking, a 9:16 recording, import and responsive layouts. Set CHROME to your Chromium binary and AUDIO to an authorized local test track if needed. Browser outputs go to .test-results/. Run `npm run test:mobile` for Firefox, Chromium Pixel and WebKit iPhone profiles. This requires Playwright browser binaries, system dependencies and a functioning audio output. Set ENGINE to firefox, chromium or webkit for an individual run.

During this build the browser checks used headless Chromium, Firefox and Linux WebKit. Pixel and iPhone profiles are emulations. A five-second WebM was decoded with FFmpeg, sampled visually and checked for stereo audio. The same seed and visual time were compared with original generated excerpts covering ambient, classical chamber music, psychedelic rock, techno and layered percussion. Synthetic silence, pulsed bass and steady tones were also tested. Physical iOS and Android devices, vocal-heavy pop, long-form material and sustained hardware frame-rate benchmarks remain unverified.

## GitHub Pages

The repository workflow builds on every push to `main` and deploys `dist/` to GitHub Pages. Enable GitHub Actions as the Pages publishing source. The Vite build uses relative asset URLs, and the manifest and service worker are scoped to this project. The installed app caches its static application assets, including the original supplied demo, but never uploads imported tracks. On iPhone, open the HTTPS application in Safari, tap Share, then Add to Home Screen; on desktop Chrome/Edge use the install option when available. Browser codec and fullscreen support vary.
