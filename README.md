<p align="center">
  <img src="assets/logo.png" alt="sloth-motion logo: a clay sloth hanging from a branch, with motion lines" width="260">
</p>

<h1 align="center">sloth-motion</h1>

<p align="center">
  <b>Animation-first scientific talks, built with Claude.</b><br>
  Every method step explained by motion. Every number on screen traced to your data.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2F6B3F"></a>
  <img alt="Agent Skill for Claude Code and claude.ai" src="https://img.shields.io/badge/Agent%20Skill-Claude%20Code%20%7C%20claude.ai-C8603F">
</p>

---

**sloth-motion** is an Agent Skill: a folder of instructions, references and tools that Claude loads when you ask
for a talk. It turns Claude into a co-author for presentations in which the methods *move*: points sort into
cross-validation folds, predictor layers drop onto one grid, a cost wave stalls at a highway, a chart flies apart into
a map. Claude plans each animation with you, prototypes the look, renders frame-exact clips from your real outputs,
builds the deck by script and checks it in the software it will be shown in.

<p align="center">
  <img src="assets/previews/cv_folds.gif" alt="Animation: 120 plots scatter, sort into 10 fold columns, the held-out fold steps along while a repeat counter runs to 100, then 1,000 model refits are counted" width="860"><br>
  <sub><b>Cross-validation, explained by motion.</b> One HTML file: plays live in a browser and records to MP4 for PowerPoint.</sub>
</p>

<p align="center">
  <img src="assets/previews/workflow.gif" alt="Animation: five workflow cards (Sightings, Habitat, Resistance, Paths, Flow) rise one by one; each stage lights up in turn with its operation and output" width="860"><br>
  <sub><b>A workflow that advances one click per stage.</b> Cut into click clips whose boundary frames match exactly, so a click never jumps.</sub>
</p>

## Why animation

A method slide usually shows a diagram and asks the audience to imagine the process. An animation shows the process
happening, and the speaker narrates over it. sloth-motion treats that as the default: a static method slide is the
exception. Eight principles keep it honest:

1. **Start from the process, not the picture**: write each step as input -> operation -> output, and animate the operation.
2. **One beat per spoken sentence**: builds finish in 4-7 s, then hold while you talk.
3. **Real data in every frame**: counts, maps and positions come from your outputs; illustrations are labelled as such.
4. **One accent colour marks what matters now**: the held-out fold, the kept variable, the active stage.
5. **Every clip ends on a finished picture**: it is the poster on screen until the next click, and the page in the PDF.
6. **Continuity**: the same map frame and the same objects carried from slide to slide.
7. **Exciting but credible**: eased and staggered, never flashing.
8. **Check frames, not code**: look at stills of every animation before it goes into the deck.

## What it does

- **Plans the motion with you.** For each method step Claude picks a motion from a vocabulary of about 25 patterns
  (sampling designs, raster stacks, variable selection, model grids, cross-validation, chart-to-map morphs, cost waves,
  random walkers, zoom insets, 3D fly-ins, ...) and writes a beat sheet against your speaker notes.
- **Prototypes before producing.** One still or a three-second clip; you choose; then the whole set is made.
- **Renders from your data.** Numbers flow from a `facts.csv` into every frame and slide, count-ups land exactly on the
  value, and every placed number is logged.
- **Builds the deck by script.** PowerPoint through python-pptx with embedded MP4 clips (autoplay, or one clip per
  click, with effects that work in PowerPoint 2010 and later), or a claude.ai Slides deck with live canvas animations.
- **Checks what the audience will see.** Frame grids, md5-matched clip boundaries, ffprobe checks, the deck opened in
  PowerPoint and exported to PDF, and an honest list of what has not been verified yet.
- **Respects your edits.** Decks and speaker notes you changed by hand are archived, compared and never overwritten.

| Engine | Best for | Output |
|---|---|---|
| HTML canvas + `canvas_kit.js` | diagrams and processes: workflows, folds, stacks, equations, morphs | live in a browser or claude.ai Slides; MP4 through `capture_canvas.mjs` |
| R (ragg + ffmpeg) | map animations from rasters and vectors: paths, cost waves, walkers | MP4 with poster frames |
| Blender (headless EEVEE) | 3D terrain fly-ins to a key site | rendered frames composited in R, then MP4 |
| python-pptx | assembling the PowerPoint deck: clips, builds, notes, posters | .pptx and a PDF handout |

## Install

**Claude Code, as a plugin**

```
/plugin marketplace add andamanchankhao/sloth-motion
/plugin install sloth-motion@sloth-motion
```

**Claude Code, as a personal skill**

```bash
git clone https://github.com/andamanchankhao/sloth-motion.git
cp -R sloth-motion/skills/sloth-motion ~/.claude/skills/
```

Copy it into a project's `.claude/skills/` folder instead to use it in that project only.

**claude.ai**

Download `sloth-motion.zip` from the [latest release](https://github.com/andamanchankhao/sloth-motion/releases/latest)
and upload it as a custom skill under Settings > Capabilities. Planning, motion design and live canvas animations
work there; recording MP4 clips needs a computer with Chrome and ffmpeg (see Requirements).

## Use

Ask for a talk, a deck or an animation; the skill loads by itself. You can also call it by name: `/sloth-motion`, or
`/sloth-motion:sloth-motion` when it is installed as a plugin.

> Make a 12-minute conference talk from the results in `outputs/`. Animate every method step. I will present from
> the venue PC.

> Turn our five-step workflow into a click-through animation for slide 4.

> Explain 10-fold cross-validation repeated 100 times in a 6-second animation and record it for PowerPoint.

Claude first asks a few questions (length and audience, where the talk is shown, language, title and authors, the
look, which steps to animate), shows a prototype, and only then builds the full set.

## Canvas quick start

A canvas animation is one HTML file whose picture is a pure function of time, `draw(t)`:

```html
<canvas id="c"></canvas>
<script src="canvas_kit.js"></script>
<script>
const DATA = { n: 120 };                              // fill from facts.csv
const { P, T } = K;
function draw(t) {                                    // the same t always gives the same picture
  T(K.fmt(K.count(DATA.n, P(t, 0.5, 2))), 100, 200, 'bold 96px Georgia', '#C8603F', 'left', P(t, 0.5, 1));
}
K.setup({ LW: 1920, LH: 780, bg: '#FFFFFF', draw, end: 4 });
</script>
```

Open it in a browser to watch it, add `?t=2.5` to the URL to freeze one moment, and record it for PowerPoint:

```bash
node capture_canvas.mjs page.html --out videos/count --w 1920 --h 780 --smoke              # quick check: half size, 10 fps
node capture_canvas.mjs page.html --out videos/count --w 1920 --h 780 --clips 0,4          # one clip
node capture_canvas.mjs page.html --out videos/flow --w 1920 --h 780 --clips 0,2.8,5,7.2   # one clip per click
```

Each run writes the MP4 clips, first- and last-frame posters, and a `_capture.csv` audit (frame counts, md5 of the
boundary frames, an ffprobe check). The tool needs no npm packages: Node talks to headless Chrome directly.

## Requirements

| For | You need |
|---|---|
| canvas animations to MP4 | Node.js 22 or later, Google Chrome or Chromium (`--chrome <path>` or `CHROME_PATH` if it is not found), ffmpeg |
| PowerPoint decks | Python 3 with python-pptx and lxml; PowerPoint for the final check (scripted on macOS through AppleScript) |
| map animations | R with ragg (terra and sf for spatial data), ffmpeg |
| 3D fly-ins | Blender 4 or later |

Developed and tested on macOS. The capture tool looks for Chrome in the usual Linux and Windows locations too, but it
has not been tested there yet. Only the canvas tools ship as code; the R, python-pptx and Blender pipelines are
recipes in the references, and Claude writes those scripts for your data.

## What is inside

```
.claude-plugin/              plugin and marketplace manifests for Claude Code
skills/sloth-motion/
  SKILL.md                   protocol, animation principles, formats, story, numbers, look, build and checks
  references/
    animation.md             motion vocabulary, beat sheets, timing, click clips, pipelines, cartoons, 3D, checks
    canvas.md                canvas kit API, capture, claude.ai Slides embeds, fonts, pitfalls
    technical.md             python-pptx timing XML for video, PowerPoint checks, R videos, Slides decks, Blender
  templates/canvas/
    canvas_kit.js            easing, deterministic random, count-ups, drawing helpers, live / still / capture set-up
    capture_canvas.mjs       headless Chrome -> MP4 clips with posters and audits
    example_cv_folds.html    the cross-validation animation above
    example_workflow.html    the click-through workflow above
assets/                      logo and the previews in this README
```

## Where it comes from

The patterns were worked out while building two real 12-minute ecology talks, one on wildlife connectivity and one
on vegetation mapping, where every method step became an animation and every number came from the analysis outputs.
The name is a nod to slow motion, and to the sloth: unhurried, deliberate, and never letting go of the branch, like a
talk that never lets go of its data.

## Contributing

Issues and pull requests are welcome, especially new motion patterns with a small canvas example, and reports from
Linux or Windows.

## License

[MIT](LICENSE)
