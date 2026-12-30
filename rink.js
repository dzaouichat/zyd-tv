// Winter village on ice, drawn in fine detail with vector shapes. Scenes change every few seconds. Tap it for fireworks.
(function () {
  var c = document.getElementById("rink"); if (!c) return;
  var g = c.getContext("2d"), trail = document.createElement("canvas"), t = trail.getContext("2d");
  var S = 2, H = 50, W = 130, TOP = 17, BOT = 49, DUR = 12, OFF = 7, N = 6;
  var sparks = [], hop = 0, clock = 0, nextBoom = 6, balls = [];
  var forced = parseInt((location.search.match(/[?&]scene=(\d)/) || [])[1], 10);
  var scene = isNaN(forced) ? 0 : forced % N, time = 0, last = 0, actors, puck, visible = true;

  function R(x, y, w, h, col, ctx) { (ctx || g).fillStyle = col; (ctx || g).fillRect(x, y, w, h); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---- drawing helpers (one world unit is 2 CSS px, so fractions stay sharp) ----
  var INK = "rgba(7,14,26,.8)";
  function paint(col, line, lw) {
    if (col) { g.fillStyle = col; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = lw || 0.45; g.stroke(); }
  }
  function E(x, y, rx, ry, col, line, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); paint(col, line); }
  function L(pts, col, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke();
  }
  function P(d, col, line, lw) { g.lineCap = g.lineJoin = "round"; paint2(new Path2D(d), col, line, lw); }
  function paint2(p, col, line, lw) {
    if (col) { g.fillStyle = col; g.fill(p); }
    if (line) { g.strokeStyle = line; g.lineWidth = lw || 0.45; g.stroke(p); }
  }
  function box(x, y, w, h, r, col, line) {
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); paint(col, line);
  }
  function at(x, y, sx, sy, fn) { g.save(); g.translate(x, y); g.scale(sx, sy); fn(); g.restore(); }
  function shade(x0, y0, x1, y1, a, b) { var q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function shadow(x, y, w) { E(x, y + 0.6, w / 2 + 0.8, 1.5, "rgba(0,8,20,.22)"); E(x, y + 0.4, w / 2 - 0.6, 0.9, "rgba(0,8,20,.3)"); }
  function eye(x, y, r) { E(x, y, r, r * 1.15, "#141a24"); E(x + r * 0.3, y - r * 0.4, r * 0.35, r * 0.35, "#fff"); }
  function darker(hex, f) { var n = parseInt(hex.slice(1), 16); return "rgb(" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(v * f); }).join(",") + ")"; }

  // people (and what they hold or build) are drawn small, and smaller the farther back they stand
  var FAR = 0.6; // the family, up by the snow bank
  function ps(y) { return clamp(0.65 + (low(y) + OFF - 32) * 0.25 / 14, 0.65, 0.9); }
  function small(x, y, fn) { var k = ps(y); g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); fn(); g.restore(); }

  // x,y = feet centre
  function skater(x, y, dir, jersey, helmet, phase, stick) { small(x, y, function () { fullSkater(x, y, dir, jersey, helmet, phase, stick); }); }
  function fullSkater(x, y, dir, jersey, helmet, phase, stick) {
    var s = Math.sin(phase), dark = darker(jersey, 0.66);
    shadow(x, y, 10);
    at(x, y, dir, 1, function () {
      // legs, boots and blades
      [[-1, -s], [1, s]].forEach(function (leg, i) {
        var fx = leg[0] * 2.3 + leg[1] * 1.1, fy = -1.5 - Math.max(0, leg[1]) * 0.8;
        L([leg[0] * 1.1, -5, leg[0] * 2 + leg[1] * 0.3, -3.3, fx, fy], i ? "#263044" : "#161d2c", 1.9);
        box(fx - 1.2, fy - 0.8, 3, 1.5, 0.6, "#eef3fa", INK);
        L([fx - 1.4, fy + 1.3, fx + 2, fy + 1.3, fx + 2.5, fy + 0.6], "#b9d3ea", 0.45);
        L([fx - 0.6, fy + 0.6, fx - 0.6, fy + 1.3], "#b9d3ea", 0.35); L([fx + 1, fy + 0.6, fx + 1, fy + 1.3], "#b9d3ea", 0.35);
      });
      // back arm, torso, stripes, collar
      L([-2, -8.6, -3.6, -7 + s * 0.6, -3.4, -5.6 + s], dark, 1.7); E(-3.4, -5.4 + s, 0.9, 0.9, "#20283a");
      P("M-2.6 -9.4 Q0 -10.4 2.6 -9.4 L3.2 -4.8 Q0 -3.8 -3.2 -4.8 Z", shade(-3, -9, 3, -4, jersey, dark), INK);
      L([-2.9, -6.2, 0, -5.8, 2.9, -6.2], "#f4f7fb", 0.8); L([-3, -5.2, 0, -4.8, 3, -5.2], "rgba(244,247,251,.6)", 0.35);
      E(0.7, -7.8, 0.75, 0.75, "#f4f7fb"); L([0.7, -8.2, 0.7, -7.4], dark, 0.3);
      // head
      E(0.2, -12, 2.7, 2.7, "#f3c8a2", INK);
      eye(1, -12.1, 0.42); eye(2.35, -12.1, 0.36);
      E(0.7, -10.9, 0.65, 0.4, "rgba(232,90,90,.45)"); L([1.6, -10.5, 2.1, -10.2, 2.5, -10.5], "#8c3b30", 0.32);
      L([0.6, -12.95, 1.4, -13.05], "#5a3a2a", 0.3);
      // helmet (players) or bobble hat and scarf (everyone else)
      if (stick) {
        P("M-2.8 -11.9 C-3.2 -16.4 3.2 -16.4 2.9 -13 L1.2 -13.2 L-0.6 -13 L-1.2 -11.2 Z", helmet, INK);
        L([-1.6, -14.3, -0.2, -15.1, 1.4, -14.8], "rgba(255,255,255,.65)", 0.45);
        L([-0.9, -11.4, 0.4, -9.7, 1.9, -9.7], "rgba(20,26,36,.7)", 0.3);
      } else {
        P("M-2.8 -12.8 C-2.8 -16.6 2.9 -16.6 2.9 -12.9 Z", jersey, INK);
        box(-2.9, -13.6, 6, 1.2, 0.6, helmet, INK); E(-0.2, -16.1, 1.05, 1.05, helmet, INK);
        for (var k = -2; k <= 2; k++) L([k * 1.05 + 0.1, -13.4, k * 1.05 + 0.1, -12.6], "rgba(20,40,70,.25)", 0.3);
        L([-1.6, -9.6, 0.4, -9.2, 2.2, -9.6], "#ffd75e", 1.2);
        L([-1.6, -9.6, -4, -9.3 + s * 0.5, -5.8, -8.4 + s], "#ffd75e", 1); L([-5.8, -8.4 + s, -6.6, -7.9 + s], "#fff1b8", 0.8);
      }
      // front arm and glove
      if (stick) {
        L([1.8, -8.7, 2.9, -6.8, 3.6, -6], jersey, 1.8);
        L([2.7, -7, 8.6, -0.9], "#d3a468", 0.75); L([2.7, -7, 3.4, -6.3], "#20242c", 0.9);
        P("M8.2 -1.5 Q9 0.3 11.2 -0.4 L11.4 -1.3 Q9.8 -0.9 8.9 -2 Z", "#eadbb8", INK);
        L([9.4, -0.9, 9.6, -0.1], "#20242c", 0.35); L([10.2, -0.9, 10.4, -0.3], "#20242c", 0.35);
        E(3.7, -5.9, 1.1, 1, "#20283a", INK);
      } else {
        L([1.8, -8.7, 3.6, -7.4 - s * 0.8, 4.4, -6.6 - s * 1.4], jersey, 1.7); E(4.5, -6.5 - s * 1.4, 0.95, 0.95, "#f4f7fb", INK);
      }
    });
  }
  function penguin(x, y, dir, slide, phase) {
    var w = Math.sin(phase);
    shadow(x, y, slide ? 13 : 8);
    at(x, y, dir, 1, function () {
      if (slide) {
        E(-6.6, -1.4, 1.6, 0.7, "#ff9f2e", INK, 0.3);
        P("M-6 -2 C-5 -6.6 2 -7 4.6 -5.6 C6.6 -8 10 -6.6 9.4 -3.8 C8.8 -1.6 6 -0.4 1 -0.3 C-3 -0.2 -5.6 -0.8 -6 -2 Z", shade(0, -7, 0, -1, "#35435e", "#10151f"), INK);
        P("M-4.4 -1.4 C-1 -2.8 4 -2.8 7.6 -3.4 C8 -1.6 4 -0.7 0 -0.6 C-2 -0.6 -3.6 -0.8 -4.4 -1.4 Z", "#f2f6fb");
        E(7.4, -5, 1.2, 1.15, "#fff"); eye(7.7, -4.9, 0.55);
        P("M9 -4.8 L11.4 -3.9 L9.1 -3.1 Z", "#ffa435", INK);
        E(-0.6, -3.2, 3.1, 1, "#161d2c", "rgba(150,180,220,.45)", -0.35);
        L([-9, -2.2, -11.5, -2.2], "rgba(220,240,255,.55)", 0.35); L([-8, -0.6, -10, -0.6], "rgba(220,240,255,.4)", 0.35);
      } else {
        [[-1.7, w], [1.7, -w]].forEach(function (f) {
          var fy = -0.6 - Math.max(0, f[1]) * 0.9;
          P("M" + (f[0] - 1) + " " + (fy - 0.6) + " L" + (f[0] + 2) + " " + (fy + 0.3) + " L" + (f[0] + 0.9) + " " + (fy + 0.1) + " L" + (f[0] + 0.6) + " " + (fy + 0.8) + " L" + (f[0] - 0.9) + " " + (fy + 0.5) + " Z", "#ffa435", INK, 0.3);
        });
        g.rotate(w * 0.06);
        E(-3.5, -5.6, 1.1, 3, "#161d2c", INK, 0.35 + Math.max(0, w) * 0.35);
        P("M0 -12.6 C3.2 -12.6 3.3 -9.4 3.2 -8 C4.6 -5.6 4.4 -1 0 -1 C-4.4 -1 -4.6 -5.6 -3.2 -8 C-3.3 -9.4 -3.2 -12.6 0 -12.6 Z", shade(-3, -11, 3, -2, "#3a4a68", "#10151f"), INK);
        P("M0.5 -8.2 C3 -7.4 3.8 -2.4 0.7 -1.7 C-2.2 -1.6 -2.4 -7 0.5 -8.2 Z", shade(0, -8, 0, -2, "#ffffff", "#dbe6f2"));
        P("M-0.6 -8.6 Q0.8 -7.6 2.6 -8.4 Q1.4 -6.6 -0.6 -8.6 Z", "#ffd36b");
        E(0.3, -10.2, 1.05, 1.2, "#fff"); E(2.3, -10.2, 0.85, 1.05, "#fff"); eye(0.55, -10.1, 0.52); eye(2.4, -10.1, 0.45);
        P("M1.6 -9.3 Q3.4 -9.6 5 -8.5 Q3.2 -7.6 1.7 -8 Z", "#ffa435", INK, 0.3); L([2, -8.6, 4.4, -8.5], "#b96a12", 0.25);
        E(3.3, -5.4, 0.95, 2.8, "#161d2c", INK, -0.4 - Math.max(0, -w) * 0.35);
      }
    });
  }
  function fish(x, y, dir, up) {
    g.save();
    if (up) { g.translate(x + 1.5, y + 3.5); g.rotate(-Math.PI / 2); } else { g.translate(x + 2.5, y + 1.5); g.scale(dir, 1); }
    var flap = Math.sin(clock * 16) * 0.5;
    P("M-2.4 0 L-4.8 " + (-2.1 + flap) + " Q-3.8 0 -4.8 " + (2.1 + flap) + " Z", "#e8792a", INK, 0.3);
    P("M-0.8 -1.4 L0.2 -2.7 L1.2 -1.5 Z", "#e8792a", INK, 0.3);
    E(0.2, 0, 3.1, 1.8, shade(0, -1.8, 0, 1.8, "#ff9a35", "#ffe0a0"), INK);
    L([1.1, -1.2, 0.7, 0, 1.1, 1.2], "rgba(150,70,10,.55)", 0.3);
    [[-1.3, -0.4], [-0.3, -0.7], [-0.5, 0.5]].forEach(function (k) { L([k[0], k[1] - 0.4, k[0] - 0.4, k[1], k[0], k[1] + 0.4], "rgba(255,240,200,.8)", 0.22); });
    E(2.1, -0.5, 0.65, 0.65, "#fff"); eye(2.25, -0.5, 0.36);
    g.restore();
  }
  function net(x, y, dir) {
    shadow(x, y + 1, 12);
    at(x, y, dir, 1, function () {
      g.save(); g.beginPath(); g.moveTo(-5.5, 0); g.lineTo(-4, -13); g.lineTo(3, -15); g.lineTo(5, -14); g.lineTo(5, 0); g.closePath();
      g.fillStyle = "rgba(225,238,252,.08)"; g.fill(); g.clip();
      for (var i = -18; i < 20; i += 2) { L([i, -16, i + 10, 1], "rgba(230,242,252,.42)", 0.25); L([i + 10, -16, i, 1], "rgba(230,242,252,.42)", 0.25); }
      g.restore();
      L([-5.5, 0, -4, -13, 3, -15], "#8d9db4", 0.6); L([-5.5, 0, 5, 0], "#8d9db4", 0.6);
      L([2, 0, 2, -12], "#a8242e", 1); L([2, -12, 5, -14, 5, 0], "#e53945", 1.3); L([2, -12, 3, -15], "#e53945", 0.9);
      L([5.3, -13.5, 5.3, -1], "rgba(255,190,190,.8)", 0.3);
    });
  }
  function igloo(x, y) {
    var r = 18;
    shadow(x, y, 42);
    var dome = new Path2D(); dome.moveTo(x - r, y); dome.bezierCurveTo(x - r, y - 21, x + r, y - 21, x + r, y); dome.closePath();
    g.save(); paint2(dome, shade(x - r, y - 16, x + r, y, "#ffffff", "#a9c6e0")); g.clip(dome);
    var rows = [0, 4, 7.8, 11.2, 14, 16.4];
    for (var i = 0; i < rows.length; i++) {
      var yy = y - rows[i];
      g.beginPath(); g.moveTo(x - r, yy - 1.2); g.quadraticCurveTo(x, yy + 1.2, x + r, yy - 1.2); g.strokeStyle = "rgba(90,130,170,.75)"; g.lineWidth = 0.4; g.stroke();
      if (i < rows.length - 1) for (var k = -r + (i % 2) * 3 + 2; k < r; k += 6) {
        var bend = k * (0.1 + i * 0.03);
        L([x + k, yy - 0.2, x + k - bend * 0.5, y - rows[i + 1]], "rgba(90,130,170,.65)", 0.35);
        L([x + k + 0.7, yy - 1, x + k + 2.6, yy - 0.8], "rgba(255,255,255,.95)", 0.35);
      }
    }
    g.restore(); paint2(dome, null, INK, 0.5);
    P("M" + (x - 7.5) + " " + y + " L" + (x - 7.5) + " " + (y - 4.5) + " C" + (x - 7.5) + " " + (y - 12) + " " + (x + 7.5) + " " + (y - 12) + " " + (x + 7.5) + " " + (y - 4.5) + " L" + (x + 7.5) + " " + y + " Z", shade(x, y - 10, x, y, "#f4faff", "#bcd3e8"), INK);
    [-155, -125, -90, -55, -25].forEach(function (d) { var a = d * Math.PI / 180; L([x + Math.cos(a) * 4.6, y - 4.2 + Math.sin(a) * 4.6, x + Math.cos(a) * 6.8, y - 4.4 + Math.sin(a) * 6], "rgba(90,130,170,.75)", 0.35); });
    P("M" + (x - 4.3) + " " + y + " L" + (x - 4.3) + " " + (y - 3.5) + " C" + (x - 4.3) + " " + (y - 9) + " " + (x + 4.3) + " " + (y - 9) + " " + (x + 4.3) + " " + (y - 3.5) + " L" + (x + 4.3) + " " + y + " Z", "#0c1c30", INK);
    var glow = g.createRadialGradient(x, y - 1.5, 0.5, x, y - 1.5, 5.5); glow.addColorStop(0, "rgba(255,196,92," + (0.85 + 0.1 * Math.sin(clock * 7)) + ")"); glow.addColorStop(1, "rgba(255,150,60,0)");
    E(x, y - 2, 3.9, 3.6, glow);
    [-3, -1.2, 1.6, 3.1].forEach(function (k, i) { P("M" + (x + k - 0.45) + " " + (y - 6.6 + Math.abs(k) * 0.35) + " l0.9 0 l-0.45 " + (1.4 + (i % 2)) + " Z", "#d8f0ff"); });
  }

  function low(y) { return y <= 25 ? y : 25 + (y - 25) * 0.6; }
  function mk(n, fn) { var a = []; for (var i = 0; i < n; i++) a.push(fn(i)); return a; }
  function setup() {
    t.clearRect(0, 0, W, H); time = 0; balls = [];
    if (scene === 0) { // hockey
      puck = {x: W / 2, y: 33, vx: rnd(-30, 30) || 20, vy: rnd(-15, 15)};
      actors = mk(W > 220 ? 8 : 4, function (i) { return {x: rnd(25, W - 25), y: rnd(TOP + 8, BOT), team: i % 2, dir: 1, p: rnd(0, 6), sp: rnd(16, 26)}; });
    } else if (scene === 1) { // free skating
      actors = mk(clamp(Math.round(W / 45), 3, 8), function (i) { return {x: rnd(10, W - 10), y: TOP + 9 + (i * 11) % 24, v: (i % 2 ? -1 : 1) * rnd(12, 24), p: rnd(0, 6), col: ["#e53945", "#2f7fe0", "#8a54d6", "#1fa97a", "#f0a020"][i % 5]}; });
    } else if (scene === 4) { // snowball fight
      actors = mk(W > 220 ? 8 : 4, function (i) { var left = i % 2 === 0; return {x: left ? rnd(12, W * 0.3) : rnd(W * 0.7, W - 12), y: TOP + 10 + (i * 9) % 22, dir: left ? 1 : -1, wait: rnd(0.2, 1.6), hit: 0, col: left ? "#e53945" : "#1fa97a", p: 0}; });
    } else if (scene === 3) { // penguins
      actors = mk(clamp(Math.round(W / 40), 3, 9), function (i) { return {x: rnd(10, W - 10), y: TOP + 8 + (i * 9) % 25, v: (i % 2 ? -1 : 1) * rnd(5, 9), p: rnd(0, 6), slide: 0, next: rnd(1, 4)}; });
    }
  }

  function mark(x, y) { y = low(y); R(x - 2.4, y + 0.2, 1.3, 0.35, "rgba(200,228,250,.6)", t); R(x + 1.6, y + 1, 1.3, 0.35, "rgba(200,228,250,.45)", t); }

  function hockey(dt) {
    var l = 12, r = W - 12;
    puck.x += puck.vx * dt; puck.y += puck.vy * dt;
    puck.vx *= 1 - 0.35 * dt; puck.vy *= 1 - 0.35 * dt;
    if (puck.y < TOP + 6 || puck.y > BOT - 1) { puck.vy *= -1; puck.y = clamp(puck.y, TOP + 6, BOT - 1); }
    if (puck.x < l + 6 || puck.x > r - 6) { puck.vx *= -1; puck.x = clamp(puck.x, l + 6, r - 6); }
    var list = [];
    actors.forEach(function (a, i) {
      var chase = i < 2, tx = chase ? puck.x : clamp(puck.x + (i - 4) * W / 12, 24, W - 24), ty = chase ? puck.y : TOP + 10 + (i * 13) % 24;
      var side = a.team ? 1 : -1, dx = tx + side * 7 - a.x, dy = ty - a.y, d = Math.hypot(dx, dy) || 1;
      if (d > 1.5) { a.x += dx / d * a.sp * dt; a.y += dy / d * a.sp * dt; a.p += dt * 9; mark(a.x, a.y); }
      a.dir = puck.x >= a.x ? 1 : -1;
      if (Math.hypot(puck.x - a.x - a.dir * 8 * ps(a.y), puck.y - a.y) < 4) { puck.vx = (a.team ? -1 : 1) * rnd(30, 70); puck.vy = rnd(-28, 28); }
      list.push({y: a.y, draw: function () { skater(a.x, a.y, a.dir, a.team ? "#2f7fe0" : "#e53945", a.team ? "#dfe8f2" : "#7d1d24", a.p, true); }});
    });
    [[l, 1], [r, -1]].forEach(function (n, i) {
      var gy = clamp(puck.y, 28, 40);
      list.push({y: 34, draw: function () { small(n[0], 40, function () { net(n[0], 40, n[1]); }); }});
      list.push({y: gy + 1, draw: function () { skater(n[0] + n[1] * 8 * ps(gy), gy, n[1], i ? "#2f7fe0" : "#e53945", "#f4f7fb", 0, true); }});
    });
    list.push({y: puck.y + 0.5, draw: function () { E(puck.x, puck.y + 0.4, 1.8, 1, "#05070a"); E(puck.x, puck.y - 0.2, 1.8, 0.85, "#28323f", "#8796a8"); E(puck.x - 0.4, puck.y - 0.4, 0.7, 0.25, "#aab8c8"); }});
    return list;
  }

  function skating(dt) {
    return actors.map(function (a, i) {
      a.p += dt * 4;
      var cyc = (time + i * 2.3) % 7, fall = i === 1 && cyc > 4 && cyc < 5.8, spin = i === 0 && cyc > 3 && cyc < 4.6;
      if (!fall && !spin) a.x += a.v * dt;
      if (a.x < 8 || a.x > W - 8) { a.v *= -1; a.x = clamp(a.x, 8, W - 8); }
      var y = a.y + Math.sin(a.p * 0.6) * 3, dir = a.v > 0 ? 1 : -1;
      if (spin) { dir = Math.floor(time * 12) % 2 ? 1 : -1; R(a.x + Math.cos(time * 14) * 7, low(y) + Math.sin(time * 14) * 2, 0.7, 0.7, "#dff0ff", t); }
      else if (!fall) mark(a.x, y);
      return {y: y, draw: function () {
        if (fall) small(a.x, y, function () { // sitting on the ice, seeing stars
          shadow(a.x, y, 15);
          at(a.x, y, dir, 1, function () {
            L([0, -2.2, 3.8, -3.6, 6.6, -1.6], "#263044", 2); L([0, -1.4, 3, -1.2, 5.6, -0.6], "#161d2c", 2);
            box(5.8, -2.8, 2, 2.6, 0.7, "#eef3fa", INK); L([8.4, -3.4, 8.4, 0], "#b9d3ea", 0.5);
            P("M-3.6 -7.6 Q-1 -9 1.6 -7.8 L1.8 -1.6 Q-1 -0.6 -3.8 -1.6 Z", a.col, INK);
            L([-3.6, -3.8, 1.8, -3.8], "#f4f7fb", 0.8); L([-3, -6.6, -5, -3.6, -5.6, -0.9], a.col, 1.6); E(-5.7, -0.7, 1, 0.8, "#f4f7fb", INK);
            E(-0.8, -10.4, 2.7, 2.7, "#f3c8a2", INK);
            L([-0.4, -11.2, 0.4, -10.4], "#141a24", 0.35); L([0.4, -11.2, -0.4, -10.4], "#141a24", 0.35);
            L([1, -11.2, 1.8, -10.4], "#141a24", 0.35); L([1.8, -11.2, 1, -10.4], "#141a24", 0.35); E(0.7, -9, 0.6, 0.75, "#8c3b30");
            P("M-3.8 -11.2 C-3.8 -15 1.9 -15 1.9 -11.6 Z", a.col, INK); box(-3.9, -12, 6, 1.1, 0.5, "#f4f7fb", INK); E(-1.4, -14.6, 1, 1, "#f4f7fb", INK);
          });
          for (var k = 0; k < 3; k++) {
            var sx = a.x + Math.cos(time * 6 + k * 2.1) * 6, sy = y - 16 + Math.sin(time * 6 + k * 2.1) * 2;
            P("M" + sx + " " + (sy - 1.4) + " l0.4 1 l1 0.4 l-1 0.4 l-0.4 1 l-0.4 -1 l-1 -0.4 l1 -0.4 Z", "#ffe56b");
          }
        }); else skater(a.x, y, dir, a.col, "#f4f7fb", a.p, false);
      }};
    });
  }

  function fishing() {
    var cx = Math.round(W / 2), hx = cx + 13, y = 40, cyc = time % 5, list = [];
    // on narrow screens the igloo moves right so it does not hide the family
    list.push({y: 27, draw: function () { igloo(cx - 58 > Math.max(30, W * 0.16) + 40 ? cx - 40 : W - 24, 30); }});
    list.push({y: y - 1, draw: function () {
      E(hx, y + 0.4, 9.4, 3.1, "#d6ecfa", INK); E(hx, y + 0.3, 7.4, 2.1, shade(hx, y - 2, hx, y + 3, "#02080f", "#14456b"));
      var rip = (time * 0.8) % 1; g.globalAlpha = 1 - rip; E(hx, y + 0.5, 1.5 + rip * 4.5, 0.4 + rip * 1.2, null, "#9fd2f5"); g.globalAlpha = 1;
      [-8.4, -5, 6.2, 8.2].forEach(function (k, i) { E(hx + k, y + (i % 2 ? 2.4 : -1.6), 1.2, 0.8, "#f4faff", "rgba(90,130,170,.6)"); });
    }});
    list.push({y: y, draw: function () { small(hx, y + 0.4, function () {
      var x = cx - 3, pull = cyc > 3 && cyc < 4.3, tip = pull ? y - 24 : y - 17;
      shadow(x, y + 1, 15);
      box(x - 7, y - 3.4, 9.5, 4.4, 0.6, "#8a5c36", INK); L([x - 7, y - 1.2, x + 2.5, y - 1.2], "#5a3a20", 0.35);
      L([x - 6.4, y - 3, x + 2, y + 0.6], "#5a3a20", 0.4);
      L([x, y - 4, x + 4.8, y - 4.4, x + 6.6, y - 1.6], "#3b2a20", 2.6); box(x + 5.2, y - 2.4, 4.4, 2.8, 1.2, "#c9a878", INK);
      L([x + 5.6, y - 1.6, x + 9, y - 1.6], "#f1e6d2", 0.8);
      P("M" + (x - 5.4) + " " + (y - 3) + " Q" + (x - 6.2) + " " + (y - 11) + " " + (x - 1) + " " + (y - 11.6) + " Q" + (x + 4.4) + " " + (y - 11) + " " + (x + 4) + " " + (y - 3) + " Z", shade(x - 5, y - 11, x + 4, y - 3, "#cf5638", "#7e2c1c"), INK);
      L([x - 5.2, y - 4.6, x + 3.9, y - 4.6], "#f1e6d2", 1); L([x, y - 10, x + 0.2, y - 5], "#f1e6d2", 0.35);
      E(x - 0.3, y - 14.6, 5, 5, "#f1e6d2", INK);
      for (var f = 0; f < 14; f++) { var a = f * 0.449; E(x - 0.3 + Math.cos(a) * 4.8, y - 14.6 + Math.sin(a) * 4.8, 0.7, 0.7, "#fffaf0"); }
      E(x + 0.8, y - 14.2, 3.3, 3.3, "#eab58a", "#a8744e");
      eye(x + 1.4, y - 14.9, 0.45); eye(x + 3, y - 14.9, 0.38); E(x + 2.8, y - 13.6, 0.8, 0.6, "#dd9a72");
      E(x + 0.8, y - 13.1, 0.8, 0.45, "rgba(232,90,90,.45)"); L([x + 1.3, y - 12.4, x + 2.2, y - 12, x + 3, y - 12.4], "#8c3b30", 0.35);
      L([x + 0.5, y - 9.6, x + 3.8, y - 7.4, x + 6, y - 8.6], "#b5472f", 2); E(x + 6.4, y - 8.8, 1.3, 1.2, "#2f7fe0", INK);
      L([x + 5.2, y - 8, x + 11, y - 9 + (tip - (y - 9)) * 0.45, x + 15.2, tip], "#d3a468", 0.55); E(x + 7.4, y - 8.6, 0.9, 0.9, "#aab8c8", INK);
      var end = pull ? y - 8 - (cyc - 3) * 6 : y + 0.4;
      L([x + 15.2, tip, hx, end], "rgba(235,245,255,.8)", 0.25);
      if (pull) fish(hx - 1.5, end, 1, true);
      else if (cyc <= 3) {
        var bx = hx + (cyc > 2.2 ? Math.sin(time * 30) * 0.8 : 0), by = y - 0.2 + Math.sin(time * 3) * 0.25;
        E(bx, by, 1.3, 1.5, "#f4f7fb", INK); P("M" + (bx - 1.3) + " " + by + " C" + (bx - 1.3) + " " + (by - 2) + " " + (bx + 1.3) + " " + (by - 2) + " " + (bx + 1.3) + " " + by + " Z", "#e53945");
      }
      if (cyc > 2.2 && cyc < 3) { L([x, y - 26.4, x, y - 23.4], "#ffe56b", 1.3); E(x, y - 21.6, 0.7, 0.7, "#ffe56b"); }
    }); }});
    var caught = Math.min(3, Math.floor(time / 5) + (cyc > 4.3 ? 1 : 0));
    for (var i = 0; i < caught; i++) (function (i) { list.push({y: 46, draw: function () { fish(cx - 26 + i * 9, 45 - (i === caught - 1 && Math.sin(time * 14) > 0.6 ? 2 : 0), i % 2 ? -1 : 1); }}); })(i);
    var px = Math.min(cx + 32, W + 8 - time * 9);
    list.push({y: 43, draw: function () { penguin(px, 43, -1, false, px > cx + 32 ? time * 9 : time * 2); }});
    return list;
  }

  function penguins(dt) {
    return actors.map(function (a) {
      a.next -= dt;
      if (a.next < 0) { a.slide = !a.slide; a.next = a.slide ? rnd(1.2, 2.4) : rnd(2, 4); }
      a.x += a.v * (a.slide ? 4 : 1) * dt; a.p += dt * 8;
      if (a.x < 9 || a.x > W - 9) { a.v *= -1; a.x = clamp(a.x, 9, W - 9); }
      if (a.slide) mark(a.x, a.y);
      return {y: a.y, draw: function () { penguin(a.x, a.y, a.v > 0 ? 1 : -1, a.slide, a.p); }};
    });
  }

  function bear(x, y, dir, k, phase) {
    var w = Math.sin(phase), fur = "#f4f7fb", far = "#c3d2e4";
    shadow(x, y, 23 * k);
    at(x, y, dir * k, k, function () {
      function leg(lx, sw, col) {
        var fx = lx + sw * 1.4, fy = -Math.max(0, sw) * 1.2;
        L([lx, -8, fx, fy - 2], INK, 4); L([lx, -8, fx, fy - 2], col, 3.3);
        box(fx - 1.8, fy - 2.4, 4.6, 2.6, 1.2, col, INK); L([fx + 1.2, fy - 0.9, fx + 1.2, fy], "#8a9bb2", 0.3); L([fx + 2.1, fy - 0.9, fx + 2.1, fy], "#8a9bb2", 0.3);
      }
      leg(-7.4, -w, far); leg(4.2, w, far);
      E(-11.6, -11, 1.6, 1.4, fur, INK);
      P("M-11 -9.6 C-12 -16 -5 -17.4 -1 -15 C2 -16.8 8 -16 9 -11.6 C9.8 -7.6 5 -4.4 -1 -4.6 C-7 -4.4 -10.6 -6 -11 -9.6 Z", shade(0, -16, 0, -4, "#ffffff", "#ccdaea"), INK);
      L([-9, -12.8, -7, -13.6], "#b4c6dc", 0.35); L([-5, -7, -3, -6.6], "#b4c6dc", 0.35); L([-1, -12.6, 1, -13.2], "#b4c6dc", 0.35);
      leg(-5.6, w, fur); leg(6.4, -w, fur);
      E(7.6, -16.8, 1.7, 1.7, fur, INK); E(7.6, -16.7, 0.8, 0.8, "#e7b7bd"); 
      E(10.4, -13.4, 4.4, 4, fur, INK); E(12.6, -16.8, 1.6, 1.6, fur, INK); E(12.6, -16.7, 0.75, 0.75, "#e7b7bd");
      E(14, -11.9, 2.9, 2.1, "#fbfdff", INK); E(16.4, -12.6, 1.15, 0.95, "#1d2430"); E(16.1, -13, 0.35, 0.22, "#8d9db4");
      L([16.1, -11.7, 15.4, -10.8, 14, -10.7], "#3a4658", 0.35); eye(11.8, -14.2, 0.6); L([10.9, -15.4, 12.4, -15.6], "#8a9bb2", 0.35);
      E(11.2, -12, 1, 0.6, "rgba(232,110,120,.3)");
      L([6.4, -13.4, 8, -10, 11, -9.2], "#e53945", 2.2); L([8, -10.2, 6.6, -6 + w * 0.4], "#e53945", 1.9);
      L([6.4, -5.8 + w * 0.4, 6.1, -4.7 + w * 0.4], "#ff8a90", 0.4); L([7.1, -5.8 + w * 0.4, 7, -4.7 + w * 0.4], "#ff8a90", 0.4);
      L([7, -12, 8.4, -11.4], "#ff8a90", 0.4);
    });
  }
  function bears() {
    var x = -20 + time * (W + 40) / DUR;
    var list = [
      {y: 40, draw: function () { bear(x, 40, 1, 1, time * 5); }},
      {y: 44, draw: function () { bear(x - 24, 44, 1, 0.55, time * 10); }},
      {y: 33, draw: function () { penguin(W - 16 - Math.abs(Math.sin(time)) * 8, 33, -1, false, time * 8); }}
    ];
    if (W > 220) list.push({y: 47, draw: function () { bear(W - (x + 20) * 0.8, 47, -1, 0.9, time * 4); }});
    return list;
  }
  function snowfight(dt) {
    var list = actors.map(function (a, i) {
      a.wait -= dt; a.hit = Math.max(0, a.hit - dt); a.p += dt * 5;
      if (a.wait < 0 && !a.hit) {
        var foes = actors.filter(function (b) { return b.dir !== a.dir; }), f = foes[Math.floor(rnd(0, foes.length))];
        balls.push({x0: a.x, y0: a.y - 12 * ps(a.y), x1: f.x, y1: f.y - 9 * ps(f.y), k: 0, to: f});
        a.wait = rnd(0.9, 2.2);
      }
      return {y: a.y, draw: function () {
        skater(a.x, a.y - (a.wait > 1.9 ? 2 : 0), a.dir, a.col, "#f4f7fb", a.hit ? 0 : a.p, false);
        if (a.hit) small(a.x, a.y, function () {
          [[-1.5, -12, 2], [1.6, -10.4, 1.7], [-3.4, -9, 1.1], [0.2, -13.8, 0.9], [3.6, -13, 0.7], [-5, -12.6, 0.6]].forEach(function (p) { E(a.x + p[0], a.y + p[1], p[2], p[2] * 0.85, "#ffffff", "rgba(130,170,205,.5)"); });
        });
      }};
    });
    balls = balls.filter(function (b) {
      b.k += dt * 1.3;
      if (b.k >= 1) { b.to.hit = 0.5; burst(b.x1, low(b.to.y) - 9 * ps(b.to.y) + OFF, "#ffffff", 8, 16); return false; }
      var x = b.x0 + (b.x1 - b.x0) * b.k, y = b.y0 + (b.y1 - b.y0) * b.k - Math.sin(b.k * Math.PI) * 12;
      list.push({y: 99, ground: b.y0 + 12 * ps(b.y0) + (b.to.y - b.y0 - 12 * ps(b.y0)) * b.k, draw: function () {
        var bx = x - (b.x1 - b.x0) * 0.04; E(bx, y + 0.3, 1, 1, "rgba(255,255,255,.45)"); E(bx - (b.x1 - b.x0) * 0.035, y + 0.8, 0.6, 0.6, "rgba(255,255,255,.25)");
        E(x, y, 1.8, 1.8, "#ffffff", "rgba(90,130,170,.8)"); E(x + 0.4, y + 0.5, 0.9, 0.8, "#d6e6f5");
      }});
      return true;
    });
    return list;
  }

  // ---- sky, scenery and effects ----
  function burst(x, y, col, n, sp) {
    for (var i = 0; i < n; i++) { var a = i / n * 6.283, v = sp * rnd(0.6, 1.1); sparks.push({x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.6, 1.1), col: col}); }
  }
  function firework(x, y) { burst(x, y, ["#ff4d5a", "#ffd75e", "#5ee0ff", "#8dff8a", "#ff8ae2"][Math.floor(rnd(0, 5))], 18, 20); }
  function effects(dt) {
    sparks = sparks.filter(function (p) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt;
      if (p.life <= 0) return false;
      g.globalAlpha = Math.min(1, p.life * 2); L([p.x - p.vx * 0.05, p.y - p.vy * 0.05, p.x, p.y], p.col, 0.45); E(p.x, p.y, 0.55, 0.55, p.col); g.globalAlpha = 1;
      return true;
    });
  }
  // ---- a family builds a snowman; when it is done their son is delighted and hugs them ----
  var CYCLE = 24;
  function seg(v, a, b) { return clamp((v - a) / (b - a), 0, 1); }
  function ease(k) { return k * k * (3 - 2 * k); }
  function mix(a, b, k) { return a + (b - a) * ease(k); }
  function snowball(cx, cy, r) {
    var q = g.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.2, cx, cy, r);
    q.addColorStop(0, "#ffffff"); q.addColorStop(1, "#bfd4ea"); E(cx, cy, r, r * 0.95, q, INK);
  }
  function heart(x, y, r) {
    P("M" + x + " " + (y + r) + " C" + (x - r * 2) + " " + (y - r * 0.2) + " " + (x - r * 0.7) + " " + (y - r * 1.5) + " " + x + " " + (y - r * 0.4) +
      " C" + (x + r * 0.7) + " " + (y - r * 1.5) + " " + (x + r * 2) + " " + (y - r * 0.2) + " " + x + " " + (y + r) + " Z", "#ff5a72", "rgba(120,10,30,.75)", 0.35);
  }
  // parts: how far each piece of the snowman has come
  function snowman(x, y, n) {
    var w = n.done ? Math.sin(clock * 3) : 0;
    shadow(n.bx, y, 4 + n.br * 2);
    snowball(n.bx, y - n.br * 0.75, n.br);
    if (n.arms) {
      L([x - 3.4, y - 9, x - 7.4, y - 10.2], "#8a5a34", 0.65); L([x - 6, y - 9.8, x - 6.8, y - 11.8], "#8a5a34", 0.45);
      L([x + 3.4, y - 9, x + 6.8, y - 10.6 - w, x + 7.8, y - 13 - w * 1.6], "#8a5a34", 0.65); L([x + 7.2, y - 11.6 - w, x + 9.2, y - 12.2 - w], "#8a5a34", 0.45);
    }
    if (n.mid) snowball(n.mid[0], n.mid[1], 3.9);
    if (n.buttons) { E(x + 0.2, y - 10.4, 0.45, 0.45, "#20242c"); E(x + 0.3, y - 8.6, 0.45, 0.45, "#20242c"); E(x + 0.3, y - 5.6, 0.5, 0.5, "#20242c"); }
    if (n.head) snowball(n.head[0], n.head[1], 3.1);
    if (n.face) {
      eye(x - 0.7, y - 16.8, 0.45); eye(x + 1.3, y - 16.8, 0.45);
      P("M" + (x + 0.3) + " " + (y - 16.2) + " L" + (x + 4.4) + " " + (y - 15.3) + " L" + (x + 0.3) + " " + (y - 15) + " Z", "#ff9f2e", INK, 0.3);
      [-1.3, -0.4, 0.6, 1.5].forEach(function (k, i) { E(x + k, y - 14.4 + (i % 3 ? 0.4 : 0), 0.25, 0.25, "#20242c"); });
    }
    if (n.scarf) {
      L([x - 2.8, y - 13.2, x, y - 12.6, x + 2.8, y - 13.2], "#e53945", 1.7); L([x + 1.8, y - 12.8, x + 2.6, y - 9.4], "#e53945", 1.5);
      L([x - 1.4, y - 13.4, x - 1.2, y - 12.6], "#f4f7fb", 0.45); L([x + 1.9, y - 11.2, x + 2.9, y - 11.4], "#f4f7fb", 0.45);
    }
    if (n.hat) {
      var hx = n.hat[0], hy = n.hat[1];
      box(hx - 3.6, hy - 1.2, 7.2, 1.1, 0.5, "#1a202c", "#56637a"); box(hx - 2.3, hy - 5, 4.6, 4, 0.5, "#1a202c", "#56637a");
      R(hx - 2.3, hy - 2.3, 4.6, 0.9, "#e53945"); L([hx - 1.5, hy - 4.3, hx - 1.5, hy - 2.8], "rgba(255,255,255,.3)", 0.4);
    }
  }
  // x,y = feet. o: kind "dad" | "mum" | "kid", walk (step phase), kneel and bend 0..1,
  // near/far = hand positions relative to the feet, facing forward
  function person(x, y, dir, o) {
    var kid = o.kind === "kid", mum = o.kind === "mum", joy = o.joy;
    var coat = kid ? "#ffb01f" : mum ? "#c2386b" : "#2f6fbd", dark = darker(coat, 0.68), legc = kid ? "#3c4f7a" : "#2a3348";
    var H0 = kid ? 3.4 : 6.6, drop = (o.kneel || 0) * (kid ? 1.5 : 3.6), hip = -H0 + drop;
    var lean = (o.bend || 0) * 3.4, sh = hip - (kid ? 3.6 : 5.6) + (o.bend || 0) * 1.6, hr = kid ? 2.7 : 2.6, hy = sh - hr + 0.2, hx = lean * 1.2;
    var st = o.walk === undefined ? 0 : Math.sin(o.walk);
    shadow(x, y, kid ? 7 : 9);
    at(x, y, dir, 1, function () {
      var nx = o.near ? o.near[0] : 2.6, ny = o.near ? o.near[1] : hip + 0.4;
      var fx = o.far ? o.far[0] : -2.8, fy = o.far ? o.far[1] : hip + 0.4;
      function arm(x0, hx1, hy1, col) {
        var ex = (x0 + hx1) / 2, ey = (sh + 1.2 + hy1) / 2 + 0.9;
        L([x0, sh + 1.2, ex, ey, hx1, hy1], INK, kid ? 2 : 2.3); L([x0, sh + 1.2, ex, ey, hx1, hy1], col, kid ? 1.5 : 1.8);
        E(hx1, hy1, 0.85, 0.85, kid ? "#e53945" : "#20283a", INK);
      }
      arm(lean - 1.6, fx, fy, dark);
      if (mum) { // long hair behind the head
        P("M" + (hx - 1.8) + " " + (hy - 1.8) + " C" + (hx - 5) + " " + (hy - 0.5) + " " + (hx - 4.4) + " " + (hy + 3.6) + " " + (hx - 3.4) + " " + (hy + 5.2) + " L" + (hx - 0.8) + " " + (hy + 3.4) + " Z", "#6b3a22", INK, 0.35);
      }
      // legs and boots
      [[-1, -st], [1, st]].forEach(function (leg, i) {
        var col = i ? legc : darker(legc, 0.7);
        if (o.kneel > 0.5) {
          L([leg[0] * 0.8, hip, leg[0] * 0.8 + 2.4, -1.1, leg[0] * 0.8 - 1.6, -0.9], col, kid ? 1.5 : 2);
          box(leg[0] * 0.8 - 3.2, -1.7, 2.4, 1.5, 0.6, "#3b2a20", INK);
        } else {
          var px = leg[0] * (kid ? 1.1 : 1.4) + leg[1] * 1.6, py = -0.9 - Math.max(0, leg[1]) * 0.8;
          L([leg[0] * 0.7, hip, px, py], col, kid ? 1.6 : 2); box(px - 1, py - 0.7, kid ? 2.5 : 2.9, 1.5, 0.6, "#3b2a20", INK);
        }
      });
      // coat
      var bw = kid ? 2.3 : 2.6, hw = mum ? 3.8 : kid ? 2.8 : 2.9, hem = hip + (mum ? 1.8 : 0.8);
      P("M" + (lean - bw) + " " + (sh + 0.4) + " Q" + lean + " " + (sh - 0.6) + " " + (lean + bw) + " " + (sh + 0.4) + " L" + hw + " " + hem + " Q0 " + (hem + 1) + " " + (-hw) + " " + hem + " Z", shade(-3, sh, 3, hem, coat, dark), INK);
      L([lean * 0.9, sh + 0.6, 0.3, hem], "rgba(255,255,255,.35)", 0.35);
      // head
      E(hx, hy, hr, hr, "#f3c8a2", INK);
      if (o.smile) { // eyes closed with joy
        L([hx + 0.2, hy - 0.1, hx + 0.7, hy - 0.6, hx + 1.2, hy - 0.1], "#141a24", 0.35); L([hx + 1.6, hy - 0.1, hx + 2, hy - 0.55, hx + 2.4, hy - 0.1], "#141a24", 0.35);
      } else { eye(hx + 0.7, hy - 0.2, 0.4); eye(hx + 1.95, hy - 0.2, 0.35); }
      E(hx + 0.6, hy + 0.95, 0.65, 0.4, "rgba(232,90,90,.5)");
      if (joy) E(hx + 1.6, hy + 1.3, 0.75, 0.85, "#8c3b30"); else L([hx + 1, hy + 1.2, hx + 1.6, hy + 1.6, hx + 2.2, hy + 1.2], "#8c3b30", 0.34);
      if (o.kind === "dad") { // short beard
        P("M" + (hx - 0.9) + " " + (hy + 0.9) + " Q" + (hx + 0.4) + " " + (hy + 3.5) + " " + (hx + 2.4) + " " + (hy + 1.6) + " Q" + (hx + 1.2) + " " + (hy + 2.2) + " " + (hx - 0.9) + " " + (hy + 0.9) + " Z", "#4a2e1c", INK, 0.3);
      }
      // hat
      var cap = kid ? "#e53945" : mum ? "#8a54d6" : "#1f8a66";
      P("M" + (hx - 2.8) + " " + (hy - 0.7) + " C" + (hx - 2.8) + " " + (hy - 4.6) + " " + (hx + 2.9) + " " + (hy - 4.6) + " " + (hx + 2.8) + " " + (hy - 0.9) + " Z", cap, INK);
      box(hx - 2.9, hy - 1.7, 5.8, 1.1, 0.5, "#f4f7fb", INK);
      if (kid || mum) E(hx - 0.2, hy - 4, 1, 1, "#f4f7fb", INK);
      arm(lean + 1.6, nx, ny, coat);
    });
  }
  function family(X, y) {
    var c0 = clock % CYCLE, lift, k;
    var n = {bx: X, br: 5.4, mid: null, head: null, arms: c0 >= 11, buttons: c0 >= 10.6, face: c0 >= 10, scarf: c0 >= 12.2, hat: null, done: c0 >= 13};
    // parents: where they stand, facing, pose
    var dad = {x: X - 11, d: 1, o: {kind: "dad"}}, mum = {x: X + 11, d: -1, o: {kind: "mum"}}, kid = {x: X + 27, d: -1, o: {kind: "kid"}}, ball = null;

    // 0-4s: dad rolls the big snowball into place
    if (c0 < 4) {
      k = seg(c0, 0, 3.6); n.br = mix(2, 5.4, k); n.bx = mix(X - 14, X, k);
      dad.x = n.bx - n.br - 4; dad.o.bend = 1; if (k < 1) dad.o.walk = c0 * 7;
      dad.o.near = [n.bx - n.br * 0.75 - dad.x, -5.2]; dad.o.far = [n.bx - n.br * 0.75 - dad.x, -3.6];
    }
    // 4-7s: dad lifts the middle; 7-10s: mum lifts the head
    function carry(who, t0, fromDy, to) {
      var up = seg(c0, t0, t0 + 1), put = seg(c0, t0 + 1, t0 + 2.4);
      var sx = who.x + who.d * 5.5;
      var bx = put > 0 ? mix(sx, to[0], put) : sx, by = put > 0 ? mix(fromDy - 9, to[1], put) - Math.sin(put * Math.PI) * 3 : mix(y - 3, fromDy - 9, up);
      var hand = [(bx - who.x) * who.d - 2.6, by - y + 1.5];
      if (put < 1) { who.o.near = hand; who.o.far = [hand[0] - 1.2, hand[1] + 0.8]; who.o.bend = 1 - up; }
      return [bx, by];
    }
    if (c0 >= 4) n.mid = c0 < 7 ? carry(dad, 4, y, [X, y - 10.6]) : [X, y - 10.6];
    if (c0 >= 7) n.head = c0 < 10 ? carry(mum, 7, y, [X, y - 16]) : [X, y - 16];
    // 10-13s: face, buttons, arms, scarf, then the hat
    if (c0 >= 10 && c0 < 12.4) {
      var tap = Math.sin(c0 * 11) * 0.7;
      mum.x = mix(X + 11, X + 8.5, seg(c0, 10, 10.4)); mum.o.near = [4.6 + tap, -14]; mum.o.far = [3.4, -11 - tap];
      if (c0 >= 10.8) { dad.x = mix(X - 11, X - 9.5, seg(c0, 10.8, 11)); dad.o.near = [4.4 - tap, -9.4]; }
    }
    if (c0 >= 11.2) { // dad brings the top hat
      k = seg(c0, 11.6, 13);
      var held = [mix(X - 7, X, k), mix(y - 11, y - 18, k) - Math.sin(k * Math.PI) * 1.5];
      n.hat = held;
      if (c0 < 13) { dad.x = X - 9.5; dad.o.near = [held[0] - dad.x - 2.6, held[1] - y - 0.8]; dad.o.far = undefined; }
    }

    // the son plays: tosses a snowball and hops
    if (c0 < 13) {
      var toss = (c0 % 1.6) / 1.6, hop = c0 % 6.4 > 4.8 ? Math.abs(Math.sin(c0 * 7)) * 2.2 : 0;
      kid.x = X + 27 + Math.sin(c0 * 1.3) * 2.5; kid.d = Math.cos(c0 * 1.3) > 0 ? 1 : -1; kid.lift = hop;
      kid.o.walk = c0 * 6; kid.o.near = [3.4, -7.4 - (toss < 0.2 ? toss * 8 : 0)]; kid.o.far = [-2.8, -6];
      var by = y - hop - 9.4 - Math.sin(toss * Math.PI) * 9;
      ball = [kid.x + kid.d * 3.6, by];
      if (c0 > 12.4) { kid.d = -1; ball = null; }
    }
    // 13-15.6s: it is finished! he jumps for joy while mum and dad come round and kneel
    if (c0 >= 13) {
      k = seg(c0, 13.4, 15.2);
      dad.x = mix(X - 9.5, X + 10, k); mum.x = mix(X + 8.5, X + 22, k);
      dad.d = 1; mum.d = k < 1 ? 1 : -1;
      if (k > 0 && k < 1) { dad.o.walk = c0 * 9; mum.o.walk = c0 * 9 + 1; }
      dad.o.smile = mum.o.smile = true;
      kid.x = mix(X + 27, X + 33, seg(c0, 13.2, 14));
      kid.d = -1; kid.o.joy = true;
      if (c0 < 15.4) {
        kid.lift = Math.abs(Math.sin((c0 - 13) * 5.2)) * 4;
        kid.o.near = [3.6, -13.4]; kid.o.far = [-3.8, -13.2];
      }
    }
    if (c0 >= 15.2) { // open arms
      k = seg(c0, 15.2, 15.7); dad.o.kneel = mum.o.kneel = k; dad.d = 1; mum.d = -1;
      dad.o.near = [4.4, -7.6]; dad.o.far = [3.2, -9.6]; mum.o.near = [4.4, -7.6]; mum.o.far = [3.2, -9.6];
    }
    if (c0 >= 15.4) { // he runs into them
      k = seg(c0, 15.4, 16.4);
      kid.x = mix(X + 33, X + 16, k);
      if (k < 1) { kid.o.walk = c0 * 14; kid.o.near = [4.6, -8]; kid.o.far = [-3, -8.6]; }
    }
    var hug = c0 >= 16.4;
    if (hug) {
      var sway = Math.sin(c0 * 3.2) * 0.5;
      dad.x = X + 10.6 + sway; mum.x = X + 21.4 + sway; kid.x = X + 16 + sway; kid.lift = 0;
      kid.o.smile = true; kid.o.joy = false; kid.o.near = [4.6, -6.6]; kid.o.far = [-4.6, -6.8]; // one arm round each of them
      dad.o.near = [7.6, -5]; dad.o.far = [6.4, -8]; mum.o.near = [7.6, -4.4]; mum.o.far = [6.4, -8.6];
    }

    var alpha = Math.min(seg(c0, 0, 0.7), 1 - seg(c0, 23.1, CYCLE));
    g.save(); g.globalAlpha = alpha;
    g.translate(X, y); g.scale(FAR, FAR); g.translate(-X, -y);
    var drawDad = function () { person(dad.x, y + 0.6, dad.d, dad.o); };
    var drawMum = function () { person(mum.x, y + 0.6, mum.d, mum.o); };
    var drawKid = function () { person(kid.x, y + 1 - (kid.lift || 0), kid.d, kid.o); };
    snowman(X, y, n);
    if (hug) { // the son's arms reach round both parents, their arms close round him
      drawDad(); drawMum(); drawKid();
      L([dad.x + 3.4, y - 5.4, kid.x, y - 3.6], INK, 2.1); L([dad.x + 3.4, y - 5.4, kid.x, y - 3.6], "#2f6fbd", 1.6);
      L([mum.x - 3.4, y - 4.6, kid.x + 0.6, y - 2.6], INK, 2.1); L([mum.x - 3.4, y - 4.6, kid.x + 0.6, y - 2.6], "#c2386b", 1.6);
      E(kid.x, y - 3.6, 0.85, 0.85, "#20283a", INK); E(kid.x + 0.6, y - 2.6, 0.85, 0.85, "#20283a", INK);
    } else { drawDad(); drawMum(); drawKid(); }
    if (ball) E(ball[0], ball[1], 1.5, 1.5, "#ffffff", "rgba(90,130,170,.9)");
    if (c0 >= 13 && c0 < 15) for (var s = 0; s < 6; s++) {
      var a = s * 1.047 + c0 * 2, r = 9 + (c0 - 13) * 2;
      sparkle(X + Math.cos(a) * r, y - 14 + Math.sin(a) * r * 0.7, 1.3, "#ffe56b");
    }
    if (hug) for (var h = 0; h < 4; h++) {
      var u = ((c0 - 16.4) * 0.45 + h * 0.25) % 1;
      g.globalAlpha = alpha * Math.min(1, (1 - u) * 2.5);
      heart(kid.x + (h % 2 ? 1 : -1) * (1.5 + u * 5), y - 13 - u * 9, 1.3 + u * 0.7);
    }
    g.restore();
  }
  function sparkle(x, y, r, col) {
    P("M" + x + " " + (y - r) + " Q" + x + " " + y + " " + (x + r) + " " + y + " Q" + x + " " + y + " " + x + " " + (y + r) + " Q" + x + " " + y + " " + (x - r) + " " + y + " Q" + x + " " + y + " " + x + " " + (y - r) + " Z", col);
  }
  function scenery() {
    var i;
    for (i = 0; i < W; i += 13) if (Math.sin(clock * 2 + i) > -0.4) sparkle(i + (i % 7), 2 + (i * 7) % 17, 0.8 + (i % 3) * 0.45, "rgba(225,240,255,.8)");
    var mx = Math.round(W * 0.72);
    var halo = g.createRadialGradient(mx + 3, 8, 2, mx + 3, 8, 8); halo.addColorStop(0, "rgba(246,239,201,.16)"); halo.addColorStop(1, "rgba(246,239,201,0)"); E(mx + 3, 8, 8, 8, halo);
    P("M" + (mx + 4) + " 2 C" + (mx - 4) + " 3 " + (mx - 4) + " 14 " + (mx + 5) + " 14 C" + (mx + 7) + " 14 " + (mx + 8.4) + " 13 " + (mx + 9) + " 12 C" + mx + " 13 " + (mx - 1) + " 5 " + (mx + 4) + " 2 Z", "#f6efc9");
    E(mx + 0.6, 7, 0.8, 0.8, "#e0d6a6"); E(mx + 2.2, 11.4, 1, 0.8, "#e0d6a6");
  }
  function decor() {
    family(Math.max(30, Math.round(W * 0.16)), TOP + OFF);
  }

  // the still landscape is painted once per size, then reused every frame
  var bg = document.createElement("canvas"), K = 1;
  function paintGround() {
    var keep = g; bg.width = c.width; bg.height = c.height; g = bg.getContext("2d"); g.setTransform(K, 0, 0, K, 0, 0);
    var top = TOP + OFF, i, x;
    for (i = -10; i < W; i += 34) { // far ice peaks
      var ph = 7 + ((i * 13 + 340) % 6), m = i + 19;
      P("M" + i + " " + top + " L" + m + " " + (top - ph - 3) + " L" + (i + 40) + " " + top + " Z", "rgba(70,112,152,.34)");
      P("M" + (m - 5) + " " + (top - ph + 0.9) + " L" + m + " " + (top - ph - 3) + " L" + (m + 5.5) + " " + (top - ph + 0.9) + " L" + (m + 2.5) + " " + (top - ph + 0.1) + " L" + (m + 0.5) + " " + (top - ph + 1.6) + " L" + (m - 2) + " " + (top - ph + 0.2) + " Z", "rgba(215,235,252,.45)");
    }
    R(0, TOP - 3 + OFF, W, H, shade(0, top, 0, H, "#24506f", "#0f2439"));
    for (i = 0; i < W; i += 23) {
      var gy = 30 + (i * 7) % 24;
      L([i + 4, gy, i + 16, gy], "rgba(170,210,240,.16)", 0.5); L([i + 8, gy + 1.2, i + 13, gy + 1.2], "rgba(170,210,240,.1)", 0.35);
      L([i + 14, top + 5 + (i * 11) % 24, i + 17, top + 7 + (i * 11) % 24, i + 16, top + 9 + (i * 11) % 24, i + 19, top + 10 + (i * 11) % 24], "rgba(190,225,250,.17)", 0.25);
      sparkle(i + 19, top + 6 + (i * 5) % 26, 0.8, "rgba(220,240,255,.55)");
    }
    function bank(x) { return top - (3.4 + 2 * Math.sin(x * 0.11) + Math.sin(x * 0.37)); }
    g.beginPath(); g.moveTo(0, top + 0.5);
    for (x = 0; x <= W + 1; x++) g.lineTo(x, bank(x));
    g.lineTo(W + 1, top + 0.5); g.closePath(); paint(shade(0, top - 7, 0, top, "#ffffff", "#b9d4ec"));
    g.beginPath(); for (x = 0; x <= W + 1; x++) g.lineTo(x, bank(x)); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 0.5; g.stroke();
    for (i = 3; i < W; i += 11) { L([i, top - 1.6, i + 2.5, top - 2, i + 4.5, top - 1.5], "rgba(110,150,190,.45)", 0.35); E(i + 7, top - 1, 0.35, 0.35, "#ffffff"); }
    R(0, top + 0.5, W, 1.6, "#8fb8da"); L([0, top + 0.6, W, top + 0.6], "#dff1ff", 0.35);
    for (i = 2; i < W; i += 7) P("M" + i + " " + (top + 2) + " l1.2 0 l-0.6 " + (1 + (i % 5) * 0.45) + " Z", "rgba(190,224,248,.8)");
    g = keep;
  }
  function ground() { g.drawImage(bg, 0, 0, bg.width / K, bg.height / K); }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) { last = now; return; }
    if (now - last < 32) return; // ~30 fps is plenty
    var dt = Math.min((now - last) / 1000, 0.07); last = now; time += dt; clock += dt;
    hop = Math.max(0, hop - dt); nextBoom -= dt;
    if (nextBoom < 0) { firework(rnd(20, W - 20), rnd(8, 16)); nextBoom = rnd(5, 9); }
    if (time > DUR) { if (isNaN(forced)) scene = (scene + 1) % N; setup(); }
    t.globalCompositeOperation = "destination-out"; if (Math.random() < 0.25) R(0, 0, W, H, "rgba(0,0,0,.07)", t);
    t.globalCompositeOperation = "source-over";
    var list = [hockey, skating, fishing, penguins, snowfight, bears][scene](dt);
    var fade = Math.max(0, 1 - time / 0.6, (time - DUR + 0.6) / 0.6);
    if (!isNaN(forced) && time >= 1) fade = 0;
    g.clearRect(0, 0, W, H); scenery(); ground(); decor(); g.drawImage(trail, 0, OFF, trail.width / K, trail.height / K);
    var jump = hop ? Math.round(Math.abs(Math.sin(hop * 9)) * 5) : 0;
    g.save(); g.translate(0, OFF - jump);
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { var gy = o.ground || o.y; g.save(); g.translate(0, low(gy) - gy); o.draw(); g.restore(); });
    g.restore();
    if (fade > 0) { g.globalAlpha = Math.min(1, fade); ground(); decor(); g.globalAlpha = 1; }
    effects(dt);
  }

  function size() {
    var k = S * Math.min(window.devicePixelRatio || 1, 3), w = Math.ceil(c.clientWidth / S), pw = Math.round(w * k), ph = Math.round(H * k);
    if (pw === c.width && ph === c.height) return;
    K = k; W = w; c.width = trail.width = pw; c.height = trail.height = ph;
    g.setTransform(K, 0, 0, K, 0, 0); t.setTransform(K, 0, 0, K, 0, 0); paintGround(); setup();
  }
  size();
  window.addEventListener("resize", size);
  c.addEventListener("pointerdown", function (e) {
    var r = c.getBoundingClientRect();
    firework((e.clientX - r.left) / S, (e.clientY - r.top) / S); hop = 0.7;
  });
  // a small thank-you show when someone downloads (the link itself works as before)
  [].forEach.call(document.querySelectorAll("a.btn"), function (a) {
    a.addEventListener("click", function () { for (var i = 0; i < 4; i++) firework(rnd(20, W - 20), rnd(8, 30)); hop = 1.4; });
  });
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(c);
  requestAnimationFrame(frame);
})();
