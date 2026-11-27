/* highlight-sweep · a block of light accent color sweeps left to right behind a keyword
   Source: motion-graphics explainer-default "one key word or short phrase gets a highlight: a soft brand-colour box sweeping
   left to right behind it", "highlight box = accent at 15-20% opacity" (MIT); the marker variant (covering only the lower part) follows the
   registry marker-highlight used in vdlc-hf-flat
   HF.highlight(tl, el, o) -> the time the sweep ends
     el   .hf-hl (inline block); the component puts a .hf-hl-box behind it
     o.at  o.dur 0.5  o.ease HF.ease.out  o.mode 'box' (default, the whole block) | 'marker' (lower 42%)  o.alpha 0.18  o.color accent color
     o.out time it retracts (retracts left to right, 0.3 s easeIn; if omitted it does not retract)
     o.text id in tools/content.json (v0.2): if given, the text is first filled with HF.text(id) (when combined with maskReveal, call HF.fill first and then call each separately) */
(function () {
  "use strict";
  var HF = window.HF;
  HF.highlight = function (tl, el, o) {
    o = o || {};
    if (o.text != null) el.textContent = HF.text(o.text);
    el.classList.add("hf-hl");
    // Wrap text placed directly inside in a span (relative), so it can be drawn above the box
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && n.textContent.trim()) { var s = document.createElement("span"); s.textContent = n.textContent; el.replaceChild(s, n); }
    });
    var box = HF.el("span", "hf-hl-box" + (o.mode === "marker" ? " hf-hl-marker" : ""), null);
    el.insertBefore(box, el.firstChild);
    box.style.background = HF.rgba(o.color || HF.col("accent", "#FC5835"), o.alpha !== undefined ? o.alpha : 0.18);
    var dur = o.dur || 0.5;
    tl.fromTo(box, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: dur, ease: o.ease || HF.ease.out }, o.at || 0);
    if (o.out != null) tl.to(box, { scaleX: 0, transformOrigin: "100% 50%", duration: 0.3, ease: HF.ease.in }, o.out);
    return (o.at || 0) + dur;
  };
})();
