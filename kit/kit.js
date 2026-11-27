/* =====================================================================
   Video Builder team kit.js: canvas drawing component library (written into the composition file by starter/tools/inject.py)
   ---------------------------------------------------------------------
   Conventions
   - Deterministic: no Date.now(), no Math.random(); use K.rng(seed) for all pseudo-randomness.
   - Every frame is decided by the time t alone: the composition's draw(t) calls K.begin(t) first.
   - Colors, font sizes and easings come from the world tokens (K.T); change the world and the look changes.
   - On-screen log: when window.__VDLC_PROBE is true, every drawn text, asset and component is recorded
     into window.__VDLC_LOG (content, position, font size, opacity, asset ID); the check scripts read it by time point.
   - Source: the drawing parts of the two Series 1 films (series1-story-v2, series1-verify-60s); easing, damped settle and
     lagged follow follow video-shotcraft assets/lib/helpers (Apache-2.0).
   ===================================================================== */
const K = (() => {
  const TAU = Math.PI * 2;
  let ctx = null, W = 1920, H = 1080, T = null, NOW = 0;

  // ---------------------------------------------------------------- math and easing
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const inv = (a, b, t) => (b === a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a), 0, 1));
  const smooth = p => p * p * (3 - 2 * p);
  const ease = {
    linear: p => p,
    eOC: p => 1 - Math.pow(1 - p, 3),               // entrance default: decelerate
    eOQ: p => 1 - Math.pow(1 - p, 5),               // stronger deceleration
    eOX: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)), // exponential deceleration
    eIQ: p => p * p,                                 // exit: accelerate
    eIC: p => p * p * p,
    eIOC: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    eOB: p => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }, // overshoot and back
    elastic: p => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -9 * p) * Math.sin((p * 10 - 0.75) * (TAU / 3)) + 1),
  };
  const E = name => ease[name] || ease.eOC;
  function rng(seed) {                               // mulberry32
    let s = seed | 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  const hash = (i, k = 0) => rng((i * 2654435761 + k * 97) | 0)();
  function noise1(x, seed = 1) {                     // smooth value noise, deterministic
    const i = Math.floor(x), f = x - i, a = hash(i, seed), b = hash(i + 1, seed);
    return lerp(a, b, smooth(f)) * 2 - 1;
  }
  // Damped settle: an oscillation that decays from 1 to 0 after t seconds (the slight overshoot when something lands)
  const settle = (t, freq = 3.2, damp = 6) => (t <= 0 ? 1 : Math.exp(-damp * t) * Math.cos(TAU * freq * t));

  // ---------------------------------------------------------------- on-screen log
  const log = { on: false, items: [] };
  function rec(kind, o) { if (log.on) log.items.push({ t: +NOW.toFixed(3), ...o, kind }); }   // kind is the first argument and is not overridden by o

  // ---------------------------------------------------------------- init and start of each frame
  function init(canvas, tokens) {
    ctx = canvas.getContext("2d"); W = canvas.width; H = canvas.height; T = tokens;
    log.on = !!(typeof window !== "undefined" && window.__VDLC_PROBE);
  }
  function begin(t) {
    NOW = t;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = "none";
    ctx.globalCompositeOperation = "source-over";
    if (log.on) { log.items = []; window.__VDLC_LOG = log.items; }
  }
  const col = (k, d) => (T && T.colors && T.colors[k]) || d || k;
  const fam = k => {
    const f = (T && T.fonts && T.fonts[k]) || k;
    return k === "serif" ? `"${f}", serif` : k === "hand" ? `"${f}", "${(T.fonts || {}).hand_en || "Caveat"}", cursive` : `"Inter", "${f}", sans-serif`;
  };

  // ---------------------------------------------------------------- basic shapes
  function measure(s, size, weight = 700, family = "sans", spacing = 0) {
    ctx.save(); ctx.font = `${weight} ${size}px ${fam(family)}`; ctx.letterSpacing = `${spacing}px`;
    const w = ctx.measureText(s).width; ctx.restore(); return w;
  }
  // Text: reveal shows it left to right (0-1), blur blurs the entrance, glow adds a glow
  function text(s, x, y, o = {}) {
    const { size = 40, weight = 700, color = col("ink"), align = "center", alpha = 1, blur = 0, family = "sans",
            glow = 0, glowColor = col("accent2"), spacing = 0, reveal = 1, base = "middle", id = null, role = "text" } = o;
    if (alpha <= 0.002 || reveal <= 0 || !s) return 0;
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${fam(family)}`; ctx.letterSpacing = `${spacing}px`;
    ctx.textAlign = align; ctx.textBaseline = base;
    const w = ctx.measureText(s).width;
    const x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    if (reveal < 1) { ctx.beginPath(); ctx.rect(x0 - 20, y - size * 1.2, (w + 40) * reveal, size * 2.4); ctx.clip(); }
    if (blur > 0.4) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    if (glow > 0) { ctx.shadowColor = glowColor; ctx.shadowBlur = 30 * glow; }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
    const m = ctx.getTransform();
    ctx.restore();
    rec(role, { text: s, x: m.a * x0 + m.e, y: m.d * y + m.f, w: w * m.a, size: size * Math.abs(m.d), alpha: ctx.globalAlpha * alpha, reveal, id });
    return w;
  }
  // Several differently styled text runs in one line (the whole line is aligned by align)
  function runs(parts, x, y, common, align = "center") {
    const ws = parts.map(p => measure(p.s, p.size || common.size, p.weight || common.weight, common.family || "sans", common.spacing || 0));
    const total = ws.reduce((a, b) => a + b, 0);
    let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    parts.forEach((p, i) => { text(p.s, cx, y, { ...common, ...p, align: "left" }); cx += ws[i]; });
    return total;
  }
  // Auto line wrap (English breaks per word; Mandarin text only: Chinese breaks per character), returns an array of lines
  function wrap(s, maxW, size, weight = 500, family = "sans") {
    const out = []; let line = "";
    const tokens = s.match(/[A-Za-z0-9.%+\-]+|\s+|./g) || [];
    for (const tk of tokens) {
      const test = line + tk;
      if (measure(test, size, weight, family) > maxW && line.trim()) { out.push(line.trim()); line = tk.trimStart(); }
      else line = test;
    }
    if (line.trim()) out.push(line.trim());
    return out;
  }
  function rr(x, y, w, h, r, fill, o = {}) {
    const { alpha = 1, stroke = null, lw = 2, shadow = 0, shadowColor = (T && T.shadow) || "rgba(0,0,0,0.3)", dash = null } = o;
    if (alpha <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= alpha;
    if (shadow > 0) { ctx.shadowColor = shadowColor; ctx.shadowBlur = 44 * shadow; ctx.shadowOffsetY = 14 * shadow; }
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.shadowColor = "transparent";
    if (stroke) { if (dash) ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  }
  function seg(x1, y1, x2, y2, color, lw = 3, alpha = 1, dash = null) {
    if (alpha <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round";
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  }
  function arrow(x1, y1, x2, y2, color, o = {}) {
    const { alpha = 1, p = 1, lw = 4, head = 14 } = o;
    if (alpha <= 0.002 || p <= 0) return;
    const xe = lerp(x1, x2, p), ye = lerp(y1, y2, p), a = Math.atan2(y2 - y1, x2 - x1);
    seg(x1, y1, xe, ye, color, lw, alpha);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; ctx.translate(xe, ye); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-head, -head * 0.75); ctx.lineTo(-head, head * 0.75); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // Radial light: the end stop is the same color made transparent, to avoid a grey midpoint
  function radial(x, y, r, color, alpha = 1) {
    if (alpha <= 0.002 || r <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, color.replace(/,\s*[\d.]+\)$/, ",0)"));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  function glowDot(x, y, r, alpha = 1, color = col("accent"), halo = 3.2) {
    if (alpha <= 0.002) return;
    radial(x, y, r * halo, "rgba(255,200,120,0.55)", alpha);
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,240,215,0.85)"; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function vgrad(stops) {                            // stops: [[0,"#..."],[1,"#..."]] or an array of colors
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const arr = typeof stops[0] === "string" ? stops.map((c, i) => [i / (stops.length - 1), c]) : stops;
    arr.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function fill(color) { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }
  function vignette(a = 0.4, inner = 380, outer = 1150) {
    const g = ctx.createRadialGradient(W / 2, H / 2, inner, W / 2, H / 2, outer);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function dotGrid(gap = 28, r = 1.4, color = "rgba(55,66,75,0.12)") {
    ctx.save(); ctx.fillStyle = color;
    for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  let _grain = null;
  function grain(amount = 0.035, t = NOW) {          // film grain: a fixed-seed noise map, offset per frame
    if (amount <= 0) return;
    if (!_grain) {
      _grain = document.createElement("canvas"); _grain.width = 256; _grain.height = 256;
      const g = _grain.getContext("2d"), img = g.createImageData(256, 256), r = rng(7);
      for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    }
    const f = Math.floor(t * 24), ox = (hash(f, 3) * 256) | 0, oy = (hash(f, 5) * 256) | 0;
    ctx.save(); ctx.globalAlpha = amount; ctx.globalCompositeOperation = "overlay";
    const pat = ctx.createPattern(_grain, "repeat"); ctx.translate(-ox, -oy); ctx.fillStyle = pat; ctx.fillRect(ox, oy, W, H);
    ctx.restore();
  }
  // Camera: zoom around (fx,fy); dx/dy pan; rot rotates (radians)
  function cam(o, fn) {
    const { s = 1, fx = W / 2, fy = H / 2, dx = 0, dy = 0, rot = 0 } = o;
    ctx.save(); ctx.translate(fx + dx, fy + dy); if (rot) ctx.rotate(rot); ctx.scale(s, s); ctx.translate(-fx, -fy); fn(); ctx.restore();
  }
  function scaled(x, y, s, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); fn(); ctx.restore(); }
  function alpha(a, fn) { if (a <= 0.002) return; ctx.save(); ctx.globalAlpha *= a; fn(); ctx.restore(); }

  // ---------------------------------------------------------------- time windows and entrances
  // Pop in: {a opacity, s scale}
  const pop = (t, t0, d = 0.5, from = 0.75) => { const p = inv(t0, t0 + d, t); return { a: inv(t0, t0 + d * 0.5, t), s: p <= 0 ? from : lerp(from, 1, ease.eOB(p)) }; };
  // Scene window: fi entrance, fo exit duration
  const win = (t, s, e, fi = 0.6, fo = 0.45) => Math.min(E(T && T.motion ? T.motion.ease_in : "eOC")(inv(s, s + fi, t)), 1 - ease.eIOC(inv(e - fo, e, t)));

  // ---------------------------------------------------------------- 16 motion presets (video version)
  const fx = {};
  // 1 Edge glow: a light travels once around the rounded card border (starts at t0, one lap takes dur)
  fx.edgeGlow = (x, y, w, h, r, t, t0, o = {}) => {
    const { dur = 1.6, color = col("accent2"), lw = 3, len = 0.22, loops = 1, alpha = 1 } = o;
    const p = inv(t0, t0 + dur * loops, t);
    if (p <= 0 || p >= 1 || alpha <= 0) return;
    const per = 2 * (w + h - 4 * r) + TAU * r, L = per * len, off = -((p * loops) % 1) * per;
    ctx.save(); ctx.globalAlpha *= alpha * Math.sin(Math.PI * Math.min(1, p * 4, (1 - p) * 4));
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    ctx.setLineDash([L, per - L]); ctx.lineDashOffset = off; ctx.lineCap = "round";
    ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke();
    ctx.restore();
  };
  // 2 Spotlight: wanders along key points and locks at lockAt; returns the light center, darkens outside
  fx.spotlight = (t, pts, o = {}) => {
    const { t0 = 0, step = 0.7, r = 260, dark = 0.72, color = "rgba(10,12,16,1)" } = o;
    const n = pts.length - 1, u = clamp((t - t0) / step, 0, n), i = Math.min(n - 1, Math.floor(u)), f = ease.eIOC(u - i);
    const x = n ? lerp(pts[i][0], pts[i + 1][0], f) : pts[0][0], y = n ? lerp(pts[i][1], pts[i + 1][1], f) : pts[0][1];
    ctx.save();
    const g = ctx.createRadialGradient(x, y, r * 0.35, x, y, r * 1.35);
    g.addColorStop(0, color.replace(/,\s*[\d.]+\)$/, ",0)")); g.addColorStop(1, color.replace(/,\s*[\d.]+\)$/, `,${dark})`));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    return { x, y, locked: u >= n };
  };
  // 3 3D tilt: the card leans slightly toward the virtual cursor (affine approximation; for cards with text maxDeg <= 12)
  fx.tilt = (cx, cy, aimX, aimY, fn, o = {}) => {
    const { maxDeg = 10, k = 1 } = o;
    const ax = clamp((aimX - cx) / 600, -1, 1) * k, ay = clamp((aimY - cy) / 400, -1, 1) * k, d = maxDeg * Math.PI / 180;
    ctx.save(); ctx.translate(cx, cy);
    ctx.transform(1 - Math.abs(ax) * d * 0.25, ay * d * 0.35, -ax * d * 0.35, 1 - Math.abs(ay) * d * 0.25, 0, 0);
    ctx.translate(-cx, -cy); fn(); ctx.restore();
    const lx = cx + ax * 200, ly = cy + ay * 140; radial(lx, ly, 360, "rgba(255,255,255,0.10)", 1); // a spot of light
  };
  // 4 Scroll story: the frame stays fixed, content switches by segment; returns {a, dy} per segment
  fx.scrollStory = (t, marks, o = {}) => {
    const { fade = 0.35, travel = 40 } = o;
    return marks.map((m, i) => {
      const s = m, e = i + 1 < marks.length ? marks[i + 1] : Infinity;
      const pin = inv(s, s + fade, t), out = e === Infinity ? 0 : inv(e - fade * 0.6, e, t);
      return { a: Math.min(pin, 1 - out), dy: (1 - E("eOC")(pin)) * travel - ease.eIQ(out) * travel, active: t >= s && t < e };
    });
  };
  // 5 Scramble decode: characters flicker, then lock in from left to right
  const GLYPH = "▓▒░#%&@$01ABCDEFXYZ<>/\\";
  fx.scramble = (s, t, t0, o = {}) => {
    const { dur = 1.0, rate = 18, seed = 3 } = o;
    if (t < t0) return "";
    const p = inv(t0, t0 + dur, t), done = Math.floor(p * s.length), f = Math.floor((t - t0) * rate);
    let out = "";
    for (let i = 0; i < s.length; i++) out += i < done || /\s/.test(s[i]) ? s[i] : GLYPH[Math.floor(hash(i * 31 + f, seed) * GLYPH.length)];
    return out;
  };
  // 6 Parallax: the same drive multiplied by a factor per layer (far 0.35, middle 0.7, near 1.4, text layer 0)
  fx.parallax = (drive, factors = [0.35, 0.7, 1.4]) => factors.map(f => drive * f);
  // 7 Magnet: when the cursor nears a target, the target is pulled toward it; returns the target offset
  fx.magnet = (cur, target, o = {}) => {
    const { radius = 220, strength = 0.35 } = o;
    const dx = cur[0] - target[0], dy = cur[1] - target[1], d = Math.hypot(dx, dy);
    const k = d < radius ? ease.eOC(1 - d / radius) * strength : 0;
    return { dx: dx * k, dy: dy * k, k };
  };
  // 8 Typewriter: types out at a given number of characters per second, returns {s, caret}
  fx.typewriter = (s, t, t0, o = {}) => {
    const { cps = 14 } = o, n = clamp(Math.floor((t - t0) * cps), 0, s.length);
    return { s: s.slice(0, n), caret: t >= t0 && (n < s.length || Math.floor(t * 2) % 2 === 0), done: n >= s.length };
  };
  // 9 Marquee: loops at constant speed, returns x for each item
  fx.marquee = (t, widths, o = {}) => {
    const { speed = 90, gap = 60, x0 = 0 } = o;
    const total = widths.reduce((a, w) => a + w + gap, 0), off = (t * speed) % total, xs = []; let x = x0 - off;
    for (let k = 0; k < 2; k++) widths.forEach(w => { xs.push(x); x += w + gap; });
    return xs;
  };
  // 10 Shimmer: one light sweeps across a rounded area (once per shot)
  fx.shimmer = (x, y, w, h, r, t, t0, o = {}) => {
    const { dur = 0.9, width = 0.28, alpha = 0.55, angle = -0.35 } = o;
    const p = inv(t0, t0 + dur, t);
    if (p <= 0 || p >= 1) return;
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip();
    const cx = lerp(x - w * 0.4, x + w * 1.4, ease.eIOC(p)), bw = w * width;
    ctx.translate(cx, y + h / 2); ctx.rotate(angle);
    const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, `rgba(255,255,255,${alpha})`); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(-bw / 2, -h * 2, bw, h * 4); ctx.restore();
  };
  // 11 Digit roll: rolls from from to to (decelerating), returns the display string
  fx.digitRoll = (to, t, t0, o = {}) => {
    const { dur = 1.4, from = 0, decimals = 0, prefix = "", suffix = "", sep = true } = o;
    const v = lerp(from, to, ease.eOX(inv(t0, t0 + dur, t)));
    let s = v.toFixed(decimals); if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return prefix + s + suffix;
  };
  // 12 Scroll reveal: fades in and moves up only once in view (triggered by time)
  fx.reveal = (t, t0, o = {}) => { const { dur = 0.5, dy = 36 } = o; const p = E("eOC")(inv(t0, t0 + dur, t)); return { a: p, dy: (1 - p) * dy }; };
  // 13 Elastic: bounces once after arriving (stamps, confirmations; do not bounce the whole film)
  fx.elastic = (t, t0, o = {}) => { const { dur = 0.7, from = 0.4 } = o; const p = inv(t0, t0 + dur, t); return { a: inv(t0, t0 + 0.12, t), s: p <= 0 ? from : lerp(from, 1, ease.elastic(p)) }; };
  // 14 Stagger: start time of the i-th item; accel>0 gets faster and faster, the end rests still for rest seconds
  fx.stagger = (i, n, t0, span, o = {}) => {
    const { accel = 0.6 } = o; if (n <= 1) return t0;
    const u = i / (n - 1), w = Math.pow(u, 1 - accel * 0.6);
    return t0 + span * w;
  };
  // 15 Hover lift: the named card rises and its shadow deepens
  fx.lift = (t, t0, o = {}) => { const { dur = 0.45, out = Infinity } = o; const p = E("eOC")(inv(t0, t0 + dur, t)) * (1 - ease.eIQ(inv(out, out + 0.35, t))); return { dy: -14 * p, s: 1 + 0.035 * p, shadow: 0.6 + 0.9 * p, p }; };
  // 16 Easing: one entry point (entrances decelerate, exits are faster and lighter)
  fx.enter = (t, t0, d) => E((T && T.motion && T.motion.ease_in) || "eOC")(inv(t0, t0 + (d || (T && T.motion ? T.motion.enter : 0.6)), t));
  fx.exit = (t, t0, d) => 1 - ease.eIQ(inv(t0, t0 + (d || (T && T.motion ? T.motion.exit : 0.45)), t));
  // Virtual cursor: moves along key points ([x,y,time]), returns the position
  fx.cursorPath = (t, keys) => {
    if (t <= keys[0][2]) return [keys[0][0], keys[0][1]];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t <= b[2]) { const p = ease.eIOC(inv(a[2], b[2], t)); return [lerp(a[0], b[0], p), lerp(a[1], b[1], p)]; }
    }
    const z = keys[keys.length - 1]; return [z[0], z[1]];
  };
  fx.drawCursor = (x, y, o = {}) => {
    const { alpha = 1, s = 1, color = "#FFFFFF", press = 0 } = o; if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s * (1 - press * 0.12), s * (1 - press * 0.12));
    ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillStyle = color; ctx.strokeStyle = "#1C2B3A"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.lineTo(8, 23); ctx.lineTo(14, 36); ctx.lineTo(19, 34); ctx.lineTo(13, 21); ctx.lineTo(23, 21); ctx.closePath();
    ctx.fill(); ctx.shadowColor = "transparent"; ctx.stroke(); ctx.restore();
    rec("cursor", { x, y });
  };

  // ---------------------------------------------------------------- components
  const ui = {};
  ui.card = (x, y, w, h, o = {}) => {
    const { fill: f = col("surface", "#FFF"), r = (T && T.radius) || 22, shadow = 0.6, stroke = null, alpha: a = 1, id = null } = o;
    rr(x, y, w, h, r, f, { alpha: a, shadow, stroke, lw: 2 }); rec("card", { x, y, w, h, alpha: a, id });
  };
  ui.chip = (x, y, s, o = {}) => {
    const { size = 30, weight = 700, fill: f = col("accent"), color = col("cream", "#FFF"), padX = 26, h = size + 26, alpha: a = 1, align = "left" } = o;
    const w = measure(s, size, weight) + padX * 2, x0 = align === "center" ? x - w / 2 : x;
    rr(x0, y - h / 2, w, h, h / 2, f, { alpha: a });
    text(s, x0 + w / 2, y + 1, { size, weight, color, alpha: a, role: "chip" });
    return w;
  };
  ui.stamp = (s, x, y, t, t0, o = {}) => {
    const { size = 64, rot = -0.12, color = col("accent"), bg = "rgba(247,243,232,0.92)" } = o;
    const p = inv(t0, t0 + 0.22, t); if (p <= 0) return;
    const sc = lerp(1.9, 1, ease.eOC(p));
    ctx.save(); ctx.globalAlpha *= p; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
    const w = measure(s, size, 900, "sans", 6) + 64, h = size + 44;
    rr(-w / 2, -h / 2, w, h, 14, bg, { stroke: color, lw: 6 });
    text(s, 0, 2, { size, weight: 900, color, spacing: 6, role: "stamp" });
    ctx.restore();
  };
  // Speech bubble: tail is the x of the tail tip (the tail points down)
  ui.bubble = (x, y, w, h, s, o = {}) => {
    const { tail = x + 60, fill: f = "rgba(247,243,232,0.96)", color = col("ink"), size = 44, weight = 900, family = "sans", alpha: a = 1, sc = 1, up = false } = o;
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(tail, up ? y : y + h); ctx.scale(sc, sc); ctx.translate(-tail, -(up ? y : y + h));
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 10;
    ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(x, y, w, h, 26);
    if (up) { ctx.moveTo(tail - 20, y + 2); ctx.lineTo(tail, y - 28); ctx.lineTo(tail + 20, y + 2); }
    else { ctx.moveTo(tail - 22, y + h - 2); ctx.lineTo(tail, y + h + 30); ctx.lineTo(tail + 22, y + h - 2); }
    ctx.fill(); ctx.shadowColor = "transparent";
    if (s) text(s, x + w / 2, y + h / 2 + 2, { size, weight, color, family, role: "bubble" });
    ctx.restore();
  };
  // Nameplate (realistic drama): name + role
  ui.nameplate = (x, y, name, title, t, t0, o = {}) => {
    const { accent = col("accent"), size = (T && T.type && T.type.nameplate) || 34 } = o;
    const p = E("eOC")(inv(t0, t0 + 0.5, t)); if (p <= 0) return;
    const w = Math.max(measure(name, size, 700), measure(title, size * 0.62, 500)) + 64;
    ctx.save(); ctx.globalAlpha *= p; ctx.translate((1 - p) * -40, 0);
    rr(x, y, w * p, size * 2.3, 6, "rgba(10,14,20,0.78)");
    rr(x, y, 6, size * 2.3, 3, accent);
    text(name, x + 30, y + size * 0.82, { size, weight: 700, color: "#FFFFFF", align: "left", role: "nameplate" });
    text(title, x + 30, y + size * 1.62, { size: size * 0.62, weight: 500, color: "#C9D1DB", align: "left", role: "nameplate" });
    ctx.restore();
  };
  // One line of a checklist: done 0-1 is the tick progress
  ui.checkRow = (x, y, label, o = {}) => {
    const { size = 44, done = 0, verdict = null, vColor = col("accent"), alpha: a = 1 } = o;
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.lineWidth = 4; ctx.strokeStyle = col("faint");
    ctx.beginPath(); ctx.arc(x + 20, y, 20, 0, TAU); ctx.stroke();
    if (done > 0) { ctx.strokeStyle = col("accent"); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 9, y + 1); ctx.lineTo(x + 18, y + 10); ctx.lineTo(lerp(x + 18, x + 33, done), lerp(y + 10, y - 10, done)); ctx.stroke(); }
    ctx.restore();
    const lw = text(label, x + 70, y + 2, { size, weight: 900, align: "left", alpha: a });
    if (verdict) text(verdict, x + 70 + lw + 28, y + 2, { size, weight: 900, color: vColor, align: "left", alpha: a });
  };
  ui.progress = (x, y, w, h, p, o = {}) => {
    const { track = "rgba(0,0,0,0.08)", color = col("accent"), alpha: a = 1 } = o;
    rr(x, y, w, h, h / 2, track, { alpha: a }); if (p > 0) rr(x, y, Math.max(h, w * p), h, h / 2, color, { alpha: a });
  };
  // Top progress bar (flat infographic): grows with the progress of the film
  ui.topProgress = (t, dur, o = {}) => { const { h = 6, color = col("accent") } = o; ctx.fillStyle = color; ctx.fillRect(0, 0, W * clamp(t / dur, 0, 1), h); };
  // Breadcrumb: ● 02 Root cause two · Title
  ui.breadcrumb = (x, y, num, label, o = {}) => {
    const { alpha: a = 1 } = o; const s = `${num}  ${label}`;
    const w = measure(s, 22, 700) + 54;
    rr(x, y - 20, w, 40, 20, "rgba(255,255,255,0.85)", { alpha: a });
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col("accent"); ctx.beginPath(); ctx.arc(x + 20, y, 6, 0, TAU); ctx.fill(); ctx.restore();
    text(s, x + 36, y + 1, { size: 22, weight: 700, color: col("ink"), align: "left", alpha: a, role: "breadcrumb" });
  };
  // Numbered title: red number + bold title
  ui.numberedTitle = (x, y, num, title, o = {}) => {
    const { size = 56, alpha: a = 1 } = o;
    const nw = text(num, x, y, { size, weight: 900, color: col("accent"), align: "left", alpha: a });
    text(title, x + nw + 18, y, { size, weight: 900, color: col("ink"), align: "left", alpha: a, role: "title" });
  };
  ui.bigNumber = (s, x, y, o = {}) => text(s, x, y, { size: 220, weight: 900, color: col("accent"), role: "number", ...o });
  ui.quote = (x, y, w, lines, o = {}) => {
    const { size = 54, alpha: a = 1, accentWords = [] } = o; const h = lines.length * size * 1.5 + 90;
    ui.card(x - w / 2, y - h / 2, w, h, { alpha: a });
    lines.forEach((ln, i) => {
      const yy = y - h / 2 + 45 + size * 0.75 + i * size * 1.5;
      const parts = ln.split(/(\{[^}]+\})/).filter(Boolean).map(p => (p.startsWith("{") ? { s: p.slice(1, -1), color: col("accent") } : { s: p }));
      runs(parts, x, yy, { size, weight: 800, alpha: a, color: col("ink") });
    });
  };
  // Simple line chart: pts are normalized [0..1] values, p is the drawing progress
  ui.lineChart = (x, y, w, h, pts, p, o = {}) => {
    const { color = col("accent"), lw = 5, axis = col("faint"), labels = null, alpha: a = 1 } = o;
    alpha(a, () => {
      seg(x, y + h, x + w, y + h, axis, 2); seg(x, y, x, y + h, axis, 2);
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.beginPath();
      const n = pts.length - 1, upto = p * n;
      for (let i = 0; i <= Math.floor(upto); i++) { const xx = x + (i / n) * w, yy = y + h - pts[i] * h; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
      const i0 = Math.floor(upto), f = upto - i0;
      if (i0 < n && f > 0) ctx.lineTo(x + ((i0 + f) / n) * w, y + h - lerp(pts[i0], pts[i0 + 1], f) * h);
      ctx.stroke(); ctx.restore();
      if (labels) labels.forEach((lb, i) => text(lb, x + (i / (labels.length - 1)) * w, y + h + 34, { size: 24, weight: 700, color: col("sub") }));
    });
  };
  // Dot-grid comparison: rows x cols dots, lit of them highlighted
  ui.dotMatrix = (x, y, cols, rows, gap, lit, o = {}) => {
    const { r = 6, on = col("accent"), off = col("faint"), alpha: a = 1 } = o;
    alpha(a, () => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; ctx.fillStyle = k < lit ? on : off; ctx.beginPath(); ctx.arc(x + i * gap, y + j * gap, r, 0, TAU); ctx.fill(); } });
  };
  // Document page: title + several body bars, grow is the progress of the body growing in
  ui.docPage = (x, y, w, h, title, o = {}) => {
    const { grow = 1, bars = [0.9, 0.82, 0.95, 0.6, 0.88, 0.7], alpha: a = 1, tag = null } = o;
    ui.card(x, y, w, h, { alpha: a });
    text(title, x + 48, y + 66, { size: 40, weight: 900, align: "left", alpha: a });
    seg(x + 48, y + 110, x + w - 48, y + 110, col("line", "#DCD5C9"), 2, a);
    bars.forEach((bw, i) => { const p = clamp(grow * bars.length - i, 0, 1); if (p > 0) rr(x + 48, y + 150 + i * 40, (w - 96) * bw * ease.eOC(p), 14, 7, "#E6E0D4", { alpha: a }); });
    if (tag) ui.chip(x + w - 48 - measure(tag, 22, 700) - 44, y + 62, tag, { size: 22, fill: "rgba(217,122,28,0.16)", color: col("accent"), alpha: a });
  };
  ui.aiTile = (x, y, s = 1, a = 1, o = {}) => {
    const { glow = 1, label = "AI" } = o; if (a <= 0.002) return;
    radial(x, y, 220 * s, "rgba(255,180,90,0.45)", a * glow);
    scaled(x, y, s, () => { rr(x - 72, y - 72, 144, 144, 34, "#1C2B3A", { alpha: a, shadow: 0.8, stroke: "rgba(242,182,107,0.7)", lw: 3 }); text(label, x, y + 3, { size: 58, weight: 900, color: "#F7F3E8", alpha: a }); });
    rec("asset", { id: "ui.aiTile", x, y, alpha: a });
  };

  // ---------------------------------------------------------------- characters (flat)
  function bodyPath(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x - 160 * s, y + 300 * s); ctx.lineTo(x - 160 * s, y + 95 * s);
    ctx.quadraticCurveTo(x - 155 * s, y + 8 * s, x - 58 * s, y); ctx.lineTo(x + 58 * s, y);
    ctx.quadraticCurveTo(x + 155 * s, y + 8 * s, x + 160 * s, y + 95 * s); ctx.lineTo(x + 160 * s, y + 300 * s); ctx.closePath();
  }
  // Front half-length: y is the shoulder line; mouth -1 dejected ... 1 smiling; ldx/ldy gaze; brow frown; glow light left in the chest; vessel an empty container
  function personFront(x, y, s, o = {}) {
    const { skin = "#E8CDB0", hair = "#2E2A28", body = "#4A5A6B", mouth = 0, ldx = 0, ldy = 0, brow = 0, glow = 0, vessel = 0, alpha: a = 1, id = "char.flat" } = o;
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = body; bodyPath(x, y, s); ctx.fill();
    ctx.fillStyle = skin; ctx.fillRect(x - 26 * s, y - 44 * s, 52 * s, 52 * s);
    ctx.beginPath(); ctx.ellipse(x, y - 112 * s, 72 * s, 84 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.ellipse(x, y - 140 * s, 78 * s, 62 * s, 0, Math.PI * 0.98, Math.PI * 2.02); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - 52 * s, y - 128 * s, 26 * s, 40 * s, 0.35, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 50 * s, y - 132 * s, 24 * s, 34 * s, -0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "#1C2B3A";
    [-1, 1].forEach(k => { ctx.beginPath(); ctx.arc(x + k * 27 * s + ldx * s, y - 104 * s + ldy * s, 6.5 * s, 0, TAU); ctx.fill(); });
    ctx.strokeStyle = "#1C2B3A"; ctx.lineCap = "round"; ctx.lineWidth = 4 * s;
    [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(x + k * 14 * s, y - 128 * s + brow * 6 * s); ctx.lineTo(x + k * 40 * s, y - 126 * s - brow * 2 * s); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(x - 18 * s, y - 64 * s); ctx.quadraticCurveTo(x, y - 64 * s + mouth * 14 * s, x + 18 * s, y - 64 * s); ctx.stroke();
    if (vessel > 0.002) { ctx.save(); ctx.globalAlpha *= vessel; ctx.setLineDash([8 * s, 10 * s]); ctx.strokeStyle = "rgba(247,243,232,0.7)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x, y + 120 * s, 46 * s, 0, TAU); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    if (glow > 0.002) { radial(x, y + 120 * s, 240 * s * (0.6 + 0.4 * glow), "rgba(255,190,110,0.55)", a * glow); glowDot(x, y + 120 * s, 13 * s * (0.6 + 0.4 * glow), a * Math.min(1, glow * 1.4)); }
    rec("asset", { id, x, y: y - 112 * s, s, alpha: a });
  }
  function personBack(x, y, s, o = {}) {
    const { col: c = "#070D13", rim = null, rimA = 0.6, alpha: a = 1, id = "char.flat.back" } = o;
    if (a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = c;
    bodyPath(x, y, s); ctx.fill(); ctx.fillRect(x - 28 * s, y - 44 * s, 56 * s, 52 * s);
    ctx.beginPath(); ctx.ellipse(x, y - 112 * s, 74 * s, 86 * s, 0, 0, TAU); ctx.fill();
    if (rim) {
      ctx.globalAlpha *= rimA; ctx.strokeStyle = rim; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y - 112 * s, 74 * s, 86 * s, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 150 * s, y + 60 * s); ctx.quadraticCurveTo(x - 150 * s, y + 6 * s, x - 58 * s, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 150 * s, y + 60 * s); ctx.quadraticCurveTo(x + 150 * s, y + 6 * s, x + 58 * s, y); ctx.stroke();
    }
    ctx.restore(); rec("asset", { id, x, y, s, alpha: a });
  }

  // ---------------------------------------------------------------- image assets (realistic portraits, backgrounds, icons)
  // Preload in the composition with <img data-asset="asset-ID" src="...">; look up by asset ID
  const _img = {};
  function img(id) {
    if (_img[id]) return _img[id];
    // Do not use selectors with variables: the CSS parser of the HyperFrames bundler cannot handle them
    for (const el of document.images) if (el.dataset && el.dataset.asset === id) { _img[id] = el; return el; }
    return null;
  }
  // Background photo fills the frame (cover); can be blurred, darkened, slowly pushed in
  function photo(id, o = {}) {
    const { blur = 0, dim = 0, s = 1, fx = W / 2, fy = H / 2, dx = 0, alpha: a = 1 } = o;
    const el = img(id); if (!el || !el.naturalWidth || a <= 0.002) return;
    const k = Math.max(W / el.naturalWidth, H / el.naturalHeight) * s, w = el.naturalWidth * k, h = el.naturalHeight * k;
    ctx.save(); ctx.globalAlpha *= a; if (blur > 0.4) ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(el, fx - w * (fx / W) + dx, fy - h * (fy / H), w, h); ctx.restore();
    if (dim > 0) { ctx.save(); ctx.globalAlpha *= a * dim; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    rec("asset", { id, type: "photo", alpha: a });
  }
  // Portrait: bottom edge on baseY, h is the height of the "visible person" (with data-bbox it is cropped to the visible area,
  // so the height stays consistent when the same person's expressions are framed at different sizes); flip mirrors horizontally; shadow is the ground shadow
  function sprite(id, x, baseY, h, o = {}) {
    const { alpha: a = 1, flip = false, shadow = 0.5, blur = 0, light = 0, headPx = 0 } = o;
    const el = img(id); if (!el || !el.naturalWidth || a <= 0.002) return;
    const bb = el.dataset && el.dataset.bbox ? el.dataset.bbox.split(",").map(Number) : [0, 0, el.naturalWidth, el.naturalHeight];
    const sw = bb[2] - bb[0], sh = bb[3] - bb[1];
    // headPx>0: align by head width (so the head is the same size when full-body and 3/4 expressions of one person are mixed); otherwise by visible height
    const hw = el.dataset && el.dataset.head ? +el.dataset.head : 0;
    const k = headPx > 0 && hw > 0 ? headPx / hw : h / sh, w = sw * k;
    h = sh * k;
    if (shadow > 0) { ctx.save(); ctx.globalAlpha *= a * shadow; ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.ellipse(x, baseY - 6, w * 0.38, 18, 0, 0, TAU); ctx.filter = "blur(10px)"; ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.globalAlpha *= a; if (blur > 0.4) ctx.filter = `blur(${blur}px)`;
    ctx.translate(x, baseY); if (flip) ctx.scale(-1, 1); ctx.drawImage(el, bb[0], bb[1], sw, sh, -w / 2, -h, w, h); ctx.restore();
    if (light > 0) radial(x - w * 0.15, baseY - h * 0.75, h * 0.5, "rgba(255,226,176,0.25)", a * light);
    rec("asset", { id, type: "sprite", x, y: baseY - h, w, h, alpha: a });
    return { w, h, top: baseY - h };
  }
  function icon(id, x, y, size, o = {}) {
    const { alpha: a = 1 } = o; const el = img(id); if (!el || !el.naturalWidth || a <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(el, x - size / 2, y - size / 2, size, size); ctx.restore();
    rec("asset", { id, type: "icon", x, y, size, alpha: a });
  }

  // ---------------------------------------------------------------- subtitles
  // TL.lines: [{id,start,end,sub}]; nosub lists the ids of lines that get no subtitle
  function subtitles(t, lines, o = {}) {
    const st = Object.assign({ size: 48, weight: 500, color: "#F7F3E8", shadow: "rgba(0,0,0,0.75)", y: 990, card: null }, (T && T.subtitle) || {}, o);
    const nosub = o.nosub || new Set(), DUR = o.dur || Infinity;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i]; if (l.nosub || nosub.has(l.id)) continue;   // lines marked nosub in the script, or specified separately in the composition
      const nxt = i + 1 < lines.length ? lines[i + 1].start : DUR;
      const a0 = l.start - 0.08, a1 = Math.min(l.end + 0.4, nxt - 0.06);
      if (t < a0 || t > a1) continue;
      const a = Math.min(inv(a0, a0 + 0.15, t), 1 - inv(a1 - 0.15, a1, t));
      const rows = wrap(l.sub, 1500, st.size, st.weight);
      rows.forEach((row, k) => {
        const y = st.y - (rows.length - 1 - k) * st.size * 1.35;
        if (st.card) { const w = measure(row, st.size, st.weight) + 56; rr(W / 2 - w / 2, y - st.size * 0.72, w, st.size * 1.44, 14, st.card, { alpha: a }); }
        ctx.save(); if (st.shadow && !st.card) { ctx.shadowColor = st.shadow; ctx.shadowBlur = 14; }
        text(row, W / 2, y, { size: st.size, weight: st.weight, color: st.color, alpha: a, spacing: 1, role: "subtitle", id: l.id });
        ctx.restore();
      });
    }
  }

  // ---------------------------------------------------------------- scene arrangement
  // shots: [{id, s, e, fi, fo, draw(t, a)}]; two scenes may cross-fade at the same moment
  function run(t, shots) {
    for (const sh of shots) {
      if (t < sh.s || t > sh.e) continue;
      const a = win(t, sh.s, sh.e, sh.fi ?? 0.6, sh.fo ?? 0.45);
      if (a <= 0.002) continue;
      rec("shot", { id: sh.id, alpha: a });
      sh.draw(t, a);
    }
  }
  // Iris transition: cut out the new scene at (x,y) with radius r
  function iris(x, y, r, fn) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, TAU); ctx.clip(); fn(); ctx.restore(); }

  return {
    TAU, get ctx() { return ctx; }, get W() { return W; }, get H() { return H; }, get T() { return T; },
    clamp, lerp, inv, smooth, ease, E, rng, hash, noise1, settle, pop, win,
    init, begin, col, fam, log, rec,
    measure, text, runs, wrap, rr, seg, arrow, radial, glowDot, vgrad, fill, vignette, dotGrid, grain, cam, scaled, alpha,
    fx, ui, personFront, personBack, img, photo, sprite, icon, subtitles, run, iris,
  };
})();
