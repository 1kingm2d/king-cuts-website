/* ============================================================
   KING CUTS — V2 · interaction engine
   Preloader · cursor · particles · canvas clips · edit bay ·
   tilt · magnetic · reveals · counters · form · FAQ · menu
   ============================================================ */
(function () {
  "use strict";

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TOUCH = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  var KC = window.KC || {};

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ------------------------------------------------------------
     1. SPLIT TEXT (display headlines get per-letter animation)
  ------------------------------------------------------------ */
  function splitText() {
    var nodes = document.querySelectorAll("[data-split]");
    nodes.forEach(function (node) {
      if (REDUCED) return;
      var lines = node.querySelectorAll(".ht-line");
      var targets = lines.length ? Array.prototype.slice.call(lines) : [node];
      var index = 0;
      targets.forEach(function (line) {
        var text = line.textContent;
        line.setAttribute("aria-hidden", "true");
        line.textContent = "";
        for (var i = 0; i < text.length; i++) {
          var ch = text[i];
          var span = document.createElement("span");
          span.className = "ch";
          span.style.setProperty("--i", index++);
          span.textContent = ch === " " ? "\u00A0" : ch;
          line.appendChild(span);
        }
      });
    });
  }

  /* ------------------------------------------------------------
     2. PRELOADER
  ------------------------------------------------------------ */
  function initPreloader() {
    var pre = document.getElementById("preloader");
    var bar = document.getElementById("preBar");
    var count = document.getElementById("preCount");
    if (!pre) { document.body.classList.add("loaded"); return; }

    if (REDUCED) {
      pre.classList.add("done");
      document.body.classList.add("loaded");
      return;
    }

    var start = performance.now();
    var DURATION = 1400;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      pre.classList.add("done");
      document.body.classList.add("loaded");
      setTimeout(function () { pre.style.display = "none"; }, 1100);
    }

    function tick(now) {
      var p = clamp((now - start) / DURATION, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var pct = Math.floor(eased * 100);
      if (bar) bar.style.width = pct + "%";
      if (count) count.textContent = (pct < 10 ? "0" : "") + pct + "%";
      if (p < 1) { requestAnimationFrame(tick); }
      else if (document.readyState === "complete") { finish(); }
      else { window.addEventListener("load", finish, { once: true }); setTimeout(finish, 2500); }
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------
     3. CUSTOM CURSOR + MAGNETIC
  ------------------------------------------------------------ */
  function initCursor() {
    if (TOUCH || REDUCED) return;
    var dot = document.getElementById("cursorDot");
    var ring = document.getElementById("cursorRing");
    var label = document.getElementById("cursorLabel");
    if (!dot || !ring) return;

    var mx = innerWidth / 2, my = innerHeight / 2;
    var dx = mx, dy = my, rx = mx, ry = my;

    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      document.body.classList.remove("cursor-hidden");
    });
    document.addEventListener("mouseleave", function () {
      document.body.classList.add("cursor-hidden");
    });

    function hoverables(e) {
      var t = e.target;
      return t.closest ? t.closest("a, button, [data-cursor], summary, input, select, textarea") : null;
    }

    document.addEventListener("mouseover", function (e) {
      var labelEl = e.target.closest ? e.target.closest("[data-cursor-label]") : null;
      if (labelEl) {
        ring.classList.add("is-label");
        ring.classList.remove("is-hover");
        if (label) label.textContent = labelEl.getAttribute("data-cursor-label") || "";
        return;
      }
      if (hoverables(e)) { ring.classList.add("is-hover"); ring.classList.remove("is-label"); }
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest && e.target.closest("[data-cursor-label]")) {
        ring.classList.remove("is-label");
      }
      if (hoverables(e)) { ring.classList.remove("is-hover"); }
    });

    (function loop() {
      dx = lerp(dx, mx, 0.55); dy = lerp(dy, my, 0.55);
      rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
      dot.style.transform = "translate(" + (dx - 3) + "px," + (dy - 3) + "px)";
      var half = ring.offsetWidth / 2;
      ring.style.transform = "translate(" + (rx - half) + "px," + (ry - half) + "px)";
      requestAnimationFrame(loop);
    })();
  }

  function initMagnetic() {
    if (TOUCH || REDUCED) return;
    document.querySelectorAll(".magnetic").forEach(function (el) {
      var strength = 14;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "translate(" + px * strength + "px," + py * strength + "px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transition = "transform .5s cubic-bezier(.34,1.56,.64,1)";
        el.style.transform = "translate(0,0)";
        setTimeout(function () { el.style.transition = ""; }, 500);
      });
    });
  }

  /* ------------------------------------------------------------
     4. SCROLL: header state + progress bar
  ------------------------------------------------------------ */
  function initScrollFX() {
    var header = document.getElementById("siteHeader");
    var progress = document.getElementById("scrollProgress");
    function onScroll() {
      var y = window.scrollY || 0;
      if (header) header.classList.toggle("scrolled", y > 12);
      var max = document.documentElement.scrollHeight - innerHeight;
      if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------
     5. REVEALS + COUNTERS
  ------------------------------------------------------------ */
  function initReveals() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window) || REDUCED) {
      els.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in-view"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  function initCounters() {
    var nums = document.querySelectorAll("[data-count]");
    if (!nums.length) return;
    function run(el) {
      var target = parseFloat(el.getAttribute("data-count")) || 0;
      var suffix = el.getAttribute("data-suffix") || "";
      if (REDUCED) { el.textContent = target + suffix; return; }
      var start = performance.now();
      var DURATION = 1600;
      function tick(now) {
        var p = clamp((now - start) / DURATION, 0, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(eased * target) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    nums.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------
     6. HERO PARTICLES
  ------------------------------------------------------------ */
  function initHeroParticles() {
    var canvas = document.getElementById("heroCanvas");
    if (!canvas || REDUCED) return;
    var ctx = canvas.getContext("2d");
    var dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    var W = 0, H = 0;
    var particles = [];
    var COUNT = 90;
    var mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    for (var i = 0; i < COUNT; i++) {
      particles.push({
        x: Math.random(), y: Math.random(),
        r: 0.6 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.00035,
        vy: (Math.random() - 0.5) * 0.00035,
        depth: 0.3 + Math.random() * 0.7,
        gold: Math.random() > 0.55
      });
    }

    window.addEventListener("mousemove", function (e) {
      mouse.tx = e.clientX / innerWidth;
      mouse.ty = e.clientY / innerHeight;
    });

    var visible = true;
    var hero = document.getElementById("hero");
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(hero);
    }

    this.draw = function (t) {
      if (!visible || !ctx) return;
      mouse.x = lerp(mouse.x, mouse.tx, 0.04);
      mouse.y = lerp(mouse.y, mouse.ty, 0.04);
      ctx.clearRect(0, 0, W, H);
      var ox = (mouse.x - 0.5) * 46;
      var oy = (mouse.y - 0.5) * 30;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx * (0.4 + p.depth); p.y += p.vy * (0.4 + p.depth);
        if (p.x < -0.02) p.x = 1.02; if (p.x > 1.02) p.x = -0.02;
        if (p.y < -0.02) p.y = 1.02; if (p.y > 1.02) p.y = -0.02;
        var px = p.x * W + ox * p.depth;
        var py = p.y * H + oy * p.depth;
        var tw = 0.5 + 0.5 * Math.sin(t * (0.6 + p.depth) + i * 1.7);
        ctx.beginPath();
        ctx.arc(px, py, p.r * (0.75 + tw * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? "rgba(245,158,11," + (0.16 + tw * 0.4) * p.depth + ")"
          : "rgba(250,250,250," + (0.08 + tw * 0.22) * p.depth + ")";
        ctx.fill();
      }

      for (var a = 0; a < particles.length; a++) {
        for (var b = a + 1; b < particles.length; b++) {
          var p1 = particles[a], p2 = particles[b];
          var x1 = p1.x * W + ox * p1.depth, y1 = p1.y * H + oy * p1.depth;
          var x2 = p2.x * W + ox * p2.depth, y2 = p2.y * H + oy * p2.depth;
          var d = Math.hypot(x1 - x2, y1 - y2);
          if (d < 110) {
            ctx.strokeStyle = "rgba(245,158,11," + (1 - d / 110) * 0.09 + ")";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          }
        }
      }
    };
  }

  /* ------------------------------------------------------------
     7. CLIP CANVAS SCENES (procedural "video" previews)
  ------------------------------------------------------------ */
  function drawCaptionBlock(ctx, w, h, words, active, t) {
    var fs = Math.round(w * 0.096);
    ctx.font = "700 " + fs + "px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var lineH = fs * 1.32;
    var rows = [[words[0], words[1]], [words[2], words[3]]];
    var cy = h * 0.72 - lineH / 2;
    for (var r = 0; r < rows.length; r++) {
      var line = rows[r];
      var widths = line.map(function (word) { return ctx.measureText(word + "  ").width; });
      var total = widths[0] + widths[1];
      var x = w / 2 - total / 2;
      for (var i = 0; i < line.length; i++) {
        var word = line[i];
        var idx = r * 2 + i;
        var ww = widths[i];
        var cx = x + ww / 2;
        var bob = Math.sin(t * 3 + idx) * fs * 0.045;
        if (idx === active) {
          ctx.fillStyle = "#f59e0b";
          var padX = fs * 0.16;
          var bh = fs * 1.06;
          if (ctx.roundRect) {
            ctx.beginPath();
            ctx.roundRect(cx - ww / 2 + padX / 2, cy + bob - bh / 2, ww - padX, bh, fs * 0.14);
            ctx.fill();
          } else {
            ctx.fillRect(cx - ww / 2 + padX / 2, cy + bob - bh / 2, ww - padX, bh);
          }
          ctx.fillStyle = "#0a0a0a";
        } else {
          ctx.fillStyle = "rgba(250,250,250,0.92)";
        }
        ctx.fillText(word, cx, cy + bob);
        x += ww;
      }
      cy += lineH;
    }
  }

  function drawProgressBar(ctx, w, h, p) {
    var barY = h * 0.955;
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(w * 0.08, barY, w * 0.84, 4);
    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(w * 0.08, barY, w * 0.84 * p, 4);
  }

  var SCENES = {
    1: { words: ["STOP", "SCROLLING", "THIS", "WORKS."], bg: ["#1a0b02", "#3a1503", "#0c0c0e"],
         draw: function (ctx, w, h, t) {
           for (var i = 0; i < 3; i++) {
             var r = (0.16 + i * 0.13) * w * (1 + 0.05 * Math.sin(t * 2 + i));
             ctx.beginPath();
             ctx.arc(w / 2, h * 0.38, r, 0, Math.PI * 2);
             ctx.strokeStyle = "rgba(245,158,11," + (0.4 - i * 0.12) + ")";
             ctx.lineWidth = 2;
             ctx.stroke();
           }
           ctx.save();
           ctx.translate(w / 2, h * 0.38);
           ctx.rotate(Math.sin(t * 0.8) * 0.12);
           var s = w * 0.11 * (1 + 0.06 * Math.sin(t * 4));
           ctx.fillStyle = "#f59e0b";
           ctx.beginPath();
           ctx.moveTo(-s * 0.4, -s * 0.55); ctx.lineTo(s * 0.55, 0); ctx.lineTo(-s * 0.4, s * 0.55);
           ctx.closePath(); ctx.fill();
           ctx.restore();
         } },
    2: { words: ["IT", "STARTED", "WITH", "ONE"], bg: ["#04121f", "#0a2a42", "#0a0a0d"],
         draw: function (ctx, w, h, t) {
           for (var i = 0; i < 7; i++) {
             var px = w * (0.12 + 0.13 * i) + Math.sin(t * 0.9 + i * 1.4) * 14;
             var py = h * 0.34 + Math.cos(t * 1.1 + i * 2.1) * 26;
             var rr = w * (0.022 + 0.012 * Math.sin(t * 2 + i));
             ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2);
             ctx.fillStyle = "rgba(96,165,250," + (0.25 + 0.2 * Math.sin(t * 2 + i)) + ")";
             ctx.fill();
           }
           ctx.strokeStyle = "rgba(96,165,250,0.28)";
           ctx.lineWidth = 1.5;
           ctx.beginPath();
           for (var x = 0; x <= w; x += 8) {
             var y = h * 0.34 + Math.sin(x * 0.02 + t * 2.2) * 30;
             if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
           }
           ctx.stroke();
         } },
    3: { words: ["THE", "RESULT?", "10X", "REACH."], bg: ["#171204", "#2c2103", "#0a0a0d"],
         draw: function (ctx, w, h, t) {
           ctx.strokeStyle = "#fbbf24";
           ctx.lineWidth = 4;
           ctx.lineJoin = "round";
           ctx.beginPath();
           var pts = 24;
           for (var i = 0; i <= pts; i++) {
             var px = w * 0.14 + (w * 0.72) * (i / pts);
             var prog = clamp((i / pts) - (t * 0.35 % 1), 0, 1);
             var py = h * 0.42 - prog * h * 0.2 - Math.sin(prog * Math.PI) * 12;
             if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
           }
           ctx.stroke();
           var head = 1 - (t * 0.35 % 1);
           var hx = w * 0.14 + w * 0.72 * clamp(1 - head, 0, 1);
           var hy = h * 0.42 - clamp(1 - head, 0, 1) * h * 0.2;
           ctx.fillStyle = "#fbbf24";
           ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
           for (var b = 0; b < 5; b++) {
             var bh = (0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + b))) * h * 0.06;
             ctx.fillStyle = "rgba(251,191,36," + (0.14 + b * 0.06) + ")";
             ctx.fillRect(w * 0.14 + b * w * 0.15, h * 0.5, w * 0.09, bh + h * 0.02);
           }
         } },
    4: { words: ["3", "THINGS", "THAT", "WORK."], bg: ["#12061d", "#230b38", "#0a0a0d"],
         draw: function (ctx, w, h, t) {
           for (var i = 0; i < 3; i++) {
             var slide = clamp((t * 0.7 - i * 0.5) % 3, 0, 1);
             var bw = w * 0.6 * slide;
             var by = h * 0.3 + i * h * 0.075;
             ctx.fillStyle = "rgba(168,85,247," + (0.2 + i * 0.09) + ")";
             if (ctx.roundRect) {
               ctx.beginPath(); ctx.roundRect(w * 0.2, by, bw, h * 0.05, 8); ctx.fill();
             } else {
               ctx.fillRect(w * 0.2, by, bw, h * 0.05);
             }
           }
           ctx.strokeStyle = "rgba(168,85,247,0.4)";
           ctx.lineWidth = 2;
           ctx.strokeRect(w * 0.16, h * 0.24, w * 0.68, h * 0.32);
         } },
    5: { words: ["NO", "WAY...", "HE DID", "THAT?"], bg: ["#04140c", "#0a2b18", "#0a0a0d"],
         draw: function (ctx, w, h, t) {
           var beat = Math.pow(1 - ((t * 1.4) % 1), 3);
           var zoom = 1 + beat * 0.12;
           ctx.save();
           ctx.translate(w / 2, h * 0.38);
           ctx.scale(zoom, zoom);
           ctx.strokeStyle = "rgba(52,211,153,0.75)";
           ctx.lineWidth = 3;
           ctx.beginPath(); ctx.arc(0, 0, w * 0.19, 0, Math.PI * 2); ctx.stroke();
           ctx.fillStyle = "rgba(52,211,153," + 0.12 + beat * 0.15 + ")";
           ctx.fill();
           ctx.fillStyle = "#34d399";
           ctx.font = "700 " + Math.round(w * 0.1) + "px 'Space Grotesk', sans-serif";
           ctx.textAlign = "center"; ctx.textBaseline = "middle";
           ctx.fillText("!?", 0, 2);
           ctx.restore();
           for (var i = 0; i < 6; i++) {
             var ang = t * 1.2 + i * Math.PI / 3;
             var rx = w / 2 + Math.cos(ang) * w * 0.3;
             var ry = h * 0.38 + Math.sin(ang) * w * 0.3;
             ctx.beginPath(); ctx.arc(rx, ry, 3, 0, Math.PI * 2);
             ctx.fillStyle = "rgba(52,211,153,0.35)";
             ctx.fill();
           }
         } },
    6: { words: ["FOLLOW", "FOR", "MORE", "DROPS."], bg: ["#1a1202", "#332404", "#0a0a0d"],
         draw: function (ctx, w, h, t) {
           ctx.save();
           ctx.translate(w / 2, h * 0.36);
           ctx.rotate(t * 0.5);
           for (var i = 0; i < 12; i++) {
             ctx.rotate(Math.PI / 6);
             ctx.strokeStyle = "rgba(245,158,11," + (i % 2 ? 0.14 : 0.3) + ")";
             ctx.lineWidth = 3;
             ctx.beginPath();
             ctx.moveTo(w * 0.12, 0);
             ctx.lineTo(w * 0.2, 0);
             ctx.stroke();
           }
           ctx.restore();
           var pulse = 1 + 0.06 * Math.sin(t * 3.2);
           var pw = w * 0.46 * pulse, ph = w * 0.12 * pulse;
           var py = h * 0.52 - ph / 2;
           ctx.fillStyle = "#f59e0b";
           if (ctx.roundRect) {
             ctx.beginPath(); ctx.roundRect(w / 2 - pw / 2, py, pw, ph, ph / 2); ctx.fill();
           } else {
             ctx.fillRect(w / 2 - pw / 2, py, pw, ph);
           }
           ctx.fillStyle = "#0a0a0a";
           ctx.font = "700 " + Math.round(w * 0.055) + "px 'Space Grotesk', sans-serif";
           ctx.textAlign = "center"; ctx.textBaseline = "middle";
           ctx.fillText("FOLLOW +", w / 2, py + ph / 2);
         } }
  };

  function initClipScenes() {
    var cards = [];
    document.querySelectorAll(".clip-canvas").forEach(function (canvas) {
      var ctx = canvas.getContext("2d");
      var w = canvas.width, h = canvas.height;
      var scene = SCENES[canvas.getAttribute("data-scene")] || SCENES[1];
      var state = { canvas: canvas, ctx: ctx, w: w, h: h, scene: scene, hover: false, active: false, p: 0 };
      cards.push(state);

      var clip = canvas.closest(".clip");
      if (clip) {
        clip.addEventListener("mouseenter", function () { state.hover = true; });
        clip.addEventListener("mouseleave", function () { state.hover = false; });
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          state.active = entries[0].isIntersecting;
        }, { threshold: 0.05 }).observe(canvas);
      } else { state.active = true; }
    });

    this.draw = function (t) {
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        if (!c.active) continue;
        var speed = c.hover ? 2 : 1;
        var lt = t * speed + i * 3.7;
        c.p = (c.p + 0.0012 * speed) % 1;

        var g = c.ctx.createLinearGradient(0, 0, 0, c.h);
        g.addColorStop(0, c.scene.bg[0]);
        g.addColorStop(0.55, c.scene.bg[1]);
        g.addColorStop(1, c.scene.bg[2]);
        c.ctx.fillStyle = g;
        c.ctx.fillRect(0, 0, c.w, c.h);

        if (c.hover) {
          var zoom = 1.03 + Math.sin(lt * 1.7) * 0.006;
          c.ctx.save();
          c.ctx.translate(c.w / 2, c.h / 2);
          c.ctx.scale(zoom, zoom);
          c.ctx.translate(-c.w / 2, -c.h / 2);
        }
        c.scene.draw(c.ctx, c.w, c.h, lt);
        if (c.hover) c.ctx.restore();

        drawCaptionBlock(c.ctx, c.w, c.h, c.scene.words, Math.floor(lt / 0.55) % 4, lt);
        drawProgressBar(c.ctx, c.w, c.h, c.p);
      }
    };
  }

  /* ------------------------------------------------------------
     8. EDIT BAY — waveform + playhead + timecode
  ------------------------------------------------------------ */
  function initEditBay() {
    var nle = document.getElementById("nle");
    var body = document.getElementById("nleBody");
    var playhead = document.getElementById("nlePlayhead");
    var timecode = document.getElementById("nleTimecode");
    var wave = document.getElementById("waveCanvas");
    if (!nle || !body || !playhead || !wave) return;
    playhead.style.transition = "none";

    var waveCtx = wave.getContext("2d");
    var wW = 0, wH = 64;
    var bars = [];
    var BAR_COUNT = 110;
    var seed = 7;
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < BAR_COUNT; i++) {
      var env = Math.sin((i / BAR_COUNT) * Math.PI);
      bars.push((0.15 + rand() * 0.85) * (0.35 + env * 0.65));
    }

    function resizeWave() {
      wW = wave.clientWidth || 600;
      wave.width = wW; wave.height = wH;
    }
    resizeWave();
    window.addEventListener("resize", resizeWave);

    var pos = 0.15;
    var hovering = false;
    var mouseX = 0;
    body.addEventListener("mousemove", function (e) {
      var r = body.getBoundingClientRect();
      mouseX = clamp((e.clientX - r.left) / r.width, 0, 1);
      hovering = true;
    });
    body.addEventListener("mouseleave", function () { hovering = false; });

    var visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }, { threshold: 0.05 }).observe(nle);
    }

    function formatTC(seconds) {
      var totalFrames = Math.floor(seconds * 30);
      var f = totalFrames % 30;
      var s = Math.floor(seconds) % 60;
      var m = Math.floor(seconds / 60) % 60;
      function pad(n) { return (n < 10 ? "0" : "") + n; }
      return "00:" + pad(m) + ":" + pad(s) + ":" + pad(f);
    }

    this.draw = function (t) {
      if (!visible) return;
      if (hovering) { pos = lerp(pos, mouseX, 0.18); }
      else { pos = (pos + 0.0011) % 1; }
      playhead.style.left = (pos * 100) + "%";
      if (timecode) timecode.textContent = formatTC(pos * 30);

      if (waveCtx) {
        waveCtx.clearRect(0, 0, wW, wH);
        var barW = wW / BAR_COUNT;
        for (var i = 0; i < BAR_COUNT; i++) {
          var played = i / BAR_COUNT <= pos;
          var wob = 1 + 0.12 * Math.sin(t * 5 + i * 0.7);
          var bh = bars[i] * (wH - 12) * wob;
          var x = i * barW + barW * 0.22;
          waveCtx.fillStyle = played ? "rgba(245,158,11,0.9)" : "rgba(255,255,255,0.16)";
          waveCtx.fillRect(x, (wH - bh) / 2, barW * 0.56, bh);
        }
      }
    };
  }

  /* ------------------------------------------------------------
     9. TILT + GLOW
  ------------------------------------------------------------ */
  function initTilt() {
    if (TOUCH || REDUCED) return;
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var maxTilt = el.classList.contains("plan") ? 5 : 8;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        var rotY = (px - 0.5) * maxTilt * 2;
        var rotX = (0.5 - py) * maxTilt * 2;
        el.style.transform = "rotateX(" + rotX + "deg) rotateY(" + rotY + "deg)";
        el.style.setProperty("--mx", px * 100 + "%");
        el.style.setProperty("--my", py * 100 + "%");
      });
      el.addEventListener("mouseleave", function () {
        el.style.transition = "transform .6s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "rotateX(0) rotateY(0)";
        setTimeout(function () { el.style.transition = ""; }, 600);
      });
    });
  }

  /* ------------------------------------------------------------
     10. QUOTES MARQUEE (duplicate for seamless loop)
  ------------------------------------------------------------ */
  function initQuotes() {
    var track = document.getElementById("quotesTrack");
    if (!track) return;
    track.innerHTML += track.innerHTML;
  }

  /* ------------------------------------------------------------
     11. FAQ (exclusive open)
  ------------------------------------------------------------ */
  function initFAQ() {
    var items = document.querySelectorAll(".faq-item");
    items.forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (item.open) {
          items.forEach(function (other) { if (other !== item) other.open = false; });
        }
      });
    });
  }

  /* ------------------------------------------------------------
     12. MOBILE MENU
  ------------------------------------------------------------ */
  function initMenu() {
    var toggle = document.getElementById("menuToggle");
    var nav = document.getElementById("mobileNav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      nav.setAttribute("aria-hidden", open ? "false" : "true");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ------------------------------------------------------------
     13. TOAST + COPY EMAIL + FORM
  ------------------------------------------------------------ */
  function toast(msg) {
    var el = document.getElementById("toast");
    var msgEl = document.getElementById("toastMessage");
    if (!el) return;
    if (msgEl) msgEl.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function initCopyEmail() {
    var btn = document.getElementById("copyEmail");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var email = KC.email || "kingcutsmedia@gmail.com";
      function done() { toast("Email copied — " + email); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { fallback(); });
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = email;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { toast(email); }
        document.body.removeChild(ta);
      }
    });
  }

  function initForm() {
    var form = document.getElementById("briefForm");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var valid = true;
      ["name", "contactHandle", "link"].forEach(function (id) {
        var input = document.getElementById(id);
        if (!input) return;
        var bad = !input.value.trim();
        input.parentElement.classList.toggle("err", bad);
        if (bad) valid = false;
      });
      if (!valid) { toast("Fill in name, handle and the video link"); return; }

      var name = document.getElementById("name").value.trim();
      var contact = document.getElementById("contactHandle").value.trim();
      var link = document.getElementById("link").value.trim();
      var pack = document.getElementById("package").value;
      var notes = document.getElementById("notes").value.trim();

      var subject = "King Cuts — " + pack;
      var body = "Name: " + name +
        "\nContact: " + contact +
        "\nPackage: " + pack +
        "\nVideo link: " + link +
        (notes ? "\n\nNotes: " + notes : "");
      window.location.href = "mailto:" + (KC.email || "kingcutsmedia@gmail.com") +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      toast("Opening your email app…");
    });
  }

  /* ------------------------------------------------------------
     14. BACK TO TOP
  ------------------------------------------------------------ */
  function initBackTop() {
    var btn = document.getElementById("backTop");
    if (!btn) return;
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    });
  }

  /* ------------------------------------------------------------
     MASTER BOOT + rAF LOOP
  ------------------------------------------------------------ */
  var heroFX = new initHeroParticles();
  var clipFX = new initClipScenes();
  var bayFX = new initEditBay();

  function masterLoop(now) {
    var t = now / 1000;
    heroFX.draw(t);
    clipFX.draw(t);
    bayFX.draw(t);
    requestAnimationFrame(masterLoop);
  }

  document.addEventListener("DOMContentLoaded", function () {
    splitText();
    initPreloader();
    initScrollFX();
    initReveals();
    initCounters();
    initCursor();
    initMagnetic();
    initTilt();
    initQuotes();
    initFAQ();
    initMenu();
    initCopyEmail();
    initForm();
    initBackTop();
    requestAnimationFrame(masterLoop);
  });
})();
