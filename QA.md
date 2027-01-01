# CHROMA 0.2 qualification

## Timing and frame pacing

The build and all 11 unit tests passed. The synthetic bass test includes a 187 ms interval off the main pulse. All five attacks were found within 15 ms of their starts. Silence and a 4.2 kHz tone produced no bass hits. At equal peak gain the 150 BPM test advanced over 25% farther than the 90 BPM test. Additional checks cover a quantized playhead, a stalled reading, pause and seek, pose continuity across phrase boundaries and pose recovery after seeking.

Chromium ran headlessly at 960 × 600 with software WebGL, Adaptive quality and the bundled demo. The table compares 0.1 and 0.2 using the same scene order. Each measurement starts after 1.8 seconds of settling and covers ten seconds of playback. A hook timestamps the start of each stage draw. These numbers measure render cadence. Physical display latency, Bluetooth latency and frame rates on phones remain unmeasured.

| Scene | 0.1 fps | 0.2 fps | 0.1 → 0.2 p95 gap (ms) | Gaps over 60 ms in 0.2 |
| --- | ---: | ---: | ---: | ---: |
| Solar Silk | 9 | 56 | 176.4 → 24.5 | 0 |
| The Singing Biosphere | 29 | 45 | 45.9 → 32.6 | 3 |
| Cosmic Anatomy | 28 | 42 | 47.6 → 34.6 | 2 |
| Microscopic Universe | 40 | 56 | 33.2 → 25.1 | 2 |
| Persian Dance, Bandari | — | 59 | 19.6 | 0 |

Adaptive quality trades detail and pixel count for cadence. In the first comparison the Solar Silk render width changed from 432 to 638 pixels with a software-specific flow sampler. A separate 6.9-second pass measured 60 fps for Infinite Dream Realms, 53 for Impossible Geometry, 59 for The Infinite Painter, 57 for Psychedelic Carnival and 56 for Persian Dance after optimizing the backdrop. Throughput varies with concurrent load, style, shader compilation and recording.

A final run with `SWITCH=yes node tests/pacing.mjs 0 8 1 6` measured 55, 59, 58 and 57 fps respectively. No measured interval exceeded 60 ms. The dance pass included live switches to Baba Karam, Arab Gulf, Azeri and back to Bandari. Its p95 gap was 19.3 ms.

## Playback and visual checks

- [Four dance frames](qualification/dances.jpg) show Bandari, Baba Karam, Arab Gulf and Azeri in reading order. The 16.55-second reference film uses 993 fixed time steps, the demo's analysis, offline Web Audio and the studio renderer at 1280 × 800. Audio and video have equal duration. A separate live capture at 1152 × 720 showed some gaps exceeding 100 ms during switching and encoding. Live export is still hardware dependent.
- All 20 styles produced different frames when either the song position or seed changed. Restoring both reproduced the original frame in the controlled comparison. This covers freshly initialized scenes and excludes accumulated paint and live input history.
- Chromium passed local import, playback, all nine families, gallery, presets, composition, recording, download and journey replay. The dance test exercised four styles, tapping, favorite recall and gallery selection at widths from 320 to 1440 pixels. Chromium and WebKit passed the mobile profile smoke tests.
- Beat inference still has octave and meter ambiguities. Bass detection responds to low-frequency energy changes and can miss a legato note or trigger on another low instrument. The dances were visually checked as stylized interpretations. The timing tests do not evaluate cultural fidelity.
- The extended listening and 15-minute endurance results below belong to the previous release.

# Earlier CHROMA 0.1 qualification

The build runs locally. Playback, scene switching, saved recipes, journey replay and video capture were exercised in a browser. The performance target on physical phones and the interpretation of sung vocals remain open.

## Visual review

- [Gallery of all sixteen styles](qualification/styles.jpg). Each pair is one family, in the order shown in the player.
- [Controlled comparison](qualification/compare.jpg). Each row is one family. The left three images are its first style, the right three its second. Within each triplet the settings are seed 42 at 1.65 seconds, seed 42 at 70.55 seconds, then seed 3978 at 70.55 seconds. The demo has substantially higher energy in the second passage.
- All 16 styles produced different frames for those two times and for a changed seed. Recreating the 70.55-second frame with the original seed produced identical JPEG data in the same Chromium session. This test initializes a fresh renderer with the score and estimated band levels for each frame. It excludes accumulated brush marks, live meter smoothing and pointer history. It tests reproducible composition. Pixel equality across a complete live performance remains unverified.
- Actual continuous playback was checked separately. After inspecting the earlier renders, the forest gained changing stands of flowers, the medusa gained more varied bell and filament proportions, and the carnival gained seed-specific plumes and formation changes. Carnival choreography now interpolates across the local beat grid.

## Listening and analysis

The full 84-second demo played repeatedly. Two original 60-second Sound samplers and a 20-second foreground voice mix also played to the end in Chromium with timed interactions in The Singing Biosphere. The genre labels describe the intended sound of the excerpts. Measurements below used separate analyses of each excerpt, so neighboring material could not supply its tempo.

| Excerpt | Seconds | Estimated BPM | Mean voice-like activity | Candidate phrases | Mean brightness |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ambient | 12 | uncertain | 0 | 0 | .112 |
| Classical | 12 | uncertain | 0 | 0 | .287 |
| Psychedelic rock | 12 | 161 | .017 | 1 | .550 |
| Techno | 12 | 161 | 0 | 0 | .309 |
| Layered percussion | 12 | 129 | 0 | 0 | .725 |
| Jazz | 20 | 96 | .040 | 4 | .199 |
| Metal | 20 | 129 | .009 | 1 | .493 |
| Hip-hop | 20 | 96 | .086 | 8 | .244 |
| Same beat with foreground speech | 20 | 96 | .145 | 14 | .396 |

A long string-like passage initially scored .611 for voice activity. Penalizing continuous ridges without gaps brought that example to zero. This can also suppress long vocal notes. The foreground mix increased voice activity while retaining the backing tempo, but the instrumental still generated eight false candidates. These figures apply only to the development examples.

The foreground speech came from the [LibriSpeech sample dataset](https://huggingface.co/datasets/hf-internal-testing/librispeech_asr_dummy), Panayotov et al., CC BY 4.0. The test used an excerpt mixed with original music. Only the original demo ships with the application. Sung lead vocals, harmonies, complete albums, odd meters and an independently annotated genre corpus still need evaluation. There is no vocal stem extraction. The timing, major/minor chord fits, strongest tonal peaks, sectional roles, mood proxies and motif matches can be wrong.

## Endurance and frame pacing

[Sample frames](qualification/soak.jpg) · [All sixty measurement intervals](qualification/soak.csv)

A 390 × 844 touch-enabled Chromium viewport ran Primordial Sea with adaptive quality, repeat and discovery on a shared two-CPU Linux environment. During 900 seconds the test alternated taps, holds and drags at 15-second intervals. The playhead wrapped ten times. All 60 samples showed playback active. No uncaught page errors were observed. These samples cannot rule out short audio gaps.

| Measurement | Result |
| --- | ---: |
| Mean / median FPS across 15-second intervals | 37.7 / 36.8 |
| Lowest / highest interval FPS | 18.7 / 59.3 |
| Intervals below 27 FPS | 5 of 60 |
| Gaps above 160 ms | 16 |
| Sampled JavaScript heap | 7.3 to 15.1 MB |
| Adaptive canvas width | 176 to 390 pixels |

The original counter caught both full-canvas background fills per frame in this scene. The CSV retains both raw and corrected values. The corrected rate divides by two. The checked-in test now counts only the engine clear. Some intervals overlapped other browser workloads. The run used an isolated development build before final event, input and drawing refinements. The heap excludes native and GPU allocations. Sustained 30 FPS was not established. A 15-minute test has not been run on every style or on physical devices.

## Browser and export checks

- Chromium rendered all eight families in the player, selected a favorite, restored a preset after reload, sought through the demo, loaded a local WAV, inspected its analysis and checked 320 × 640, 390 × 844, 844 × 390 and 1024 × 768 layouts.
- A separate mobile-sized run reopened a second-style favorite, recorded a tap and a held drag in Crystal Culture, switched to The Infinite Painter, saved, reloaded, replayed the two gestures and the scene transition, and deleted the take. Replay depends on the original local file. It reconstructs song-relative inputs. The final appearance can vary with resolution and frame timing.
- Firefox desktop used the simpler WebGL fallback. Chromium with a Pixel 7 profile and Linux WebKit with an iPhone 13 profile passed playback, palette, gallery, discovery and fullscreen checks. WebKit's playhead stalled with a forced PulseAudio test sink. Both development and production runs passed with WebKit's default audio output. Native Android and iOS tests remain open.
- A [portrait recording](qualification/export.jpg) was decoded as VP9 and stereo Opus at 176 × 312 on Low. FFmpeg reported 149 video frames over 5.01 seconds and mean audio level −21.7 dB. A separate [interactive Glass Medusa recording](qualification/performance.jpg) exercised a hold and drag during capture. That test exposed and verified a fix for losing the export preview on the first touch. The 960 × 540 High recording yielded 167 frames over 10.01 seconds, around 16.7 FPS, and stereo audio at −20.0 dB mean. The MP4 review copy repeats frames to play at 30 FPS. The source capture was variable-rate WebM.
- All eight families have two working compositions. Depth varies. The liquid uses a damped pressure field and stylized pigment flow. Dream architecture is assembled from instanced forms. The painter models wash and drypoint with layers. Other paint media remain future work. The geometric spaces are mathematical sculptures in ordinary 3D projection. Surprise events have finite repertoires and can recur. Reduced motion and softened flashes are unvalidated accessibility aids.

## Reproduce checks

Run `npm ci`, `npm test` and `npm run build`. Eleven tests cover bass onset timing, playhead interpolation, travel rate, choreography, silence, pulses, pitch, tempo changes, seeded variation, event history, contact chains and tape timing. Vite reports a large bundle warning and ignored React directives from Lucide.

Start Vite on port 3000. Set `CHROME` to your Chromium executable if necessary. Playwright browser binaries and compatible audio libraries are required for the other engines. Outputs are written under `.test-results/`.

| Command | Purpose |
| --- | --- |
| `node tests/dancers.mjs` | Exercise all four dances with touch, resizing, favorites and gallery controls. |
| `node tests/pacing.mjs 0 2 3 7 8` | Collect ten-second playback measurements by family. Set `SWITCH=yes` to change dance styles during scene 8. |
| `node tests/dance-reel.mjs` | Capture four dance styles in real time using the browser recorder. |
| `node tests/dance-film.mjs` | Render the dance sequence at 60 fps against the original demo. Requires the development server and FFmpeg. |
| `npm run test:browser` | Player, gallery, import, presets, export and layout. Set `AUDIO` to an authorized local file for import. |
| `npm run test:mobile` | Desktop Firefox and mobile browser profiles. Use `ENGINE` to select one. |
| `node tests/journeys.mjs` | Capture, reload, replay and remove an interaction tape. |
| `node tests/performance.mjs` | Capture a ten-second interactive performance. |
| `node tests/listening.mjs path/to/audio.wav` | Play one or more supplied local files from start to finish with gestures. |
| `node tests/soak.mjs` | Run the 15-minute endurance check. Set `SECONDS_TEST=1800` for 30 minutes. |
| `node tests/compare.mjs` | Compare two moments and two seeds across all styles. Requires the development server. |
| `node tests/render.mjs` | Render gallery source frames from the development server. |

Set `BASE_URL` for player tests against a different server. For the controlled comparison, use `DEV_URL`.
