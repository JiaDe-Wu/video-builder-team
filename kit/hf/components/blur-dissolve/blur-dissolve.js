/* blur-dissolve · scene handover: the previous layer fades out with a little blur, the next layer is already moving and fades in with blur
   Source: motion-graphics explainer-default "between scenes the outgoing layer dissolves with a short blur (0.3–0.4 s) into the
   next one, which is already moving"; motion-broll M.vis (exit blur = 0.8 of the entrance, exit faster than entrance) (MIT)
   HF.dissolve(tl, outEl, inEl, at, o) -> the time the handover completes
     o.dur 0.35 (exit)  o.inDur 0.4  o.inDelay 0.05  o.blur 12  o.scaleOut 0.98  o.scaleIn 1.02
     One of outEl, inEl may be null (only out or only in). Full-screen blur makes screenshots slow: use it only during the 0.4 s of the transition, not permanently.
     The exit tween has immediateRender: false: when the same element enters and then leaves, the exit start values do not override the pre-entrance state at build time. */
(function () {
  "use strict";
  var HF = window.HF;
  HF.dissolve = function (tl, outEl, inEl, at, o) {
    o = o || {};
    var dur = o.dur || 0.35, inDur = o.inDur || 0.4, delay = o.inDelay !== undefined ? o.inDelay : 0.05, bl = o.blur !== undefined ? o.blur : 12;
    if (outEl) tl.fromTo(outEl, { opacity: 1, filter: "blur(0px)", scale: 1 },
      { opacity: 0, filter: "blur(" + bl * 0.8 + "px)", scale: o.scaleOut || 0.98, duration: dur, ease: HF.ease.in, immediateRender: false }, at);
    if (inEl) tl.fromTo(inEl, { opacity: 0, filter: "blur(" + bl + "px)", scale: o.scaleIn || 1.02 },
      { opacity: 1, filter: "blur(0px)", scale: 1, duration: inDur, ease: HF.ease.out }, at + delay);
    return at + Math.max(dur, delay + inDur);
  };
})();
