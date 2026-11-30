# Animation for scientific talks: planning, motion vocabulary, timing, pipelines

Animation is the explanation (SKILL.md section 2): each method step is shown happening, built from the real data,
rendered frame-exact, and either played live (claude.ai Slides) or embedded as MP4 (PowerPoint).

Contents: 1 Plan - 2 Motion vocabulary - 3 Timing and easing - 4 Click clips - 5 Pipelines - 6 Cartoon animals -
7 3D drone fly-in - 8 Checks - 9 Templates

## 1. Plan an animation (with the user, before coding)

1. Write the step as **input -> operation -> output** ("N plots -> split into k folds, each held out once, repeated R
   times -> one cross-validated score per model"). The operation is what must move.
2. Pick the motion from section 2. If nothing there fits, invent one that makes the operation literal (things that
   are selected light up, things that are combined fly together, things that are repeated count up) and prototype it.
3. Write a beat sheet against the notes, one beat per sentence. Example, a sampling-design slide (~25 s of talk):

   | s | what appears | the speaker says |
   |---|---|---|
   | 0.1-0.6 | study-area outline | "We laid a grid over the study area" |
   | 0.5-2.0 | plots pop in, counter 0 -> N | "and sampled N plots" |
   | 2.4-3.6 | one plot zooms out along a dashed line to its layout with three subplots | "each with three subplots" |
   | 0.4-1.6 (parallel) | a timeline draws; two survey markers | "surveyed twice, in the dry and the wet season" |
   | 3.4-4.5 | legend of the response groups | "split into three response groups" |
   | 4.4-5.0 | closing line "2 seasons x 3 groups = 6 response sets" | (pause) |

4. Decide the trigger: **autoplay** (builds within ~5 s, then holds) or **clicks** (one timeline cut into clips,
   section 4). Clicks suit processes with one sentence per stage; autoplay suits a single idea.
5. Size to the slot on a 16:9 slide: under a title 1664 x 628 (record at 1920 x 724); full width under a title
   1920 x 802; beside a table 1512 x 1080; a workflow strip 1920 x 780. 30 fps; `--smoke` at 10 fps, half size.
6. Prototype one still (`?t=`) or a 3-s clip; the user approves the look before the whole set is made.

## 2. Motion vocabulary: which motion explains which step

| Step in the talk | Motion that shows it | Engine |
|---|---|---|
| Where the study is | zoom from the global range to a study-area box; the side caption changes per beat | R / canvas |
| Landscape context | full-bleed photo; tinted overlays fade in per click (protected area, villages, boundary) | slide builds |
| The problem | one forest grows, roads cut it, the blocks split and recolour; area labels and a numbers box | R |
| A question or analogy | a route draws itself on a map, a pin drops with a bounce, the answer pops on click; a crosshair scans a raster | canvas |
| Many tools, one idea | a central word scales in; nodes pop one per click with connectors; a transition rearranges them around the new concept | builds + magic transition |
| Workflow overview | stage cards rise in reading order and arrows draw; per click a dot runs along the arrow, the stage lights, its "operation -> output" panel appears; finished stages get a tick | canvas (`example_workflow.html`) / R |
| Sampling design | study polygon; plots pop in with a count-up; one plot zooms out to its layout; the survey timeline draws with season markers; a closing equation | canvas |
| Occurrence data | sightings fall onto the map; one snaps to its grid cell; a box shows how far a coordinate may be off | R |
| Predictors, counted | groups appear with count-ups and tile grids, "+" signs, "= 24"; brackets define the predictor sets | canvas |
| Predictors, stacked | isometric layers drop in one at a time with group brackets, a highlight sweeps one layer, the stack collapses into one grid cube with a legend | canvas (isometric) / Blender |
| Variable selection | all tiles shown; dropped ones fade, kept ones turn accent; a counter counts down (24 -> 8) | canvas |
| Candidate models | an equation builds term by term (models x settings = candidates); tile grids of the settings; a hybrid pipeline of boxes and arrows | canvas |
| Algorithms compared | cards pop with overshoot; inside each a mini-illustration builds (points + fitted line; a tree grows nodes then leaves; several trees -> "mean"; boosting with shrinking error bars); a complexity axis grows underneath | canvas |
| Cross-validation | points scatter, then sort into fold columns; the held-out fold steps along; a repeat counter races; metric chips; a count of refits | canvas (`example_cv_folds.html`) |
| In-sample vs cross-validated | dumbbell: each in-sample dot slides to its cross-validated value; the best model gets a band | canvas |
| Model to map | bars fade; their cells fly (ease-in-out) to their map positions and recolour; the outline draws; the area counts up | canvas |
| Map + uncertainty | cells appear in waves inside the outline; bootstrap maps stack behind; a hot-spot grid lights | canvas |
| Habitat model | predictor thumbnails fly into a model box, the suitability map wipes in | R |
| Resistance | dots run along the suitability -> resistance curve; the map recolours; roads flash to maximum resistance | R |
| Least-cost path | a cost wave spreads from a core, stalls at a highway, then the path draws and a cartoon walks it | R |
| Circuit theory | random walkers step by conductance, visits accumulate into a heat map, cross-fade to the computed current | R |
| Paths between areas | paths grow from the cores, line width by strength; insets zoom where paths are short; cartoons walk | R |
| The key site | the 2D map cross-fades into a 3D drone fly-in; the proposed structure pops; animals cross | Blender + R |
| From map to action | cross-sections of the options (overpass, underpass, canopy bridge) with animals crossing, one per click, then an overview | R / canvas |
| Title or chapter cover | a grid of rounded tiles growing in a diagonal wave with a slow colour shimmer (an ambient loop is fine here) | canvas |
| Continuity | the same photo or object moves from one slide to the next | Slides magic transition / matched frames |

## 3. Timing and easing (numbers that worked)

- Entrance of an element: 0.4-0.6 s ease-out cubic, rising 16-18 px or scaling from 0.5. Travel: 1.4-1.6 s
  ease-in-out. Pops for emphasis: 0.25-0.5 s ease-out-back (overshoot 1.70158). Smoothstep is fine for pans.
- Stagger: cards 0.42-0.45 s apart; many dots 0.004-0.012 s apart (one wave over ~1.5 s); grid tiles by
  (row + col) x 0.07-0.12 s; a whole card group within one second of the slide arriving.
- Count-ups take ~1-1.5 s, start with the element's fade-in and end exactly on the value (`K.count`).
- Arrows and connectors start 0.3-0.4 s after the box they leave; a line never appears before the boxes it joins.
- Autoplay builds finish in 4-7 s; a long cycle (100 cross-validation repeats) may run while the speaker talks, then
  settles.
- Hold at least 1-2 s at the end of every clip. Click clips of 9-10 s worked for a five-step workflow with maps; the
  canvas workflow example uses 2.2 s per stage; autoplay map videos ran 12-22 s; a drone fly-in 21 s.
- Cartoon walkers: at most ~5 steps per second, or the legs flicker.

## 4. Click clips (one timeline, cut into clips)

- Render one timeline and cut it at `TB = [0, b1, b2, ...]`. Clip k covers [TB[k], TB[k + 1]] with both ends
  included, so the last frame of clip k is the first frame of clip k + 1 (same t, identical pixels; audit by md5).
- Each clip ends on a finished picture (it is the poster until the next click): the stage just explained stays lit
  with its panel; the handover (fade, tick, dot to the next stage) happens at the start of the next clip. See
  `example_workflow.html` (`lit()` and `panel()` fade out only after the next boundary).
- PowerPoint: stack the clips at one position; the first autoplays with the slide, each click makes the next one
  appear and play (timing XML in `technical.md`). Slideshow posters = first frames, print posters = last frames.
- claude.ai Slides: canvases autoplay when their slide arrives, and click pacing comes from builds of ordinary
  elements next to them. A click-paced canvas (or several embeds revealed by builds) is untested there: preview it in
  the Slides viewer before relying on it.

## 5. Rendering pipelines

- **HTML canvas** (diagrams, processes): `templates/canvas/canvas_kit.js` + `capture_canvas.mjs`; see `canvas.md`.
  The same page plays live in a browser or a Slides `<x-embed>` and records to MP4 frame-exact.
- **R** (maps and data): base graphics on `ragg::agg_png`, one PNG per frame into a temporary folder, then
  `ffmpeg -framerate 30 -i f%05d.png -c:v libx264 -pix_fmt yuv420p -crf 18 -preset slow -movflags +faststart -an`;
  copy frame 1 and frame N as `<name>_first.png` / `<name>_last.png`; audit codec, size, pixel format and frame count
  with ffprobe; delete the frames. Wrap this in one `frame_loop(video, draw_fn)` helper so every video is made the
  same way.
  - Basemap: compute the terrain/hypsometric array once per view and blit it with
    `rasterImage(..., interpolate = FALSE)`; for zooms recompute per frame. Use `nativeRaster` for full-frame images.
  - Text in R frames: use a font ragg can draw (Arial); scale sizes with `SC = W / full_width`.
  - Zoom and pan: interpolate the view centre linearly and the view width in log space, with smoothstep easing.
  - Rounded corners: paint the four corners at the end of each frame so the video matches rounded picture frames.
  - Log every number drawn to a `*_numbers.csv` with its fact id; audit it against `facts.csv`.
  - Fix a seed per video so random walkers repeat between runs; audit the reproduced counts.
  - Memory: free big rasters after each video and render videos one after another; flags such as `--v1 --v2`
    re-render only what changed; compare unchanged videos byte for byte.
- **Blender** (3D): section 7 and `technical.md`.

## 6. Cartoon animals (vector, no image files)

- Draw them from primitives (ellipses and polygons for body and head, segments for limbs) so they scale and recolour:
  a gibbon walks upright with its arms raised, a macaque on four legs with a curled tail. Natural fur colours plus an
  accessory (a scarf) in the series colour ties each animal to its line on the map.
- A walker state per frame: position at distance d along the path; facing smoothed over a look-ahead distance (a few
  hundred metres) so it does not flip at every bend; gait phase = d / stride; alpha lowered (0.5) where the animal is
  outside its range.
- Size them for legibility, not to scale: ~56 px tall on a 1920-px frame, ~10x life size in 3D. Stride ~0.55-0.6 x
  height.
- A new species is a new body plan: prototype one still in a scratch folder and let the user approve it. For canvas
  animations, port the same shapes to canvas paths.

## 7. 3D drone fly-in (Blender)

R (or Python) prepares the scene files: a terrain lattice, a texture image, tree points, structure solids, camera and
car keyframes, and anchor points. Blender renders the frames and writes the anchors' screen positions; R composites the
2D intro, the cross-fade, cartoons, labels and a title band; ffmpeg encodes. Audits: the site choice matches the data,
the texture correlates with its source image, the camera clears the terrain, a pinhole model rebuilt in R matches
Blender's projection, walkers stay on screen, numbers come from facts. Roughly 10 minutes for 525 frames at
1512 x 1080 on a laptop. Recipe and pitfalls in `technical.md`.

## 8. Checks before the deck

- Extract a frame grid (`ffmpeg -ss t -frames:v 1` at 6-9 times, tiled with PIL) or canvas stills (`--still t`) and
  look at them at full size: overlaps, labels cut at edges, colours melting into the background, artefacts (box edges,
  transposed images), empty or half-built poster frames, clip boundaries that look empty.
- Canvas captures write `<out>_capture.csv` (frames, md5 of first/last frame, ffprobe check); R videos write their own
  audit CSV. Then embed and check in PowerPoint (autoplay and click counts) or in the Slides viewer.

## 9. Templates

| File | What it holds |
|---|---|
| `templates/canvas/canvas_kit.js` | timing (cl, E, EI, BO, P, PM, L), deterministic `rnd`, `count`, `fmt`, drawing (T, R, Ci, Ln, PL with arrowheads, pop, group), `setup` for live / still / capture |
| `templates/canvas/capture_canvas.mjs` | headless Chrome -> PNG frames -> H.264 MP4 clips with posters and an md5/ffprobe audit; `--still`, `--clips`, `--smoke` |
| `templates/canvas/example_cv_folds.html` | cross-validation: scatter -> folds -> the held-out fold steps along -> repeat counter -> count of refits (editorial look) |
| `templates/canvas/example_workflow.html` | five-stage workflow strip with one click clip per stage; loads PowerPoint's Calibri through @font-face when available (field look) |

The R, python-pptx and Blender pipelines are described as recipes here and in `technical.md`; write the scripts for
the user's data and keep them in the user's project.
