/* drift-grid · drifting dot grid + state-driven glow + vignette (background layer, so the picture does not look "dead")
   Source: claude-motion src/components/Background.tsx (MIT)
   - dot grid: 36 px cells, radius 1.15 px, cream at 13% opacity; drifts up-left at 4 px/s and 7 px/s; solid over the center 0-75%, fading out at the edge (radial mask)
   - glow: ellipse 62% x 55% at (50%, 56%), accent color with opacity 0.04 + 0.16 x glow; glow follows the state, not the time
   - vignette: ellipse 85% x 85%, transparent within 55%, rgba(0,0,0,0.55) at the edge
   Light-background worlds (flat infographic etc.) are adjusted to what was measured in vdlc-hf-flat: dots 2.2 px, ink at 16%; vignette uses ink at 10%.
   HF.driftGrid(sc, el, o) -> { glow(tl, level, at, dur, ease), dots, glowEl }
     o.vx 4  o.vy 7 (px/s, toward the upper left)  o.spacing 36  o.r dot radius (dark 1.15, light 2.2)  o.dot dot color (default depends on dark or light)
     o.glow initial 0..1 (default 0)  o.glowX 50  o.glowY 56 (%)  o.glowW 62  o.glowH 55 (%)  o.glowColor defaults to the accent color
     o.vignette vignette strength 0..1 (default 1)  o.fade radial fade-out of the dot grid (default true) */
(function () {
  "use strict";
  var HF = window.HF;
  HF.driftGrid = function (sc, el, o) {
    o = o || {};
    var dark = o.dark !== undefined ? o.dark : HF.isDark();
    var sp = o.spacing || 36;
    var r = o.r || (dark ? 1.15 : 2.2);
    var dot = o.dot || (dark ? HF.rgba(HF.col("cream", "#F0EEE6"), 0.13) : HF.rgba(HF.col("ink", "#37424B"), 0.16));
    var vx = o.vx !== undefined ? o.vx : 4, vy = o.vy !== undefined ? o.vy : 7;
    var gc = o.glowColor || HF.col("accent", "#D97757");
    el.classList.add("hf-bg");
    el.style.background = o.bg || "var(--hf-bg)";
    var glowEl = HF.el("div", "hf-bg-glow", el);
    glowEl.style.background = "radial-gradient(ellipse " + (o.glowW || 62) + "% " + (o.glowH || 55) + "% at " +
      (o.glowX !== undefined ? o.glowX : 50) + "% " + (o.glowY !== undefined ? o.glowY : 56) + "%, " +
      HF.rgba(gc, 0.2) + " 0%, " + HF.rgba(gc, 0) + " 70%)";
    var map = function (g) { return (0.04 + 0.16 * HF.clamp(g)) / 0.2; };
    glowEl.style.opacity = map(o.glow || 0).toFixed(3);
    var mask = HF.el("div", "hf-bg-mask", el);
    if (o.fade === false) { mask.style.webkitMaskImage = "none"; mask.style.maskImage = "none"; }
    var dots = HF.el("div", "hf-bg-dots", mask);
    dots.style.backgroundImage = "radial-gradient(circle, " + dot + " " + r + "px, transparent " + (r + 0.7) + "px)";
    dots.style.backgroundSize = sp + "px " + sp + "px";
    dots.style.left = -sp + "px";
    dots.style.top = -sp + "px";
    dots.style.right = -sp + "px";
    dots.style.bottom = -sp + "px";
    var vig = HF.el("div", "hf-bg-vig", el);
    var vs = o.vignette !== undefined ? o.vignette : 1;
    vig.style.background = "radial-gradient(ellipse 85% 85% at 50% 50%, rgba(0,0,0,0) 55%, " +
      (dark ? "rgba(0,0,0," + (0.55 * vs) + ")" : HF.rgba(HF.col("ink", "#37424B"), 0.1 * vs)) + " 100%)";
    // Continuous drift: linear (constant speed is only for continuous motion); modulo the cell size, so the layer need not be very large
    sc.add(function (t) {
      var x = -((vx * t) % sp), y = -((vy * t) % sp);
      dots.style.transform = "translate(" + x.toFixed(3) + "px," + y.toFixed(3) + "px)";
    });
    return {
      dots: dots,
      glowEl: glowEl,
      // The glow follows the state: tl.to(glow, opacity) -- the glow element is given to GSAP only, not to the driver
      glow: function (tl, level, at, dur, ease) {
        tl.to(glowEl, { opacity: map(level), duration: dur || 0.8, ease: ease || HF.ease.inOut }, at);
      },
    };
  };
})();
