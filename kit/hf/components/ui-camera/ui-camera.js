/* ui-camera · product-interface close-up camera: push in on a control, follow the typing, pull back to see the whole, slide to the next spot
   Source: motion-graphics skills/explainer-default/SKILL.md (MIT)
   - "The camera is the editor. No hard cuts." The camera is a wrapper around the interface, transform = translate + scale
   - Camera moves use smooth easing (ease, 0.6-1.2 s) or a heavily damped spring (z >= 0.95), no bounce
   - The interface is "filmed up close": elements fill most of the frame; the camera follows the caret while typing; after the result appears, pull back to the full view for a beat, then slide to the next feature
   - Conversion formula = motion-broll engine: screen = center + s x (world - focus)
   HF.camera(sc, world, o) -> { at(t) -> {fx, fy, s}, toScreen(t, x, y), toWorld }
     world   the layer that wraps the interface (transform-origin 0 0; the interface sits in it at 1:1 native size)
     o.keys  [[t, fx, fy, s, ease?], ...]: at time t the camera aims at (fx, fy) in world, zoomed s times; between two keys the default is easeInOutCubic
     o.spring if given, switches to spring mode: every key is a change of target (default [8, 0.97], z >= 0.95)
     o.follow [{ from, to, fx: f(t), fy: f(t), blend 0.3 }]: during this span the focus is given by a function (for example the position of the typing caret), blended in and out over 0.3 s
     o.center the aim point on screen (default frame center: landscape [960, 540], portrait [540, 960], HF.frame())   o.drift breathing push: extra zoom per second as a fraction (default 0) */
(function () {
  "use strict";
  var HF = window.HF;
  HF.camera = function (sc, world, o) {
    o = o || {};
    var fr = HF.frame();
    var keys = o.keys || [[0, fr.cx, fr.cy, 1]];
    var c = o.center || [fr.cx, fr.cy];
    var FX, FY, FS;
    if (o.spring) {
      var sp = o.spring === true ? [8, 0.97] : o.spring;
      FX = HF.track(keys[0][1], keys.slice(1).map(function (k) { return [k[0], k[1], sp]; }));
      FY = HF.track(keys[0][2], keys.slice(1).map(function (k) { return [k[0], k[2], sp]; }));
      FS = HF.track(keys[0][3], keys.slice(1).map(function (k) { return [k[0], k[3], sp]; }));
    } else {
      FX = HF.kf(keys.map(function (k) { return [k[0], k[1], k[4]]; }));
      FY = HF.kf(keys.map(function (k) { return [k[0], k[2], k[4]]; }));
      FS = HF.kf(keys.map(function (k) { return [k[0], k[3], k[4]]; }));
    }
    var follows = o.follow || [];
    var at = function (t) {
      var fx = FX(t), fy = FY(t), s = FS(t);
      follows.forEach(function (f) {
        var b = f.blend !== undefined ? f.blend : 0.3;
        var w = HF.ease.cubicInOut(HF.seg(t, f.from - b, f.from)) * (1 - HF.ease.cubicInOut(HF.seg(t, f.to, f.to + b)));
        if (w <= 0) return;
        if (f.fx) fx = HF.lerp(fx, f.fx(t), w);
        if (f.fy) fy = HF.lerp(fy, f.fy(t), w);
      });
      if (o.drift) s *= 1 + o.drift * t;
      return { fx: fx, fy: fy, s: s };
    };
    world.classList.add("hf-cam-world");
    sc.add(function (t) {
      var a = at(t);
      world.style.transform = "translate(" + (c[0] - a.s * a.fx).toFixed(2) + "px," + (c[1] - a.s * a.fy).toFixed(2) + "px) scale(" + a.s.toFixed(5) + ")";
    });
    return {
      at: at,
      toScreen: function (t, x, y) { var a = at(t); return [c[0] + a.s * (x - a.fx), c[1] + a.s * (y - a.fy)]; },
      toWorld: function (t, x, y) { var a = at(t); return [a.fx + (x - c[0]) / a.s, a.fy + (y - c[1]) / a.s]; },
    };
  };
})();
