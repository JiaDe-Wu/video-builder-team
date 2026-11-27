/* state-morph · one shape without a cut: width, height, radius and fill morph between states by spring; the text of each state enters after the container has started moving and leaves before the next morph
   + liquid indicator: the leading and trailing edges ride different springs, so it stretches while moving
   Source (MIT): motion-graphics skills/motion-broll/engine/motion.js M.scene, M.vis; reference/engine-api.md "Liquid indicator";
   SKILL.md "Leading and trailing edges ride different springs so indicators stretch", "Text swapping inside a morphing container
   needs its own enter and exit timing (M.vis din/lin/lout), or the old and new text overlap"
   Default numbers: shape MORPH [15, 0.84]; fill [20, 1]; text enters after din 0.07 s, finishes entering after lin 0.26 s, finishes leaving in lout 0.12 s, blur 12 px,
   entrance scale 0.94 -> 1; pop-in S(t - intro, 13, 0.78), scale 0.55 -> 1; press 1 - 0.035
   HF.morph(sc, el, o) -> { at(t) -> {w, h, r}, layers }
     el      .hf-morph (absolutely positioned); children .hf-morph-layer[data-state="name"] hold the content of each state
     o.cx o.cy  shape center (parent element coordinates)
     o.states { name: { w, h, r, bg } }   o.start initial state   o.seq [[t, name], ...]
     o.spring MORPH   o.intro pop-in time (null = present from the start)   o.presses [t, ...] (squashed when clicked, at the same time as the cursor)
     o.vis { din, lin, lout, blur }   o.anchor 'c' (default) | 't' | 'l': the content layer is anchored at the shape center / midpoint of the top edge / midpoint of the left edge
   HF.liquid(sc, el, o): o.keys [[t, left, right], ...] (parent element coordinates), o.lead FAST, o.trail SLOW, o.y, o.h */
(function () {
  "use strict";
  var HF = window.HF;
  HF.morph = function (sc, el, o) {
    var states = o.states, start = o.start, seq = o.seq || [];
    var sp = o.spring || HF.SPRING.MORPH;
    var P0 = states[start];
    var tr = function (k) { return HF.track(P0[k], seq.map(function (s) { return [s[0], states[s[1]][k]]; }), sp); };
    var W = tr("w"), H = tr("h"), R = tr("r");
    var BG = HF.ctrack(P0.bg, seq.map(function (s) { return [s[0], states[s[1]].bg]; }), [20, 1]);
    var press = HF.presses(o.presses || []);
    var intro = o.intro === undefined ? null : o.intro;
    el.classList.add("hf-morph");
    // Each appearance of a state is one segment: [enter, leave)
    var segs = [], cur = start, tin = intro;
    seq.forEach(function (s) { segs.push([cur, tin, s[0]]); cur = s[1]; tin = s[0]; });
    segs.push([cur, tin, null]);
    var layers = [];
    HF.$(".hf-morph-layer", el).forEach(function (L) {
      var name = L.getAttribute("data-state");
      var mine = segs.filter(function (g) { return g[0] === name; });
      layers.push({ node: L, segs: mine, anchor: L.getAttribute("data-anchor") || o.anchor || "c" });
    });
    var vo = o.vis || {};
    var at = function (t) {
      var w = W(t), h = H(t), r = R(t);
      return { w: w, h: h, r: Math.min(r, h / 2, w / 2) };
    };
    sc.add(function (t) {
      var g = at(t);
      var sc0 = 1 - 0.035 * press(t), op = 1;
      if (intro != null) { var a = HF.S(t - intro, 13, 0.78); sc0 *= 0.55 + 0.45 * a; op = HF.clamp((t - intro) / 0.12); }
      var s = el.style;
      s.left = HF.px(o.cx - g.w / 2);
      s.top = HF.px(o.cy - g.h / 2);
      s.width = HF.px(g.w);
      s.height = HF.px(g.h);
      s.borderRadius = HF.px(g.r);
      s.background = BG(t);
      s.transform = "scale(" + sc0.toFixed(5) + ")";
      s.opacity = op.toFixed(4);
      s.visibility = op < 0.002 ? "hidden" : "";
      layers.forEach(function (L) {
        var best = null;
        L.segs.forEach(function (sg) {
          var v = HF.vis(t, sg[1], sg[2], vo);
          if (!best || v.o > best.o) best = v;
        });
        if (!best) { L.node.style.visibility = "hidden"; return; }
        if (HF.applyVis(L.node, best)) {
          L.node.style.left = HF.px(L.anchor === "l" ? 0 : g.w / 2);
          L.node.style.top = HF.px(L.anchor === "t" ? 0 : g.h / 2);
        }
      });
    });
    return { at: at, layers: layers, segs: segs };
  };
  HF.liquid = function (sc, el, o) {
    var keys = o.keys;
    var lead = o.lead || HF.SPRING.FAST, trail = o.trail || HF.SPRING.SLOW;
    var Lk = [], Rk = [], pc = (keys[0][1] + keys[0][2]) / 2;
    for (var i = 1; i < keys.length; i++) {
      var k = keys[i], c = (k[1] + k[2]) / 2, right = c >= pc;
      Lk.push([k[0], k[1], right ? trail : lead]);
      Rk.push([k[0], k[2], right ? lead : trail]);
      pc = c;
    }
    var L = HF.track(keys[0][1], Lk), R = HF.track(keys[0][2], Rk);
    el.classList.add("hf-liquid");
    if (o.y !== undefined) el.style.top = o.y + "px";
    if (o.h !== undefined) { el.style.height = o.h + "px"; el.style.borderRadius = o.h / 2 + "px"; }
    sc.add(function (t) {
      var l = L(t), r = R(t);
      el.style.left = HF.px(l);
      el.style.width = HF.px(Math.max(0, r - l));
    });
    return { left: L, right: R };
  };
})();
