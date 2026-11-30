#!/usr/bin/env node
// capture_canvas.mjs  v1.1  2026-11-30  (sloth-motion skill)
// Renders an HTML canvas animation (canvas_kit.js: the page defines window.renderAt(t)) frame by frame in
// headless Google Chrome and encodes H.264 MP4 clips for PowerPoint, with first/last-frame posters.
// No npm packages: Node >= 22 (global WebSocket + fetch) talks to Chrome over the DevTools protocol.
// Chrome runs with its own temporary profile (never the user's) and is closed at the end.
// If the page sets window.animReady (a Promise, e.g. document.fonts.load(...) of @font-face fonts), capture
// waits for it; draw nothing that depends on a font before it has loaded.
//
// node capture_canvas.mjs page.html --out videos/V9_cv --w 1920 --h 724 --fps 30 --clips 0,6,12
//   --clips a,b,c   one timeline cut into clips [a,b], [b,c]: clip k's last frame = clip k+1's first frame
//                   (same t, so identical pixels: audited by md5). One value list of length 2 = one clip.
//   --still t       write <out>.png at time t only (posters, checks) and stop
//   --smoke         half size, 10 fps, writes <out>_TEST*
//   --keep-frames   keep the PNG frames (default: deleted after encoding)
//   --chrome path   Chrome or Chromium binary (default: $CHROME_PATH, then the usual install locations on
//                   macOS, Linux and Windows)
//   --ffmpeg path   ffmpeg binary (default: /opt/homebrew/bin/ffmpeg if present, else ffmpeg on the PATH);
//                   ffprobe is expected next to it
// Output: <out>.mp4 (one clip) or <out>_clip<k>.mp4, each with _first.png and _last.png, and <out>_capture.csv
// (clip, t0, t1, frames, md5 of first/last frame, ffprobe check). Exit code 1 if any check fails.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const flag = k => args.includes('--' + k);
const page = args[0];
if (!page || page.startsWith('--')) { console.error('usage: node capture_canvas.mjs page.html --out <stem> [--w 1920 --h 1080 --fps 30 --clips 0,10]'); process.exit(2); }
const SMOKE = flag('smoke');
const SC = SMOKE ? 0.5 : 1;
const even = v => 2 * Math.round(v / 2);
const W = even(parseInt(opt('w', '1920')) * SC), H = even(parseInt(opt('h', '1080')) * SC);
const FPS = SMOKE ? 10 : parseInt(opt('fps', '30'));
const OUT = resolve(opt('out', 'capture') + (SMOKE ? '_TEST' : ''));
const STILL = opt('still', null);
const CHROME_CANDIDATES = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/snap/bin/chromium'],
  win32: [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map(d => join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'))
};
const CHROME = opt('chrome', null) || process.env.CHROME_PATH ||
  (CHROME_CANDIDATES[process.platform] || []).find(p => existsSync(p)) || 'google-chrome';
const FFMPEG = opt('ffmpeg', existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');
const FFPROBE = FFMPEG.replace(/ffmpeg([.]exe)?$/i, 'ffprobe$1');
mkdirSync(dirname(OUT), { recursive: true });

// ---- Chrome over the DevTools protocol ------------------------------------------------------------
const prof = mkdtempSync(join(tmpdir(), 'capchrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
  '--force-device-scale-factor=1', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const noChrome = why => { try { chrome.kill(); } catch (e) {} try { rmSync(prof, { recursive: true, force: true }); } catch (e) {}
  console.error(`could not start Chrome (${CHROME}): ${why}. Pass --chrome <path> or set CHROME_PATH.`); process.exit(1); };
chrome.on('error', e => noChrome(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let port = null;
for (let i = 0; i < 100 && !port; i++) {
  await sleep(100);
  try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch (e) {}
}
if (!port) noChrome('no DevToolsActivePort after 10 s');
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
let seq = 0; const waiting = new Map(), events = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id && waiting.has(d.id)) { const w = waiting.get(d.id); waiting.delete(d.id); d.error ? w.no(new Error(JSON.stringify(d.error))) : w.ok(d.result); }
  else if (d.method) events.push(d.method);
};
const cdp = (method, params = {}) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expr, awaitPromise = false) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise });
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
};
function finish(code) { try { ws.close(); } catch (e) {} chrome.kill(); try { rmSync(prof, { recursive: true, force: true }); } catch (e) {} process.exit(code); }

await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: pathToFileURL(resolve(page)).href });
for (let i = 0; i < 200 && !events.includes('Page.loadEventFired'); i++) await sleep(50);
await evaluate('Promise.resolve(window.animReady).then(() => document.fonts.ready).then(() => true)', true);
for (let i = 0; i < 40 && !(await evaluate('typeof window.renderAt === "function"')); i++) await sleep(50);
if (!(await evaluate('typeof window.renderAt === "function"'))) { console.error('page has no window.renderAt(t) (use K.setup of canvas_kit.js)'); finish(1); }
const info = await evaluate('window.animInfo || null');
const grab = async t => {
  const url = await evaluate(`(window.renderAt(${t}), document.querySelector('canvas').toDataURL('image/png'))`);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
};
const md5 = b => createHash('md5').update(b).digest('hex');

if (STILL != null) { const b = await grab(parseFloat(STILL)); writeFileSync(OUT + '.png', b); console.log('still', OUT + '.png'); finish(0); }

// ---- frames -> clips ------------------------------------------------------------------------------
const TB = (opt('clips', null) || `0,${info && info.end != null ? info.end : 5}`).split(',').map(Number);
const frames = mkdtempSync(join(tmpdir(), 'capframes-'));
const rows = ['clip,t0,t1,frames,width,height,fps,md5_first,md5_last,probe_ok'];
let ok = true, prevLast = null;
for (let k = 0; k < TB.length - 1; k++) {
  const a = TB[k], b = TB[k + 1], n = Math.round((b - a) * FPS) + 1;
  const dir = join(frames, `clip${k + 1}`); mkdirSync(dir);
  let first = null, last = null;
  for (let i = 0; i < n; i++) {
    const t = i === n - 1 ? b : a + i / FPS;          // the last frame is exactly the boundary time
    const png = await grab(t); writeFileSync(join(dir, `f${String(i).padStart(5, '0')}.png`), png);
    if (i === 0) first = png; last = png;
  }
  const stem = TB.length > 2 ? `${OUT}_clip${k + 1}` : OUT;
  const enc = spawnSync(FFMPEG, ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, 'f%05d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', '-an', stem + '.mp4']);
  if (enc.status !== 0) { console.error(String(enc.stderr)); ok = false; }
  writeFileSync(stem + '_first.png', first); writeFileSync(stem + '_last.png', last);
  const pr = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries',
    'stream=codec_name,width,height,nb_read_frames', '-of', 'csv=p=0', stem + '.mp4']);
  const probe = String(pr.stdout).trim(), probeOk = probe === `h264,${W},${H},${n}`;
  if (!probeOk) { console.error(`ffprobe ${stem}.mp4: ${probe} (expected h264,${W},${H},${n})`); ok = false; }
  if (prevLast && md5(prevLast) !== md5(first)) { console.error(`clip ${k + 1}: first frame differs from the last frame of clip ${k}`); ok = false; }
  prevLast = last;
  rows.push([k + 1, a, b, n, W, H, FPS, md5(first), md5(last), probeOk].join(','));
  console.log(`clip ${k + 1}: ${a}-${b} s, ${n} frames -> ${stem}.mp4`);
}
writeFileSync(OUT + '_capture.csv', rows.join('\n') + '\n');
if (flag('keep-frames')) console.log('frames kept in', frames); else rmSync(frames, { recursive: true, force: true });
console.log(ok ? 'capture OK' : 'capture FAILED');
finish(ok ? 0 : 1);
