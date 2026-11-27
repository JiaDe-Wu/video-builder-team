/* type-caret · type out character by character + caret (steady while typing, blinks once stopped)
   Source (MIT): motion-graphics explainer-default "typing at about 25 characters per second", "the visible string is
   full.slice(0, n(t)) with a caret blinking from t"; claude-motion motion-design section 4 "Typing ~ 0.035 s per character, caret
   blinks at ~2.4 Hz when idle", src/EffortVideo.tsx (caretOn = typing || floor(t x 2.4) % 2 === 0); PromptBar caret 13 x 30 accent color
   HF.typeOn(sc, el, o) → { end, frac(t), caretX(t) }
     el     the element holding the full text (the full text is written in the HTML and the font subset is built from it; the component reads it at startup and then clears it)
     o.text id in tools/content.json (v0.2): if given, HF.text(id) is the full text (the font subset is built from window.CONTENT in index.html)
     o.at   when typing starts   o.cps 25 (characters / second; claude-motion's 0.035 s / character = about 28.6)   o.caret caret element (optional)
     o.blink 2.4 (toggles per second once stopped: on and off 1 / 2.4 s each)   o.caretFrom when the caret appears (default at - 0.4)  o.caretTo when the caret disappears
     o.x0 o.x1 start and end x of the text (world coordinates); caretX(t) interpolates by the fraction typed, for the follow option of HF.camera */
(function () {
  "use strict";
  var HF = window.HF;
  HF.typeOn = function (sc, el, o) {
    o = o || {};
    if (o.text != null) el.textContent = HF.text(o.text);
    var chars = Array.from(el.textContent);
    var at = o.at || 0, cps = o.cps || 25;
    var end = at + chars.length / cps;
    var blink = o.blink || 2.4;
    var cf = o.caretFrom !== undefined ? o.caretFrom : at - 0.4;
    var ct = o.caretTo !== undefined ? o.caretTo : Infinity;
    el.classList.add("hf-type");
    var frac = function (t) { return HF.clamp((t - at) / (end - at)); };
    sc.add(function (t) {
      var n = Math.max(0, Math.min(chars.length, Math.floor((t - at) * cps + 1e-6)));
      HF.setText(el, chars.slice(0, n).join(""));
      if (o.caret) {
        var typing = t >= at && t < end;
        var on = t >= cf && t < ct && (typing || Math.floor(t * blink) % 2 === 0);
        o.caret.style.opacity = on ? "1" : "0";
      }
    });
    return {
      end: end,
      frac: frac,
      caretX: function (t) { return HF.lerp(o.x0 || 0, o.x1 || 0, frac(t)); },
    };
  };
})();
