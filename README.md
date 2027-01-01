# CHROMA 0.2

A local music player and generative art studio for mobile and desktop. Press **Play** for *Solar Drift*, an original 84-second instrumental created with Sound. Use **Import audio** for a local track you have permission to use. The browser processes the audio on the device.

[View the four dances](qualification/dances.jpg) · [See the original 16 styles](qualification/styles.jpg) · [Compare musical moments and seeds](qualification/compare.jpg) · [Read the test report](QA.md)

## Run locally

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev` and open the address Vite prints. For a production build use `npm run build` and serve `dist/` from the domain root. Use HTTPS or localhost for AudioWorklet and Web Crypto. The studio includes its fonts, gallery, demo and demo analysis.

## Find a performance

1. Click a thumbnail to switch families. Select the family name above the strip to open the gallery and choose a style. The heart remembers the style. **Presets** saves a named recipe with its seed, composition and creative settings.
2. Leave **Auto** on for music-directed movement, light and detail. In **Creative controls**, try a different personality, adjust surprise frequency, touch strength and evolution speed, or set a seed. **Music analysis** shows the current direction, live bands and evidence behind estimates. Select a section to jump to it.
3. Tap near something moving, drag, hold for a moment, return to the same area, or add another finger. Pinch to zoom. Try **Fullscreen** to hide the interface. Touch the upper-right corner to exit. Space toggles playback, arrows change family, F toggles fullscreen and Escape closes a sheet or exits.
4. **Discover** changes the family, seed and settings. For variations on the current style, enable **Discovery mode** under **Journeys** and turn on repeat in the player. Each wrap changes the seed.
5. **Journeys → Record journey** restarts the song and stores settings and normalized gestures against its timeline. **Stop and save** finishes the take. Pausing, seeking, switching tracks or starting an export also ends a take. Replay from **Journeys** with the original audio loaded. Saved takes contain no audio. Live inputs are ignored during replay. A new scene selection ends replay.
6. For video, choose a composition and seek to a starting point. Under **Export**, select a duration, start recording, keep the tab visible and perform on the canvas. Preview and download before closing the sheet. A recording too close to the end starts earlier. Monitor volume does not change the recorded mix.

## The nine families

| Family | Styles | Try this |
| --- | --- | --- |
| Liquid Alchemy | Solar Silk, Suminagashi | Drag against a current, then hold to feed a ring of bubbles. |
| Infinite Dream Realms | Sunken Steps, Gravity Gardens | Steer past the terraces or hold to approach a gate. |
| The Singing Biosphere | Sporewood, Night Orchard | Plant a flower near a passing moth and watch the canopy. |
| Cosmic Anatomy | Radiolaria, Glass Medusa | Pull the arms of a radial body or coax a second bell from the first. |
| The Infinite Painter | Mineral Wash, Drypoint | Paint over a fading wet edge or score an angular print. |
| Psychedelic Carnival | Masquerade, Clockwork Birds | Tap a performer to redirect the moon or lift a bird out of step. |
| Impossible Geometry | Folded Atlas, Orbital Loom | Drag across hinged leaves, then hold to break the alignment. |
| Microscopic Universe | Primordial Sea, Crystal Culture | Draw two groups together and revisit their point of contact. |
| Persian Dance | Bandari, Baba Karam, Arab Gulf, Azeri | Tap near the lead or a supporting dancer to cue a flourish. |

## Dance with the track

Select **Persian Dance** at the right end of the strip. Pick a dance at the top of the stage. Leave **Auto** on for tempo following. On narrow landscape screens the choices move to the left. Use **Creative controls → Quality → Adaptive** for automatic resolution changes.

- **Bandari · بندری** uses shoulder shimmies, rolling wrists and a buoyant step.
- **Baba Karam · بابا کرم** combines low knee bends, hat gestures and a forward lean.
- **Arab Gulf · عربی خلیجی** uses lateral sways, head turns, long hair and broad sleeves.
- **Azeri · آذری** emphasizes upright posture, long arm lines and quick lifted steps.

These are stylized procedural interpretations. The characters use original 3D meshes, joint rotations and two-bone leg placement. A six-state animation graph in `worlds/choreography.ts` selects movement phrases over eight counts. Musical cues influence the choices. The first 1.3 beats blend from the last phrase. The other dancers answer on a delay. Touch, bass, anticipation and vocal estimates modulate the pose between transitions. The stage draws trails from projected wrist positions, expanding floor rings and a backlight.

## How the music reaches the artwork

- **Audio and analysis** live in `src/audio.ts`, `analysis.ts`, `analyze.worker.ts` and `public/meter.js`. A stereo playback path feeds the monitor and recorder separately. A 22.05 kHz mono analysis copy goes through overlapping FFT windows. The live analyser supplies six bands and the worklet measures level changes.
- **Musical inference** in `score.ts` estimates local pulse, downbeats, accent templates, voice-like runs, tonal movement, simple chords, texture, energy changes, section boundaries and recurring signatures. A missing estimate stays uncertain. Confidence values express heuristic support, not calibrated probabilities.
- **Timing** in `pulse.ts` follows the media playhead and catches low-frequency attacks on a 5 ms analysis hop. The visual pulse peaks 34 ms after a detected attack. Its decay shortens as tempo increases. It can fire off the beat grid. Auto integrates changing local tempo into travel distance. The beat grid drives step placement separately.
- **Direction** in `director.ts` builds a continuous musical clock, anticipates the next section, and blends seeded regions. A returning signature shares a region with an earlier appearance while allowing different details. `genome.ts` defines family traits and personalities. `novelty.ts` uses the last two scheduled events, track-wide counts, musical opportunities and cooldowns. History is scoped to a schedule and the current session.
- **Interaction and simulation** use `gestures.ts` and the individual modules under `worlds/`. Recent contacts combine into bounded, decaying fields. The field, the current musical state and each family's own rules drive outcomes. Examples include pressure feedback, branch responses, paired cellular forces and a persistent paint surface.
- **Rendering and storage** use `engine.ts`, `journey.ts`, `record.ts`, React, Canvas 2D, WebGL2 and Three.js. The adaptive renderer changes resolution and scene detail. IndexedDB stores recipes, favorites, journey data and a bounded analysis cache. Clear site data to remove all local saves. The original audit is in [AUDIT.md](AUDIT.md). [DESIGN.md](DESIGN.md) describes the first iteration.

## Limits

Audio imports depend on browser codecs, a 150 MB file limit and available decode memory. A steady instrument can resemble a voice. The strongest pitch may be a harmonic. Meter assumes groups of four. Tempo can be ambiguous, and form and expressive readings are artistic estimates. There is no stem separation or trained emotion or instrument classifier.

Motion and flash controls reduce stimulation. They cannot guarantee safety for photosensitive viewers. When WebGL2 is unavailable, the three GPU scenes use software renderers. Adaptive and Low also select them on detected software WebGL. They use sampled liquid fields, layered parallax scenery and depth-buffered geometry. With WebGL2 available, Medium, High and Ultra retain the full shader versions. Switching quality can change the appearance. Adaptive rendering, live analyser smoothing, pointer sampling, frame-dependent feedback and canvas size can change individual replay frames. For a fixed copy of a performance use video capture. MediaRecorder requests 30 FPS at the current canvas size. Frame delivery and support for WebM or MP4 depend on the browser.

See [QA.md](QA.md) for observed performance, open qualification work and reproduction commands. See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for licenses.
