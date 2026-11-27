/* roll-number · rolling number (one vertical 0-9 strip per digit, carrying like an odometer) + vertical flip between two values
   Source: claude-motion src/scenes/Sanitizer.tsx counter (1/5 -> 5/5, one spring 9/230/0.7 per +1, strip translateY),
         src/components/primitives.tsx Roll (a moves up and fades out, b moves in from below);
         motion-graphics explainer-high-energy "digits blurring while they spin", explainer-default counter lerp(a, b, ease(seg)) (MIT)
   HF.rollNumber(sc, el, o) → { value(t), settled }
     sc       the scene driver from HF.scene(...)
     el       an empty <span class="hf-roll">; the component puts the strip of each digit into it
     o.to     end value (required, or give o.id); o.from start value (default 0)
     o.id     id in tools/content.json (v0.2): the end value and decimals are taken from the first number in that text ("42%" -> 42, "1,280" -> 1280, "3.5x" -> 3.5, 1 decimal);
              the number's source is in source in content.json, so the number on screen and the claims table are the same one
     o.at / o.dur / o.ease   tween mode: at is when it starts rolling, dur defaults to 1.2, ease defaults to HF.ease.out
     o.steps  [[t, value], ...] spring mode: one spring per step (default HF.SPRING.pop; the number is meant to be read, so HF.SPRING.heavy is recommended)
     o.decimals decimal places (default 0); o.digits number of integer digits (default from the end value)
     o.blur   maximum blur in pixels added by speed while rolling (default 6; 0 = off)
     o.cell   height of each cell, em (default 1.08)
   HF.rollSwap(tl, el, at, o) flips between two values: put two children .hf-swap-a and .hf-swap-b in el; o.dur 0.4, o.ease HF.ease.inOut */
(function () {
  "use strict";
  var HF = window.HF;
  HF.rollNumber = function (sc, el, o) {
    var from = o.from || 0, to = o.to;
    var dec = o.decimals || 0;
    if (o.id != null && to === undefined) {
      var src = HF.text(o.id), m = src.replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.(\d+))?/);
      if (!m) throw new Error("HF.rollNumber: content.json entry " + o.id + " \"" + src + "\" contains no number");
      to = parseFloat(m[0]);
      if (o.decimals === undefined) dec = m[1] ? m[1].length : 0;
    }
    var cell = o.cell || 1.08;
    var maxBlur = o.blur !== undefined ? o.blur : 6;
    var scale = Math.pow(10, dec);
    var hi = Math.max(Math.abs(from), Math.abs(to));
    if (o.steps) o.steps.forEach(function (s) { hi = Math.max(hi, Math.abs(s[1])); });
    var digits = o.digits || Math.max(1, String(Math.floor(hi)).length);
    var value;
    if (o.steps) {
      value = HF.track(from, o.steps.map(function (s) { return [s[0], s[1], s[2] || o.spring || HF.SPRING.pop]; }));
    } else {
      var at = o.at || 0, dur = o.dur !== undefined ? o.dur : 1.2, ease = o.ease || HF.ease.out;
      value = function (t) { return HF.lerp(from, to, ease(HF.seg(t, at, at + dur))); };
    }
    el.classList.add("hf-roll");
    el.textContent = "";
    var cols = [];
    var places = digits + dec;
    for (var i = places - 1; i >= 0; i--) {
      if (dec > 0 && i === dec - 1) HF.el("span", "hf-roll-dot", el, ".");
      var win = HF.el("span", "hf-roll-win", el);
      win.style.height = cell + "em";
      win.setAttribute("data-layout-allow-overflow", "");
      var strip = HF.el("span", "hf-roll-strip", win);
      var cells = [];
      for (var d = 0; d <= 10; d++) {
        var c = HF.el("span", "hf-roll-cell", strip, String(d % 10));
        c.style.height = cell + "em";
        c.style.lineHeight = cell + "em";
        cells.push(c);
      }
      cols.push({ p: i, win: win, strip: strip, cells: cells });
    }
    // Odometer: digit p = floor(n / 10^p); a digit only moves, carrying, while the lower digit rolls from 9 to 0
    var pos = function (n, p) {
      var unit = Math.pow(10, p);
      var base = Math.floor(n / unit);
      var frac = Math.max(0, (n - base * unit) - (unit - 1));
      return base + frac;
    };
    var dt = 1 / (sc.fps || 30);
    sc.add(function (t) {
      var n = Math.max(0, value(t)) * scale;
      var v = Math.abs(value(t) - value(t - dt)) * scale / dt; // how many cells roll past per second
      for (var k = 0; k < cols.length; k++) {
        var col = cols[k];
        var p = pos(n + 1e-9, col.p);
        var pm = ((p % 10) + 10) % 10;
        col.strip.style.transform = "translateY(" + (-pm * cell).toFixed(4) + "em)";
        // Hide the cells outside the window: only the one or two cells being shown are visible on screen and in the DOM (the layout check will not treat them as overlapping text)
        for (var j = 0; j <= 10; j++) col.cells[j].style.visibility = Math.abs(j - pm) < 0.995 ? "" : "hidden";
        var lead = col.p >= dec + 1 && n < Math.pow(10, col.p) - 1e-6;
        col.win.style.opacity = lead ? "0" : "1";
        var vel = v / Math.pow(10, col.p);
        var b = maxBlur > 0 ? Math.min(maxBlur, Math.max(0, vel - 4) * 0.25) : 0;
        col.strip.style.filter = b > 0.1 ? "blur(" + b.toFixed(2) + "px)" : "none";
      }
    });
    var settled = o.steps ? o.steps[o.steps.length - 1][0] + HF.settleTime(o.spring || HF.SPRING.pop, 0.01) : (o.at || 0) + (o.dur !== undefined ? o.dur : 1.2);
    return { value: value, settled: settled };
  };
  HF.rollSwap = function (tl, el, at, o) {
    o = o || {};
    var dur = o.dur || 0.4, ease = o.ease || HF.ease.inOut;
    var a = el.querySelector(".hf-swap-a"), b = el.querySelector(".hf-swap-b");
    tl.fromTo(a, { yPercent: 0, opacity: 1 }, { yPercent: -100, opacity: 0, duration: dur, ease: ease }, at);
    tl.fromTo(b, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: dur, ease: ease }, at);
    return at + dur;
  };
})();
