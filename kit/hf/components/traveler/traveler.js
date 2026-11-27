/* traveler · one continuous shot: a protagonist (ball, dot, card) passes through a series of "stations", each reacting when touched; the camera never cuts and follows it,
   and finally pulls back to show the whole route at once
   Source: motion-graphics skills/explainer-engaging/SKILL.md (MIT)
   - Between two contacts: rolling / sliding uses easing or a spring; hops and landings are parabolas (x linear in time, y = y0 + v*t + 1/2*g*t^2, with v solved so that it lands on the next station exactly on the beat),
     gravity is constant across the film
   - Impact: squashes to 1.25 x 0.8 for about 60 ms on contact, then springs back; in flight it stretches along its velocity, at most 1.15 x 0.9
   - Camera: target = a blend of the protagonist's position (with a 0.15 s velocity lead) and this station's fixed framing point, then passed through a critically damped spring (w ~ 6);
     this needs history, so it is precomputed at startup at 1/240 s (bake) and seeking only looks up the table. Weights: interaction inside a station 0.7 (the station stays in frame),
     hops and landings 0.15 (the protagonist leads), ending 0.85; during the first 0.8 s it eases from the first station's fixed framing into following
   - Pull-back reveal: the camera stops following and eases to a fixed framing that fits the whole route, with a little 3D tilt (rotateX 15-25 degrees), the protagonist scales up and gets a halo, held for about 1 s
   - A launch segment can be slowed down: first fix the physical flight time (flight) from the apex height you want, then spread it over the real duration with speed 1 - k*sin(pi*u)^0.6, slowest at the apex
     (with k = 0.9 the apex is 10x slower and the whole segment 4.6x slower on average; with k = 0.7, 2.3x on average)
   HF.traveler(sc, o) -> { pos(t), cam(t), toScreen(t, x, y), contacts }
     o.world  the world layer (transform-origin 0 0); o.view the outer layer (used for the tilt); o.hero the protagonist element (width and height = o.size)
     o.contacts [{ t, x, y, move: 'hold'|'slide'|'hop'|'launch', ease, flight, slowmo, squash, anchor: [x, y], zoom }]
                the move of the i-th contact says "how to get here from the previous point"; the 0th is the start
     o.g 4000 (px/s^2)  o.size 56  o.lead 0.15  o.w 6  o.start [fx, fy, zoom] (default: the anchor of the 0th point)
     o.vw o.vh frame width and height (default from the aspect ratio HF.frame(): landscape 1920 x 1080, portrait 1080 x 1920)  o.reveal { at, dur 0.9, fx, fy, zoom, tilt 15, heroScale 1.6, back }  o.dur scene duration */
(function () {
  "use strict";
  var HF = window.HF;
  HF.traveler = function (sc, o) {
    var C = o.contacts, n = C.length;
    var g = o.g !== undefined ? o.g : 4000;
    var d = o.size || 56;
    var fr = HF.frame();
    var vw = o.vw || fr.w, vh = o.vh || fr.h;
    var dur = o.dur || sc.dur;
    // Slow-motion segment: lookup table from real progress u to physical progress sigma
    var warps = {};
    C.forEach(function (c, i) {
      if (!c.slowmo) return;
      var N = 600, acc = [0], tot = 0;
      for (var j = 1; j <= N; j++) {
        var s = (j - 0.5) / N;
        tot += 1 / (1 - c.slowmo * Math.pow(Math.sin(Math.PI * s), 0.6));
        acc.push(tot);
      }
      warps[i] = function (u) {
        var target = HF.clamp(u) * tot, lo = 0, hi = N;
        while (hi - lo > 1) { var m = (lo + hi) >> 1; if (acc[m] < target) lo = m; else hi = m; }
        var f = (target - acc[lo]) / Math.max(1e-9, acc[hi] - acc[lo]);
        return (lo + f) / N;
      };
    });
    var segAt = function (t) { var i = 0; while (i < n - 1 && t >= C[i + 1].t) i++; return i; };
    var pos = function (t) {
      if (t <= C[0].t) return [C[0].x, C[0].y];
      if (t >= C[n - 1].t) return [C[n - 1].x, C[n - 1].y];
      var i = segAt(t), a = C[i], b = C[i + 1], T = b.t - a.t, u = (t - a.t) / T;
      var m = b.move || "slide";
      if (m === "hold") return [a.x, a.y];
      if (m === "slide") { var e = (b.ease || HF.ease.inOut)(u); return [HF.lerp(a.x, b.x, e), HF.lerp(a.y, b.y, e)]; }
      // The physical flight time Tp (b.flight, by default equal to the real duration) sets the height of the parabola; slow motion only changes how real time travels through it
      var Tp = b.flight || T;
      if (warps[i + 1]) u = warps[i + 1](u);
      var tau = u * Tp, vy = (b.y - a.y - 0.5 * g * Tp * Tp) / Tp;
      return [HF.lerp(a.x, b.x, u), a.y + vy * tau + 0.5 * g * tau * tau];
    };
    var vel = function (t) { var h = 1 / 240, p = pos(t - h), q = pos(t + h); return [(q[0] - p[0]) / (2 * h), (q[1] - p[1]) / (2 * h)]; };
    var anchorOf = function (c) { return c.anchor || [c.x, c.y]; };
    // camera precomputation
    var W = o.w || 6, lead = o.lead !== undefined ? o.lead : 0.15, DT = 1 / 240;
    var st = o.start || anchorOf(C[0]).concat([C[0].zoom || 1]);
    var N = Math.ceil(dur / DT) + 2, FX = new Float32Array(N), FY = new Float32Array(N), FZ = new Float32Array(N);
    var x = st[0], y = st[1], z = st[2], vx = 0, vy = 0, vz = 0;
    for (var k = 0; k < N; k++) {
      var t = k * DT, i = segAt(t), p = pos(t), v = vel(t), an, wt, zm;
      if (t >= C[n - 1].t) { an = anchorOf(C[n - 1]); wt = 0.85; zm = C[n - 1].zoom || 1; }
      else {
        var nb = C[i + 1], mv = nb.move || "slide";
        if (mv === "slide" || mv === "hold") { an = anchorOf(nb); wt = 0.7; zm = nb.zoom || C[i].zoom || 1; }
        else { an = anchorOf(nb); wt = 0.15; zm = Math.min(C[i].zoom || 1, nb.zoom || 1) * 0.9; }
      }
      var tx = HF.lerp(p[0] + lead * v[0], an[0], wt), ty = HF.lerp(p[1] + lead * v[1], an[1], wt);
      var bl = HF.clamp(t / 0.8);
      tx = HF.lerp(st[0], tx, bl); ty = HF.lerp(st[1], ty, bl); zm = HF.lerp(st[2], zm, bl);
      vx += (W * W * (tx - x) - 2 * W * vx) * DT; x += vx * DT;
      vy += (W * W * (ty - y) - 2 * W * vy) * DT; y += vy * DT;
      vz += (W * W * (zm - z) - 2 * W * vz) * DT; z += vz * DT;
      FX[k] = x; FY[k] = y; FZ[k] = z;
    }
    var R = o.reveal;
    var rk = R ? function (t) {
      var a = HF.ease.inOut(HF.seg(t, R.at, R.at + (R.dur || 0.9)));
      if (R.back != null) a *= 1 - HF.ease.inOut(HF.seg(t, R.back, R.back + (R.dur || 0.9)));
      return a;
    } : function () { return 0; };
    var cam = function (t) {
      var f = HF.clamp(t / DT, 0, N - 1.001), j = Math.floor(f), u = f - j;
      var c = [HF.lerp(FX[j], FX[j + 1], u), HF.lerp(FY[j], FY[j + 1], u), HF.lerp(FZ[j], FZ[j + 1], u)];
      var r = rk(t);
      if (r > 0) c = [HF.lerp(c[0], R.fx, r), HF.lerp(c[1], R.fy, r), HF.lerp(c[2], R.zoom, r)];
      return { fx: c[0], fy: c[1], s: c[2], tilt: R ? (R.tilt !== undefined ? R.tilt : 15) * r : 0, r: r };
    };
    var toScreen = function (t, wx, wy) { var c = cam(t); return [vw / 2 + c.s * (wx - c.fx), vh / 2 + c.s * (wy - c.fy)]; };
    // Impact squash: 1.25 x 0.8 at the moment of contact, held 60 ms, then springs back (slight rebound)
    var impacts = C.filter(function (c, i) { return i > 0 && c.squash !== false && c.move && c.move !== "slide" && c.move !== "hold"; }).map(function (c) { return c.t; });
    var squash = function (t) {
      var a = 0;
      impacts.forEach(function (c) {
        if (t < c) return;
        a += t < c + 0.06 ? 1 : 1 - HF.S(t - c - 0.06, 24, 0.5);
      });
      return a;
    };
    o.hero.classList.add("hf-hero");
    o.hero.style.width = o.hero.style.height = d + "px";
    var halo = o.haloColor || HF.col("accent", "#FC5835");
    sc.add(function (t) {
      var c = cam(t);
      o.world.style.transform = "translate(" + (vw / 2 - c.s * c.fx).toFixed(2) + "px," + (vh / 2 - c.s * c.fy).toFixed(2) + "px) scale(" + c.s.toFixed(5) + ")";
      if (o.view) o.view.style.transform = c.tilt > 0.01 ? "perspective(1800px) rotateX(" + c.tilt.toFixed(3) + "deg)" : "none";
      var p = pos(t), v = vel(t), i = segAt(t);
      var flying = t > C[0].t && t < C[n - 1].t && ["hop", "launch"].indexOf(C[i + 1] ? C[i + 1].move : "") >= 0;
      var sp = Math.hypot(v[0], v[1]), s = flying ? HF.clamp(sp / 2400) : 0;
      var ang = Math.atan2(v[1], v[0]) * 180 / Math.PI;
      var q = HF.clamp(squash(t), -0.6, 1);
      var hs = 1 + (((R && R.heroScale) || 1.6) - 1) * c.r;
      o.hero.style.transform = "translate(" + (p[0] - d / 2).toFixed(2) + "px," + (p[1] - d / 2 + d * 0.1 * Math.max(0, q)).toFixed(2) + "px) " +
        "rotate(" + ang.toFixed(2) + "deg) scale(" + (1 + 0.15 * s).toFixed(4) + "," + (1 - 0.1 * s).toFixed(4) + ") rotate(" + (-ang).toFixed(2) + "deg) " +
        "scale(" + (hs * (1 + 0.25 * q)).toFixed(4) + "," + (hs * (1 - 0.2 * q)).toFixed(4) + ")";
      o.hero.style.boxShadow = c.r > 0.01 ? "0 0 " + (36 * c.r).toFixed(1) + "px " + (10 * c.r).toFixed(1) + "px " + HF.rgba(halo, (0.45 * c.r).toFixed(3)) : "none";
    });
    return { pos: pos, vel: vel, cam: cam, toScreen: toScreen, contacts: C };
  };
})();
