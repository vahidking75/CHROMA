# CHROMA 0.1 qualification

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

Run `npm ci`, `npm test` and `npm run build`. Seven tests cover silence, pulses, pitch, tempo changes, seeded variation, event history, contact chains and tape timing. Vite reports a large bundle warning and ignored React directives from Lucide.

Start Vite on port 3000. Set `CHROME` to your Chromium executable if necessary. Playwright browser binaries and compatible audio libraries are required for the other engines. Outputs are written under `.test-results/`.

| Command | Purpose |
| --- | --- |
| `npm run test:browser` | Player, gallery, import, presets, export and layout. Set `AUDIO` to an authorized local file for import. |
| `npm run test:mobile` | Desktop Firefox and mobile browser profiles. Use `ENGINE` to select one. |
| `node tests/journeys.mjs` | Capture, reload, replay and remove an interaction tape. |
| `node tests/performance.mjs` | Capture a ten-second interactive performance. |
| `node tests/listening.mjs path/to/audio.wav` | Play one or more supplied local files from start to finish with gestures. |
| `node tests/soak.mjs` | Run the 15-minute endurance check. Set `SECONDS_TEST=1800` for 30 minutes. |
| `node tests/compare.mjs` | Compare two moments and two seeds across all styles. Requires the development server. |
| `node tests/render.mjs` | Render gallery source frames from the development server. |

Set `BASE_URL` for player tests against a different server. For the controlled comparison, use `DEV_URL`.
