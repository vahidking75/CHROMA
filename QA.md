# CHROMA 0.5 · The Living Canvas

This release builds on local commit `c12d83b`. [The audit](docs/LIVING-CANVAS.md) describes the fixes, the rendering paths and the features that remain approximations. The results here concern automated browser and numerical tests. There were no physical-device, Bluetooth latency or hardware WebGPU measurements.

## What was exercised

- TypeScript, Vite and the scoped service worker built the production player. All 30 automated unit and regression tests passed. The test suite includes phrase continuity through seeks, a quiet hold, gesture cancellation, tempo changes, bass attacks, calibration, all 46 catalog entries and rejecting invalid shared settings.
- A four-frame comparison for each of the 46 styles checked early and late song positions, an alternate seed and a repeated identical state. All sets changed with time and seed and matched at the repeated state. This tests deterministic initial rendering, not replay of history-dependent paint buffers. The [new gallery](qualification/living.jpg) contains rendered samples.
- Chromium exercised 64 live switches, a two-file queue, preset JSON export and import, remix, search, favorites, journal recall after reload, playback and fullscreen exit. Bounds checks covered 360×680, 390×844, 768×1024, 844×390 and 1440×900. A separate suite exercised all nine older families, composition guides, seek, export and re-import. A 5-second recorded WebM contained both VP9 and Opus.
- Chromium with simulated Pixel 7 input and WebKit with an iPhone 13 viewport passed the mobile smoke flow. Additional touch injection in Chromium checked separate pointer IDs, pressure, capture, cancellation, orientation, pinch, rotation, pan and scrolling scope. Saved journey recording, replay and deletion passed. A held drag deferred a section change until release. These are emulations.
- The production PWA test loaded YAMNet and its WASM runtime locally, reloaded offline, returned a 100-byte HTTP 206 response, played the demo and opened the gallery after rotation. The prebuilt launcher also returned 200, 206 and 404 for page, range and missing-file requests.

## Music and synchronization

The first pass opened the five supplied MP3s and nine M4As locally in Chromium. It covered contrasting instrumental and vocal passages across the supplied recordings. The incomplete video download was excluded. No source recordings, per-frame audio data or imported metadata are included in these packages.

For each track the test found stronger detected bass events after 5.5%, 45% and 79% of playback and exercised three different worlds. It checked the visible frame source time against a second media clock read, then paused and sought to 33%. The reported progress matched that seek on all 14 tracks. The 42 windows contained 1,532 sampled frames across all seven new families. No external requests were observed. These short excerpts are not full-track listening sessions.

In that initial run the median of the 42 within-window 95th-percentile clock differences was 9.54 ms. The worst window reached 46.05 ms. The first sampled kick relative to its **detected** onset ranged from 30 ms early to 161 ms late, including periods with competing browser jobs. That exposed too much prediction and missed frames. The release bounds forward prediction to 18 ms, limits lag correction to 10 ms and reduces rendering work. The original measurements describe the development build before that tuning.

After tuning, I repeated the same three passages and world choices for four supplied recordings. That included both windows previously more than 100 ms late. Across 605 samples the median window p95 clock difference was 6.40 ms and the worst window was 14.03 ms. The first sampled kick ranged from 1 ms early to 71 ms late, with an 11 ms median. The two slowest initial windows measured 1 ms early and 11 ms late in the rerun. CPU load differed between passes, so the change cannot be attributed to the clock patch alone.

The generated pulse fixture moved the audio by 137 ms and measured a 135 ms change in the corresponding rendered scale peak. Separate tests check exact beat phase and timing offsets during capture. These checks do not measure display scanout, speaker delay, acoustic onset ground truth or how an individual perceives the rhythm. Tempo and voice estimates remain fallible. Use Pulse feel for half-time or double-time interpretations.

## Performance

A development stress run deliberately shared two virtual CPU cores with the video encoder for part of its three minutes. The player never reported a pause, but the media clock advanced about 157 seconds in 180 wall seconds. It made one repeat and **failed** the two-repeat assertion. Avoid encoding or other heavy competing work during performance on low-power devices.

After tuning the distant geometry, waveform, clock and resolution floor, an isolated Chromium run at a 390×844 simulated mobile viewport completed **180 seconds with two repeats**. The media clock advanced about 179 seconds. All 12 samples were playing. The app issued an average of **58.6 draws per second**. The 15-second intervals ranged from 56.6 to 59.6. The backing buffer ranged from 222 to 292 pixels wide. This is a material resolution tradeoff. Three intervals between frames exceeded 160 ms by the first sample, with no additional gaps that long over the rest of the run. Sampled JavaScript heap was 8.1–14.1 MB. This short run does not establish hour-long stability, GPU memory behavior or the absence of all leaks. See the [samples](qualification/living-repeat.csv).

A separate 1280×800 desktop benchmark dragged continuously for 1.55 seconds per style after 1.12 seconds of warmup. The cloud instance had two virtual CPU cores, headless Chromium and software graphics. These numbers count application draws, not physical refreshes. The new worlds used their adaptive paths including isometric software rendering in the city. Sustained 60 FPS was **not achieved** in this test.

| World | Style | Draws/s | p95 gap in ms | Gaps over 60 ms | Final buffer width |
| --- | --- | ---: | ---: | ---: | ---: |
| Psychedelic Odyssey | Mycelium Valley | 39 | 30 | 0 | 680 |
| Psychedelic Odyssey | Spore Mandala | 39 | 29 | 0 | 680 |
| Infinite Descent | Crystal Rift | 44 | 26 | 0 | 680 |
| Infinite Descent | Spiral Galaxy | 42 | 28 | 0 | 680 |
| The Mind Within | Paper Memories | 41 | 34 | 1 | 680 |
| The Mind Within | Celestial Lake | 50 | 25 | 0 | 694 |
| Ocean of Dreams | Luminous Drift | 45 | 35 | 1 | 680 |
| Ocean of Dreams | Manta Ballet | 46 | 28 | 0 | 712 |
| Living Metamorphosis | Glasswing | 43 | 33 | 0 | 680 |
| Living Metamorphosis | Coral Crown | 47 | 31 | 0 | 680 |
| Impossible Architecture | Sky Stair | 54 | 22 | 0 | 1002 |
| Impossible Architecture | Folding City | 52 | 22 | 0 | 828 |
| The Painter’s Universe | Oil Ribbons | 34 | 37 | 0 | 680 |
| The Painter’s Universe | Water Garden | 45 | 27 | 0 | 680 |

## Reproduce

Use Node.js 22.12+ or 24, npm, Chromium and Playwright. The reference video and preview-card script require FFmpeg. Use your own local music files for the optional listening test. Run the Vite development server on port 3000 for tests that import TypeScript modules directly.

```sh
npm ci
npm test
npm run build
node scripts/start-chroma.mjs
# In another terminal
export BASE_URL=http://127.0.0.1:4173/
node tests/browser.mjs
node tests/living-ui.mjs
node tests/standalone.mjs
node tests/touch.mjs
node tests/adaptive.mjs
node tests/journeys.mjs
ENGINE=chromium node tests/mobile.mjs
ENGINE=webkit node tests/mobile.mjs
SECONDS_TEST=180 node tests/soak.mjs
DURATION=1550 node tests/interaction-bench.mjs 9 10 11 12 13 14 15
# With npm run dev -- --port 3000 in a separate terminal
node tests/compare.mjs
node tests/sync-frames.mjs
node tests/living-music.mjs /path/to/your/song.mp3
COLLECTION=living node tests/dance-film.mjs
```

The Linux test scripts default to /usr/bin/chromium. Set CHROME to use another compatible binary. WebKit needs the Playwright browser and its system libraries. The 16.57-second demo is a fixed-step render at 1280×800 and 30 frames per second with the built-in original Solar Drift. It is an illustration of the art and timing, not a capture of measured real-time throughput.

---

## Historical results

# CHROMA 0.4 qualification

## Recovery and scope

The starting workspace was 0.3.0 at `87fe9d4`. The deployed source examined was [0.2.1 at ac878d4](https://github.com/vahidking75/CHROMA/commit/ac878d46f6dfd3f6526a08683d29db1d9b3caec5). The local merge used the shared 0.2 code for a three-way comparison. The exact grid lookup, 12 ms beat attack, 14 ms bass attack, vocal envelope, stronger camera accents, storage key for timing, deployment base, manifest, icons, cache worker, regression checks and Pages workflow were carried forward. The demo report schema and URL were advanced to 0.4. All 28 workspace styles remain alongside [four additions](qualification/nocturnes.jpg). No new release was pushed to GitHub.

## Timing and classification

- The production build and 25 unit checks passed. Two 16-second click fixtures had the same detected tempo of 120 BPM. Moving the clicks by 137 ms moved the camera envelope peak from 2,189 to 2,324 ms. Maximum grid errors were 7.21 and 5.89 ms on 28 interior beats per fixture. This test samples the envelope at 1 ms intervals. It does not include display, audio hardware or Bluetooth latency.
- With the same song, clock, seed and two gestures, JPEG frames from a locked capture were identical at −500, 0 and +500 ms device trim. In monitor mode the director advanced by 250 ms at +250. The [seed comparison](qualification/seed04.jpg) uses the same two contacts and time, with seeds 42 and 109. Fresh-render checks on all 32 styles reproduced the still when the seed and time stayed the same, and changed it when either changed.
- Fourteen supplied tracks totalling 50 minutes 46 seconds passed local browser import, playback, seeking and a full optional YAMNet scan. Five were MP3 and nine AAC in M4A. An empty partial download was excluded. The full-track analyses were compared to Essentia.js RhythmExtractor2013 in a separate process with 32-second windows at 44.1 kHz. The studio does its own local rhythm inference. It compares repeating patterns, uses a Viterbi path over candidate attack times and evaluates three- and four-beat accent patterns. It does not ship Essentia or BeatNet weights.
- Twelve of 14 global tempo estimates were within 1 BPM of the median of rounded window estimates. Two mixed-meter or subdivision disagreements remained. The proportion of CHROMA grid points within 70 ms of the nearest reference beat ranged from 46% to 95%. The reverse proportion ranged from 32% to 95%. The test set informed tuning. These are agreement metrics between algorithms, not ground truth or an independent measure of accuracy. No song-specific filenames or timings are used by the app.
- For an optional singing scan, ONNX Runtime Web runs one WASM thread in a worker. The AudioSet YAMNet scores for singing, choir, yodel, chant, child and synthetic singing, rap and humming are combined with the acoustic envelope. On isolated four-second probes, maximum class scores were 0 for silence and a sine, 0.00093 for a synthetic plucked tone and 0.154 for a synthetic vowel sweep. Solar Drift had no retained singing passages. A dense mix in the supplied set also had none. False negatives are a known limitation. The app retains the acoustic estimates when no region qualifies. The model is a general audio tagger. No human labels, word timing or source separation were available to validate singer precision and recall. Demucs was left out of the mobile bundle pending measured quality and resource benefits.

## Controls, deployment and export

- Chromium dispatched two simultaneous touch identifiers with distinct pressure values, moved them independently in the painter and checked capture and cancellation. Two-finger navigation changed pan, rotation and zoom. The viewport stayed at scale one with no document scroll. A two-to-one contact transition also passed in landscape. The menu retained native touch action and selection.
- The player, favorites, presets, journeys, section changes after lifting a hand, gallery, all dances, local import and video capture passed. Linux Chromium and WebKit used Pixel 7 and iPhone 13 profiles. Service-worker tests passed at the root and a project subpath, including reload without network access, a 100-byte 206 media request, playback and gallery after rotation. Real Android Chrome, iOS Safari, installed standalone mode, physical pen hardware and external output latency still require physical devices.
- The two Mineral Wash recordings used the actual browser recorder on 0.2.1 and 0.4 with the same bundled audio, 960 × 600 viewport, Medium quality, 20-second seek and scripted constant-pressure mouse path. FFprobe counted 297 and 296 VP9 video frames respectively at 710 × 444, with 9.96 seconds of decoded Opus audio per clip. Cross-correlation against the demo placed the audio at 20.05625 s and 20.05592 s. The side-by-side MP4 uses the second take's audio and resamples frame presentation to 30 fps. The separate four-scene film is a fixed-step rendering, not a performance benchmark.

## Rendering performance

A 1280 × 800 Chromium viewport played the demo on Adaptive with software rendering on a two-CPU Linux host. Following 1.12 seconds of settling, the test dispatched circular dragging at each animation frame for 3.3 seconds. A stage draw hook measured cadence. Each scene ran once in isolation and once in a batch that overlapped other work. The batch figures show how much load can matter.

| Scene | Isolated fps | 95th percentile gap | Final render width | Batch fps |
|---|---:|---:|---:|---:|
| Nacre | 51 | 23 ms | 780 px | 39 |
| Pomegranate | 60 | 17 ms | 594 px | 52 |
| Cobalt Tides | 60 | 17 ms | 1,098 px | 58 |
| Brass Cathedral | 49 | 27 ms | 984 px | 52 |

No draw gaps exceeded 60 ms in the isolated sample. Adaptive can lose detail and long frames can still occur during loading, transitions or under heavier loads. The table uses the lightweight CPU renderer for Brass Cathedral. It excludes the optional WebGPU renderer.

Brass Cathedral uses 864 instanced elements with physical materials under WebGL 2. The optional Three.js WebGPU path adds a TSL compute pass to update per-instance emissive light. Experimental forced SwiftShader runs lost the graphics device. The final build checks the adapter before starting that pass. The forced software test verified fallback without graphics loss. That forced configuration briefly reported 13 fps at a reduced 304 × 244 buffer. Native WebGPU throughput and reliability remain unverified. Default Adaptive does not request the experimental renderer.

## Run the 0.4 checks

Run `npm ci`, `npm test` and `npm run build`. Serve production with `npm run preview -- --port 3224` and set `BASE_URL=http://localhost:3224` for player checks. Start Vite at port 3000 for the fixed frame tools. Chromium defaults to /usr/bin/chromium unless CHROME is set. The browser suite needs Playwright and system media libraries. FFmpeg is required for the comparison tools. All audio paths below refer to local files you have permission to analyze.

| Command | Check |
|---|---|
| `node tests/touch.mjs` | Multitouch, pinch, cancellation, orientation and menu scope in Chromium |
| `node tests/standalone.mjs` | Offline reload, optional classifier, range playback and gallery on a production origin |
| `node tests/device.mjs` | Opt-in Three.js WebGPU compute lighting with a software test adapter |
| `node tests/voice-check.mjs` | Classifier probe signals in a production worker |
| `node tests/sync-frames.mjs` | Check the same captured frame at three offsets, vary the seed and verify live timing on Vite |
| `node tests/paired.mjs` | Run once per build, with TAKE set to before and after |
| `COLLECTION=nocturnes node tests/dance-film.mjs` | Four new scenes rendered at a fixed 30 fps |
| `FROM=3 STYLES=4 node tests/interaction-bench.mjs 0 2 4 6` | Four new scenes under a continuous drag |
| `node tests/repertoire.mjs local-file ...` | Import, play, seek and scan local audio. Starts with a new browser profile. |
| `npx tsx tests/pulse-reference.ts local-file ...` | Optional offline comparison. Set ESSENTIA_JS to the absolute path of an independent essentia.js 0.1.3 install. |
| `npx tsx tests/timing-report.ts local-file ...` | Compare the above two outputs in the same file order. Set OFFSET for subsequent batches on all three commands. |

The following sections describe earlier builds. Their endurance and browser figures do not qualify 0.4.

# Earlier CHROMA 0.3 qualification

## Playback during a sustained drag

The slowest of the original 20 styles rose from 31 to 48 fps. Sporewood gained 21 fps and Crystal Culture gained 14 fps. Some lighter scenes slowed down, including Sunken Steps and Mineral Wash. The mean of the 20 rounded rates rose from 50.95 to 53.85 fps, while the median fell from 57 to 53. Across the runs there were 3 gaps over 60 ms in 0.2 and 7 in 0.3. Median ending buffer width fell from 1,002 to 852 pixels as Adaptive adjusted resolution.

These are short single runs of the same circular drag in headless Chromium at 1280 × 800, software WebGL, Adaptive quality and the bundled demo. Each style had 1.12 seconds to settle before 3.3 seconds of movement on animation frames. The test measures time between starts of stage draws. A requested seek can restart at the intro on a server without byte ranges. The comparison was made during optimization, before final gesture echo adjustments. Browser load, GPU, playback position and adaptive resolution affect results. Hardware display and audio latency, sustained performance on physical phones and an endurance run for this version remain untested.

Each pair reads from 0.2 to 0.3. Smaller gaps indicate smoother pacing. Width refers to the internal canvas, in pixels.

| Style | fps | 95th percentile gap (ms) | Gaps over 60 ms | Ending width |
| --- | ---: | ---: | ---: | ---: |
| Solar Silk | 50 → 53 | 26 → 31 | 1 → 1 | 656 → 548 |
| Suminagashi | 48 → 52 | 29 → 27 | 0 → 0 | 696 → 640 |
| Sunken Steps | 59 → 49 | 21 → 29 | 0 → 1 | 1002 → 568 |
| Gravity Gardens | 60 → 53 | 20 → 29 | 0 → 0 | 1002 → 788 |
| Sporewood | 31 → 52 | 44 → 29 | 2 → 0 | 454 → 666 |
| Night Orchard | 35 → 49 | 36 → 32 | 0 → 0 | 520 → 618 |
| Radiolaria | 39 → 53 | 35 → 27 | 0 → 0 | 510 → 648 |
| Glass Medusa | 39 → 53 | 34 → 27 | 0 → 0 | 822 → 884 |
| Mineral Wash | 55 → 48 | 25 → 36 | 0 → 2 | 1002 → 854 |
| Drypoint | 59 → 53 | 21 → 29 | 0 → 0 | 1002 → 1012 |
| Masquerade | 46 → 53 | 30 → 26 | 0 → 1 | 1002 → 700 |
| Clockwork Birds | 60 → 58 | 21 → 22 | 0 → 0 | 1002 → 850 |
| Folded Atlas | 59 → 58 | 20 → 23 | 0 → 0 | 1002 → 936 |
| Orbital Loom | 60 → 56 | 18 → 25 | 0 → 0 | 1002 → 1074 |
| Primordial Sea | 43 → 50 | 28 → 29 | 0 → 1 | 862 → 884 |
| Crystal Culture | 37 → 51 | 36 → 31 | 0 → 1 | 588 → 570 |
| Bandari | 59 → 58 | 18 → 25 | 0 → 0 | 1002 → 1098 |
| Baba Karam | 60 → 59 | 18 → 22 | 0 → 0 | 1002 → 1098 |
| Arab Gulf | 60 → 59 | 17 → 21 | 0 → 0 | 1002 → 1098 |
| Azeri | 60 → 60 | 19 → 19 | 0 → 0 | 1002 → 1098 |

## Eight new styles

The same drag test ran on the new collection. Sun Choir initially measured 31 fps with four long gaps. After caching flower artwork, a separate repeat measured 55 fps with two long gaps.

| Style | fps | 95th percentile gap (ms) | Gaps over 60 ms | Ending width |
| --- | ---: | ---: | ---: | ---: |
| Tidal Veil | 48 | 31 | 0 | 548 |
| Moon Harbor | 54 | 26 | 0 | 1098 |
| Sun Choir | 55 | 25 | 2 | 616 |
| Solar Corona | 58 | 25 | 0 | 780 |
| Woodblock | 52 | 31 | 1 | 728 |
| Kite Festival | 57 | 25 | 0 | 714 |
| Mirror Vault | 57 | 24 | 0 | 1098 |
| Lantern Shoal | 56 | 26 | 0 | 1000 |

## Functional checks

- TypeScript, the production build and all 16 unit tests passed. The tests include clockwise and counterclockwise circles, retraced strokes, stationary holds, paired contacts, bounded queues, musical echoes, section changes and quality locks.
- In Chromium all 28 styles produced a different still when the music position or seed changed. A fresh render at identical settings reproduced the same JPEG for every style. This check does not measure continuity during live playback.
- Live playback deferred a switch from Solar Silk to Tidal Veil until the pointer lifted. The painter recognized a loop. The guide and style gallery passed at 320 and 390 pixels wide. Chromium and WebKit passed checks with emulated phone profiles.
- Browser checks covered all nine families, local audio import, export, favorites, presets, four dance styles and recording, reloading and replaying a journey.
- The [new collection](qualification/new-styles.jpg) also has a separately rendered demo film. FFprobe confirmed 993 H.264 frames at 1280 × 800 and 60 fps with matching 16.55-second AAC audio. This fixed-step render illustrates the animation and makes no prediction about real-time playback rates.

# Earlier CHROMA 0.2 qualification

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

Run `npm ci`, `npm test` and `npm run build`. The 0.3 tests cover gesture recognition, echoes, section changes, adaptive pacing, bass onset timing, playhead interpolation, travel rate, choreography, silence, pulses, pitch, tempo changes, seeded variation, event history, contact chains and tape timing. Vite reports a large bundle warning and ignored React directives from Lucide.

Start Vite on port 3000. Set `CHROME` to your Chromium executable if necessary. Playwright browser binaries and compatible audio libraries are required for the other engines. Outputs are written under `.test-results/`.

| Command | Purpose |
| --- | --- |
| `node tests/adaptive.mjs` | Check the guide, narrow layouts, a loop and a section transition deferred during contact. |
| `node tests/interaction-bench.mjs` | Measure the original 20 styles during sustained input. Output columns give family and style indices, fps, p95 gap, gaps over 60 ms and ending buffer width. |
| `FROM=2 STYLES=3 node tests/interaction-bench.mjs 0 1 2 3 4 5 6 7` | Measure the eight new styles. |
| `COLLECTION=yes node tests/dance-film.mjs` | Render the new styles as a fixed-step film using Vite and FFmpeg. |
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
