# The Living Canvas · 0.5

## Audit and changes from c12d83b

| Finding in the starting build | Change | Check |
| --- | --- | --- |
| Paused reads returned old energy, progress and phase. Some short seeks retained gesture and simulation state. | Re-anchor the clock on media seeking, cancel the surface, clear meters and feedback, then sample the report at the new timestamp. | Three positions and a paused seek per imported song, plus timing unit tests. |
| A slow frame could put the interpolated clock up to 80 ms ahead of playback. | Limit predicted lead to 18 ms and lag to 10 ms for a monotonic playing clock. Re-anchor on a discontinuity. | Clock tests and instrumented browser reads. |
| A superseded worker could leave an unsettled promise. A rejected play request could interrupt the newer track. | Resolve canceled jobs, terminate workers on failure and ignore stale results and play failures. | Rapid queue next and previous during local analysis. |
| An analyzer and waveform shared the main thread with drawing. Each update resized the waveform and copied hundreds of short arrays. | Build one waveform path per resize or report and recolor by clipping. The FFT and optional singing analysis still run in workers. | Real-time recording and transport checks. |
| Favorites used the old family count as the style stride. New families would also index outside the resolution and section tables. | Migrate both earlier favorite formats, backfill preset defaults, extend the section plans, add a finite starting resolution, test each scene. | Automated catalog checks and save/reload tests. |
| Switching a world while touching it could leave browser capture and old held points out of step. | Cancel when switching, opening a sheet, seeking, changing touch modes or losing the page. A surviving finger begins a new stroke after camera movement. | Two-pointer Chromium test and a live section change during a drag. |
| Stale unversioned assets could be read from HTTP cache during a worker upgrade. | Reload static files on install, revalidate online navigation and restrict offline fallback to the current scoped cache. Never force a reload during playback. | Production offline navigation and byte-range test. An actual upgrade from an installed 0.4 device is untested. |
| A failed recorder constructor could leave cloned tracks open. | Cover creation and capture with the same cleanup. Restore looping and playback after a take. | Successful real-time capture checked with ffprobe. Constructor failure was code-reviewed only. |

## Following a song

Analysis provides tempo windows, an irregular beat grid, low and bright attacks, six spectral bands, pitch contour, chord evidence, acoustic vocal estimates, phrase cues and repeating sections. The optional local YAMNet scan adds evidence of singing. These are estimates of a mix. Neither path separates individual instruments.

The Director builds a deterministic motion score from the cues. Each state has a minimum dwell time except silence and strong entries. Attacks, vocal continuity, tension, release, section changes and a seeded choice determine the next state. Breathing changes scale, flow shapes trajectories, folds bend geometry, emergence opens the form, tremble adds detail, spirals twist, dissolution clears supporting subjects, collisions drive impulse and metamorphosis changes morphology. Each renderer takes the channels it can express. The nine verbs can also be inspected in Music analysis.

Travel integrates the linear speed between adjacent cues. The accumulated distance before each cue is stored so a seek is a direct lookup. Sustained quiet stops this travel. A separate exact beat count drives dance steps, and the short bass envelope bypasses slow smoothing. An optional manual presentation offset is ignored for export. The visual pose can still depend on live levels, gesture history, adaptive detail and feedback buffers.

Sixteen framing profiles define lateral movement, eye line, subject share, activity and secondary palette. Mood Journey continuously changes color mixing and camera bias with section, tension release and song progress. Follow sections independently changes the style on phrase boundaries. It waits during a gesture. An analysis becoming available partway through playback can reframe a scene.

## Rendering and interactions

The renderer keeps one visible Canvas 2D and a shared WebGL 2 renderer when available. Impossible Architecture uses instanced standard materials with directional and hemisphere lighting and an isometric software path. Brass Cathedral retains the optional WebGPU compute path. The other new worlds use paths, translucent gradients, seeded geometry and projected depth. Water shafts, iridescence, scattering, reflections, brush thickness and diffusion are artistic approximations. The lake reuses a reflection buffer. Oil Ribbons calculates the geometry once per ribbon and samples its width for the bristles. Painting uses a bounded offscreen buffer. No new WebGPU requirement or physically simulated volumetric or fluid solver is introduced.

Frame pacing observes late frames and recovers resolution gradually, remembering the scale for each style. The resolution stays fixed during capture. Software renderers skip continuous background blur on playback controls. A paused canvas sleeps once gestures settle. Adaptive detail and performance vary with screen size, graphics driver, simultaneous work and power controls.

Pointer Events stay on the canvas. A single drag moves the subject, draws or applies a force according to the renderer. The painter families use independent pressure-weighted fingers by default. Choose Navigate for pinch, rotate and pan in those worlds, or Draw together to send independent contacts elsewhere. Some worlds use the latest contact for a single focal point. Taps, loops and holds can coexist with earlier effects. A short history of encounters and a smaller set of lasting motifs keep gesture costs bounded.

## Local data and sharing

The queue is an in-memory list of browser Files. Replacing a source releases its object URL. Imported recordings never enter the build, journal, service worker cache or shared presets. The browser may persist analysis reports, track fingerprints, journey names, gestures, settings, favorites, recent styles and journal stills in IndexedDB. Clear the site's data to remove that library. Preset JSON contains the recipe and user-entered name only. The import path restricts fields, numeric ranges and known choices. The sender transfers the downloaded file outside CHROMA.

A journal page stores a JPEG up to 768 pixels on the long edge and the settings and time. Returning to a moment seeks if the same recording is open. With a different track it restores only the visual settings. Save the still or a performance video for exact imagery. Storage quotas can make a page session-only.
