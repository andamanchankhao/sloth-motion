# Canvas animations: canvas_kit.js and capture_canvas.mjs

Canvas is the engine for diagrams and processes (workflows, equations, tile grids, folds, stacks, charts that morph).
One HTML file plays live (a browser, a claude.ai Slides `<x-embed>`) and records to MP4 for PowerPoint frame-exact,
with any font the browser can load, PowerPoint's Calibri included (R/ragg cannot draw it). Tested with Chrome 158,
Node 22 and ffmpeg 8 on macOS.

## The contract (why it works)

- **The picture is a pure function `draw(t)`** of time t in seconds. No `Math.random`, `Date` or state carried
  between frames: use `K.rnd(i)` for scatter. The same t gives the same pixels, so captures repeat exactly and click
  clips share their boundary frames.
- **Data at the top**: a `DATA` object holds every number drawn. Fill it from `facts.csv` (write the HTML or a
  `data.js` from R or Python) and log the numbers to `*_numbers.csv`, as for R videos. Never type a result into a page.
- **Logical coordinates**: draw in an `LW x LH` space (the slot size); the kit letterboxes it into the window and
  handles the device pixel ratio.
- `end`: live playback holds the last frame after `end` seconds. `?t=4.5` freezes the page at 4.5 s.
  `window.renderAt(t)` is what the capture tool calls. `window.animReady` (a Promise) makes capture wait for fonts.

## Kit API (`templates/canvas/canvas_kit.js`, exposed as `K`)

| | |
|---|---|
| `K.P(t, a, b)` | eased (out-cubic) progress 0..1 of the beat from a to b seconds: the workhorse |
| `K.PM(t, a, b)` | the same with ease-in-out (things that travel) |
| `K.E`, `K.EI`, `K.BO`, `K.cl`, `K.L` | ease-out, ease-in-out, ease-out-back (pops), clamp, lerp |
| `K.rnd(i)` | deterministic pseudo-random 0..1 |
| `K.count(n, k, dp)`, `K.fmt(n)` | count-up that ends exactly on n; thousands separators |
| `K.T(s, x, y, font, col, align, o)` | text with alpha o |
| `K.R(x, y, w, h, r, col, o)`, `K.Ci(x, y, r, col, o)` | rounded rectangle, circle |
| `K.Ln(x1, y1, x2, y2, col, w, k, dash, o)` | line drawn to fraction k |
| `K.PL([x0, y0, x1, y1, ...], k, col, w, arrow, o)` | polyline drawn to fraction k, arrowhead when done |
| `K.pop(x, y, k, fn)`, `K.group(alpha, fn)` | scale a drawing about a point with overshoot; fade a whole group |
| `K.setup({id, LW, LH, bg, draw, end})` | live loop, `?t=` stills, capture hook, restart when the slide becomes visible |
| `K.X` | the 2D context, for anything else (paths, gradients, clipping, `measureText`) |

Pattern of a beat: `const a = K.P(t, 1.2, 1.7); K.R(x, y + (1 - a) * 18, w, h, 16, C.card, a);` (the card rises 18 px
while it fades in). Stagger with `d = 0.2 + i * 0.42`. Hand over at clip boundaries as in `example_workflow.html`.

## Page skeleton (a local file, for preview and capture)

```html
<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#FFFFFF}canvas{display:block;width:100%;height:100%}</style>
</head><body><canvas id="c"></canvas>
<script src="canvas_kit.js"></script>
<script>
const DATA = { n: 120 };                      // from facts.csv
const C = { bg: '#FFFFFF', ink: '#1E3B2F', acc: '#C8402E' };
const { P, T, R } = K;
function draw(t) { T(K.fmt(K.count(DATA.n, P(t, 0.5, 2))), 100, 200, 'bold 96px Georgia', C.acc, 'left', P(t, 0.5, 1)); }
K.setup({ LW: 1920, LH: 780, bg: C.bg, draw, end: 4 });
</script></body></html>
```

Open it in Chrome to preview (it plays, then holds); add `?t=2.5` to inspect one moment.

## Record to MP4 for PowerPoint

```
node capture_canvas.mjs page.html --out videos/V9_cv --w 1920 --h 724 --smoke            # 10 fps, half size, *_TEST
node capture_canvas.mjs page.html --out videos/V9_cv --w 1920 --h 724 --clips 0,11       # one clip
node capture_canvas.mjs page.html --out videos/V10_flow --w 1920 --h 780 --clips 0,2.8,5,7.2   # click clips
node capture_canvas.mjs page.html --out figures/V9_cv_t6 --w 1920 --h 724 --still 6      # one PNG
```

- Writes `<out>.mp4` (or `<out>_clip<k>.mp4`), `_first.png` / `_last.png` posters per clip and `<out>_capture.csv`
  (t0, t1, frames, md5 of first/last frame, ffprobe check). Exits 1 if a clip boundary differs or ffprobe disagrees.
- Needs Node >= 22 (global `WebSocket` and `fetch`; no npm packages), Google Chrome or Chromium and ffmpeg. Chrome is
  found at the usual macOS, Linux and Windows locations; otherwise pass `--chrome <path>` or set `CHROME_PATH`. Pass
  `--ffmpeg <path>` if ffmpeg is not on the PATH (ffprobe is expected next to it).
- Chrome runs headless with a throw-away profile (never the user's own) and is closed at the end. Speed: 331 frames at
  1920 x 724 in ~7 s.
- Embed the MP4 exactly like any other clip (posters, autoplay or click timing; `technical.md`).

## In a claude.ai Slides `<x-embed>` (live)

- The embed is a small sandboxed page pinned on the slide, e.g.
  `<x-embed style="position:absolute;left:128px;top:272px;width:1664px;height:628px"><style>...</style><canvas id="c"></canvas><script>...</script></x-embed>`.
- Inline the kit into the script (no external files): with comments stripped it is ~4.8 KB; the whole embed must stay
  under 16 KB, and a slide takes at most 8 embeds. The kit restarts t when the slide becomes visible.
- Fonts: name the deck's face with fallbacks (for example `Prompt, Tahoma, sans-serif`) and check the result in the
  Slides viewer.
- Everything outside the embed (title, kicker, footer, notes, builds, transitions) follows the Slides type's own
  instructions, which arrive when that deck is read.

## Fonts

- Installed fonts just work (Georgia, Arial, anything in the system or user font folders).
- On macOS, PowerPoint's Calibri is not installed system-wide. Load it by file URL and wait for it:
  ```html
  <style>@font-face{font-family:'Calibri';src:url('file:///Applications/Microsoft%20PowerPoint.app/Contents/Resources/DFonts/Calibri.ttf')}
  @font-face{font-family:'Calibri';font-weight:bold;src:url('file:///Applications/Microsoft%20PowerPoint.app/Contents/Resources/DFonts/Calibrib.ttf')}</style>
  <script>window.animReady = Promise.all(['30px Calibri','bold 30px Calibri'].map(f => document.fonts.load(f).catch(() => null)));
  window.animReady.then(() => K.setup({...}));</script>
  ```
  (`example_workflow.html`). Ligatures (ffi, fl) and bold render correctly. Without PowerPoint the page falls back to
  Arial. On Windows, Calibri is a system font.

## Pitfalls

- Set `bg` in `K.setup`: a transparent canvas turns black in the MP4.
- Text drawn before its font has loaded falls back silently; use `window.animReady` and look at a still.
- Canvas text does not wrap: break lines yourself; measure with `K.X.measureText`.
- Keep `draw()` cheap (a few ms): precompute layouts (scatter positions, fold assignment) once, outside `draw`.
- The width and height of the video must be even (the tool rounds).
- Keep sources ASCII and write special characters as escapes (`'\u2192'` for an arrow, `'\u00d7'` for a times sign).
  Some tool pipelines decode `\uXXXX` escapes while writing a file, so a typed escape can land as a literal glyph:
  write such lines with a small script (for example Python `chr(92) + "u2192"`) and check the file with
  `LC_ALL=C grep -c '[^ -~<TAB>]' file`, which must print 0.
- A clip that ends mid-transition makes a poor poster: end every clip on a finished picture (animation.md section 4).
