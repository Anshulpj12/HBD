/* ==========================================================================
   Dipti's Birthday Sanctuary — Parachute Drop & Cake Stage (DW.ParachuteScene)
   Owner: Builder C
   Full-bleed responsive HTML5 Canvas 2D renderer for Acts I–III:
   - Dawn sage-pine intro with swaying ferns & golden pollen motes
   - 5-gore pastel balloon parachute + dynamic catenary cords + ribbons
   - Articulated bunny Pip with dual spring-damper ears & blinking eyes
   - 3-tier frosted birthday cake with DIPTI bunting & 5 wind-reactive candles
   - Click, horizontal swipe, hold-blow, and opt-in microphone blow-out
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = (root.DiptiWorld = root.DiptiWorld || {});

  /* ---------- Canonical Virtual Constants ---------- */
  var GROUND_Y = 230;
  var CANDLE_XS = [-32, -16, 0, 16, 32];
  var CANDLE_COLORS = ['#A9D5BA', '#F4A599', '#FCE9B6', '#B9DCE8', '#F2C1CF'];
  var GORE_COLORS = ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF'];
  var PETAL_COLORS = ['#F4A599', '#F7C6D2', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#FFF7E8'];
  var BUNTING_LETTERS = ['D', 'I', 'P', 'T', 'I'];
  var BUNTING_COLORS = ['#F7C6D2', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F4A599'];

  var DROP_DURATION = 5.8;
  var TOUCHDOWN_T = 3.85;
  var DETACH_T = 4.05;
  var PIP_HOP_START = 4.08;
  var PIP_HOP_END = 4.86;
  var BANNER_T = 4.9;
  var PIP_REST_X = -128;
  var PIP_REST_Y = 224;

  var REDUCED_DROP_DURATION = 0.9;

  /* ---------- Math Helpers ---------- */
  function clamp(v, min, max) { return v < min ? min : (v > max ? max : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function easeInOutQuad(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function easeOutBack(t) {
    t = clamp(t, 0, 1);
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function isReducedMotion() {
    if (DW.env && typeof DW.env.reducedMotion === 'boolean') return DW.env.reducedMotion;
    if (typeof root.matchMedia === 'function') {
      return root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  }

  function safeAudioSfx(name, opts) {
    if (DW.Audio && typeof DW.Audio.playSfx === 'function') {
      try { DW.Audio.playSfx(name, opts); } catch (e) {}
    }
  }

  /* Deterministic local pseudo-random so flora tufts never jitter */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Pre-built Static Scenery Seeds ---------- */
  function buildPollen() {
    var r = mulberry32(202601);
    var arr = [];
    for (var i = 0; i < 42; i++) {
      arr.push({
        nx: r(),
        ny: r(),
        r: 1.4 + r() * 2.8,
        speedY: 0.008 + r() * 0.016,
        swayAmp: 0.008 + r() * 0.02,
        swayFreq: 0.35 + r() * 0.7,
        phase: r() * Math.PI * 2,
        alpha: 0.25 + r() * 0.55
      });
    }
    return arr;
  }

  function buildMeadowFlora() {
    var r = mulberry32(990412);
    var arr = [];
    for (var i = 0; i < 64; i++) {
      var x = (r() - 0.5) * 1800;
      /* Keep small clear halo right beneath the cake platter */
      if (Math.abs(x) < 102) continue;
      arr.push({
        x: x,
        dy: 8 + r() * 140,
        kind: r() < 0.52 ? 'tuft' : (r() < 0.76 ? 'daisy' : (r() < 0.9 ? 'buttercup' : 'clover')),
        s: 0.7 + r() * 0.65,
        phase: r() * Math.PI * 2
      });
    }
    return arr;
  }

  function buildClouds() {
    return [
      { x: -580, y: -230, s: 1.05, speed: 9.5, a: 0.78 },
      { x: -160, y: -275, s: 0.78, speed: 7.2, a: 0.66 },
      { x: 240,  y: -210, s: 1.15, speed: 8.6, a: 0.74 },
      { x: 640,  y: -265, s: 0.88, speed: 6.4, a: 0.62 },
      { x: -40,  y: -140, s: 0.68, speed: 11.2, a: 0.45 }
    ];
  }

  /* ---------- Seamless Hill Height ---------- */
  function hillY(vx) {
    var u = clamp(vx / 820, -1, 1);
    return GROUND_Y + (1 - Math.cos(u * Math.PI * 0.52)) * 48;
  }

  /* ---------- Pre-baked Offscreen Candle Flame Aura Sprite ---------- */
  var _candleAuraSprite = null;
  function getCandleAuraSprite() {
    if (_candleAuraSprite !== null) return _candleAuraSprite;
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      _candleAuraSprite = false;
      return false;
    }
    try {
      var size = 64;
      var half = size * 0.5;
      var off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      var octx = off.getContext && off.getContext('2d');
      if (!octx) {
        _candleAuraSprite = false;
        return false;
      }
      var grad = octx.createRadialGradient(half, half, 1, half, half, half);
      grad.addColorStop(0, 'rgba(255, 224, 130, 0.52)');
      grad.addColorStop(0.55, 'rgba(255, 184, 96, 0.18)');
      grad.addColorStop(1, 'rgba(255, 184, 96, 0)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
      _candleAuraSprite = off;
      return off;
    } catch (e) {
      _candleAuraSprite = false;
      return false;
    }
  }

  /* ==========================================================================
     Shared 3-Tier Frosted Birthday Cake Helper (Exported for world-render.js)
     Draws around platter base center (x, y) in canonical virtual units.
     ========================================================================== */
  function drawSharedCake(ctx, x, y, scale, time, litFlags, opts) {
    opts = opts || {};
    var windTilt = typeof opts.windTilt === 'number' ? opts.windTilt : 0;
    var sqX = typeof opts.scaleX === 'number' ? opts.scaleX : 1;
    var sqY = typeof opts.scaleY === 'number' ? opts.scaleY : 1;
    var flags = Array.isArray(litFlags) ? litFlags : [true, true, true, true, true];
    var t = time || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * sqX, scale * sqY);

    var outline = '#5B493E';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* ---- Porcelain & Gold Scalloped Pedestal Platter ---- */
    /* Foot base */
    ctx.fillStyle = '#E8DCC8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -1, 36, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Pedestal stem */
    ctx.fillStyle = '#F7F1E5';
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.quadraticCurveTo(-12, -10, -24, -15);
    ctx.lineTo(24, -15);
    ctx.quadraticCurveTo(12, -10, 18, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* Scalloped platter dish */
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.ellipse(0, -17, 94, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C99A4E';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    /* Inner gold rim accent */
    ctx.strokeStyle = 'rgba(201, 154, 78, 0.45)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(0, -18, 86, 11.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    /* Subtle scallop pearls around front rim */
    ctx.fillStyle = '#F2D694';
    for (var sp = -72; sp <= 72; sp += 18) {
      var arcY = -17 + Math.sqrt(Math.max(0, 1 - (sp / 94) * (sp / 94))) * 14.2;
      ctx.beginPath();
      ctx.arc(sp, arcY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ---- Tier 1 (Bottom): Vanilla Buttercream + Blush Piping + Berries ---- */
    var t1w = 78, t1Bot = -19, t1Top = -64;
    ctx.fillStyle = '#FFF7E8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-t1w, t1Bot);
    ctx.lineTo(-t1w, t1Top);
    ctx.quadraticCurveTo(0, t1Top - 10, t1w, t1Top);
    ctx.lineTo(t1w, t1Bot);
    ctx.quadraticCurveTo(0, t1Bot + 15, -t1w, t1Bot);
    ctx.closePath();
    ctx.fill();

    /* Right warm side shading */
    var sh1 = ctx.createLinearGradient(-t1w, 0, t1w, 0);
    sh1.addColorStop(0, 'rgba(255,255,255,0.28)');
    sh1.addColorStop(0.55, 'rgba(255,255,255,0)');
    sh1.addColorStop(1, 'rgba(210,180,145,0.34)');
    ctx.fillStyle = sh1;
    ctx.fill();
    ctx.stroke();

    /* Blush buttercream piping scallops along bottom rim */
    ctx.fillStyle = '#F4B6C2';
    ctx.strokeStyle = '#C97C8D';
    ctx.lineWidth = 0.85;
    for (var p1 = -68; p1 <= 68; p1 += 13.6) {
      var py1 = t1Bot + (1 - (p1 / t1w) * (p1 / t1w)) * 8.2;
      ctx.beginPath();
      ctx.arc(p1, py1, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    /* Tiny strawberries & mint leaves on Tier 1 */
    var berryXs = [-48, -18, 16, 48];
    for (var bi = 0; bi < berryXs.length; bi++) {
      var bx = berryXs[bi];
      var by = t1Bot - 1.5 + (1 - (bx / t1w) * (bx / t1w)) * 6;
      /* Mint leaf */
      ctx.fillStyle = '#6FA684';
      ctx.beginPath();
      ctx.ellipse(bx - 5, by - 4, 4.5, 2.2, -0.5, 0, Math.PI * 2);
      ctx.ellipse(bx + 5, by - 4, 4.5, 2.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      /* Berry body */
      ctx.fillStyle = '#DF5F6F';
      ctx.beginPath();
      ctx.moveTo(bx, by + 3.5);
      ctx.quadraticCurveTo(bx - 5.5, by - 2, bx, by - 7.5);
      ctx.quadraticCurveTo(bx + 5.5, by - 2, bx, by + 3.5);
      ctx.fill();
      /* Specular & seed ticks */
      ctx.fillStyle = '#FCE9B6';
      ctx.fillRect(bx - 1.5, by - 3.5, 1.1, 1.6);
      ctx.fillRect(bx + 1.2, by - 1.8, 1.1, 1.6);
    }

    /* Top surface ellipse of Tier 1 */
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.ellipse(0, t1Top, t1w, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(91, 73, 62, 0.35)';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    /* ---- Tier 2 (Middle): Strawberry Glaze + Wavy Ivory Drips + Gold Pearls ---- */
    var t2w = 59, t2Bot = -62, t2Top = -101;
    ctx.fillStyle = '#F5C4CE';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-t2w, t2Bot);
    ctx.lineTo(-t2w, t2Top);
    ctx.quadraticCurveTo(0, t2Top - 8, t2w, t2Top);
    ctx.lineTo(t2w, t2Bot);
    ctx.quadraticCurveTo(0, t2Bot + 11, -t2w, t2Bot);
    ctx.closePath();
    ctx.fill();

    var sh2 = ctx.createLinearGradient(-t2w, 0, t2w, 0);
    sh2.addColorStop(0, 'rgba(255,255,255,0.28)');
    sh2.addColorStop(0.55, 'rgba(255,255,255,0)');
    sh2.addColorStop(1, 'rgba(195,112,130,0.32)');
    ctx.fillStyle = sh2;
    ctx.fill();
    ctx.stroke();

    /* Lush wavy ivory frosting drips */
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.moveTo(-t2w, t2Top);
    ctx.quadraticCurveTo(0, t2Top - 10, t2w, t2Top);
    ctx.lineTo(t2w, t2Top + 12);
    ctx.bezierCurveTo(48, t2Top + 16, 44, t2Top + 26, 36, t2Top + 25);
    ctx.bezierCurveTo(28, t2Top + 24, 27, t2Top + 10, 19, t2Top + 14);
    ctx.bezierCurveTo(10, t2Top + 18, 9, t2Top + 31, 0, t2Top + 29);
    ctx.bezierCurveTo(-9, t2Top + 27, -11, t2Top + 13, -19, t2Top + 14);
    ctx.bezierCurveTo(-28, t2Top + 15, -29, t2Top + 27, -38, t2Top + 25);
    ctx.bezierCurveTo(-47, t2Top + 23, -49, t2Top + 12, -t2w, t2Top + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 152, 130, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    /* Champagne gold sugar pearls along Tier 2 base */
    ctx.fillStyle = '#E8C67A';
    ctx.strokeStyle = '#B8893D';
    ctx.lineWidth = 0.6;
    for (var gp = -50; gp <= 50; gp += 12.5) {
      var gy = t2Bot + 2 + (1 - (gp / t2w) * (gp / t2w)) * 5.2;
      ctx.beginPath();
      ctx.arc(gp, gy, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    /* ---- Tier 3 (Top): Honey-Lemon Cream + Gold 'D' Monogram ---- */
    var t3w = 43, t3Bot = -100, t3Top = -132;
    ctx.fillStyle = '#FCE9B6';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-t3w, t3Bot);
    ctx.lineTo(-t3w, t3Top);
    ctx.quadraticCurveTo(0, t3Top - 7, t3w, t3Top);
    ctx.lineTo(t3w, t3Bot);
    ctx.quadraticCurveTo(0, t3Bot + 8, -t3w, t3Bot);
    ctx.closePath();
    ctx.fill();

    var sh3 = ctx.createLinearGradient(-t3w, 0, t3w, 0);
    sh3.addColorStop(0, 'rgba(255,255,255,0.34)');
    sh3.addColorStop(0.55, 'rgba(255,255,255,0)');
    sh3.addColorStop(1, 'rgba(204,162,88,0.28)');
    ctx.fillStyle = sh3;
    ctx.fill();
    ctx.stroke();

    /* Top surface of Tier 3 */
    ctx.fillStyle = '#FFF7DE';
    ctx.beginPath();
    ctx.ellipse(0, t3Top, t3w, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 154, 78, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    /* Gold piped pearl rim under Tier 3 */
    ctx.fillStyle = '#E5BE6D';
    for (var bp = -36; bp <= 36; bp += 9) {
      var bby = t3Bot + 1 + (1 - (bp / t3w) * (bp / t3w)) * 4;
      ctx.beginPath();
      ctx.arc(bp, bby, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Gold ornate 'D' monogram plaque on front face */
    ctx.fillStyle = 'rgba(255, 251, 240, 0.85)';
    ctx.strokeStyle = '#C99A4E';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, -114, 11, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B07D2B';
    ctx.font = 'italic 600 14.5px Georgia, "Palatino Linotype", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('D', 0.4, -113.2);

    /* ---- Waving DIPTI Twin-Pick Bunting (arched cleanly above flames) ---- */
    var breeze = Math.sin(t * 2.1) * 2.8 + windTilt * 5;
    var poleLX = -52, poleRX = 52;
    var poleTopY = -218;

    /* Slim gold/wood picks behind cake edge */
    ctx.strokeStyle = '#A88255';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-40, t3Top + 2);
    ctx.lineTo(poleLX + breeze * 0.18, poleTopY);
    ctx.moveTo(40, t3Top + 2);
    ctx.lineTo(poleRX + breeze * 0.18, poleTopY);
    ctx.stroke();

    /* Gold knob finials */
    ctx.fillStyle = '#E8C67A';
    ctx.beginPath();
    ctx.arc(poleLX + breeze * 0.18, poleTopY, 2.7, 0, Math.PI * 2);
    ctx.arc(poleRX + breeze * 0.18, poleTopY, 2.7, 0, Math.PI * 2);
    ctx.fill();

    /* Sagging linen string */
    var sagY = -207 + Math.sin(t * 2.7) * 1.4;
    ctx.strokeStyle = '#8F7B64';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(poleLX + breeze * 0.18, poleTopY + 1);
    ctx.quadraticCurveTo(breeze * 0.45, sagY, poleRX + breeze * 0.18, poleTopY + 1);
    ctx.stroke();

    /* 5 Pastel Pennant Flags spelling DIPTI */
    for (var fi = 0; fi < 5; fi++) {
      var u = (fi + 0.5) / 5;
      var qx = (1 - u) * (1 - u) * (poleLX + breeze * 0.18) +
               2 * (1 - u) * u * (breeze * 0.45) +
               u * u * (poleRX + breeze * 0.18);
      var qy = (1 - u) * (1 - u) * (poleTopY + 1) +
               2 * (1 - u) * u * sagY +
               u * u * (poleTopY + 1);
      var flagSwing = Math.sin(t * 3.1 + fi * 0.65) * 0.08 + windTilt * 0.22;

      ctx.save();
      ctx.translate(qx, qy);
      ctx.rotate(flagSwing);
      ctx.fillStyle = BUNTING_COLORS[fi];
      ctx.strokeStyle = 'rgba(91, 73, 62, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-7.2, 0);
      ctx.lineTo(7.2, 0);
      ctx.lineTo(0, 14.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38423B';
      ctx.font = '700 8.5px "Avenir Next", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(BUNTING_LETTERS[fi], 0, 5.2);
      ctx.restore();
    }

    /* ---- 5 Striped Pastel Candles at [-32, -16, 0, 16, 32] ---- */
    for (var ci = 0; ci < CANDLE_XS.length; ci++) {
      var cx = CANDLE_XS[ci];
      var baseCy = t3Top - 1.5;
      var cH = 24;
      var cW = 6.2;
      var lit = flags[ci] !== false;

      /* Candle body */
      ctx.fillStyle = CANDLE_COLORS[ci];
      ctx.strokeStyle = 'rgba(91, 73, 62, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.rect(cx - cW / 2, baseCy - cH, cW, cH);
      ctx.fill();
      ctx.stroke();

      /* Diagonal candy stripes */
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - cW / 2, baseCy - cH, cW, cH);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.6;
      for (var sy = -4; sy < cH + 6; sy += 6) {
        ctx.beginPath();
        ctx.moveTo(cx - cW / 2 - 1, baseCy - sy);
        ctx.lineTo(cx + cW / 2 + 1, baseCy - sy - 4.5);
        ctx.stroke();
      }
      ctx.restore();

      /* Rounded cream wax drip top */
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(cx, baseCy - cH, cW / 2, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Wick */
      ctx.strokeStyle = '#3C322A';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, baseCy - cH);
      ctx.lineTo(cx + (lit ? windTilt * 1.4 : 0), baseCy - cH - 4.5);
      ctx.stroke();

      /* Wind-reactive 3-layer flame (zero shadowBlur!) */
      if (lit) {
        var fBaseX = cx + windTilt * 1.4;
        var fBaseY = baseCy - cH - 4.2;
        var flicker = Math.sin(t * 14 + ci * 2.1) * 0.14 + Math.cos(t * 23 + ci) * 0.08;
        var tilt = windTilt * 0.72 + Math.sin(t * 6.5 + ci * 1.7) * 0.09;
        var stretch = 1 + Math.abs(windTilt) * 0.35 + flicker * 0.18;

        ctx.save();
        ctx.translate(fBaseX, fBaseY);

        /* Soft radial warm glow aura (pre-baked offscreen sprite; zero per-frame createRadialGradient) */
        var glowR = 16 + flicker * 3;
        var auraX = tilt * 6;
        var auraY = -7;
        var auraSprite = getCandleAuraSprite();
        if (auraSprite) {
          ctx.drawImage(auraSprite, auraX - glowR, auraY - glowR, glowR * 2, glowR * 2);
        } else {
          ctx.fillStyle = 'rgba(255, 184, 96, 0.12)';
          ctx.beginPath();
          ctx.arc(auraX, auraY, glowR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 224, 130, 0.24)';
          ctx.beginPath();
          ctx.arc(auraX, auraY, glowR * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.rotate(clamp(tilt, -0.78, 0.78));
        ctx.scale(1 - Math.abs(windTilt) * 0.12, stretch);

        /* Outer peach-amber flame */
        ctx.fillStyle = '#F79D4C';
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.quadraticCurveTo(-5.2, -5.2, 0, -14.2);
        ctx.quadraticCurveTo(5.2, -5.2, 0, 1);
        ctx.fill();

        /* Mid warm gold teardrop */
        ctx.fillStyle = '#FFD363';
        ctx.beginPath();
        ctx.moveTo(0, -0.2);
        ctx.quadraticCurveTo(-3.4, -4.4, 0, -10.8);
        ctx.quadraticCurveTo(3.4, -4.4, 0, -0.2);
        ctx.fill();

        /* Bright cream-white inner core */
        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.moveTo(0, -1.2);
        ctx.quadraticCurveTo(-1.8, -3.5, 0, -6.5);
        ctx.quadraticCurveTo(1.8, -3.5, 0, -1.2);
        ctx.fill();

        ctx.restore();
      }
    }

    ctx.restore();
  }

  /* ==========================================================================
     Scene Engine State
     ========================================================================== */
  var _canvas = null;
  var _ctx = null;
  var _vw = 1280;
  var _vh = 720;
  var _dpr = 1;
  var _resizeObserver = null;
  var _boundPointerDown = null;
  var _boundPointerMove = null;
  var _boundPointerUp = null;
  var _boundPointerCancel = null;

  var _pollen = buildPollen();
  var _flora = buildMeadowFlora();
  var _clouds = buildClouds();

  /* Mode & timeline */
  var _mode = 'intro'; /* 'intro' | 'drop' | 'cake' | 'fadeout' */
  var _phase = 'intro'; /* 'intro' | 'drop' | 'cake_idle' | 'celebrating' | 'fadeout' */
  var _time = 0;
  var _dropTime = 0;
  var _dropDone = false;
  var _touchdownFired = false;
  var _detachFired = false;
  var _allBlownFired = false;
  var _stageAlpha = 1;
  var _fadeOutCb = null;
  var _fadeElapsed = 0;

  /* Sky crossfade (0 = dawn sage-pine, 1 = airy morning meadow) */
  var _skyBlend = 0;

  /* Pointer parallax for Act I ferns & swipe tracking for candles */
  var _pointerNX = 0;
  var _pointerNY = 0;
  var _pointerSmoothX = 0;
  var _pointerSmoothY = 0;
  var _swipeActive = false;
  var _swipeStartX = 0;
  var _swipeStartY = 0;
  var _swipeLastX = 0;
  var _swipeLastY = 0;
  var _swipeLastT = 0;
  var _swipeVx = 0;
  var _swipeMoved = 0;

  /* Candles & blow physics */
  var _candlesLit = [true, true, true, true, true];
  var _blowForce = 0;
  var _swipeGust = 0;
  var _holdBlowTimer = 0;
  var _extinguishTimers = [];

  /* Banner & speech bubble */
  var _bannerVisible = false;
  var _pipBubble = '';
  var _pipCheering = false;

  /* Pip spring-damper ears (k=58, c=6.2) & blink & hop */
  var _earL = { angle: -0.08, vel: 0 };
  var _earR = { angle: 0.08, vel: 0 };
  var _prevPendX = 0;
  var _prevPendY = 0;
  var _blinkTimer = 2.6;
  var _blinkState = 0;
  var _pipBounce = 0;
  var _pipBounceVel = 0;

  /* Shockwave ring & particles */
  var _shockwave = { active: false, r: 0, alpha: 0 };
  var _particles = [];

  /* Mic blow state */
  var _micActive = false;
  var _micStream = null;
  var _micAudioCtx = null;
  var _micSource = null;
  var _micAnalyser = null;
  var _micData = null;
  var _micCb = null;

  /* Cached transform metrics */
  var _metrics = {
    scale: 1,
    cx: 640,
    cy: 360,
    cakeBaseX: 640,
    cakeBaseY: 570,
    candleScreenRects: [],
    pipScreenPos: { x: 520, y: 560, headX: 520, headY: 485 },
    stageAlpha: 1
  };

  /* ---------- Layout Metrics Calculation ---------- */
  function computeViewportTransform() {
    var aspect = _vw / Math.max(1, _vh);
    var isPortrait = aspect < 0.8;
    var scale = isPortrait
      ? Math.min(_vw / 620, _vh / 860)
      : Math.min(_vw / 1000, _vh / 760);
    scale = clamp(scale, 0.36, 1.45);
    var cx = _vw * 0.5;
    var cy = _vh * (isPortrait ? 0.545 : 0.50);
    return { scale: scale, cx: cx, cy: cy, isPortrait: isPortrait };
  }

  function toScreenX(vx, tr) { return tr.cx + vx * tr.scale; }
  function toScreenY(vy, tr) { return tr.cy + vy * tr.scale; }

  function getAct3Copy() {
    return (DW.Data && DW.Data.INTRO_COPY && DW.Data.INTRO_COPY.act3) || {};
  }

  function updateMetricsCache(cakeVX, cakeVY, pipVX, pipVY) {
    var tr = computeViewportTransform();
    var cBaseX = toScreenX(cakeVX, tr);
    var cBaseY = toScreenY(cakeVY, tr);
    var hitW = Math.min(15.6 * tr.scale, 30);
    var hitH = clamp(66 * tr.scale, 46, 84);
    var rects = [];

    for (var i = 0; i < CANDLE_XS.length; i++) {
      var cxScreen = toScreenX(cakeVX + CANDLE_XS[i], tr);
      var cyScreen = toScreenY(cakeVY - 150, tr);
      var rLeft = cxScreen - hitW * 0.5;
      var rTop = cyScreen - hitH * 0.58;
      rects.push({
        index: i,
        left: rLeft,
        top: rTop,
        x: rLeft,
        y: rTop,
        width: hitW,
        height: hitH,
        cx: cxScreen,
        cy: cyScreen,
        lit: _candlesLit[i]
      });
    }

    var pSX = toScreenX(pipVX, tr);
    var pSY = toScreenY(pipVY, tr);

    _metrics = {
      scale: tr.scale,
      cx: tr.cx,
      cy: tr.cy,
      cakeBaseX: cBaseX,
      cakeBaseY: cBaseY,
      candleScreenRects: rects,
      pipScreenPos: {
        x: pSX,
        y: pSY,
        headX: pSX,
        headY: pSY - 84 * tr.scale
      },
      stageAlpha: _stageAlpha
    };
  }

  /* ---------- Particle Spawners ---------- */
  function spawnConfettiBurst(vx, vy, count, power) {
    var pow = power || 1;
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
      var spd = (120 + Math.random() * 240) * pow;
      _particles.push({
        kind: Math.random() < 0.6 ? 'petal' : 'confetti',
        x: vx + (Math.random() - 0.5) * 44,
        y: vy + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        gravity: 210 + Math.random() * 120,
        drag: 0.985,
        size: 5 + Math.random() * 5.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
        life: 0,
        maxLife: 1.55 + Math.random() * 1.15
      });
    }
  }

  function spawnCandleSmokeAndEmbers(candleIndex) {
    var cx = CANDLE_XS[candleIndex] || 0;
    var baseY = GROUND_Y - 159;

    /* Curling ivory smoke wisps */
    for (var i = 0; i < 8; i++) {
      _particles.push({
        kind: 'smoke',
        x: cx + (Math.random() - 0.5) * 4,
        y: baseY - i * 2.5,
        vx: 10 + Math.random() * 24 + _swipeGust * 40,
        vy: -26 - Math.random() * 30,
        gravity: -10,
        drag: 0.97,
        size: 4 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        color: '#F7F3EA',
        life: 0,
        maxLife: 1.15 + Math.random() * 0.75
      });
    }

    /* Tiny gold ember sparks */
    for (var e = 0; e < 5; e++) {
      var ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
      var spd = 45 + Math.random() * 75;
      _particles.push({
        kind: 'ember',
        x: cx,
        y: baseY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 15,
        gravity: 160,
        drag: 0.96,
        size: 1.8 + Math.random() * 1.8,
        color: e % 2 === 0 ? '#FFE28A' : '#FFAD5A',
        life: 0,
        maxLife: 0.42 + Math.random() * 0.35
      });
    }
  }

  function spawnHeart(vx, vy) {
    _particles.push({
      kind: 'heart',
      x: vx,
      y: vy,
      vx: (Math.random() - 0.5) * 16,
      vy: -42 - Math.random() * 14,
      gravity: 0,
      drag: 0.99,
      size: 11,
      phase: Math.random() * Math.PI * 2,
      color: '#E97C92',
      life: 0,
      maxLife: 1.55
    });
  }

  /* ---------- Clear Pending Extinguish Stagger Timers ---------- */
  function clearExtinguishTimers() {
    for (var i = 0; i < _extinguishTimers.length; i++) {
      clearTimeout(_extinguishTimers[i]);
    }
    _extinguishTimers = [];
  }

  /* ---------- Public: Candle Blowing & Mic ---------- */
  function getBlownCount() {
    var count = 0;
    for (var i = 0; i < _candlesLit.length; i++) {
      if (!_candlesLit[i]) count++;
    }
    return count;
  }

  function checkAllBlownCelebration() {
    if (_allBlownFired) return;
    if (getBlownCount() < 5) return;

    _allBlownFired = true;
    _phase = 'celebrating';
    _pipCheering = true;
    _pipBubble = getAct3Copy().pipWishMade || "Whoa — that's a good one!";
    _pipBounceVel = -190;
    _earL.vel -= 7;
    _earR.vel += 7;
    spawnConfettiBurst(0, GROUND_Y - 125, 64, 1.15);
    spawnHeart(PIP_REST_X + 10, PIP_REST_Y - 84);
    spawnHeart(PIP_REST_X - 18, PIP_REST_Y - 78);
    safeAudioSfx('sparkle', { strength: 1.1 });
    safeAudioSfx('chime', { strength: 0.95 });
    disableMicBlow();

    if (DW.emit) {
      try { DW.emit('cake:allBlown', { blownCount: 5 }); } catch (e) {}
    }
  }

  function extinguishCandle(index) {
    if (typeof index !== 'number' || index < 0 || index > 4) return false;
    if (!_candlesLit[index]) return false;

    _candlesLit[index] = false;
    spawnCandleSmokeAndEmbers(index);
    safeAudioSfx('blow', { strength: 0.65, pan: (index - 2) * 0.16 });
    _earL.vel += 2.2;
    _earR.vel += 1.6;
    _swipeGust = Math.max(_swipeGust, 0.55);

    if (DW.emit) {
      try { DW.emit('cake:candleBlown', { index: index, blownCount: getBlownCount() }); } catch (e) {}
    }
    checkAllBlownCelebration();
    return true;
  }

  function extinguishAll() {
    clearExtinguishTimers();
    var delay = 0;
    var any = false;
    for (var i = 0; i < 5; i++) {
      if (_candlesLit[i]) {
        any = true;
        (function (idx, d) {
          var id = setTimeout(function () {
            extinguishCandle(idx);
          }, d);
          _extinguishTimers.push(id);
        })(i, delay);
        delay += isReducedMotion() ? 60 : 180;
      }
    }
    return any;
  }

  function setBlowInput(force) {
    _blowForce = clamp(isFinite(force) ? force : 0, 0, 1);
  }

  function disableMicBlow() {
    var wasActive = _micActive;
    _micActive = false;

    if (_micStream) {
      try {
        var tracks = _micStream.getTracks();
        for (var i = 0; i < tracks.length; i++) {
          tracks[i].stop();
        }
      } catch (e) {}
      _micStream = null;
    }
    if (_micSource) {
      try { _micSource.disconnect(); } catch (e) {}
      _micSource = null;
    }
    if (_micAudioCtx) {
      try {
        var p = _micAudioCtx.close();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
      _micAudioCtx = null;
    }
    _micAnalyser = null;
    _micData = null;

    if (wasActive && _micCb) {
      try { _micCb({ active: false, supported: true, error: null, level: 0, blown: getBlownCount() }); } catch (e) {}
    }
    _micCb = null;
  }

  function enableMicBlow(cb) {
    _micCb = typeof cb === 'function' ? cb : null;

    var hasMedia = root.navigator &&
      root.navigator.mediaDevices &&
      typeof root.navigator.mediaDevices.getUserMedia === 'function';
    var AudioCtx = root.AudioContext || root.webkitAudioContext;

    if (!hasMedia || !AudioCtx) {
      if (_micCb) _micCb({ active: false, supported: false, error: 'Microphone not supported in this browser.', level: 0, blown: getBlownCount() });
      return Promise.resolve(false);
    }

    if (_micActive) {
      disableMicBlow();
      return Promise.resolve(false);
    }

    return root.navigator.mediaDevices.getUserMedia({ audio: true })
      .then(function (stream) {
        if (_phase === 'fadeout' || _allBlownFired || !_canvas) {
          stream.getTracks().forEach(function (t) { t.stop(); });
          return false;
        }
        try {
          _micStream = stream;
          _micAudioCtx = new AudioCtx();
          if (_micAudioCtx.state === 'suspended') {
            _micAudioCtx.resume().catch(function () {});
          }
          _micSource = _micAudioCtx.createMediaStreamSource(stream);
          _micAnalyser = _micAudioCtx.createAnalyser();
          _micAnalyser.fftSize = 256;
          _micAnalyser.smoothingTimeConstant = 0.55;
          _micSource.connect(_micAnalyser);
          _micData = new Uint8Array(_micAnalyser.frequencyBinCount);
          _micActive = true;
          if (_micCb) _micCb({ active: true, supported: true, error: null, level: 0, blown: getBlownCount() });
          return true;
        } catch (err) {
          disableMicBlow();
          if (cb) cb({ active: false, supported: true, error: 'Could not start microphone listener.', level: 0, blown: getBlownCount() });
          return false;
        }
      })
      .catch(function (err) {
        disableMicBlow();
        if (cb) {
          cb({
            active: false,
            supported: true,
            error: (err && err.name === 'NotAllowedError')
              ? 'Microphone permission declined — try swiping or clicking the button.'
              : 'Microphone unavailable — try swiping or clicking the button.',
            level: 0,
            blown: getBlownCount()
          });
        }
        return false;
      });
  }

  /* ---------- Mode & Lifecycle ---------- */
  function resetCakeState() {
    clearExtinguishTimers();
    _candlesLit = [true, true, true, true, true];
    _allBlownFired = false;
    _pipCheering = false;
    _blowForce = 0;
    _swipeGust = 0;
    _holdBlowTimer = 0;
    _bannerVisible = false;
    _pipBubble = '';
    _touchdownFired = false;
    _detachFired = false;
    _shockwave.active = false;
    _particles = [];
    _earL = { angle: -0.08, vel: 0 };
    _earR = { angle: 0.08, vel: 0 };
    _pipBounce = 0;
    _pipBounceVel = 0;
  }

  function setMode(mode) {
    if (mode === 'intro') {
      _mode = 'intro';
      _phase = 'intro';
      _skyBlend = 0;
      _stageAlpha = 1;
      _fadeOutCb = null;
      disableMicBlow();
      clearExtinguishTimers();
    } else if (mode === 'drop') {
      startDrop();
    } else if (mode === 'cake') {
      startCakeIdle();
    } else if (mode === 'fadeout') {
      _mode = 'fadeout';
      _phase = 'fadeout';
      _fadeElapsed = 0;
      disableMicBlow();
    }
  }

  function startDrop(opts) {
    opts = opts || {};
    resetCakeState();
    _mode = 'drop';
    _phase = 'drop';
    _dropTime = 0;
    _dropDone = false;
    _stageAlpha = 1;
    _fadeOutCb = null;
    if (opts.instantSky) _skyBlend = 1;
  }

  function startCakeIdle() {
    resetCakeState();
    _mode = 'cake';
    _phase = 'cake_idle';
    _dropTime = isReducedMotion() ? REDUCED_DROP_DURATION : DROP_DURATION;
    _dropDone = true;
    _touchdownFired = true;
    _detachFired = true;
    _skyBlend = 1;
    _stageAlpha = 1;
    _bannerVisible = true;
    _pipBubble = getAct3Copy().pipDelivery || 'Special delivery for Dipti! Make a wish.';
  }

  function triggerTransitionOut(cb) {
    disableMicBlow();
    clearExtinguishTimers();
    _mode = 'fadeout';
    _phase = 'fadeout';
    _fadeElapsed = 0;
    _fadeOutCb = typeof cb === 'function' ? cb : null;
  }

  /* ---------- Canvas Resize & Mounting ---------- */
  function resize(vw, vh, dpr) {
    _vw = Math.max(240, vw || root.innerWidth || 1280);
    _vh = Math.max(240, vh || root.innerHeight || 720);
    _dpr = Math.min(2, dpr || (DW.env && DW.env.dpr) || root.devicePixelRatio || 1);

    if (_canvas) {
      _canvas.width = Math.round(_vw * _dpr);
      _canvas.height = Math.round(_vh * _dpr);
      _canvas.style.width = _vw + 'px';
      _canvas.style.height = _vh + 'px';
    }
    updateMetricsCache(0, GROUND_Y, PIP_REST_X, PIP_REST_Y);
  }

  function getCanvasLocalPoint(ev) {
    var rect = _canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  function checkPointerSwipeCandles(x0, y0, x1, y1, vx) {
    if (_phase !== 'cake_idle' && _phase !== 'celebrating') return;
    if (Math.abs(vx) < 180) return;

    var rects = _metrics.candleScreenRects;
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (!r.lit) continue;
      var minX = Math.min(x0, x1) - 10;
      var maxX = Math.max(x0, x1) + 10;
      var minY = Math.min(y0, y1) - 24;
      var maxY = Math.max(y0, y1) + 24;
      if (r.cx >= minX && r.cx <= maxX && r.cy >= minY && r.cy <= maxY) {
        extinguishCandle(i);
      }
    }
    _swipeGust = clamp(vx / 700, -1, 1);
  }

  function attachListeners() {
    if (!_canvas) return;
    _boundPointerDown = function (ev) {
      var target = ev.target;
      var onStage = target === _canvas ||
        (target && target.classList && target.classList.contains('candle-hit-btn')) ||
        (target && target.parentElement && target.parentElement.id === 'candle-buttons');
      if (!onStage) return;
      var p = getCanvasLocalPoint(ev);
      _swipeActive = true;
      _swipeStartX = p.x;
      _swipeStartY = p.y;
      _swipeLastX = p.x;
      _swipeLastY = p.y;
      _swipeLastT = performance.now();
      _swipeVx = 0;
      _swipeMoved = 0;
    };

    _boundPointerMove = function (ev) {
      var p = getCanvasLocalPoint(ev);
      _pointerNX = clamp((p.x / Math.max(1, _vw)) * 2 - 1, -1, 1);
      _pointerNY = clamp((p.y / Math.max(1, _vh)) * 2 - 1, -1, 1);

      if (!_swipeActive) return;
      var now = performance.now();
      var dtMs = Math.max(8, now - _swipeLastT);
      var dx = p.x - _swipeLastX;
      var dy = p.y - _swipeLastY;
      var rawVx = (dx / dtMs) * 1000;
      _swipeVx = lerp(_swipeVx, rawVx, 0.55);
      _swipeMoved += Math.hypot(dx, dy);

      checkPointerSwipeCandles(_swipeLastX, _swipeLastY, p.x, p.y, _swipeVx);

      _swipeLastX = p.x;
      _swipeLastY = p.y;
      _swipeLastT = now;
    };

    _boundPointerUp = function (ev) {
      if (!_swipeActive) return;
      _swipeActive = false;
      var p = getCanvasLocalPoint(ev);

      if (_swipeMoved < 14 && (_phase === 'cake_idle' || _phase === 'celebrating')) {
        /* Direct tap on a candle */
        var rects = _metrics.candleScreenRects;
        var hitIdx = -1;
        var bestDist = 30;
        for (var i = 0; i < rects.length; i++) {
          if (!rects[i].lit) continue;
          var d = Math.hypot(p.x - rects[i].cx, p.y - rects[i].cy);
          if (d < bestDist) {
            bestDist = d;
            hitIdx = i;
          }
        }
        if (hitIdx >= 0) {
          extinguishCandle(hitIdx);
          return;
        }
        /* Cute tap on Pip! */
        var pip = _metrics.pipScreenPos;
        if (Math.hypot(p.x - pip.x, p.y - (pip.y - 36 * _metrics.scale)) < 48 * _metrics.scale) {
          _pipBounceVel = -145;
          _earL.vel -= 5;
          _earR.vel += 5;
          spawnHeart(PIP_REST_X + (Math.random() - 0.5) * 18, PIP_REST_Y - 76);
          safeAudioSfx('pet');
        }
      }
    };

    _boundPointerCancel = function () {
      _swipeActive = false;
    };

    root.addEventListener('pointerdown', _boundPointerDown, { passive: true });
    root.addEventListener('pointermove', _boundPointerMove, { passive: true });
    root.addEventListener('pointerup', _boundPointerUp, { passive: true });
    root.addEventListener('pointercancel', _boundPointerCancel, { passive: true });
  }

  function detachListeners() {
    if (_boundPointerDown) root.removeEventListener('pointerdown', _boundPointerDown);
    if (_boundPointerMove) root.removeEventListener('pointermove', _boundPointerMove);
    if (_boundPointerUp) root.removeEventListener('pointerup', _boundPointerUp);
    if (_boundPointerCancel) root.removeEventListener('pointercancel', _boundPointerCancel);
    _boundPointerDown = null;
    _boundPointerMove = null;
    _boundPointerUp = null;
    _boundPointerCancel = null;
  }

  function mount(canvas) {
    if (_canvas) unmount();
    _canvas = canvas;
    if (!_canvas) return;
    _ctx = _canvas.getContext('2d');
    if (!_ctx) return;

    resize(root.innerWidth || 1280, root.innerHeight || 720, root.devicePixelRatio || 1);
    attachListeners();

    if (typeof root.ResizeObserver === 'function') {
      _resizeObserver = new root.ResizeObserver(function () {
        resize(root.innerWidth || 1280, root.innerHeight || 720, root.devicePixelRatio || 1);
      });
      try { _resizeObserver.observe(document.documentElement); } catch (e) {}
    }
  }

  function unmount() {
    disableMicBlow();
    clearExtinguishTimers();
    detachListeners();
    if (_resizeObserver) {
      try { _resizeObserver.disconnect(); } catch (e) {}
      _resizeObserver = null;
    }
    _canvas = null;
    _ctx = null;
  }

  /* ==========================================================================
     Pose Computation for Drop, Landing, Detached Balloon & Pip
     ========================================================================== */
  function computeScenePoses() {
    var tr = computeViewportTransform();
    var reduced = isReducedMotion();

    /* Clamp detached perched balloon cleanly inside viewport at any aspect ratio */
    var maxPerchX = Math.max(125, (_vw * 0.5 - 102 * tr.scale) / tr.scale);
    var perchX = Math.min(tr.isPortrait ? 152 : 268, maxPerchX);
    var perchY = tr.isPortrait ? -246 : -162;

    var cakeX = 0, cakeY = GROUND_Y, cakeSqX = 1, cakeSqY = 1, cakeRot = 0;
    var pipX = PIP_REST_X, pipY = PIP_REST_Y, pipSqX = 1, pipSqY = 1, pipPose = 'idle';
    var balX = perchX, balY = perchY, balRot = 0, detached = true, cordSlack = 0;
    var shadowScale = 1, shadowAlpha = 0.24;

    if (_mode === 'drop') {
      if (reduced) {
        var rP = clamp(_dropTime / REDUCED_DROP_DURATION, 0, 1);
        cakeX = 0;
        cakeY = GROUND_Y;
        pipX = PIP_REST_X;
        pipY = PIP_REST_Y;
        balX = perchX;
        balY = perchY + Math.sin(_time * 1.4) * 5;
        balRot = Math.sin(_time * 0.9) * 0.03;
        detached = true;
        cordSlack = 1;
        _skyBlend = easeOutCubic(Math.min(1, rP * 1.8));
      } else {
        var t = _dropTime;
        if (t < TOUCHDOWN_T) {
          /* Descent with damped pendulum sway */
          var u = t / TOUCHDOWN_T;
          var descEase = 1 - Math.pow(1 - u, 1.85);
          var decay = Math.pow(1 - u, 1.3);
          var sway = Math.sin(t * 2.15) * 0.14 * decay;
          var swayX = Math.sin(t * 2.15) * 58 * decay;

          cakeY = lerp(-195, GROUND_Y, descEase);
          cakeX = swayX;
          cakeRot = sway * 0.38;

          /* Pip rides happily right behind/above the cake holding the harness */
          pipX = cakeX;
          pipY = cakeY - 122;
          pipPose = 'drop';

          balX = cakeX - Math.sin(sway) * 90;
          balY = cakeY - 305;
          balRot = sway * 0.72;
          detached = false;

          /* Shrinking ground shadow approaching cake base */
          shadowScale = lerp(0.32, 1.0, descEase);
          shadowAlpha = lerp(0.06, 0.25, descEase);
        } else {
          /* Touchdown squash/stretch + detachment + Pip hop */
          var post = t - TOUCHDOWN_T;
          var env = Math.exp(-post * 6.2);
          var bounce = Math.sin(post * 18.0) * env;
          cakeX = 0;
          cakeY = GROUND_Y;
          cakeSqX = 1 + bounce * 0.17;
          cakeSqY = 1 - bounce * 0.15;
          cakeRot = 0;

          if (t < DETACH_T) {
            balX = 0;
            balY = GROUND_Y - 305 + Math.sin(post * 12) * 4;
            balRot = 0;
            detached = false;
            cordSlack = 0.2;
          } else {
            var dU = clamp((t - DETACH_T) / (DROP_DURATION - DETACH_T), 0, 1);
            var dEase = easeInOutQuad(dU);
            balX = lerp(0, perchX, dEase);
            balY = lerp(GROUND_Y - 305, perchY, dEase) + Math.sin(_time * 1.45) * 6;
            balRot = lerp(0.05, Math.sin(_time * 0.9) * 0.04, dEase);
            detached = true;
            cordSlack = clamp((t - DETACH_T) / 0.95, 0, 1);
          }

          if (t < PIP_HOP_START) {
            pipX = 0;
            pipY = GROUND_Y - 122 + (1 - cakeSqY) * 28;
            pipSqX = 1 + Math.max(0, bounce) * 0.12;
            pipSqY = 1 - Math.max(0, bounce) * 0.12;
            pipPose = 'drop';
          } else if (t < PIP_HOP_END) {
            var hU = clamp((t - PIP_HOP_START) / (PIP_HOP_END - PIP_HOP_START), 0, 1);
            pipX = lerp(0, PIP_REST_X, hU);
            var arc = Math.sin(hU * Math.PI);
            pipY = lerp(GROUND_Y - 118, PIP_REST_Y, hU) - arc * 105;
            pipSqX = 1 - arc * 0.12;
            pipSqY = 1 + arc * 0.14;
            pipPose = 'hop';
          } else {
            var landT = t - PIP_HOP_END;
            var lEnv = Math.exp(-landT * 7.5);
            var lB = Math.sin(landT * 17) * lEnv;
            pipX = PIP_REST_X;
            pipY = PIP_REST_Y;
            pipSqX = 1 + lB * 0.15;
            pipSqY = 1 - lB * 0.13;
            pipPose = 'idle';
          }
        }
      }
    } else {
      /* Cake idle / celebrating / fadeout */
      balX = perchX + Math.sin(_time * 0.65) * 8;
      balY = perchY + Math.sin(_time * 1.15) * 7;
      balRot = Math.sin(_time * 0.85) * 0.045;
      detached = true;
      cordSlack = 1;

      if (_pipBounce !== 0 || Math.abs(_pipBounceVel) > 1) {
        pipY = PIP_REST_Y + _pipBounce;
        var velNorm = clamp(_pipBounceVel / 320, -0.14, 0.14);
        pipSqX = 1 + velNorm * 0.5;
        pipSqY = 1 - velNorm * 0.5;
      } else if (_pipCheering) {
        var cheerBob = Math.abs(Math.sin(_time * 5.6));
        pipY = PIP_REST_Y - cheerBob * 16;
        pipSqX = 1 - cheerBob * 0.05;
        pipSqY = 1 + cheerBob * 0.06;
      }
    }

    return {
      cakeX: cakeX, cakeY: cakeY, cakeSqX: cakeSqX, cakeSqY: cakeSqY, cakeRot: cakeRot,
      pipX: pipX, pipY: pipY, pipSqX: pipSqX, pipSqY: pipSqY, pipPose: pipPose,
      balX: balX, balY: balY, balRot: balRot, detached: detached, cordSlack: cordSlack,
      shadowScale: shadowScale, shadowAlpha: shadowAlpha
    };
  }

  /* ==========================================================================
     Update Loop
     ========================================================================== */
  function updateMic(dt) {
    if (!_micActive || !_micAnalyser || !_micData) return;
    _micAnalyser.getByteFrequencyData(_micData);
    /* Breath air noise focuses in bins ~2..28 */
    var sum = 0;
    var n = Math.min(28, _micData.length);
    for (var i = 2; i < n; i++) sum += _micData[i];
    var level = sum / Math.max(1, (n - 2) * 255);
    var mapped = clamp((level - 0.14) / 0.35, 0, 1);
    _blowForce = lerp(_blowForce, Math.max(_blowForce * 0.9, mapped), 0.32);

    if (_micCb) {
      try { _micCb({ active: true, supported: true, error: null, level: level, blown: getBlownCount() }); } catch (e) {}
    }

    if (mapped > 0.32 && (_phase === 'cake_idle')) {
      _holdBlowTimer += dt * (0.9 + mapped * 1.4);
      if (_holdBlowTimer >= 0.28) {
        _holdBlowTimer = 0;
        for (var c = 0; c < 5; c++) {
          if (_candlesLit[c]) { extinguishCandle(c); break; }
        }
      }
    }
  }

  function update(dtRaw) {
    var dt = Math.min(0.05, Math.max(0, dtRaw || 0));
    _time += dt;

    /* Smooth pointer parallax */
    _pointerSmoothX = lerp(_pointerSmoothX, _pointerNX, clamp(dt * 4.5, 0, 1));
    _pointerSmoothY = lerp(_pointerSmoothY, _pointerNY, clamp(dt * 4.5, 0, 1));

    /* Drift clouds */
    for (var cl = 0; cl < _clouds.length; cl++) {
      _clouds[cl].x += _clouds[cl].speed * dt;
      if (_clouds[cl].x > 980) _clouds[cl].x = -980;
    }

    /* Update fadeout transition */
    if (_mode === 'fadeout') {
      _fadeElapsed += dt;
      var fadeDur = isReducedMotion() ? 0.25 : 0.55;
      _stageAlpha = clamp(1 - _fadeElapsed / fadeDur, 0, 1);
      if (_fadeElapsed >= fadeDur && _fadeOutCb) {
        var fn = _fadeOutCb;
        _fadeOutCb = null;
        fn();
      }
    }

    /* Drop timeline progression */
    if (_mode === 'drop') {
      var reduced = isReducedMotion();
      var dur = reduced ? REDUCED_DROP_DURATION : DROP_DURATION;
      _dropTime += dt;

      if (!reduced) {
        _skyBlend = smoothstep(0, 1.15, _dropTime);

        if (!_touchdownFired && _dropTime >= TOUCHDOWN_T) {
          _touchdownFired = true;
          _shockwave = { active: true, r: 22, alpha: 0.9 };
          spawnConfettiBurst(0, GROUND_Y - 12, 48, 0.95);
          safeAudioSfx('thump', { strength: 0.9 });
          var tId = setTimeout(function () {
            if (_canvas && (_mode === 'drop' || _mode === 'cake')) safeAudioSfx('sparkle', { strength: 0.85 });
          }, 140);
          _extinguishTimers.push(tId);
          _earL.vel -= 7.5;
          _earR.vel += 7.5;
        }
        if (!_detachFired && _dropTime >= DETACH_T) {
          _detachFired = true;
          safeAudioSfx('whoosh', { strength: 0.55 });
        }
        if (!_bannerVisible && _dropTime >= BANNER_T) {
          _bannerVisible = true;
          _pipBubble = getAct3Copy().pipDelivery || 'Special delivery for Dipti! Make a wish.';
          spawnHeart(PIP_REST_X + 12, PIP_REST_Y - 82);
        }
      } else {
        if (!_bannerVisible && _dropTime >= 0.52) {
          _bannerVisible = true;
          _pipBubble = getAct3Copy().pipDelivery || 'Special delivery for Dipti! Make a wish.';
        }
      }

      if (_dropTime >= dur) {
        _dropTime = dur;
        _dropDone = true;
        _mode = 'cake';
        _phase = 'cake_idle';
        _skyBlend = 1;
        _bannerVisible = true;
        if (!_pipBubble) _pipBubble = getAct3Copy().pipDelivery || 'Special delivery for Dipti! Make a wish.';
        if (DW.emit) {
          try { DW.emit('parachute:dropComplete'); } catch (e) {}
        }
      }
    }

    /* Hold-blow progressive extinguishing (Space or blow button hold) */
    if (_micActive) updateMic(dt);
    if ((_phase === 'cake_idle') && _blowForce > 0.35 && !_micActive) {
      _holdBlowTimer += dt * (0.7 + _blowForce);
      if (_holdBlowTimer >= 0.24) {
        _holdBlowTimer = 0;
        for (var ci = 0; ci < 5; ci++) {
          if (_candlesLit[ci]) { extinguishCandle(ci); break; }
        }
      }
    } else if (!_micActive) {
      _holdBlowTimer = Math.max(0, _holdBlowTimer - dt * 1.5);
    }

    /* Decay swipe gust smoothly */
    _swipeGust = lerp(_swipeGust, 0, clamp(dt * 5.2, 0, 1));

    /* Compute poses so ear spring-damper reacts to real movement */
    var poses = computeScenePoses();
    var pendVx = (poses.pipX - _prevPendX) / Math.max(0.008, dt);
    var pendVy = (poses.pipY - _prevPendY) / Math.max(0.008, dt);
    _prevPendX = poses.pipX;
    _prevPendY = poses.pipY;

    var k = 58, c = 6.2;
    var targetL = clamp(-0.14 - pendVx * 0.0014 - pendVy * 0.0009 + Math.sin(_time * 2.3) * 0.04, -0.7, 0.45);
    var targetR = clamp(0.14 - pendVx * 0.0014 + pendVy * 0.0009 + Math.sin(_time * 2.1 + 1.2) * 0.04, -0.45, 0.7);
    if (_pipCheering) {
      targetL += Math.sin(_time * 9) * 0.16;
      targetR -= Math.sin(_time * 9) * 0.16;
    }
    _earL.vel += ((targetL - _earL.angle) * k - _earL.vel * c) * dt;
    _earL.angle += _earL.vel * dt;
    _earR.vel += ((targetR - _earR.angle) * k - _earR.vel * c) * dt;
    _earR.angle += _earR.vel * dt;

    /* Pip tap bounce gravity */
    if (_pipBounce < 0 || Math.abs(_pipBounceVel) > 0.5) {
      _pipBounceVel += 780 * dt;
      _pipBounce += _pipBounceVel * dt;
      if (_pipBounce >= 0) {
        _pipBounce = 0;
        _pipBounceVel = Math.abs(_pipBounceVel) > 65 ? -_pipBounceVel * 0.25 : 0;
      }
    }

    /* Blink timer */
    _blinkTimer -= dt;
    if (_blinkTimer <= 0) {
      _blinkState = 0.15;
      _blinkTimer = 2.8 + Math.random() * 2.4;
    }
    if (_blinkState > 0) _blinkState = Math.max(0, _blinkState - dt);

    /* Shockwave ring */
    if (_shockwave.active) {
      _shockwave.r += 260 * dt;
      _shockwave.alpha -= 1.35 * dt;
      if (_shockwave.alpha <= 0) _shockwave.active = false;
    }

    /* Update particles */
    for (var i = _particles.length - 1; i >= 0; i--) {
      var p = _particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        _particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'smoke') {
        p.vx += Math.sin(_time * 4 + p.phase) * 28 * dt;
        p.size += 11 * dt;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += (p.vrot || 0) * dt;
    }

    /* Keep screen metrics synced for UI candle buttons & Pip speech bubble */
    updateMetricsCache(poses.cakeX, poses.cakeY, poses.pipX, poses.pipY);
  }

  /* ==========================================================================
     Drawing Sub-routines
     ========================================================================== */
  function drawDawnBackground(ctx, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    /* Dawn sage-pine sky (#182B26 -> #26423A -> #496B59) */
    var sky = ctx.createLinearGradient(0, 0, 0, _vh);
    sky.addColorStop(0, '#182B26');
    sky.addColorStop(0.55, '#26423A');
    sky.addColorStop(1, '#496B59');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, _vw, _vh);

    /* Soft glowing dawn horizon rim */
    var glow = ctx.createRadialGradient(_vw * 0.5, _vh * 0.88, 20, _vw * 0.5, _vh * 0.82, Math.max(_vw, _vh) * 0.62);
    glow.addColorStop(0, 'rgba(246, 224, 174, 0.24)');
    glow.addColorStop(0.5, 'rgba(130, 170, 144, 0.12)');
    glow.addColorStop(1, 'rgba(24, 43, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, _vw, _vh);

    /* Layered distant misty ridge silhouettes with subtle pointer parallax */
    var px = _pointerSmoothX * 12;
    ctx.fillStyle = 'rgba(28, 52, 44, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-40, _vh);
    for (var x = -40; x <= _vw + 40; x += 60) {
      var h = _vh * 0.80 + Math.sin((x + px * 0.5) * 0.0055) * 26 + Math.cos((x + px * 0.5) * 0.011) * 14;
      ctx.lineTo(x, h);
    }
    ctx.lineTo(_vw + 40, _vh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 39, 33, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-40, _vh);
    for (var x2 = -40; x2 <= _vw + 40; x2 += 50) {
      var h2 = _vh * 0.88 + Math.sin((x2 - px) * 0.007 + 1.4) * 22;
      ctx.lineTo(x2, h2);
    }
    ctx.lineTo(_vw + 40, _vh);
    ctx.closePath();
    ctx.fill();

    /* Golden pollen motes drifting peacefully */
    for (var i = 0; i < _pollen.length; i++) {
      var m = _pollen[i];
      var my = ((m.ny - _time * m.speedY) % 1 + 1) % 1;
      var mx = m.nx + Math.sin(_time * m.swayFreq + m.phase) * m.swayAmp + _pointerSmoothX * 0.012 * (i % 3);
      var sx = mx * _vw;
      var sy = my * _vh;
      var twinkle = 0.65 + 0.35 * Math.sin(_time * 1.9 + m.phase);
      var rad = m.r * 2.6;
      var g = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, rad);
      g.addColorStop(0, 'rgba(255, 240, 190, ' + (m.alpha * twinkle).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Swaying silhouette fern fronds framing bottom corners */
    drawCornerFern(ctx, -20 + _pointerSmoothX * 16, _vh + 16, 1, Math.min(280, _vw * 0.34), Math.sin(_time * 0.85) * 0.045, '#132620');
    drawCornerFern(ctx, _vw + 20 + _pointerSmoothX * 16, _vh + 16, -1, Math.min(295, _vw * 0.36), -Math.sin(_time * 0.78 + 1.1) * 0.045, '#12241F');
    drawCornerFern(ctx, 56 + _pointerSmoothX * 22, _vh + 22, 1, Math.min(200, _vw * 0.24), Math.sin(_time * 1.1 + 0.6) * 0.055, '#1D372F');
    drawCornerFern(ctx, _vw - 56 + _pointerSmoothX * 22, _vh + 22, -1, Math.min(210, _vw * 0.25), -Math.sin(_time * 1.05 + 2.0) * 0.055, '#1C352E');

    ctx.restore();
  }

  function drawCornerFern(ctx, baseX, baseY, dirX, len, swayAngle, color) {
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(dirX, 1);
    ctx.rotate(-0.62 + swayAngle);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.42, -len * 0.22, len, -len * 0.05);
    ctx.stroke();

    var leaves = 12;
    for (var i = 1; i <= leaves; i++) {
      var u = i / (leaves + 1);
      var lx = (1 - u) * (1 - u) * 0 + 2 * (1 - u) * u * (len * 0.42) + u * u * len;
      var ly = (1 - u) * (1 - u) * 0 + 2 * (1 - u) * u * (-len * 0.22) + u * u * (-len * 0.05);
      var leafLen = len * (0.28 * Math.sin(u * Math.PI * 0.92));

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-0.78);
      ctx.beginPath();
      ctx.ellipse(leafLen * 0.48, 0, leafLen * 0.52, leafLen * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(0.75);
      ctx.beginPath();
      ctx.ellipse(leafLen * 0.44, 0, leafLen * 0.46, leafLen * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawMeadowBackground(ctx, alpha, tr) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    /* Airy morning meadow sky (#CDE6E9 -> #EFF6E8 -> #FCF3DF) */
    var sky = ctx.createLinearGradient(0, 0, 0, _vh);
    sky.addColorStop(0, '#CDE6E9');
    sky.addColorStop(0.55, '#EFF6E8');
    sky.addColorStop(1, '#FCF3DF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, _vw, _vh);

    /* Soft morning sun glow */
    var sunX = _vw * 0.28;
    var sunY = _vh * 0.22;
    var sunR = Math.max(_vw, _vh) * 0.48;
    var sun = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, sunR);
    sun.addColorStop(0, 'rgba(255, 250, 224, 0.72)');
    sun.addColorStop(0.45, 'rgba(255, 244, 212, 0.22)');
    sun.addColorStop(1, 'rgba(255, 244, 212, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, _vw, _vh);

    /* Enter virtual stage space for hills, clouds, flora */
    ctx.save();
    ctx.translate(tr.cx, tr.cy);
    ctx.scale(tr.scale, tr.scale);

    var spanW = (_vw / tr.scale) * 0.6 + 260;
    var botY = (_vh - tr.cy) / tr.scale + 120;

    /* Fluffy drifting clouds */
    for (var ci = 0; ci < _clouds.length; ci++) {
      var cl = _clouds[ci];
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(cl.s, cl.s);
      ctx.fillStyle = 'rgba(255, 253, 247, ' + cl.a + ')';
      ctx.beginPath();
      ctx.arc(-32, 4, 22, 0, Math.PI * 2);
      ctx.arc(0, -10, 30, 0, Math.PI * 2);
      ctx.arc(34, 2, 24, 0, Math.PI * 2);
      ctx.arc(16, 10, 20, 0, Math.PI * 2);
      ctx.arc(-16, 10, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* Distant rolling botanical hills */
    drawHillBand(ctx, spanW, botY, 165, 38, 0.0024, 0.8, '#BFD8BF');
    drawHillBand(ctx, spanW, botY, 192, 34, 0.0031, 2.2, '#9EC39E');
    drawHillBand(ctx, spanW, botY, 214, 26, 0.0040, 4.1, '#84B185');

    /* Seamless full-width cosine sunlit clover hill */
    var hillGrad = ctx.createLinearGradient(0, GROUND_Y - 12, 0, botY);
    hillGrad.addColorStop(0, '#8EBE7E');
    hillGrad.addColorStop(0.28, '#6DA36A');
    hillGrad.addColorStop(1, '#4C7F52');
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(-spanW, botY);
    for (var vx = -spanW; vx <= spanW; vx += 32) {
      ctx.lineTo(vx, hillY(vx));
    }
    ctx.lineTo(spanW, botY);
    ctx.closePath();
    ctx.fill();

    /* Warm sunlit rim highlight tracing the crest of the hill */
    ctx.strokeStyle = 'rgba(232, 244, 186, 0.62)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (var rx = -spanW; rx <= spanW; rx += 32) {
      if (rx === -spanW) ctx.moveTo(rx, hillY(rx) + 1.5);
      else ctx.lineTo(rx, hillY(rx) + 1.5);
    }
    ctx.stroke();

    /* Small daisies, buttercups, clover & swaying grass tufts */
    for (var fi = 0; fi < _flora.length; fi++) {
      var fl = _flora[fi];
      if (Math.abs(fl.x) > spanW) continue;
      var fy = hillY(fl.x) + fl.dy;
      var sway = Math.sin(_time * 1.9 + fl.phase) * 2.5;
      ctx.save();
      ctx.translate(fl.x, fy);
      ctx.scale(fl.s, fl.s);

      if (fl.kind === 'tuft') {
        ctx.strokeStyle = '#4B7D4B';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-3, 0); ctx.quadraticCurveTo(-5 + sway * 0.5, -7, -6 + sway, -12);
        ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway * 0.6, -9, sway, -15);
        ctx.moveTo(3, 0); ctx.quadraticCurveTo(5 + sway * 0.5, -6, 7 + sway, -11);
        ctx.stroke();
      } else if (fl.kind === 'clover') {
        ctx.fillStyle = '#538C58';
        ctx.beginPath();
        ctx.arc(-3.5, -2, 3.2, 0, Math.PI * 2);
        ctx.arc(3.5, -2, 3.2, 0, Math.PI * 2);
        ctx.arc(0, -6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#4C7E4A';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sway * 0.4, -7, sway * 0.8, -13);
        ctx.stroke();
        ctx.fillStyle = fl.kind === 'daisy' ? '#FFFDF7' : '#FCE07A';
        for (var p = 0; p < 5; p++) {
          var a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(sway * 0.8 + Math.cos(a) * 3.2, -13 + Math.sin(a) * 3.2, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#E8B341';
        ctx.beginPath();
        ctx.arc(sway * 0.8, -13, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawHillBand(ctx, spanW, botY, baseY, amp, freq, phase, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-spanW, botY);
    for (var x = -spanW; x <= spanW; x += 48) {
      ctx.lineTo(x, baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 1.9 + phase) * (amp * 0.35));
    }
    ctx.lineTo(spanW, botY);
    ctx.closePath();
    ctx.fill();
  }

  /* ---------- 5-Gore Glossy Pastel Balloon-Parachute ---------- */
  function drawBalloonParachute(ctx, poses) {
    var x = poses.balX;
    var y = poses.balY;
    var rot = poses.balRot;
    var detached = poses.detached;
    var slack = poses.cordSlack;

    /* 4 Dynamic Rigging Cords (drawn behind balloon skirt & in front of sky) */
    var eyelets = [-72, -26, 26, 72];
    ctx.save();
    ctx.strokeStyle = '#9C8568';
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';

    var cosR = Math.cos(rot), sinR = Math.sin(rot);
    for (var i = 0; i < eyelets.length; i++) {
      var lx = eyelets[i];
      var ly = 22;
      var ex = x + lx * cosR - ly * sinR;
      var ey = y + lx * sinR + ly * cosR;

      if (!detached) {
        /* Taut cords down to Pip's harness & cake spreader bar */
        var targetX = poses.pipX + (i - 1.5) * 16;
        var targetY = poses.pipY - 34;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();

        /* Delicate side cradle lines down to cake platter */
        if (i === 0 || i === 3) {
          ctx.strokeStyle = 'rgba(156, 133, 104, 0.72)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(targetX, targetY + 12);
          ctx.lineTo(poses.cakeX + (i === 0 ? -74 : 74), poses.cakeY - 19);
          ctx.stroke();
          ctx.strokeStyle = '#9C8568';
          ctx.lineWidth = 1.65;
        }
      } else {
        /* Detached quadratic catenary trailing softly beneath balloon */
        var wave = Math.sin(_time * 2.8 + i * 0.9) * 12;
        var dropLen = lerp(120, 62, slack);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.quadraticCurveTo(ex + wave * 0.7, ey + dropLen * 0.55, ex * 0.65 + x * 0.35 + wave, ey + dropLen);
        ctx.stroke();
      }
    }
    ctx.restore();

    /* Balloon Canopy */
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    /* Twin trailing satin ribbons reacting to sway/breeze */
    drawSatinRibbon(ctx, -12, 24, -1, '#F2A7B5', rot);
    drawSatinRibbon(ctx, 12, 24, 1, '#A9D5BA', rot);

    /* Outer dome silhouette clip path */
    var rx = 92, ry = 84;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 12, rx, ry, 0, Math.PI, 0, false);
    /* Scalloped hem across bottom */
    var hemCount = 5;
    var hemW = (rx * 2) / hemCount;
    for (var s = hemCount; s >= 1; s--) {
      var xRight = -rx + s * hemW;
      var xLeft = -rx + (s - 1) * hemW;
      ctx.quadraticCurveTo((xRight + xLeft) * 0.5, 32, xLeft, 20);
    }
    ctx.closePath();
    ctx.clip();

    /* Base cream fill */
    ctx.fillStyle = '#FDF7EC';
    ctx.fillRect(-rx - 4, -ry - 4, rx * 2 + 8, ry + 50);

    /* 5 curved pastel vertical gores */
    var goreBounds = [
      [-rx - 2, -62],
      [-62, -22],
      [-22, 22],
      [22, 62],
      [62, rx + 2]
    ];
    for (var g = 0; g < 5; g++) {
      var x0 = goreBounds[g][0], x1 = goreBounds[g][1];
      ctx.fillStyle = GORE_COLORS[g];
      ctx.beginPath();
      ctx.moveTo(0, -ry - 6);
      ctx.quadraticCurveTo(x1 * 1.15, -24, x1, 38);
      ctx.lineTo(x0, 38);
      ctx.quadraticCurveTo(x0 * 1.15, -24, 0, -ry - 6);
      ctx.closePath();
      ctx.fill();

      /* Soft seam rib */
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    /* Crisp sweeping glossy crescent sheen (upper-left) */
    var sheen = ctx.createLinearGradient(-72, -66, 12, -2);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
    sheen.addColorStop(0.6, 'rgba(255, 255, 255, 0.16)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.ellipse(-34, -36, 34, 20, -0.58, 0, Math.PI * 2);
    ctx.fill();

    /* Subtle warm lower hemisphere rim shade */
    var botShade = ctx.createLinearGradient(0, -6, 0, 34);
    botShade.addColorStop(0, 'rgba(90, 70, 62, 0)');
    botShade.addColorStop(1, 'rgba(90, 70, 62, 0.14)');
    ctx.fillStyle = botShade;
    ctx.fillRect(-rx, -6, rx * 2, 40);

    ctx.restore();

    /* Outline around dome & scalloped cream lace hem */
    ctx.strokeStyle = '#6A584D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 12, rx, ry, 0, Math.PI, 0, false);
    for (var s2 = hemCount; s2 >= 1; s2--) {
      var xR = -rx + s2 * hemW;
      var xL = -rx + (s2 - 1) * hemW;
      ctx.quadraticCurveTo((xR + xL) * 0.5, 32, xL, 20);
    }
    ctx.closePath();
    ctx.stroke();

    /* Brass eyelets along scalloped lace hem */
    ctx.fillStyle = '#E5BE6D';
    for (var ei = 0; ei < eyelets.length; ei++) {
      ctx.beginPath();
      ctx.arc(eyelets[ei], 22, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Gold tassel knot underneath center dome */
    ctx.fillStyle = '#E8C67A';
    ctx.strokeStyle = '#9E7532';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(0, 26, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, 38); ctx.lineTo(0, 28); ctx.lineTo(4, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* Top wooden button finial */
    ctx.fillStyle = '#E8C67A';
    ctx.beginPath();
    ctx.arc(0, -ry + 11, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawSatinRibbon(ctx, ox, oy, side, color, balRot) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    var wave1 = Math.sin(_time * 4.2 + side) * 14 - balRot * 70;
    var wave2 = Math.cos(_time * 3.5 + side * 2) * 18 - balRot * 110;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(
      ox + side * 10 + wave1 * 0.6, oy + 26,
      ox - side * 8 + wave2 * 0.7, oy + 52,
      ox + wave2, oy + 76
    );
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- Articulated Bunny Pip ---------- */
  function drawPip(ctx, poses) {
    var x = poses.pipX;
    var y = poses.pipY;
    var sqX = poses.pipSqX;
    var sqY = poses.pipSqY;
    var pose = poses.pipPose;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sqX, sqY);

    var line = '#4D4339';
    var fur = '#FDF9F2';
    var furShade = '#E8DEC9';
    var coral = '#F2A7A7';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* Ground contact shadow when resting/hopping low */
    if (pose !== 'drop') {
      var shA = clamp(0.24 - Math.max(0, PIP_REST_Y - y) * 0.002, 0.04, 0.24);
      ctx.fillStyle = 'rgba(42, 74, 46, ' + shA.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(0, Math.min(0, PIP_REST_Y - y) + 2, 26, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Cute fluffy cotton tail peeking left */
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-20, -14, 7.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* ---- Ears with Independent Spring-Damper Physics ---- */
    drawPipEar(ctx, -10, -56, _earL.angle, fur, coral, line);
    drawPipEar(ctx, 10, -56, _earR.angle, fur, coral, line);

    /* ---- Hind Paws (kicking softly during descent!) ---- */
    var kick = pose === 'drop' ? Math.sin(_time * 10.5) * 0.28 : 0;
    ctx.save();
    ctx.translate(-11, -5);
    ctx.rotate(kick);
    ctx.fillStyle = furShade;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 9, 5.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(11, -5);
    ctx.rotate(-kick);
    ctx.fillStyle = fur;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 9, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    /* ---- Plump Bunny Body ---- */
    ctx.fillStyle = fur;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -21, 21, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Warm oatmeal belly patch */
    ctx.fillStyle = '#F5EFE3';
    ctx.beginPath();
    ctx.ellipse(1, -18, 12.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    /* ---- Mint-Leaf Bow Tie (#6FA684) ---- */
    ctx.save();
    ctx.translate(0, -37);
    ctx.fillStyle = '#6FA684';
    ctx.strokeStyle = '#3E654D';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(-7, 0, 7.2, 4.2, -0.25, 0, Math.PI * 2);
    ctx.ellipse(7, 0, 7.2, 4.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#89BF9C';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    /* ---- Front Paws (gripping cords on drop / cheering wave on finale!) ---- */
    var pawRaise = pose === 'drop' ? -15 : (_pipCheering ? -10 - Math.sin(_time * 10) * 5 : 0);
    ctx.fillStyle = fur;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-18, -24 + pawRaise, 6.2, 4.5, pose === 'drop' ? -0.7 : 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(18, -24 + pawRaise, 6.2, 4.5, pose === 'drop' ? 0.7 : -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* ---- Head ---- */
    ctx.fillStyle = fur;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -52, 23, 19.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    /* Soft cheek shading */
    ctx.fillStyle = 'rgba(243, 168, 178, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-13.5, -47, 5.2, 3.4, 0, 0, Math.PI * 2);
    ctx.ellipse(13.5, -47, 5.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Eyes: joyful ^ ^ crescents when cheering, or blinking dark espresso eyes */
    if (_pipCheering) {
      ctx.strokeStyle = '#3B3027';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-8.5, -51, 3.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8.5, -51, 3.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (_blinkState > 0) {
      ctx.strokeStyle = '#3B3027';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-12, -52); ctx.lineTo(-5, -52);
      ctx.moveTo(5, -52); ctx.lineTo(12, -52);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#312720';
      ctx.beginPath();
      ctx.arc(-8.5, -52.5, 3.1, 0, Math.PI * 2);
      ctx.arc(8.5, -52.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      /* Tiny specular eye sparkle dots */
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-7.6, -53.6, 1.05, 0, Math.PI * 2);
      ctx.arc(9.4, -53.6, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Twitching pink nose */
    var noseTwitch = Math.sin(_time * 8) > 0.85 ? -0.9 : 0;
    ctx.fillStyle = '#EA92A1';
    ctx.beginPath();
    ctx.moveTo(-3.2, -48.5 + noseTwitch);
    ctx.lineTo(3.2, -48.5 + noseTwitch);
    ctx.lineTo(0, -45.5 + noseTwitch);
    ctx.closePath();
    ctx.fill();

    /* Cute 'w' bunny mouth */
    ctx.strokeStyle = '#4D4339';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, -44.2);
    ctx.quadraticCurveTo(-2, -41.6, 0, -44.6);
    ctx.quadraticCurveTo(2, -41.6, 4, -44.2);
    ctx.stroke();

    ctx.restore();
  }

  function drawPipEar(ctx, ox, oy, angle, fur, coral, line) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    ctx.fillStyle = fur;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.ellipse(0, -21, 7.6, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = coral;
    ctx.beginPath();
    ctx.ellipse(0, -20, 4.1, 15.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- Particles & Shockwave ---------- */
  function drawEffects(ctx) {
    if (_shockwave.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 198, 122, ' + clamp(_shockwave.alpha, 0, 1).toFixed(3) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, GROUND_Y + 2, _shockwave.r, _shockwave.r * 0.25, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(169, 213, 186, ' + clamp(_shockwave.alpha * 0.8, 0, 1).toFixed(3) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, GROUND_Y + 2, _shockwave.r * 0.72, _shockwave.r * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (var i = 0; i < _particles.length; i++) {
      var p = _particles[i];
      var u = p.life / p.maxLife;
      var a = 1 - smoothstep(0.55, 1.0, u);
      ctx.save();
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.translate(p.x, p.y);

      if (p.kind === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = clamp((1 - u) * 0.62, 0, 1);
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ember') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'heart') {
        var s = p.size * (0.85 + Math.sin(u * Math.PI) * 0.25);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s, -s * 0.2, -s * 0.6, -s, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.6, -s, s, -s * 0.2, 0, s * 0.35);
        ctx.fill();
      } else if (p.kind === 'petal') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.68, p.size * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
      }

      ctx.restore();
    }
  }

  /* ---------- Main Render ---------- */
  function render() {
    if (!_ctx || !_canvas) return;
    var ctx = _ctx;

    ctx.save();
    ctx.setTransform(_dpr, 0, 0, _dpr, 0, 0);
    ctx.clearRect(0, 0, _vw, _vh);

    if (_stageAlpha <= 0.005) {
      ctx.restore();
      return;
    }

    ctx.globalAlpha = _stageAlpha;
    var tr = computeViewportTransform();

    /* Background crossfade: Dawn sage-pine -> Morning meadow */
    if (_skyBlend < 0.995) {
      drawDawnBackground(ctx, 1 - _skyBlend);
    }
    if (_skyBlend > 0.005) {
      drawMeadowBackground(ctx, _skyBlend, tr);
    }

    /* Foreground actors (only during drop, cake, fadeout) */
    if (_mode !== 'intro') {
      var poses = computeScenePoses();
      ctx.save();
      ctx.translate(tr.cx, tr.cy);
      ctx.scale(tr.scale, tr.scale);

      /* Ground contact shadow beneath cake */
      ctx.fillStyle = 'rgba(42, 74, 46, ' + poses.shadowAlpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(poses.cakeX, GROUND_Y + 3, 98 * poses.shadowScale, 18 * poses.shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Draw balloon behind Pip & cake during descent, perched up-right on idle */
      drawBalloonParachute(ctx, poses);

      /* During descent, draw Pip behind/above the cake rim */
      if (poses.pipPose === 'drop') {
        drawPip(ctx, poses);
      }

      /* Draw 3-tier birthday cake */
      var windTilt = clamp(_blowForce * 0.95 + _swipeGust * 0.7, -1.0, 1.0);
      ctx.save();
      ctx.translate(poses.cakeX, poses.cakeY);
      ctx.rotate(poses.cakeRot);
      drawSharedCake(ctx, 0, 0, 1, _time, _candlesLit, {
        windTilt: windTilt,
        scaleX: poses.cakeSqX,
        scaleY: poses.cakeSqY
      });
      ctx.restore();

      /* After Pip hops down, draw Pip cleanly beside the cake */
      if (poses.pipPose !== 'drop') {
        drawPip(ctx, poses);
      }

      /* Shockwave, petals, confetti, smoke wisps, embers & hearts */
      drawEffects(ctx);

      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- Status & Metrics Getters ---------- */
  function getStageMetrics() {
    return {
      scale: _metrics.scale,
      cx: _metrics.cx,
      cy: _metrics.cy,
      cakeBaseX: _metrics.cakeBaseX,
      cakeBaseY: _metrics.cakeBaseY,
      candleScreenRects: _metrics.candleScreenRects.slice(),
      pipScreenPos: {
        x: _metrics.pipScreenPos.x,
        y: _metrics.pipScreenPos.y,
        headX: _metrics.pipScreenPos.headX,
        headY: _metrics.pipScreenPos.headY
      },
      stageAlpha: _stageAlpha
    };
  }

  function getStatus() {
    var dur = isReducedMotion() ? REDUCED_DROP_DURATION : DROP_DURATION;
    return {
      phase: _phase,
      progress: _mode === 'drop' ? clamp(_dropTime / dur, 0, 1) : (_dropDone ? 1 : 0),
      candlesLit: _candlesLit.slice(),
      blownCount: getBlownCount(),
      pipBubble: _pipBubble,
      bannerVisible: _bannerVisible,
      micActive: _micActive,
      dropDone: _dropDone
    };
  }

  /* ---------- Export Public API ---------- */
  DW.ParachuteScene = {
    mount: mount,
    startDrop: startDrop,
    startCakeIdle: startCakeIdle,
    setMode: setMode,
    setBlowInput: setBlowInput,
    extinguishCandle: extinguishCandle,
    extinguishAll: extinguishAll,
    enableMicBlow: enableMicBlow,
    disableMicBlow: disableMicBlow,
    triggerTransitionOut: triggerTransitionOut,
    getStageMetrics: getStageMetrics,
    update: update,
    render: render,
    getStatus: getStatus,
    resize: resize,
    unmount: unmount,
    drawSharedCake: drawSharedCake
  };
})(typeof window !== 'undefined' ? window : globalThis);
