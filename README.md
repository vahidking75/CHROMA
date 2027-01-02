# CHROMA 0.5 · The Living Canvas

A local music player and generative art studio for mobile and desktop. Press **Play** for *Solar Drift*, an original 84-second instrumental created with Sound. Use **Import audio** for a local track you have permission to use. The browser processes the audio on the device.

[Desktop](qualification/living-desktop.jpg) · [Portrait](qualification/living-mobile.jpg) · [Browse the new worlds](qualification/living.jpg) · [Read the 0.5 audit and engineering notes](docs/LIVING-CANVAS.md) · [Explore four 0.4 scenes](qualification/nocturnes.jpg) · [See the 0.3 collection](qualification/new-styles.jpg) · [View the four dances](qualification/dances.jpg) · [See the original 16 styles](qualification/styles.jpg) · [Compare musical moments and seeds](qualification/compare.jpg) · [Read the test report](QA.md)

## Run locally

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev` and open the address Vite prints. For a production build use `npm run build` and serve `dist/` over HTTPS at the root or a project path ending in a slash. The production service worker caches the player, gallery and demo. The singing model and WebAssembly runtime cache on first use. A production build can be installed from a supporting browser. Use HTTPS or localhost for AudioWorklet and Web Crypto. The studio includes its fonts, gallery, demo and demo analysis.

The prebuilt web archive includes a local launcher. After extraction, run `node scripts/start-chroma.mjs` from its top-level directory and open http://127.0.0.1:4173/. No package installation is required for that archive. The static files in `dist/` can also be hosted directly on an HTTPS server.

## Start a session

1. **Ocean of Dreams** opens with Luminous Drift. Press Play, then draw a circle to turn the current. Select the large world title to search the gallery by style, mood, medium, movement, complexity or interaction. The preview cards under the search bar switch styles. The strip below the canvas title scrolls horizontally.
2. **For this song** offers five choices based on the vocal and energy levels when you open the gallery. **Recent** remembers the last twelve styles selected long enough to show on screen. Tap the heart to add the current style to Favorites.
3. **Surprise me** explores a different family. **Mutate** keeps the family, style and palette while varying the seed, motion and event rates. Open Creative controls for one-step undo. **Mood Journey** changes the palette mix and framing with the music. Enable Follow sections separately to change styles.
4. Save a composition in **Presets**. Use its arrow to download a small JSON file for sharing. **Import preset** adds a saved file and the wand remixes a recipe. The filters describe the character of each family. No music is included.
5. **Journal** stores a still, seed and playback time locally. Return to a moment with its original song loaded or reuse the settings with any track. Live paint and simulation history are visible in the still. Use Journeys to record the gestures themselves.
6. Import several tracks in one selection to build a temporary queue. Use Previous or Next or open the track name to browse it. With repeat off, playback advances to the following track. Reloading clears the queue.
7. Enter performance mode with **F** or the expand button. The small transport at the top offers play, journal capture and recording setup. Recording supports 5, 10, 15 or 30 seconds. On browsers without a fullscreen API, the controls still collapse.

## Scenes from 0.4

- In **Liquid Alchemy → Nacre**, pull the membrane and leave pearls orbiting the centre. The lines crowd into bright folds as the voice and bass swell.
- In **The Singing Biosphere → Pomegranate**, tap along the shore to plant trees. Melodic rises lift the sun above the ridges. The canopy reflects in the moving water.
- In **The Infinite Painter → Cobalt Tides**, draw with two fingers to paint trails through a starry sky. Your stars keep moving after you lift your fingers.
- In **Impossible Geometry → Brass Cathedral**, pull the camera through a tunnel of metal ribs. Bright attacks split the pattern. When available, **Creative controls → WebGPU lighting** enables experimental compute lighting. WebGL 2 and Canvas 2D work without this option.

## Find a performance

1. Click a thumbnail to switch families. Select the family name above the strip to open the gallery and choose a style. The heart remembers the style. **Presets** saves a named recipe with its seed, composition and creative settings.
2. Leave **Auto** on for music-directed movement, light and detail. In **Creative controls**, try a different personality, adjust surprise frequency, touch strength and evolution speed, or set a seed. **Music analysis** shows the current direction, live bands and evidence behind estimates. Select a section to jump to it.
3. Tap near something moving, drag, hold for a moment, return to the same area, or add another finger. Pinch to zoom. Try **Fullscreen** to hide the interface. Touch the upper-right corner to exit. Space toggles playback, arrows change family, F toggles fullscreen and Escape closes a sheet or exits.
4. **Surprise me** changes the family, seed and settings. For variations on the current style, enable **Discovery mode** under **Journeys** and turn on repeat in the player. Each wrap changes the seed.
5. **Journeys → Record journey** restarts the song and stores settings and normalized gestures against its timeline. **Stop and save** finishes the take. Pausing, seeking, switching tracks or starting an export also ends a take. Replay from **Journeys** with the original audio loaded. Saved takes contain no audio. Live inputs are ignored during replay. A new scene selection ends replay.
6. For video, choose a composition and seek to a starting point. Under **Export**, select a duration, start recording, keep the tab visible and perform on the canvas. Preview and download before closing the sheet. A recording too close to the end starts earlier. Monitor volume does not change the recorded mix.

## Listen and calibrate

Open **Music analysis** to see pulse, estimated meter, low and bright attacks, singing, sections and live levels. For a second opinion choose **Scan for singing**. The optional YAMNet model runs in its own worker. It downloads about 23 MB of local app assets on first use. The scan lasts for the current track and can be cancelled. Select **Use acoustic estimates** to go back. When a scan finds no clear singing, the acoustic response stays active. Files never leave the device.

Under **Creative controls**, use **Pulse feel** to count the same material in half-time, straight time, three beats over two or double time. This changes the visual grid and motion. The original playback speed and independent bass impacts stay fixed.

Play a passage with clear drum hits and watch the marker below **Visual timing**. Increase the offset if the marker is late, decrease it if early. The setting is stored separately on the device. It affects presentation only. Output queue depth uses Web Audio timestamps where available. It cannot tell how a browser maps media time to Bluetooth output or display latency. Recheck after changing speakers or headphones.

## Play with the music

Open the **hand icon** or press **G** for the selected style’s gesture guide. Hold still for about 0.72 seconds, swipe at different speeds or draw a closed circle in either direction. Try leading the fish in Lantern Shoal, then draw a loop to gather them. With Sun Choir, drag through the stems to bend them and circle to rotate the petals. In **Two fingers → Auto**, pinch, turn or pan to move the camera, except in the painter where both fingers draw. Choose **Draw together** for independent contacts elsewhere. Choose **Pan, rotate, zoom** to move the camera inside the painter. **Composition** resets the view. Pen pressure controls gesture strength. Up to eight gesture locations can keep influencing a family as the music returns to earlier motifs.

Tap near a beat for a stronger accent. Gestures soften in quiet passages and can echo on upcoming beats as the music builds. **Music analysis** shows the last gesture and its musical context.

Turn on **Creative controls → Follow sections** to let the music change styles within the current family. This is independent of Auto and starts off. The studio looks for section changes at least seven seconds apart and uses the next beat when it falls within 460 ms. Energy, rising intensity and voice estimates guide its choices. Returning motifs can bring back an earlier style. Changes wait while playback is paused or your hand is down. A recorded journey saves those changes along with your gestures.

**Adaptive** quality tracks slow frames and remembers a rendering scale for each style during the session. It reduces detail and resolution under load and restores them gradually. The painter keeps its canvas when resolution changes. Check the frame rate and longest recent frame in **Music analysis**. Select a fixed quality under **Creative controls** if you prefer a constant resolution.

## Sixteen families and 46 styles

| Family | Styles | Try this |
| --- | --- | --- |
| Liquid Alchemy | Solar Silk, Suminagashi, Tidal Veil, Nacre | Drag against a current, then hold to feed a ring of bubbles. |
| Infinite Dream Realms | Sunken Steps, Gravity Gardens, Moon Harbor | Steer past the terraces or hold to approach a gate. |
| The Singing Biosphere | Sporewood, Night Orchard, Sun Choir, Pomegranate | Plant a flower near a passing moth and watch the canopy. |
| Cosmic Anatomy | Radiolaria, Glass Medusa, Solar Corona | Pull the arms of a radial body or coax a second bell from the first. |
| The Infinite Painter | Mineral Wash, Drypoint, Woodblock, Cobalt Tides | Paint over a fading wet edge or score an angular print. |
| Psychedelic Carnival | Masquerade, Clockwork Birds, Kite Festival | Tap a performer to redirect the moon or lift a bird out of step. |
| Impossible Geometry | Folded Atlas, Orbital Loom, Mirror Vault, Brass Cathedral | Drag across hinged leaves, then hold to break the alignment. |
| Microscopic Universe | Primordial Sea, Crystal Culture, Lantern Shoal | Draw two groups together and revisit their point of contact. |
| Persian Dance | Bandari, Baba Karam, Arab Gulf, Azeri | Tap near the lead or a supporting dancer to cue a flourish. |
| Psychedelic Odyssey | Mycelium Valley, Spore Mandala | Plant a mushroom or twist the petal tiers. |
| Infinite Descent | Crystal Rift, Spiral Galaxy | Drag the vanishing point and create smaller portals. |
| The Mind Within | Paper Memories, Celestial Lake | Release a folded bird or a planet above the meditating figure. |
| Ocean of Dreams | Luminous Drift, Manta Ballet | Steer a jellyfish or manta, then summon a companion. |
| Living Metamorphosis | Glasswing, Coral Crown | Rotate the organism and tap a second location to grow another. |
| Impossible Architecture | Sky Stair, Folding City | Lift the structure and rearrange its tiers. |
| The Painter’s Universe | Oil Ribbons, Water Garden | Draw two independent strokes or plant a pigment wash. |

## Dance with the track

Select **Persian Dance** at the right end of the strip. Pick a dance at the top of the stage. Leave **Auto** on for tempo following. On narrow landscape screens the choices move to the left. Use **Creative controls → Quality → Adaptive** for automatic resolution changes.

- **Bandari · بندری** uses shoulder shimmies, rolling wrists and a buoyant step.
- **Baba Karam · بابا کرم** combines low knee bends, hat gestures and a forward lean.
- **Arab Gulf · عربی خلیجی** uses lateral sways, head turns, long hair and broad sleeves.
- **Azeri · آذری** emphasizes upright posture, long arm lines and quick lifted steps.

These are stylized procedural interpretations. The characters use original 3D meshes, joint rotations and two-bone leg placement. A six-state animation graph in `worlds/choreography.ts` selects movement phrases over eight counts. Musical cues influence the choices. The first 1.3 beats blend from the last phrase. The other dancers answer on a delay. Touch, bass, anticipation and vocal estimates modulate the pose between transitions. The stage draws trails from projected wrist positions, expanding floor rings and a backlight.

## How the music reaches the artwork

- **Audio and analysis** live in `src/audio.ts`, `analysis.ts`, `analyze.worker.ts` and `public/meter.js`. A stereo playback path feeds the monitor and recorder separately. A 22.05 kHz mono analysis copy goes through overlapping FFT windows. The live analyser supplies six bands and the worklet measures level changes.
- **Musical inference** in `score.ts` and `listen.ts` estimates local pulse, downbeats, accent templates, voice-like runs, tonal movement, simple chords, texture, energy changes, section boundaries and recurring signatures. A missing estimate stays uncertain. Confidence values express heuristic support, not calibrated probabilities.
- **Timing** in `pulse.ts` follows the media playhead and catches low-frequency attacks on a 5 ms analysis hop. The bass envelope peaks 14 ms after a detected attack. Its decay shortens as tempo increases. It can fire off the beat grid. Auto integrates changing local tempo into travel distance. The beat grid drives step placement separately.
- **Direction** in `director.ts` builds a continuous musical clock, anticipates the next section, and blends seeded regions. A returning signature shares a region with an earlier appearance while allowing different details. `genome.ts` defines family traits and personalities. `novelty.ts` uses the last two scheduled events, track-wide counts, musical opportunities and cooldowns. History is scoped to a schedule and the current session.
- **Interaction and simulation** use `surface.ts`, `gestures.ts` and the individual modules under `worlds/`. Recent contacts combine into bounded, decaying fields. The field, the current musical state and each family's own rules drive outcomes. Examples include pressure feedback, branch responses, paired cellular forces and a persistent paint surface.
- **Rendering and storage** use `engine.ts`, `journey.ts`, `record.ts`, React, Canvas 2D, WebGL2 and Three.js. The adaptive renderer changes resolution and scene detail. IndexedDB stores recipes, favorites, journey data and a bounded analysis cache. Clear site data to remove all local saves. The 0.5 audit is in [Living Canvas](docs/LIVING-CANVAS.md). The original audit is in [AUDIT.md](AUDIT.md). [DESIGN.md](DESIGN.md) describes the first iteration.

## Limits

Audio imports depend on browser codecs, a 150 MB file limit and available decode memory. A steady instrument can resemble a voice. The strongest pitch may be a harmonic. A local three- or four-beat accent estimate can be uncertain. The pattern display folds into four beats. Tempo can be ambiguous, and form and expressive readings are artistic estimates. Singing estimates can miss vocals or confuse instruments with voices. There is no stem separation or trained emotion classifier.

Motion and flash controls reduce stimulation. They cannot guarantee safety for photosensitive viewers. When WebGL2 is unavailable, the GPU scenes use software renderers. Adaptive and Low also select them on detected software WebGL. They use sampled liquid fields, layered parallax scenery and depth-buffered geometry. With WebGL2 available, Medium, High and Ultra retain the full shader versions. Switching quality can change the appearance. Adaptive rendering, live analyser smoothing, pointer sampling, frame-dependent feedback and canvas size can change individual replay frames. For a fixed copy of a performance use video capture. MediaRecorder requests 30 FPS at the current canvas size. Frame delivery and support for WebM or MP4 depend on the browser.

See [QA.md](QA.md) for observed performance, open qualification work and reproduction commands. See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for licenses.
