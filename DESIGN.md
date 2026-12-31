# CHROMA • first iteration

The screen is an instrument. The starting image is a continuous luminous ocean of striated silk and hot pigment on ink black. Keep the horizon and margins open for floating controls. Use warm orange for active controls, crisp white type and smoky neutral surfaces. The player anchors the bottom. A filmstrip shows actual scene renders. On phones keep the composition visible above a reach-friendly transport and bottom sheets.

## Architecture

React + TypeScript own the shell and user changes. An imperative renderer reads shared signals without rerendering React each frame. Independently mountable worlds render into a common 2D output canvas for framing and MediaRecorder. Custom GLSL and Three.js share a WebGL2 context, Canvas 2D covers brushwork, botanical drawing, skeletal choreography and GPU fallback. Seeded geometry plus elapsed time and transient pointer impulses give reproducible configurations with live variation.

Use local media playback, a Web Audio analyser and worklet, offline windowed FFT and tempo analysis in a worker. IndexedDB caches analysis and stores named settings. Keep decoded tracks out of persistent storage. Route the studio mix separately from monitoring gain. Gate imports and exports on rights. Mark inferences as estimates.

## Budgets and checks

- Target 16.7 ms per frame, adaptive fallback near 33 ms. Bound DPR, render pixels and object counts. Pause hidden rendering and release resources on switch. Gallery thumbnails render separately from the main loop.
- Check import, playback, seeking, estimates for periodic vs sparse signals, different energy and dynamics, waveform, six recognizably distinct scenes, input, reproducible seeds, local save/reload, guides, ratios and recording. Inspect frames and recorded output. Check narrow and wide viewports, reduced motion and fallback paths.
- Distinguish device testing from emulation. Report any unavailable genres, browsers and recording formats.
