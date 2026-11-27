/* grain-boil · film grain (changed per frame by seed) + hand-drawn line wobble (line boil)
   Source: claude-motion src/components/primitives.tsx Grain, WobbleFilter (MIT); 
         motion-graphics explainer-high-energy "pre-generate a few seeded grain tiles at load and cycle them"
   Grain: overlay blend, opacity 0.09 (dark background; 0.05-0.06 recommended for light), changes at 30 Hz (claude-motion changes every 2 frames at 60 fps).
         No per-frame feTurbulence here (a full-screen filter makes screenshots slow); at startup 8 small 160 px grey noise tiles are generated with a seeded random number generator, rotated per frame and offset.
   Wobble: feTurbulence fractalNoise baseFrequency 0.022, 2 octaves, seed changes at 12 Hz (every 5 frames at 60 fps), displacement = amount x 9 px.
         Use it for sketches and low-fidelity states; when quality rises, lower amount to 0 (the filter is then removed).
   HF.grain(sc, el, o)  o.opacity 0.09  o.hz 30  o.size 160  o.tiles 8  o.seed 7  o.blend 'overlay'  o.contrast 1
   HF.boil(sc, target, o) → { amount }  o.amount a number or f(t) (0..1)  o.hz 12  o.freq 0.022  o.octaves 2  o.scale 9  o.seed 0 */
(function () {
  "use strict";
  var HF = window.HF;
  HF.grain = function (sc, el, o) {
    o = o || {};
    var size = o.size || 160, n = o.tiles || 8, hz = o.hz || 30;
    var r = HF.rng(o.seed || 7);
    var contrast = o.contrast || 1;
    var urls = [];
    for (var i = 0; i < n; i++) {
      var cv = document.createElement("canvas");
      cv.width = size;
      cv.height = size;
      var cx = cv.getContext("2d");
      var img = cx.createImageData(size, size);
      for (var p = 0; p < size * size; p++) {
        // the sum of three uniform numbers approximates a normal distribution, varying around mid grey 128
        var g = 128 + (r() + r() + r() - 1.5) * 150 * contrast;
        g = Math.max(0, Math.min(255, g));
        img.data[p * 4] = img.data[p * 4 + 1] = img.data[p * 4 + 2] = g;
        img.data[p * 4 + 3] = 255;
      }
      cx.putImageData(img, 0, 0);
      urls.push("url(" + cv.toDataURL("image/png") + ")");
    }
    el.classList.add("hf-grain");
    el.style.opacity = String(o.opacity !== undefined ? o.opacity : 0.09);
    el.style.mixBlendMode = o.blend || "overlay";
    var lastK = -1;
    sc.add(function (t) {
      var k = Math.floor(t * hz + 1e-6);
      if (k === lastK) return;
      lastK = k;
      el.style.backgroundImage = urls[k % n];
      el.style.backgroundPosition = Math.floor(HF.hash(k) * size) + "px " + Math.floor(HF.hash(k + 0.37) * size) + "px";
    });
    return { tiles: urls.length };
  };
  var boilId = 0;
  HF.boil = function (sc, target, o) {
    o = o || {};
    var els = HF.$(target, o.root);
    var hz = o.hz || 12, sc0 = o.scale || 9;
    var amount = typeof o.amount === "function" ? o.amount : (function (a) { return function () { return a; }; })(o.amount !== undefined ? o.amount : 1);
    var id = "hf-boil-" + (++boilId);
    var host = o.svgParent || (els[0] && els[0].parentNode) || document.body;
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    var f = document.createElementNS(NS, "filter");
    f.setAttribute("id", id);
    f.setAttribute("x", "-4%");
    f.setAttribute("y", "-4%");
    f.setAttribute("width", "108%");
    f.setAttribute("height", "108%");
    var turb = document.createElementNS(NS, "feTurbulence");
    turb.setAttribute("type", "fractalNoise");
    turb.setAttribute("baseFrequency", String(o.freq || 0.022));
    turb.setAttribute("numOctaves", String(o.octaves || 2));
    turb.setAttribute("result", "noise");
    var disp = document.createElementNS(NS, "feDisplacementMap");
    disp.setAttribute("in", "SourceGraphic");
    disp.setAttribute("in2", "noise");
    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");
    f.appendChild(turb);
    f.appendChild(disp);
    svg.appendChild(f);
    host.appendChild(svg);
    sc.add(function (t) {
      var a = amount(t);
      if (a < 0.01) { els.forEach(function (e) { e.style.filter = "none"; }); return; }
      turb.setAttribute("seed", String(((Math.floor(t * hz + 1e-6) + (o.seed || 0)) % 53) + 1));
      disp.setAttribute("scale", (a * sc0).toFixed(2));
      els.forEach(function (e) { e.style.filter = "url(#" + id + ")"; });
    });
    return { amount: amount, id: id };
  };
})();
