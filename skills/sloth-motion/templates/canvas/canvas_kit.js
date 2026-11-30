/* canvas_kit.js  v1  2026-11-30  (sloth-motion skill)
   Helpers for process / method animations on a <canvas>.
   The one rule: the picture is a pure function draw(t) of time t in seconds (same t -> same picture).
     live    : in a browser or a claude.ai Slides <x-embed>, t runs from when the slide becomes visible
     still   : page.html?t=4.5 freezes the picture at 4.5 s (poster frames, quick checks)
     capture : capture_canvas.mjs (headless Chrome) calls window.renderAt(t) frame by frame -> MP4 for PowerPoint
   Never use Math.random or Date in draw(): use rnd(i), so a capture repeats exactly.
   Inline this file into an <x-embed> (16 KB limit there; keep the whole embed small) or load it with <script src>.
   Keep this file ASCII. */
(function (G) {
  'use strict';
  // ---- timing -------------------------------------------------------------------------------
  const cl = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const E = v => { v = cl(v); return 1 - Math.pow(1 - v, 3); };                      // ease-out: arrivals
  const EI = v => { v = cl(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }; // in-out: moves
  const BO = v => { v = cl(v); const c1 = 1.70158, c3 = c1 + 1;                     // ease-out-back: pops
    return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
  const P = (t, a, b) => E((t - a) / (b - a));         // eased progress 0..1 of the beat a..b (s)
  const PM = (t, a, b) => EI((t - a) / (b - a));       // same, ease-in-out (for things that travel)
  const L = (a, b, k) => a + (b - a) * k;
  const rnd = i => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  const count = (n, k, dp) => (n * cl(k)).toFixed(dp || 0);   // count-up that ends exactly on n
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // ---- drawing (X = context; A multiplies alpha for a whole group) --------------------------------
  let X = null, A = 1;
  const al = o => (A * (o == null ? 1 : cl(o)));
  function T(s, x, y, font, col, align, o) {
    if (al(o) <= 0) return;
    X.globalAlpha = al(o); X.font = font; X.fillStyle = col; X.textAlign = align || 'left';
    X.textBaseline = 'alphabetic'; X.fillText(s, x, y); X.globalAlpha = 1;
  }
  function R(x, y, w, h, r, col, o) {                  // rounded rectangle
    if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    if (w < 0.5 || h < 0.5 || al(o) <= 0) return;
    X.globalAlpha = al(o); X.fillStyle = col; X.beginPath();
    X.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); X.fill(); X.globalAlpha = 1;
  }
  function Ci(x, y, r, col, o) {
    if (r < 0.3 || al(o) <= 0) return;
    X.globalAlpha = al(o); X.fillStyle = col; X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); X.globalAlpha = 1;
  }
  function Ln(x1, y1, x2, y2, col, w, k, dash, o) {    // line drawn to fraction k
    k = cl(k == null ? 1 : k); if (k <= 0 || al(o) <= 0) return;
    X.globalAlpha = al(o); X.strokeStyle = col; X.lineWidth = w || 2; X.lineCap = 'round';
    X.setLineDash(dash || []); X.beginPath(); X.moveTo(x1, y1);
    X.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); X.stroke(); X.setLineDash([]); X.globalAlpha = 1;
  }
  function PL(p, k, col, w, arrow, o) {                // polyline [x0,y0,x1,y1,...] drawn to fraction k
    k = cl(k); if (k <= 0 || al(o) <= 0) return;
    const seg = []; let tot = 0;
    for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); seg.push(l); tot += l; }
    let rem = tot * k, ex = p[0], ey = p[1], ang = 0;
    X.globalAlpha = al(o); X.strokeStyle = col; X.lineWidth = w || 3; X.lineCap = 'round'; X.lineJoin = 'round';
    X.beginPath(); X.moveTo(p[0], p[1]);
    for (let i = 0; i < seg.length && rem > 0; i++) {
      const f = Math.min(1, rem / seg[i]);
      ex = p[2 * i] + (p[2 * i + 2] - p[2 * i]) * f; ey = p[2 * i + 1] + (p[2 * i + 3] - p[2 * i + 1]) * f;
      X.lineTo(ex, ey); ang = Math.atan2(p[2 * i + 3] - p[2 * i + 1], p[2 * i + 2] - p[2 * i]); rem -= seg[i];
    }
    X.stroke();
    if (arrow && k >= 0.98) {
      const s = 4 * (w || 3) + 2; X.fillStyle = col; X.beginPath();
      X.moveTo(ex + 2 * Math.cos(ang), ey + 2 * Math.sin(ang));
      X.lineTo(ex - s * Math.cos(ang - 0.45), ey - s * Math.sin(ang - 0.45));
      X.lineTo(ex - s * Math.cos(ang + 0.45), ey - s * Math.sin(ang + 0.45)); X.closePath(); X.fill();
    }
    X.globalAlpha = 1;
  }
  function pop(x, y, k, fn) {                          // scale a drawing about (x, y) with an overshoot
    const s = BO(k); if (s <= 0) return;
    X.save(); X.translate(x, y); X.scale(s, s); X.translate(-x, -y); fn(); X.restore();
  }
  function group(alpha, fn) { const a0 = A; A = a0 * cl(alpha); if (A > 0) fn(); A = a0; }

  // ---- set-up: live loop, still frames, capture hook ----------------------------------------------
  // opts: {id:'c', LW, LH, bg:'#FFFFFF', draw(t), end (s, optional: the live loop holds the last frame after it)}
  function setup(o) {
    const C = document.getElementById(o.id || 'c'); X = C.getContext('2d');
    const LW = o.LW, LH = o.LH, q = new URLSearchParams(location.search);
    let t0 = performance.now(), cw = 0, ch = 0, frozen = q.has('t') ? parseFloat(q.get('t')) : null;
    function fit() {
      const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1;
      if (w === cw && h === ch && C.width === Math.round(w * d)) return;
      cw = w; ch = h; C.width = Math.round(w * d); C.height = Math.round(h * d);
    }
    function frame(t) {
      fit(); const d = devicePixelRatio || 1, s = Math.min(cw / LW, ch / LH);
      X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
      X.fillStyle = o.bg || '#FFFFFF'; X.fillRect(0, 0, C.width, C.height);
      X.setTransform(d * s, 0, 0, d * s, d * (cw - LW * s) / 2, d * (ch - LH * s) / 2);
      A = 1; o.draw(o.end != null ? Math.min(t, o.end) : t);
    }
    G.renderAt = t => { frozen = t; frame(t); return true; };          // used by capture_canvas.mjs
    G.animInfo = { LW: LW, LH: LH, end: o.end == null ? null : o.end, bg: o.bg || '#FFFFFF' };
    addEventListener('resize', () => frame(frozen != null ? frozen : (performance.now() - t0) / 1000));
    try { new IntersectionObserver(e => { if (e[0].isIntersecting) t0 = performance.now(); }).observe(document.body); } catch (e) {}
    (function loop() {
      frame(frozen != null ? frozen : (performance.now() - t0) / 1000);
      if (frozen == null) requestAnimationFrame(loop);
    })();
  }

  G.K = { cl, E, EI, BO, P, PM, L, rnd, count, fmt, T, R, Ci, Ln, PL, pop, group, setup,
          get X() { return X; } };
})(window);
