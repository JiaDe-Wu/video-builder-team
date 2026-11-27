/* mask-reveal · mask reveal of text (by line / word / character)
   Source: claude-motion src/components/primitives.tsx Mask, src/EffortVideo.tsx the two title lines (MIT)
   Entrance: slides up from 118% below the clipping box while rotating from a 5 degree tilt to straight (pivot at the lower left), each word staggered by 0.09 s, 0.8 s per word, easeOut.
   Exit: keeps sliding up out of the clipping box, 0.45 s easeIn, each line 0.05 s later and each word 0.03 s later.
   HF.maskReveal(tl, target, o) -> { units, lines, start, settled, end }
     target  a selector, an element or an array of elements; each element in the array counts as one line
     o.mode  'word' (split on spaces or "|", default) | 'char' | 'line'
     o.at    time the first line starts (local seconds of the sub-composition)
     o.lineStep gap between lines (default 0.5; EffortVideo's two lines use 0.4 / 0.9)
     o.stagger 0.09 (words); in char mode the default is 0.04
     o.dur 0.8   o.ease HF.ease.out   o.tilt 5   o.travel 118
     o.out exit time (if omitted it does not leave)  o.outDur 0.45  o.outEase HF.ease.in  o.outLineStep 0.05  o.outStagger 0.03
     o.text  id in tools/content.json (v0.2): one id, or an array with one id per line; if given, the text is first filled in with HF.text and then split */
(function () {
  "use strict";
  var HF = window.HF;
  HF.maskReveal = function (tl, target, o) {
    o = o || {};
    var lines = HF.$(target, o.root);
    if (o.text != null) {
      var ids = Array.isArray(o.text) ? o.text : [o.text];
      lines.forEach(function (el, i) { if (ids[i] != null) el.textContent = HF.text(ids[i]); });
    }
    var mode = o.mode || "word";
    var at = o.at || 0;
    var lineStep = o.lineStep !== undefined ? o.lineStep : 0.5;
    var stagger = o.stagger !== undefined ? o.stagger : mode === "char" ? 0.04 : 0.09;
    var dur = o.dur !== undefined ? o.dur : 0.8;
    var ease = o.ease || HF.ease.out;
    var tilt = o.tilt !== undefined ? o.tilt : 5;
    var travel = o.travel !== undefined ? o.travel : 118;
    var outDur = o.outDur !== undefined ? o.outDur : 0.45;
    var outEase = o.outEase || HF.ease.in;
    var outLineStep = o.outLineStep !== undefined ? o.outLineStep : 0.05;
    var outStagger = o.outStagger !== undefined ? o.outStagger : 0.03;
    var all = [], perLine = [], last = at, end = at;
    lines.forEach(function (el, li) {
      var units = HF.split(el, mode);
      perLine.push(units);
      all = all.concat(units);
      if (!units.length) return;
      var s = at + li * lineStep;
      tl.fromTo(units, { yPercent: travel, rotation: tilt, transformOrigin: "0% 100%" },
        { yPercent: 0, rotation: 0, duration: dur, ease: ease, stagger: stagger }, s);
      last = Math.max(last, s + (units.length - 1) * stagger + dur);
      if (o.out != null) {
        var so = o.out + li * outLineStep;
        tl.to(units, { yPercent: -travel, duration: outDur, ease: outEase, stagger: outStagger }, so);
        end = Math.max(end, so + (units.length - 1) * outStagger + outDur);
      }
    });
    // easeOut is already at 98% at 0.6 x dur; the "settled" time for reading is counted from here
    return { units: all, lines: perLine, start: at, settled: last - dur * 0.4, done: last, end: o.out != null ? end : null };
  };
})();
