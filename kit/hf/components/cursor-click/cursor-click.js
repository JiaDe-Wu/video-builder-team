/* cursor-click · cursor: arc movement, arrives a beat early, a press dip, a ripple at the click point, hover state
   Source (MIT):
   - path (quintic smoothing + arc height 0.06 x distance), press (pressed down 0.07 s before the click [45,1], springs back 0.035 s after [22,0.72], cursor scales to 1 - 0.13),
     the clicked shape scales to 1 - 0.035, arrow shape and outline: motion-graphics skills/motion-broll/engine/motion.js, build.py
   - arrival = 0.16 s before the click, stays until 0.22 s after the click; ripple 0.55 s, scale 0.35 -> 1.25, opacity 0.85 -> 0:
     elvarofficial/teardown sims/cessna-shared/film.js makeCursor, console.js pointer
   - "arriving a beat before it clicks, with a small press dip and a soft ripple on the clicked control. Hover states change.":
     motion-graphics explainer-default
   HF.cursor(sc, layer, o) -> { at(t), press(t), clicks }
     layer   a screen-space layer (do not put it into the zooming camera world; the cursor keeps its size on screen)
     o.taps  [{ t, x, y, el?, hover? }]: click time and position; the component lays out the path automatically (arrives o.arrive early, stays o.leave before moving on)
     o.keys  [[t, x, y], ...] a hand-written path (alternative to taps; when keys is given, taps only drive the press and the ripple)
     o.start [x, y] where the first leg comes in from (default outside the lower right of the frame)  o.travel duration of each move (default 0.6)
     o.drags [[a, b], ...] time spans of press-and-drag   o.size 44   o.arc 0.06   o.arrive 0.16   o.leave 0.22
     o.ripple { dur 0.55, d 64 }   o.camera  the return value of HF.camera(...): x, y are world coordinates, the component converts them to screen coordinates
     o.show [a, b]: time span in which the cursor is visible (hidden outside it)
   taps[i].el: the clicked element. While hovering the class "is-hover" is added (write the style yourself, no CSS transition); on press it is squashed with the CSS scale property,
   which does not use transform, so the same element can also have its position tweened by GSAP. */
(function () {
  "use strict";
  var HF = window.HF;
  var ARROW = '<svg viewBox="0 0 40 56" class="hf-cursor-svg"><path d="M3 3 L3 41 L12.5 32 L19 47 L25.5 44.2 L19.2 29.8 L32 29.8 Z" ' +
    'fill="var(--hf-cursor-fill, #0B0B0B)" stroke="var(--hf-cursor-stroke, #fff)" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  HF.cursor = function (sc, layer, o) {
    o = o || {};
    var taps = o.taps || [];
    var arrive = o.arrive !== undefined ? o.arrive : 0.16;
    var leave = o.leave !== undefined ? o.leave : 0.22;
    var travel = o.travel !== undefined ? o.travel : 0.6;
    var keys = o.keys;
    if (!keys) {
      var st = o.start || [2040, 1180];
      var t0 = taps.length ? taps[0].t - arrive - travel : 0;
      keys = [[Math.max(0, t0 - 0.01), st[0], st[1]], [Math.max(0, t0), st[0], st[1]]];
      taps.forEach(function (p, i) {
        var a = p.t - arrive;
        var prevEnd = keys[keys.length - 1][0];
        var go = Math.max(prevEnd, a - (p.travel || travel));
        keys.push([go, keys[keys.length - 1][1], keys[keys.length - 1][2]]);
        keys.push([a, p.x, p.y]);
        keys.push([p.t + leave, p.x, p.y]);
      });
      if (o.exit) keys.push([o.exit[0], o.exit[1], o.exit[2]]);
    }
    var path = HF.path(keys, o.arc);
    var clicks = taps.map(function (p) { return p.t; });
    var press = HF.presses(clicks, o.drags);
    var pressEach = taps.map(function (p) { return HF.presses([p.t]); });
    var size = o.size || 44;
    layer.classList.add("hf-cursor-layer");
    var rip = HF.el("div", "hf-ripple", layer);
    var d = (o.ripple && o.ripple.d) || 64;
    rip.style.width = rip.style.height = d + "px";
    rip.style.marginLeft = rip.style.marginTop = -d / 2 + "px";
    var cur = HF.el("div", "hf-cursor", layer, ARROW);
    cur.style.width = size + "px";
    var rdur = (o.ripple && o.ripple.dur) || 0.55;
    var cam = o.camera;
    var show = o.show;
    sc.add(function (t) {
      var p = path(t), sx = p.x, sy = p.y;
      if (cam) { var q = cam.toScreen(t, p.x, p.y); sx = q[0]; sy = q[1]; }
      var vis = !show || (t >= show[0] && t <= show[1]);
      cur.style.visibility = vis ? "" : "hidden";
      // The arrow tip is at (3, 3): subtracted when translating, and the press scales around the tip
      cur.style.transform = "translate(" + (sx - 3 * size / 40).toFixed(2) + "px," + (sy - 3 * size / 40).toFixed(2) + "px) scale(" + (1 - 0.13 * press(t)).toFixed(4) + ")";
      var ring = 0, rx = 0, ry = 0;
      for (var i = 0; i < taps.length; i++) {
        var c = taps[i].t;
        if (t >= c && t < c + rdur) {
          ring = 1 - (t - c) / rdur;
          var pp = path(c);
          rx = pp.x; ry = pp.y;
          if (cam) { var qq = cam.toScreen(t, pp.x, pp.y); rx = qq[0]; ry = qq[1]; }
        }
        var tp = taps[i];
        if (tp.el) {
          var hov = tp.hover !== false && t >= tp.t - arrive - 0.05 && t < tp.t + leave;
          tp.el.classList.toggle("is-hover", hov);
          tp.el.style.scale = String((1 - 0.035 * pressEach[i](t)).toFixed(4));
        }
      }
      rip.style.visibility = ring > 0 ? "" : "hidden";
      rip.style.left = rx.toFixed(2) + "px";
      rip.style.top = ry.toFixed(2) + "px";
      rip.style.opacity = (ring * 0.85).toFixed(3);
      rip.style.transform = "scale(" + (0.35 + 0.9 * (1 - ring)).toFixed(4) + ")";
    });
    return { at: path, press: press, clicks: clicks, keys: keys };
  };
})();
