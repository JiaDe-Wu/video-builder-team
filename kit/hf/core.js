/* =====================================================================
   kit/hf/core.js · HyperFrames component library core (v0.2)
   Easing, closed-form spring, seeded random, scene driver, content swap in/out, cursor path; on-screen text HF.text, aspect ratio HF.frame (v0.2).
   Everything is a pure function of the time t: no Math random functions, no reading the current time, no measuring the DOM in callbacks.

   Where the numbers come from (MIT):
   - easing easeOut / easeIn / easeInOut / settle overshoot: whaleyxbt/claude-motion src/lib.ts
   - Remotion spring parameters (damping/stiffness/mass): claude-motion .claude/skills/motion-design §3
   - closed-form spring S, M.track, M.vis, M.path, M.presses, presets MORPH/FAST/SLOW/SOFT/CAM:
     Barty-Bart/motion-graphics skills/motion-broll/engine/motion.js
   - spring(t, 14, 0.82), kf, easeInOutCubic, mulberry32: motion-graphics skills/explainer-default/SKILL.md
   - hash: claude-motion src/lib.ts rand; rng: claude-motion sims/kit/util.js
   ===================================================================== */
(function () {
  "use strict";
  var HF = (window.HF = window.HF || {});
  HF.version = "0.2.0";

  /* ------------------------------------------------------------ math */
  var clamp = (HF.clamp = function (x, a, b) {
    if (a === undefined) a = 0;
    if (b === undefined) b = 1;
    return Math.min(b, Math.max(a, x));
  });
  var lerp = (HF.lerp = function (a, b, k) { return a + (b - a) * k; });
  HF.seg = function (t, a, b) { return b === a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)); };
  HF.smooth = function (x) { var k = clamp(x); return k * k * (3 - 2 * k); };
  HF.band = function (x, a, b) { return HF.smooth((x - a) / (b - a)); };
  HF.fmt = function (n, d) { return Number(n).toFixed(d || 0); };

  /* ------------------------------------------------------------ easing */
  // Cubic Bezier, the same curve as CSS cubic-bezier (Newton iteration with a bisection fallback)
  HF.bezier = function (x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    var X = function (t) { return ((ax * t + bx) * t + cx) * t; };
    var Y = function (t) { return ((ay * t + by) * t + cy) * t; };
    var dX = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    var solve = function (x) {
      var t = x, i;
      for (i = 0; i < 8; i++) {
        var e = X(t) - x, d = dX(t);
        if (Math.abs(e) < 1e-6) return t;
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      var lo = 0, hi = 1;
      t = x;
      for (i = 0; i < 40; i++) {
        var v = X(t);
        if (Math.abs(v - x) < 1e-6) break;
        if (v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return t;
    };
    return function (x) { return x <= 0 ? 0 : x >= 1 ? 1 : Y(solve(x)); };
  };
  var cubicInOut = function (x) { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  HF.ease = {
    out: HF.bezier(0.16, 1, 0.3, 1),      // entrance, reveal, arrival
    in: HF.bezier(0.6, 0, 0.9, 0.35),     // exit: leaves fast, does not drag
    inOut: HF.bezier(0.65, 0, 0.35, 1),   // between two states (flip, dock, morph)
    land: HF.bezier(0.55, 0, 0.2, 1.12),  // a value "lands" on a step, about 3% overshoot
    cubicInOut: cubicInOut,               // the ease of the explainer series: default for camera kf
    cubicOut: function (x) { x = clamp(x); return 1 - Math.pow(1 - x, 3); },
    quintic: function (x) { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, // cursor path
    linear: function (x) { return clamp(x); },
  };
  HF.prog = function (t, t0, t1, ease) { return (ease || HF.ease.inOut)(HF.seg(t, t0, t1)); };

  /* ------------------------------------------------------------ closed-form spring */
  // Step response 0 -> 1, initial velocity 0. w = angular frequency omega (rad/s, larger is faster), z = damping ratio zeta (1 = no overshoot)
  var S = (HF.S = function (tau, w, z) {
    if (tau <= 0) return 0;
    if (!isFinite(w)) return 1;
    if (z < 1) {
      var wd = w * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + (z * w / wd) * Math.sin(wd * tau));
    }
    if (z > 1 + 1e-6) {
      var q = w * Math.sqrt(z * z - 1), r1 = -z * w + q, r2 = -z * w - q;
      return 1 - (r2 * Math.exp(r1 * tau) - r1 * Math.exp(r2 * tau)) / (r2 - r1);
    }
    return 1 - Math.exp(-w * tau) * (1 + w * tau);
  });
  // Convert Remotion spring({damping, stiffness, mass}) to [omega, zeta]: omega = sqrt(k/m), zeta = c / (2 sqrt(k m))
  HF.fromRemotion = function (damping, stiffness, mass) {
    if (mass === undefined) mass = 0.8; // default mass of claude-motion sp()
    return [Math.sqrt(stiffness / mass), damping / (2 * Math.sqrt(stiffness * mass))];
  };
  HF.SPRING = {
    // motion-broll motion.js
    MORPH: [15, 0.84],   // shape morph (width, height, radius), 0.8% overshoot, settles in 0.58 s
    FAST: [27, 0.86],    // leading edge of the indicator
    SLOW: [12.5, 0.9],   // trailing edge of the indicator
    SOFT: [10, 0.95],
    CAM: [7.5, 1],       // camera zoom, no overshoot, settles in 1.23 s
    INSTANT: [Infinity, 1],
    // explainer-default: spring(t, 14, 0.82); explainer-engaging: camera follow w ~ 6, critically damped
    demo: [14, 0.82],
    follow: [6, 1],
    // explainer-high-energy: impact settle z ~ 0.6-0.7
    impact: [18, 0.65],
    // claude-motion motion-design section 3 (Remotion parameter conversion)
    settle: HF.fromRemotion(14, 140, 0.8),   // ordinary UI entrance, 6.3% overshoot
    heavy: HF.fromRemotion(15, 140, 0.8),    // large panel, 4.2% overshoot
    rewind: HF.fromRemotion(20, 240, 0.6),   // rewind, 0.9% overshoot
    knob: HF.fromRemotion(12, 190, 0.75),    // a knob jumps one step, 16% overshoot
    pop: HF.fromRemotion(9, 230, 0.7),       // badges, success dots, 30% overshoot (only for small non-text elements)
    callout: HF.fromRemotion(11, 200, 0.8),  // callout capsule, 22% overshoot
    elastic: HF.fromRemotion(8, 200, 0.8),   // a once-per-film hero moment, 35% overshoot
  };
  var settleCache = {};
  // Earliest time (seconds) after which the difference from the end value stays below eps; scans 10 s in 1 ms steps
  HF.settleTime = function (sp, eps) {
    var w = sp[0], z = sp[1];
    if (!isFinite(w)) return 0;
    eps = eps || 0.001;
    var key = w + "|" + z + "|" + eps;
    if (settleCache[key] !== undefined) return settleCache[key];
    var last = 0;
    for (var i = 1; i <= 10000; i++) if (Math.abs(S(i / 1000, w, z) - 1) > eps) last = i / 1000;
    settleCache[key] = last + 0.001;
    return settleCache[key];
  };
  // Spring ease for GSAP: tl.to(el, { x: 100, duration: e.duration, ease: e.ease }, at)
  // Progress p in 0..1 maps to S(p x settle time); p = 1 returns exactly 1; any seek is safe
  HF.springEase = function (sp, eps) {
    sp = sp || HF.SPRING.demo;
    var dur = HF.settleTime(sp, eps);
    var w = sp[0], z = sp[1];
    return {
      duration: dur,
      w: w,
      z: z,
      ease: function (p) { return p >= 1 ? 1 : p <= 0 ? 0 : S(p * dur, w, z); },
    };
  };
  HF.springTo = function (tl, target, vars, at, sp) {
    var e = HF.springEase(sp);
    var v = {};
    for (var k in vars) v[k] = vars[k];
    v.duration = e.duration;
    v.ease = e.ease;
    tl.to(target, v, at);
    return at + e.duration;
  };
  // A value with several target changes: one spring per change, summed. keys = [[t, value, spring?], ...] → f(t)
  // period > 0 and first and last equal: add the remainder of the previous lap, so t = period equals t = 0 (for looping films)
  HF.track = function (v0, keys, def, period) {
    def = def || HF.SPRING.MORPH;
    var prev = v0, ks = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], d = k[1] - prev, sp = k[2] || def;
      prev = k[1];
      if (d !== 0) ks.push([k[0], d, sp[0], sp[1]]);
    }
    var loop = period > 0 && Math.abs(prev - v0) < 1e-9;
    return function (t) {
      var v = v0;
      for (var j = 0; j < ks.length; j++) {
        var q = ks[j];
        v += q[1] * S(t - q[0], q[2], q[3]);
        if (loop) v += q[1] * (S(t + period - q[0], q[2], q[3]) - 1);
      }
      return v;
    };
  };
  var hex = (HF.hex = function (h) {
    h = String(h).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
  });
  HF.rgba = function (h, a) { var c = hex(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; };
  HF.ctrack = function (h0, keys, def, period) {
    var c0 = hex(h0);
    var tr = [0, 1, 2].map(function (i) {
      return HF.track(c0[i], keys.map(function (k) { return [k[0], hex(k[1])[i], k[2]]; }), def || [20, 1], period);
    });
    return function (t) {
      return "rgb(" + tr.map(function (f) { return Math.round(clamp(f(t), 0, 255)); }).join(",") + ")";
    };
  };
  // Take the most recent value that has already passed: step(v0, [[t, v], ...]) → f(t)
  HF.step = function (v0, keys) {
    return function (t) { var v = v0; for (var i = 0; i < keys.length; i++) if (t >= keys[i][0]) v = keys[i][1]; return v; };
  };
  // Exact easing keyframes (best for the camera): kf([[t0, v0], [t1, v1, ease?], ...]) → f(t); the value may be an array
  HF.kf = function (keys) {
    return function (t) {
      if (t <= keys[0][0]) return keys[0][1];
      for (var i = 1; i < keys.length; i++) {
        var a = keys[i - 1], b = keys[i];
        if (t <= b[0]) {
          var e = (b[2] || cubicInOut)(HF.seg(t, a[0], b[0]));
          if (Array.isArray(a[1])) return a[1].map(function (v, j) { return lerp(v, b[1][j], e); });
          return lerp(a[1], b[1], e);
        }
      }
      return keys[keys.length - 1][1];
    };
  };

  /* ------------------------------------------------------------ random: fixed seeds only */
  HF.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var x = s;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  };
  HF.hash = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ------------------------------------------------------------ world tokens */
  HF.world = window.HF_WORLD || { colors: {} };
  HF.col = function (name, fallback) {
    var c = (HF.world.colors || {})[name];
    return typeof c === "string" ? c : fallback;
  };
  HF.isDark = function () {
    var c = hex(HF.col("bg", "#ffffff"));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 110;
  };

  /* ------------------------------------------------------------ small DOM helpers (build time only) */
  HF.$ = function (sel, root) {
    if (!sel) return [];
    if (sel.nodeType) return [sel];
    if (Array.isArray(sel)) return sel;
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  HF.el = function (tag, cls, parent, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  HF.setText = function (el, s) { if (el._hfText !== s) { el.textContent = s; el._hfText = s; } };
  HF.px = function (v) { return v.toFixed(2) + "px"; };

  /* ------------------------------------------------------------ on-screen text (v0.2): only from tools/content.json */
  // tools/inject_data.py writes tools/content.json into window.CONTENT in index.html ({id: {text, alt}}) and the current version into window.VARIANT.
  // HF.text(id): if alt has a wording for the current version use it, otherwise text; HF.text(id, "B") picks a version; HF.text(id, null) only the original wording.
  // An unknown id throws, so rendering stops and does not silently produce an empty text block. Call it at build time only, not inside scene-driver callbacks.
  var contentIndex = null;
  HF.text = function (id, variant) {
    var C = window.CONTENT;
    if (!C || typeof C !== "object") {
      throw new Error("HF.text: window.CONTENT is missing. Run python3 tools/inject_data.py first, to write tools/content.json into index.html");
    }
    if (Array.isArray(C.texts)) { // content.json was pasted as it is: build an index by id once
      if (!contentIndex) { contentIndex = {}; C.texts.forEach(function (x) { contentIndex[x.id] = x; }); }
      C = contentIndex;
    }
    var e = C[id];
    if (!e || typeof e.text !== "string") throw new Error("HF.text: this id is not in tools/content.json: " + id);
    var v = variant === undefined ? window.VARIANT : variant;
    if (v && e.alt && typeof e.alt[v] === "string") return e.alt[v];
    return e.text;
  };
  // Fill every element with data-text="<id>" inside root (including root itself) with its text. Call once at build time, before the components that split text (maskReveal, highlight, ...).
  // HF.fill("#s4") or HF.fill(el); with no argument it fills the whole page. Returns how many were filled.
  HF.fill = function (root) {
    var r = root ? HF.$(root)[0] : document;
    if (!r) throw new Error("HF.fill: not found: " + root);
    var els = HF.$("[data-text]", r);
    if (r.getAttribute && r.getAttribute("data-text")) els.unshift(r);
    els.forEach(function (el) { el.textContent = HF.text(el.getAttribute("data-text")); });
    return els.length;
  };

  /* ------------------------------------------------------------ aspect ratio (v0.2): landscape, portrait, square */
  // tools/inject_data.py writes <html data-aspect> from VDLC_ASPECT (aspect in tools/versions.json, default 16:9), and for every composition
  // data-width / data-height and data-aspect. CSS switches layout with [data-aspect="9:16"] #some-element {...}; JS reads sizes with HF.frame() and
  // HF.byAspect({"16:9": value, "9:16": value}) takes the parameter for this aspect ratio. It reads attributes and does not measure the DOM, so the result is the same at any moment.
  HF.FRAMES = { "16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080] };
  HF.frame = function () {
    var de = document.documentElement;
    var a = (de && de.getAttribute("data-aspect")) || "16:9";
    if (!HF.FRAMES[a]) a = "16:9";
    var w = HF.FRAMES[a][0], h = HF.FRAMES[a][1];
    return { aspect: a, w: w, h: h, cx: w / 2, cy: h / 2, landscape: w > h, portrait: h > w, square: w === h };
  };
  HF.byAspect = function (map) {
    var a = HF.frame().aspect;
    if (map[a] !== undefined) return map[a];
    if (map["16:9"] !== undefined) return map["16:9"];
    throw new Error("HF.byAspect: no value given for " + a + " and none for 16:9");
  };

  /* ------------------------------------------------------------ scene driver */
  // One driver per sub-composition: state GSAP cannot manage (spring sums, paths, text swaps, seeds) is computed from scratch in render(t).
  // The renderer seeks with suppressEvents=false, so onUpdate fires every time; one tween covers [0, dur],
  // so the picture is the same at any moment and in any seek order. For elements whose style the driver writes, do not also tween the same property with GSAP.
  HF.scene = function (tl, dur, opts) {
    opts = opts || {};
    var fns = [];
    var proxy = { t: 0 };
    var sc = {
      tl: tl,
      dur: dur,
      fps: opts.fps || 30,
      add: function (fn) { fns.push(fn); return sc; },
      render: function (t) { for (var i = 0; i < fns.length; i++) fns[i](t); },
      done: function () {
        sc.render(0);
        tl.to(proxy, { t: dur, duration: dur, ease: "none", onUpdate: function () { sc.render(proxy.t); } }, 0);
        return sc;
      },
    };
    return sc;
  };

  /* ------------------------------------------------------------ content swap in/out (the container moves first; the text arrives later and leaves first) */
  // tin entrance time (null = present from the start), tout exit time (null = never leaves)
  // din wait before entering, lin entrance length, lout exit length, blur blur in pixels
  HF.vis = function (t, tin, tout, o) {
    o = o || {};
    var din = o.din !== undefined ? o.din : 0.07;
    var lin = o.lin !== undefined ? o.lin : 0.26;
    var lout = o.lout !== undefined ? o.lout : 0.12;
    var bl = o.blur !== undefined ? o.blur : 12;
    var a = tin == null ? 1 : HF.ease.cubicOut((t - tin - din) / lin);
    var b = tout == null ? 0 : HF.ease.cubicOut((t - tout) / lout);
    return { o: a * (1 - b), blur: (1 - a) * bl + b * bl * 0.8, s: (0.94 + 0.06 * a) * (1 - 0.03 * b), a: a, b: b };
  };
  HF.applyVis = function (el, v, extra) {
    if (v.o < 0.002) { el.style.visibility = "hidden"; el.style.opacity = "0"; return false; }
    el.style.visibility = "";
    el.style.opacity = v.o.toFixed(4);
    el.style.filter = v.blur > 0.05 ? "blur(" + v.blur.toFixed(2) + "px)" : "none";
    el.style.transform = "scale(" + v.s.toFixed(4) + ")" + (extra || "");
    return true;
  };

  /* ------------------------------------------------------------ cursor and arbitrary point paths */
  // keys = [[t, x, y], ...]; between two keys, quintic smoothing with a slight human arc (arc height = arc x distance)
  HF.path = function (keys, arc) {
    if (arc === undefined) arc = 0.06;
    return function (t) {
      if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
      var L = keys[keys.length - 1];
      if (t >= L[0]) return { x: L[1], y: L[2] };
      var i = 0;
      while (t >= keys[i + 1][0]) i++;
      var k0 = keys[i], k1 = keys[i + 1];
      var u = HF.ease.quintic((t - k0[0]) / (k1[0] - k0[0]));
      var dx = k1[1] - k0[1], dy = k1[2] - k0[2], s = Math.sin(Math.PI * u) * arc;
      return { x: k0[1] + dx * u - dy * s, y: k0[2] + dy * u + dx * s };
    };
  };
  // Press depth 0..1: pressed down 0.07 s before the click ([45, 1]), springs back 0.035 s after it ([22, 0.72])
  HF.presses = function (clicks, drags) {
    var k = [];
    (clicks || []).forEach(function (c) { k.push([c - 0.07, 1, [45, 1]], [c + 0.035, 0, [22, 0.72]]); });
    (drags || []).forEach(function (d) { k.push([d[0] - 0.04, 1, [45, 1]], [d[1], 0, [22, 0.72]]); });
    k.sort(function (a, b) { return a[0] - b[0]; });
    return HF.track(0, k);
  };
  // The time at which a monotonically rising function first crosses each threshold (1 ms precision, computed at build time)
  HF.crossTimes = function (f, t0, t1, ths) {
    return ths.map(function (th) { for (var t = t0; t <= t1; t += 0.001) if (f(t) >= th) return t; return Infinity; });
  };

  /* ------------------------------------------------------------ text splitting */
  // mode: 'char' one cell per character; 'word' splits on spaces or "|", an element child node (<b>, <span class="ac">) counts as one cell;
  // 'line' one cell per child element. Returns the array of inner spans (GSAP tweens them); the outer .hf-mask does the clipping.
  HF.split = function (el, mode, maskCls) {
    mode = mode || "word";
    var units = [];
    var wrap = function (content, isNode) {
      var outer = document.createElement("span");
      outer.className = maskCls || "hf-mask";
      var inner = document.createElement("span");
      inner.className = "hf-mask-in";
      if (isNode) inner.appendChild(content);
      else inner.textContent = content;
      outer.appendChild(inner);
      units.push(inner);
      return outer;
    };
    if (mode === "line") {
      Array.prototype.slice.call(el.children).forEach(function (c) {
        var ph = document.createComment("");
        el.replaceChild(ph, c);
        el.replaceChild(wrap(c, true), ph);
      });
      return units;
    }
    var nodes = Array.prototype.slice.call(el.childNodes);
    el.textContent = "";
    nodes.forEach(function (n) {
      if (n.nodeType === 1) {
        if (mode === "char") {
          Array.from(n.textContent).forEach(function (ch) {
            var c = n.cloneNode(false);
            c.textContent = ch;
            el.appendChild(ch === " " ? document.createTextNode(" ") : wrap(c, true));
          });
        } else {
          el.appendChild(wrap(n, true));
        }
        return;
      }
      var s = n.textContent;
      if (mode === "char") {
        Array.from(s).forEach(function (ch) {
          if (ch === " ") el.appendChild(document.createTextNode(" "));
          else if (ch !== "|") el.appendChild(wrap(ch));
        });
      } else {
        s.split(/(\s+|\|)/).forEach(function (part) {
          if (!part || part === "|") return;
          if (/^\s+$/.test(part)) el.appendChild(document.createTextNode(" "));
          else el.appendChild(wrap(part));
        });
      }
    });
    return units;
  };
})();
