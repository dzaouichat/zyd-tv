// Pixel-art winter village on ice. Scenes change every few seconds. Tap it for fireworks.
(function () {
  var c = document.getElementById("rink"); if (!c) return;
  var g = c.getContext("2d"), trail = document.createElement("canvas"), t = trail.getContext("2d");
  var S = 3, H = 62, W = 130, TOP = 17, BOT = 49, DUR = 12, OFF = 10, N = 6;
  var sparks = [], hop = 0, clock = 0, nextBoom = 6, balls = [];
  var forced = parseInt((location.search.match(/[?&]scene=(\d)/) || [])[1], 10);
  var scene = isNaN(forced) ? 0 : forced % N, time = 0, last = 0, actors, puck, visible = true;

  function R(x, y, w, h, col, ctx) { (ctx || g).fillStyle = col; (ctx || g).fillRect(Math.round(x), Math.round(y), w, h); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function shadow(x, y, w) { R(x - w / 2, y, w, 1, "rgba(0,0,0,.35)"); R(x - w / 2 + 1, y + 1, w - 2, 1, "rgba(0,0,0,.2)"); }

  // x,y = feet centre
  function skater(x, y, dir, jersey, helmet, phase, stick) {
    x = Math.round(x); y = Math.round(y);
    var s = Math.sin(phase) > 0 ? 1 : 0;
    shadow(x, y, 9);
    R(x - 3 - s, y - 4, 2, 3, "#1b2230"); R(x + 1 + s, y - 4, 2, 3, "#1b2230");
    R(x - 4 - s, y - 1, 4, 1, "#dfeaf5"); R(x + 1 + s, y - 1, 4, 1, "#dfeaf5");
    R(x - 3, y - 9, 7, 5, jersey); R(x - 3, y - 7, 7, 1, "#f4f7fb");
    R(x - 4, y - 9 + s, 1, 3, jersey); R(x + 4, y - 9 + (1 - s), 1, 3, jersey);
    R(x - 2, y - 13, 5, 4, "#f0c39c"); R(x - 3, y - 14, 7, 2, helmet); R(x - 2, y - 15, 5, 1, helmet);
    R(x + dir, y - 11, 1, 1, "#20242c");
    if (stick) {
      for (var i = 0; i < 6; i++) R(x + dir * (3 + i), y - 6 + i, 1, 1, "#c89b62");
      R(x + dir * 9 - (dir < 0 ? 2 : 0), y - 1, 3, 1, "#e9d3ae");
    }
  }
  function penguin(x, y, dir, slide, phase) {
    x = Math.round(x); y = Math.round(y);
    shadow(x, y, slide ? 11 : 7);
    if (slide) {
      R(x - 5, y - 5, 10, 4, "#151a24"); R(x - 4, y - 2, 8, 2, "#eef3f8");
      R(x + dir * 5 - 2, y - 7, 5, 4, "#151a24"); R(x + dir * 6, y - 6, 1, 1, "#fff");
      R(x + dir * 8 - (dir < 0 ? 1 : 0), y - 5, 2, 1, "#ff9f2e"); R(x - dir * 6, y - 2, 2, 1, "#ff9f2e");
    } else {
      var w = Math.sin(phase) > 0 ? 1 : 0;
      R(x - 3, y - 9, 7, 8, "#151a24"); R(x - 2, y - 11, 5, 2, "#151a24"); R(x - 1, y - 7, 3, 6, "#eef3f8");
      R(x + dir, y - 10, 1, 1, "#fff"); R(x + dir * 3 - (dir < 0 ? 1 : 0), y - 9, 2, 1, "#ff9f2e");
      R(x - 4, y - 7 + w, 1, 4, "#151a24"); R(x + 4, y - 7 + (1 - w), 1, 4, "#151a24");
      R(x - 3, y - 1 - w, 3, 1, "#ff9f2e"); R(x + 1, y - 2 + w, 3, 1, "#ff9f2e");
    }
  }
  function fish(x, y, dir, up) {
    var col = "#ffb04a";
    if (up) { R(x, y, 3, 5, col); R(x - 1, y + 5, 5, 2, "#e8862a"); R(x + 1, y + 1, 1, 1, "#20242c"); }
    else { R(x, y, 5, 3, col); R(x - dir * 2 + (dir < 0 ? 3 : 0), y - 1, 2, 5, "#e8862a"); R(x + (dir > 0 ? 3 : 1), y + 1, 1, 1, "#20242c"); }
  }
  function net(x, y, dir) {
    shadow(x, y + 1, 11);
    for (var i = 0; i < 9; i += 2) { R(x - 4 + i, y - 14, 1, 14, "rgba(230,240,250,.45)"); R(x - 4, y - 13 + i * 1.5, 9, 1, "rgba(230,240,250,.3)"); }
    R(x - 5, y - 15, 11, 2, "#e53945"); R(x - dir * -5, y - 15, 1, 15, "#e53945"); R(x - dir * 5, y - 12, 1, 12, "#a8242e");
  }
  function igloo(x, y) {
    var r = 17;
    shadow(x, y, 38);
    for (var i = 0; i < 15; i++) {
      var w = Math.round(Math.sqrt(1 - Math.pow(i / 15, 2)) * r);
      R(x - w, y - i - 1, w * 2, 1, i % 4 === 3 ? "#9fbdd6" : "#e4f0fa");
      if (i % 4 !== 3) for (var k = -w + 3 + (Math.floor(i / 4) % 2) * 3; k < w; k += 7) R(x + k, y - i - 1, 1, 1, "#9fbdd6");
    }
    R(x - 5, y - 7, 10, 7, "#cfe0ef"); R(x - 3, y - 5, 6, 5, "#12253a");
  }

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

  function mark(x, y) { R(x - 2, y, 1, 1, "rgba(200,225,245,.55)", t); R(x + 2, y + 1, 1, 1, "rgba(200,225,245,.4)", t); }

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
      if (Math.hypot(puck.x - a.x - a.dir * 8, puck.y - a.y) < 4) { puck.vx = (a.team ? -1 : 1) * rnd(30, 70); puck.vy = rnd(-28, 28); }
      list.push({y: a.y, draw: function () { skater(a.x, a.y, a.dir, a.team ? "#2f7fe0" : "#e53945", a.team ? "#dfe8f2" : "#7d1d24", a.p, true); }});
    });
    [[l, 1], [r, -1]].forEach(function (n, i) {
      var gy = clamp(puck.y, 28, 40);
      list.push({y: 34, draw: function () { net(n[0], 40, n[1]); }});
      list.push({y: gy + 1, draw: function () { skater(n[0] + n[1] * 8, gy, n[1], i ? "#2f7fe0" : "#e53945", "#f4f7fb", 0, true); }});
    });
    list.push({y: puck.y + 0.5, draw: function () { R(puck.x - 1, puck.y - 1, 3, 2, "#05070a"); R(puck.x - 1, puck.y - 1, 3, 1, "#59636f"); }});
    return list;
  }

  function skating(dt) {
    return actors.map(function (a, i) {
      a.p += dt * 4;
      var cyc = (time + i * 2.3) % 7, fall = i === 1 && cyc > 4 && cyc < 5.8, spin = i === 0 && cyc > 3 && cyc < 4.6;
      if (!fall && !spin) a.x += a.v * dt;
      if (a.x < 8 || a.x > W - 8) { a.v *= -1; a.x = clamp(a.x, 8, W - 8); }
      var y = a.y + Math.sin(a.p * 0.6) * 3, dir = a.v > 0 ? 1 : -1;
      if (spin) { dir = Math.floor(time * 12) % 2 ? 1 : -1; R(a.x + Math.cos(time * 14) * 7, y + Math.sin(time * 14) * 2, 1, 1, "#dff0ff", t); }
      else if (!fall) mark(a.x, y);
      return {y: y, draw: function () {
        if (fall) { // sitting on the ice, seeing stars
          shadow(a.x, y, 13); R(a.x - 4, y - 5, 7, 5, a.col); R(a.x - 3, y - 10, 5, 5, "#f0c39c"); R(a.x - 4, y - 11, 7, 2, "#f4f7fb");
          R(a.x + dir * 3 - (dir < 0 ? 4 : 0), y - 2, 5, 2, "#1b2230"); R(a.x + dir * 8 - (dir < 0 ? 1 : 0), y - 4, 1, 4, "#dfeaf5");
          for (var k = 0; k < 3; k++) R(a.x + Math.cos(time * 6 + k * 2.1) * 6, y - 14 + Math.sin(time * 6 + k * 2.1) * 2, 1, 1, "#ffe56b");
        } else skater(a.x, y, dir, a.col, "#f4f7fb", a.p, false);
      }};
    });
  }

  function fishing() {
    var cx = Math.round(W / 2), hx = cx + 13, y = 40, cyc = time % 5, list = [];
    list.push({y: 27, draw: function () { igloo(Math.max(21, cx - 40), 30); }});
    list.push({y: y - 1, draw: function () {
      R(hx - 7, y - 2, 14, 1, "#bfe0f5"); R(hx - 9, y - 1, 18, 3, "#bfe0f5"); R(hx - 7, y - 1, 14, 3, "#06121f"); R(hx - 7, y + 2, 14, 1, "#bfe0f5");
    }});
    list.push({y: y, draw: function () {
      var x = cx - 3, pull = cyc > 3 && cyc < 4.3, tip = pull ? y - 24 : y - 17;
      shadow(x, y + 1, 13);
      R(x - 6, y - 3, 8, 4, "#7a5231");                                   // crate
      R(x - 5, y - 11, 9, 8, "#b5472f"); R(x - 5, y - 5, 9, 1, "#f1e6d2"); // parka
      R(x + 2, y - 4, 6, 3, "#3b2a20"); R(x + 6, y - 2, 4, 3, "#e9dcc3");  // legs, boots
      R(x - 5, y - 19, 10, 9, "#f1e6d2"); R(x - 6, y - 18, 1, 7, "#f1e6d2"); R(x - 4, y - 20, 8, 1, "#f1e6d2"); // fur hood
      R(x - 2, y - 17, 6, 6, "#e3ab7f"); R(x + 2, y - 15, 1, 1, "#20242c"); R(x + 1, y - 13, 2, 1, "#8c3b30");
      R(x + 3, y - 9, 4, 2, "#b5472f");
      for (var i = 0; i <= 10; i++) R(x + 6 + i * 0.9, y - 9 + (tip - (y - 9)) * i / 10, 1, 1, "#c89b62"); // rod
      var end = pull ? y - 8 - (cyc - 3) * 6 : y + 1;
      R(hx, tip, 1, Math.max(1, end - tip), "rgba(235,245,255,.75)");
      if (pull) fish(hx - 1, end, 1, true);
      else if (cyc <= 3) R(hx - 1 + (cyc > 2.2 ? Math.round(Math.sin(time * 30)) : 0), y - 1, 3, 2, "#e53945");
      if (cyc > 2.2 && cyc < 3) R(x, y - 26, 2, 3, "#ffe56b"), R(x, y - 22, 2, 1, "#ffe56b");
    }});
    var caught = Math.min(3, Math.floor(time / 5) + (cyc > 4.3 ? 1 : 0));
    for (var i = 0; i < caught; i++) (function (i) { list.push({y: 46, draw: function () { fish(cx - 24 + i * 7, 45 - (i === caught - 1 && Math.sin(time * 14) > 0.6 ? 2 : 0), i % 2 ? -1 : 1); }}); })(i);
    var px = Math.min(cx + 30, W + 8 - time * 9);
    list.push({y: 43, draw: function () { penguin(px, 43, -1, false, px > cx + 30 ? time * 9 : time * 2); }});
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
    x = Math.round(x); y = Math.round(y);
    var w = Math.sin(phase) > 0 ? 1 : 0, f = "#f3f6fa", d = "#c6d4e3";
    function B(dx, dy, bw, bh, col) { R(dir > 0 ? x + dx * k : x - (dx + bw) * k, y + dy * k, Math.ceil(bw * k), Math.ceil(bh * k), col); }
    shadow(x, y, 20 * k);
    B(-9, -5, 3, 5 - w, d); B(4, -5, 3, 4 + w, d); B(-6, -5, 3, 4 + w, f); B(7, -5, 3, 5 - w, f);
    B(-10, -12, 18, 8, f); B(-9, -13, 15, 1, f); B(6, -15, 8, 7, f); B(7, -17, 2, 2, d); B(11, -17, 2, 2, d);
    B(14, -12, 3, 3, f); B(16, -12, 1, 2, "#20242c"); B(11, -13, 1, 1, "#20242c"); B(-11, -11, 1, 2, f);
    B(5, -9, 4, 2, "#e53945"); B(5, -7, 2, 3, "#e53945");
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
        balls.push({x0: a.x, y0: a.y - 12, x1: f.x, y1: f.y - 9, k: 0, to: f});
        a.wait = rnd(0.9, 2.2);
      }
      return {y: a.y, draw: function () {
        skater(a.x, a.y - (a.wait > 1.9 ? 2 : 0), a.dir, a.col, "#f4f7fb", a.hit ? 0 : a.p, false);
        if (a.hit) { R(a.x - 3, a.y - 13, 4, 3, "#ffffff"); R(a.x + 1, a.y - 11, 3, 3, "#eaf4ff"); R(a.x - 5, a.y - 9, 2, 2, "#ffffff"); }
      }};
    });
    balls = balls.filter(function (b) {
      b.k += dt * 1.3;
      if (b.k >= 1) { b.to.hit = 0.5; burst(b.x1, b.y1 + OFF, "#ffffff", 8, 16); return false; }
      var x = b.x0 + (b.x1 - b.x0) * b.k, y = b.y0 + (b.y1 - b.y0) * b.k - Math.sin(b.k * Math.PI) * 12;
      list.push({y: 99, draw: function () { R(x - 1, y - 1, 3, 3, "#ffffff"); }});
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
      g.globalAlpha = Math.min(1, p.life * 2); R(p.x, p.y, 1, 1, p.col); g.globalAlpha = 1;
      return true;
    });
  }
  var DIGITS = {"2": "111001111100111", "0": "111101101101111", "7": "111001010010010"};
  function sign(x, y) {
    R(x + 2, y - 3, 1, 3, "#7a5231"); R(x + 18, y - 3, 1, 3, "#7a5231");
    R(x, y - 12, 21, 9, "#7d1d24"); R(x + 1, y - 11, 19, 7, "#b3262f");
    "2027".split("").forEach(function (ch, n) {
      for (var i = 0; i < 15; i++) if (DIGITS[ch][i] === "1") R(x + 3 + n * 4 + i % 3, y - 10 + Math.floor(i / 3), 1, 1, "#ffe9a8");
    });
    for (var k = 0; k < 21; k += 4) R(x + k, y - 13, 1, 1, (Math.floor(clock * 3) + k / 4) % 2 ? "#ffd75e" : "#5ee0ff");
  }
  function pine(x, y, h) {
    R(x - 1, y - 2, 2, 2, "#6b4a2f");
    for (var i = 0; i < h; i++) { var w = 1 + Math.floor((h - i) % 5 === 0 ? (h - i) * 0.42 + 1 : (h - i) * 0.42); R(x - w, y - h - 2 + (h - i) - 1, w * 2, 1, i % 5 === 4 ? "#e4f0fa" : "#1f6b52"); }
    for (var k = 0; k < 7; k++) R(x - 3 + (k * 5) % 7, y - 3 - (k * 7) % (h - 6), 1, 1, (Math.floor(clock * 2.5) + k) % 3 ? ["#ff4d5a", "#ffd75e", "#5ee0ff"][k % 3] : "#ffffff");
    R(x - 1, y - h - 4, 2, 2, "#ffd75e");
  }
  function snowman(x, y) {
    var w = Math.sin(clock * 3) > 0 ? 1 : 0;
    shadow(x, y, 11);
    R(x - 5, y - 7, 10, 7, "#eef5fc"); R(x - 4, y - 8, 8, 1, "#eef5fc"); R(x - 3, y - 13, 6, 5, "#ffffff");
    R(x - 4, y - 9, 8, 2, "#e53945"); R(x + 2, y - 7, 2, 3, "#e53945");
    R(x - 2, y - 12, 1, 1, "#20242c"); R(x + 1, y - 12, 1, 1, "#20242c"); R(x, y - 11, 3, 1, "#ff9f2e");
    R(x - 4, y - 14, 8, 1, "#20242c"); R(x - 2, y - 17, 5, 3, "#20242c");
    R(x - 8, y - 7, 3, 1, "#8a5a34"); R(x + 5, y - 8 - w, 2, 1, "#8a5a34"); R(x + 7, y - 9 - w * 2, 1, 2, "#8a5a34");
  }
  function sleigh() {
    var k = (clock % 19) / 9; if (k > 1) return;
    var x = -50 + k * (W + 100), y = 7 + Math.sin(k * 9) * 2;
    for (var i = 1; i < 14; i += 2) R(x - 4 - i * 2, y + (i % 4), 1, 1, "rgba(255,225,130," + (0.9 - i / 16) + ")");
    R(x, y, 9, 3, "#c22b36"); R(x - 1, y - 2, 3, 3, "#8a5a34"); R(x, y + 4, 11, 1, "#d8c48a"); R(x + 4, y - 4, 3, 4, "#e53945"); R(x + 4, y - 6, 3, 2, "#f0c39c"); R(x + 3, y - 7, 4, 1, "#ffffff");
    for (var r = 0; r < 2; r++) { var rx = x + 14 + r * 11, s = Math.sin(clock * 14 + r * 2) > 0 ? 1 : 0;
      R(rx, y, 6, 3, "#a4713f"); R(rx + 5, y - 2, 3, 3, "#a4713f"); R(rx + 6, y - 4, 1, 2, "#e9d3ae"); R(rx + s, y + 3, 1, 2, "#a4713f"); R(rx + 5 - s, y + 3, 1, 2, "#a4713f");
      R(rx - 5, y + 1, 5, 1, "rgba(255,240,200,.4)"); }
    R(x + 33, y - 1, 1, 1, "#ff3040");
  }
  function scenery() {
    var i;
    for (i = 0; i < W; i += 13) if (Math.sin(clock * 2 + i) > -0.4) R(i + (i % 7), 2 + (i * 7) % 17, 1, 1, "rgba(225,240,255,.7)");
    var mx = Math.round(W * 0.72);
    R(mx, 3, 5, 9, "#f6efc9"); R(mx - 2, 5, 9, 5, "#f6efc9"); R(mx + 2, 3, 6, 7, "#0d0f14");
    sleigh();
  }
  function decor() {
    var y = TOP + OFF;
    pine(7, y, 19); pine(15, y - 1, 13); pine(W - 6, y, 16);
    snowman(Math.round(W * 0.27), y);
    sign(Math.round(W * 0.56), y - 1);
    if (W > 220) { pine(Math.round(W * 0.42), y, 15); pine(Math.round(W * 0.85), y, 21); }
  }

  function ground() {
    R(0, TOP - 3 + OFF, W, H, "#1a3a56"); R(0, 30 + OFF, W, H, "#173450"); R(0, 41 + OFF, W, H, "#132c45");
    for (var i = 0; i < W; i += 23) { R(i + 5, 22 + OFF + (i * 7) % 24, 9, 1, "rgba(170,210,240,.14)"); R(i + 14, 20 + OFF + (i * 11) % 28, 1, 1, "rgba(220,240,255,.45)"); }
    for (var x = 0; x < W; x++) { // snow bank
      var h = Math.round(3 + 2 * Math.sin(x * 0.11) + Math.sin(x * 0.37));
      R(x, TOP + OFF - h, 1, h, "#e4f0fa"); R(x, TOP + OFF, 1, 2, "#8fb3d1");
    }
  }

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
    g.clearRect(0, 0, W, H); scenery(); ground(); decor(); g.drawImage(trail, 0, OFF);
    var jump = hop ? Math.round(Math.abs(Math.sin(hop * 9)) * 5) : 0;
    g.save(); g.translate(0, OFF - jump);
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.draw(); });
    g.restore();
    if (fade > 0) { g.globalAlpha = Math.min(1, fade); ground(); decor(); g.globalAlpha = 1; }
    effects(dt);
  }

  function size() {
    var w = Math.ceil(c.clientWidth / S);
    if (w === c.width && c.height === H) return;
    W = c.width = trail.width = w; c.height = trail.height = H; setup();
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
