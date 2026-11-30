# Technical recipes and pitfalls

Contents: python-pptx decks with video - editing the presenter's master deck - PowerPoint checks on macOS - R videos -
canvas capture - claude.ai Slides decks - cartoons and insets - 3D drone fly-in

## python-pptx decks with video

- Motion that plays in PowerPoint 2010 and later: a fade transition per slide; entrance effects fade, wipe and appear;
  videos that play when the slide opens or one per click. No Morph (missing in older versions).
- `slide.shapes.add_movie(mp4, x, y, w, h, poster_frame_image=png, mime_type="video/mp4")` embeds a clip with its
  poster. python-pptx writes its own `<p:timing>` for the movie: remove it and write one timing element that holds
  everything on the slide.
- Transition: `<p:transition spd="med"><p:fade/></p:transition>` placed right after `p:clrMapOvr` (or after `p:cSld`
  when there is none); the slide's `p:timing` goes right after the transition.
- Timing XML (namespace `p`; every `p:cTn` needs an `id` unique on the slide):
  - `p:timing / p:tnLst / p:par / p:cTn[dur="indefinite" restart="never" nodeType="tmRoot"] / p:childTnLst` holds
    the main sequence and, after it, one `p:video / p:cMediaNode[vol] / p:cTn[fill="hold" display="0"]` (with a
    `p:cond delay="indefinite"`) + `p:tgtEl / p:spTgt[spid]` for every video that plays.
  - Main sequence: `p:seq[concurrent="1" nextAc="seek"] / p:cTn[dur="indefinite" nodeType="mainSeq"] / p:childTnLst`,
    followed by `p:prevCondLst` (`evt="onPrev"`) and `p:nextCondLst` (`evt="onNext"`), each targeting `p:sldTgt`.
  - Slide-start group: an outer `p:par / p:cTn` whose `p:stCondLst` has `p:cond delay="indefinite"` and
    `p:cond evt="onBegin" delay="0"` containing `p:tn val="<mainSeq id>"`; inside, a `p:par / p:cTn` with
    `p:cond delay="0"` holds the effects. The first effect has `nodeType="afterEffect"`, the next ones `withEffect`
    with cumulative delays.
  - Click group: the same two nested `p:par / p:cTn`, with only `p:cond delay="indefinite"` on the outer one. The first
    effect has `nodeType="clickEffect"`, the rest `withEffect`.
  - Play a video from the start: `p:par / p:cTn[presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold"]`
    containing `p:cmd[type="call" cmd="playFrom(0.0)"] / p:cBhvr / (p:cTn[dur=<ms> fill="hold"], p:tgtEl/p:spTgt)`.
  - Entrance: `p:cTn[presetClass="entr" grpId="0"]` with a `p:set` of `style.visibility` to `visible` (appear:
    `presetID="1"`), plus `p:animEffect[transition="in" filter="fade"]` (`presetID="10"`) or `filter="wipe(left)"`
    (`presetID="22" presetSubtype="8"`) with its duration.
  - A `p:bldLst` with `p:bldP[spid grpId="0" animBg="1"]` for every text shape (`p:sp`) that has an entrance.
- Click clips: stack the clips at one position; the first plays with the slide (slide-start group); each click group
  makes the next clip appear and play (appear + mediacall). Build two decks: slideshow posters = first frames, print
  posters = last frames (the print deck is exported to the PDF handout).
- Measure text with the real font files (PIL `ImageFont.truetype(path, size).getlength(text)`) and audit that
  captions fit one line and titles fit their boxes. On macOS PowerPoint keeps Calibri in
  `/Applications/Microsoft PowerPoint.app/Contents/Resources/DFonts/`; Georgia Bold is in
  `/System/Library/Fonts/Supplemental/`.
- Superscript affiliation marks: `rPr.set("baseline", "30000")`. Line break inside a paragraph:
  `paragraph.add_line_break()`. Use no-break spaces inside names.
- Speaker notes as real bullets: a time-tag line, then one paragraph per sentence with `pPr marL="228600"
  indent="-228600"`, `a:buFont typeface="Arial"` and `a:buChar` set to a bullet character (U+2022), never a bullet
  typed into the text. Audit the total time against the slot.
- Credits come from a CSV next to the photos and are placed under each picture and on a credits slide. Photos without
  an open licence, or images that look AI-generated, are the user's call: say what you notice, then do what they
  choose.
- Draw options and structures as pictograms (small PNGs made in R or canvas), not clip-art.
- Set `core_properties.title / author / last_modified_by` (the python-pptx template's default author is
  "Steve Canny").
- Slide-number field GUIDs change on every build: compare decks on text, geometry and timing, not bytes.

## Editing the presenter's master deck (one slide at a time)

- Preconditions, else stop: no `~$` lock file next to the deck; the input is byte-identical (`cmp`) to the newest
  archived copy of the user's save (copy their latest save there first and check its modification time).
- Reuse the builder's helpers (fonts, colours, timing XML) by importing the builder module, and change one slide with
  python-pptx + lxml:
  - a full-bleed picture inserted at the start of `spTree` so it sits behind everything;
  - translucent bands: an `a:alpha` element inside the `a:solidFill` (e.g. 82 % opaque white);
  - a circular photo: a picture with `auto_shape_type = MSO_SHAPE.OVAL` and a symmetric crop, ringed by an oval; a
    leader line = a straight connector plus an end dot; pictograms where no real photo of the place exists;
  - callouts that fade in one after another when the slide opens (timing XML, no clicks).
- Keep every existing text box's words (only line breaks may change). Audit a signature (text, geometry, notes,
  timing, transition; slide-number fields and `grpId` ignored) of every other slide against the input.
- Smoke writes a copy under `*_TEST`; production rewrites the user's file. Afterwards the PDF and print deck are out of
  date (say so); slides the user hid are left out of the PDF.

## PowerPoint checks on macOS (AppleScript)

- First check `tell application "System Events" to (name of processes) contains "Microsoft PowerPoint"`; a
  `tell application "Microsoft PowerPoint"` block launches it.
- `open -a "Microsoft PowerPoint" deck.pptx`, then count slides and
  `count effects of main sequence of timeline of slide k`.
- Do not name an AppleScript variable `out` (reserved in PowerPoint's dictionary).
- PDF export: `save active presentation in "<HFS path in ~/Downloads>" as save as PDF` (other folders may fail
  silently because of the sandbox); wait for the file (it can take more than 60 s), then
  `close active presentation saving no`, quit if nothing else is open, and move the PDF.
- Never leave PowerPoint holding the user's file; close without saving.

## Videos (R + ffmpeg)

- Render frames with ragg; encode with `libx264 -pix_fmt yuv420p -crf 18 -preset slow -movflags +faststart -an`;
  write first/last frame PNGs as posters; audit codec, size and frame count with ffprobe.
- Clips cut from one timeline must share their boundary frames (audit by md5) when they play one per click. A wipe from
  one view to the next during the first ~0.8 s of a clip makes a clean scene change.
- ragg cannot draw PowerPoint's Calibri (only its ligatures render) -> use Arial in R frames (canvas can use Calibri).
- Keep R scripts ASCII; write special characters as `\u` escapes (see the escape pitfall in `canvas.md`).
- Named-vector traps: `c(xmin = x)` with a named `x` gives "xmin.X" -> `unname()`; `sf::st_bbox()` needs the names.
- `adjustcolor()` is not vectorised in alpha -> `rgb(..., alpha = vec)`. `data.table::fread` reads "304" as an
  integer -> `colClasses`.
- `nativeRaster` stores pixels row by row: build it with `dim(v) <- c(h, w)`, never `matrix(..., byrow = TRUE)`, which
  transposes the image. Audit a generated texture against its source raster (correlation).
- On an 8 GB machine free big rasters (`rm`, `gc()`) and render videos one after another, not in parallel.

## Canvas capture (headless Chrome; details in `canvas.md`)

- `capture_canvas.mjs` needs only Node >= 22 (global `WebSocket` and `fetch`), Chrome or Chromium and ffmpeg. It
  starts `--headless=new --remote-debugging-port=0` with a throw-away `--user-data-dir`, reads the port from
  `DevToolsActivePort`, sets `Emulation.setDeviceMetricsOverride` (exact size, scale 1), navigates to the file URL,
  waits for `window.animReady` and the fonts, then per frame runs `Runtime.evaluate` with
  `renderAt(t); canvas.toDataURL('image/png')`.
- Never use the user's own Chrome profile or a browser-control extension for this.

## claude.ai Slides decks

- With the Artifact tool: `read` the deck (it returns the Slides type's instructions), `list` its files
  (`scope: "files"`), then `read` with `paths` for the deck index and the slide HTML files. Uploaded images and videos
  are assets, read by their id. When editing, follow the type's own instructions (file layout, publishing).
- In an inline-style deck, click builds are attributes on pinned children (`data-build-in="fade|rise|pop|left|scale
  <n> [auto]"`, `data-build-out` to leave) and transitions are set per slide (`data-transition="fade|magic"`; magic
  moves an element with the same id from one slide to the next). Check the type's current instructions before relying
  on these names.
- Canvas animations live in `<x-embed>` (16 KB each, at most 8 per slide); videos are a poster image with a
  `data-video` pointing to the uploaded clip.
- Notes are plain text in the slide's `<aside>`, with time tags and "[click]" cues.
- Not verified: what exporting such a deck to PowerPoint or Google Slides does to live embeds. Check before promising
  a PowerPoint copy of a Slides deck; capturing the embeds to MP4 is the safe route.

## Cartoons and insets

- Cartoon sprites and walker state: `animation.md` section 6.
- Zoom inset: draw a box around the small feature, a connector from the box to a panel, and the panel growing out of
  the box; draw the zoomed map into the growing frame (do not scale a bitmap, or it blurs).

## 3D drone fly-in (Blender, headless)

- Run `blender -b --factory-startup -P script.py -- args` with the engine "BLENDER_EEVEE" (`BLENDER_EEVEE_NEXT` in
  some 4.x versions). R's rgl needs XQuartz on macOS; Blender does not.
- Inputs prepared in R or Python: a terrain lattice (DEM x vertical exaggeration ~1.6), a texture image mapped with
  generated coordinates (no UV unwrap), tree points instanced from a few low-poly variants (~170,000 crowns render at
  ~1-2 s per 1512 x 1080 frame), structure solids, camera and car keyframes, anchor points.
- Imagery and forest layers can come from Google Earth Engine (e.g. a Sentinel-2 dry-season median and a forest
  map). Downloads need the user's permission: state source, file and size, and keep them in their own folder.
- Blender writes `world_to_camera_view` positions of the anchors per frame (before keyframing the camera); R draws
  cartoons and labels on the rendered frames. Audit a pinhole model rebuilt in R against Blender (<= 1 px).
- Look fixes that mattered: stretch satellite colour at the 1-95 % percentiles with gamma ~0.55; dry-season imagery
  shows bright ground under leaf-off forest -> blend the forest floor towards dark green and fade the blend and the
  tree density towards the edge of the data box; thin path lines; a 2D map -> nadir 3D cross-fade at matching width;
  the proposed structure "pops" with a small overshoot; animals end standing so the last frame (the print poster)
  shows them; a light haze towards the top of oblique views.
