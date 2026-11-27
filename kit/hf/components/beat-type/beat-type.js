/* beat-type · beat-synced kinetic type: each word takes N beats, each word has its own treatment and background, word changes are hard cuts on the beat;
   text slides in fast with blur and settles with a slight overshoot; the units of a word are staggered by 1/16 notes
   Source: motion-graphics skills/explainer-high-energy/SKILL.md (MIT)
   - "Kinetic triplet": three phrases of two beats each (handwriting three beats): dark text on light / accent text on black + this word's outline pattern tiled across / white text on electric blue + viewfinder corner marks
   - "Everything lands on the grid. Big changes on beats, typography on 1/8 or 1/16 notes. Overshoot slightly (z ~ 0.6-0.7)"
   - "letters revealed by masks on consecutive 1/16 beats"; default 128 BPM (our worlds: flat infographic 110, brand beat 120)
   Mapped to our world tokens: plain = ink text on bg; invert = surface text on ink + outline pattern; accent = white text on accent;
   bracket = white text on blue (ink2 if there is no blue) + four-corner viewfinder
   HF.beatType(tl, root, o) -> { beats: [landing beat time of each word], end, panels, words: [array of inner spans of the text] }
     root    a full-screen container (absolutely positioned); the component builds one full-screen panel per word in it
     o.bpm 120   o.at time of the first beat   o.words [{ text or id, beats: 2, look: 'plain'|'invert'|'accent'|'bracket', size, hold, cls }]
       words[i].id: id in tools/content.json (v0.2); the text is taken with HF.text(id) and changes with the version; with an id there is no need for text
     o.split 'word' (default: split on spaces or "|"; Mandarin text only: a Chinese phrase enters as one block) | 'char' (a brand name character by character)  o.step gap between blocks (default 1/16 note = 60 / bpm / 4)
     o.dx 140 (pixels it slides in from the right)  o.blur 14  o.spring HF.SPRING.impact ([18, 0.65], 6.8% overshoot)
     The last word holds by default and is not cut (hold: true); words in the middle are hard-cut on time. The "|" inside a word is only used to split words and is not displayed.
     words[i].out: a held word leaves at this time (to the left, fading out with blur over 0.25 s) to make room for the next scene: the old text leaves first, the new text comes after. */
(function () {
  "use strict";
  var HF = window.HF;
  var LOOKS = {
    plain: { bg: "transparent", fg: "var(--hf-ink)" },
    invert: { bg: "var(--hf-ink)", fg: "var(--hf-surface)" },
    accent: { bg: "var(--hf-accent)", fg: "#ffffff" },
    bracket: { bg: "var(--hf-blue, var(--hf-ink2))", fg: "#ffffff" },
  };
  HF.beatType = function (tl, root, o) {
    var bpm = o.bpm || 120, beat = 60 / bpm;
    var step = o.step !== undefined ? o.step : beat / 4;
    var e = HF.springEase(o.spring || HF.SPRING.impact);
    var dx = o.dx !== undefined ? o.dx : 140, blur = o.blur !== undefined ? o.blur : 14;
    var t = o.at || 0, beats = [], panels = [], words = [];
    root.classList.add("hf-bt");
    o.words.forEach(function (w, i) {
      var text = w.id ? HF.text(w.id) : w.text;
      var look = LOOKS[w.look || "plain"] || LOOKS.plain;
      var panel = HF.el("div", "hf-bt-panel" + (w.cls ? " " + w.cls : ""), root);
      panel.style.background = look.bg;
      if (w.look === "invert") {
        var pat = HF.el("div", "hf-bt-pattern", panel);
        var clean = text.replace(/\|/g, "");
        for (var r = 0; r < 7; r++) {
          var row = HF.el("div", "hf-bt-prow", pat, (clean + "　").repeat(6));   // the separator is a full-width space (U+3000): a wide gap between the repeated words (it was chosen for Chinese; check the gap with English words)
          row.style.top = (r * 160 - 40) + "px";
          row.style.left = (r % 2 ? -260 : -60) + "px";
          // the outline pattern drifts sideways slowly: continuous motion, constant speed
          tl.fromTo(row, { x: 0 }, { x: r % 2 ? 120 : -120, duration: w.beats * beat + 0.5, ease: "none" }, t);
        }
      }
      if (w.look === "bracket") {
        ["tl", "tr", "bl", "br"].forEach(function (c) {
          var b = HF.el("div", "hf-bt-br hf-bt-br-" + c, panel);
          tl.fromTo(b, { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: e.duration, ease: e.ease }, t);
        });
      }
      var word = HF.el("div", "hf-bt-word", panel, text);
      word.style.color = look.fg;
      if (w.size) word.style.fontSize = w.size + "px";
      if (w.html) word.innerHTML = w.html;
      var units = HF.split(word, o.split || "word", "hf-bt-unit");   // no clipping: the text slides in sideways
      words.push(units);
      // Hard cut: invisible before this beat, the whole block appears on the beat, and disappears as a whole on the next word's beat
      tl.set(panel, { autoAlpha: 0 }, 0);
      tl.set(panel, { autoAlpha: 1 }, t);
      tl.fromTo(units, { x: dx }, { x: 0, duration: e.duration, ease: e.ease, stagger: step }, t);
      tl.fromTo(units, { opacity: 0, filter: "blur(" + blur + "px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.22, ease: HF.ease.out, stagger: step }, t);
      beats.push(t);
      panels.push(panel);
      t += (w.beats || 2) * beat;
      var last = i === o.words.length - 1;
      if (!(last ? w.hold !== false : w.hold === true)) tl.set(panel, { autoAlpha: 0 }, t);
      // When a held word must leave: do it in reverse, fade out to the left with blur, 0.25 s easeIn, each block 0.03 s later (the exit is about half the length of the entrance)
      if (w.out != null) {
        tl.to(units, { x: -dx * 0.6, opacity: 0, filter: "blur(" + blur + "px)", duration: 0.25, ease: HF.ease.in, stagger: 0.03 }, w.out);
      }
    });
    return { beats: beats, end: t, panels: panels, words: words, beat: beat };
  };
})();
