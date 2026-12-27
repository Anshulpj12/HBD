/* ==========================================================================
   Dipti's Birthday Sanctuary — Wishes & Surprises Add-On Module
   Pure additive plugin on window.DiptiWorld (DW.Surprises).
   Zero external deps, file:// & GitHub Pages safe, private localStorage only.
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld || (root.DiptiWorld = {});
  var STORE_KEY = 'dipti_surprises_v1';

  var BALLOON_COLORS = ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF', '#C9BBE6'];

  var BALLOON_WISHES = [
    'More mornings with zero rush and warm light.',
    'Laughs so loud they completely reset the week.',
    'Every bold plan you whisper finally clicking into place.',
    'Unexpected good news showing up on an ordinary day.',
    'Always feeling deeply seen, safe, and celebrated.',
    'Soft Sundays, good music, and cake that hits right.',
    'Zero heavy overthinking at 2 AM this year.',
    'New places that turn into your favorite stories.',
    'People who match the effort you give without asking.',
    'Quiet confidence on every brand-new step.',
    'Tiny wins piling up into one unforgettable year.',
    'A whole sky full of gentle, golden moments.',
    'Friends who celebrate you loudly, not just once a year.',
    'Good health, light shoulders, and honest peace.',
    'All the plot twists that turn out better than plan A.',
    'Never having to shrink your laugh or your spark.'
  ];

  var OPEN_WHEN_ENVELOPES = [
    {
      id: 'smile',
      label: 'Open when you need a smile',
      seal: '#6FA684',
      icon: '❀',
      tag: 'envelope 01 · tiny joy',
      title: 'Quick Reminder: You’re Ridiculously Likable',
      body: 'Whatever weird little face you’re making at your screen right now, stop for two seconds and remember: there are genuinely people whose whole day gets better just because you texted back. Your laugh fixes bad weather, your energy makes boring rooms alive, and ten animated bunnies spent all evening practicing a parade just for you.'
    },
    {
      id: 'heavy',
      label: 'Open when today feels heavy',
      seal: '#6DAEC2',
      icon: '☁',
      tag: 'envelope 02 · soft landing',
      title: 'You Don’t Have to Carry Everything Today',
      body: 'Some days just feel heavier than the forecast promised. Take the pressure off yourself to solve your whole future before dinner. Drink a glass of water, drop your shoulders away from your ears, let the small stuff sit unfinished, and know you have a best friend permanently in your corner — zero explanations needed.'
    },
    {
      id: 'doubt',
      label: 'Open when you’re doubting yourself',
      seal: '#D49E3B',
      icon: '✦',
      tag: 'envelope 03 · steady courage',
      title: 'Proof You Always Figure It Out',
      body: 'Look back at every single moment you thought, “I’m not sure I can handle this.” You handled every single one of them — and came out sharper, kinder, and braver on the other side. You are way more capable than your loudest quiet doubt gives you credit for. Keep going.'
    },
    {
      id: 'late-night',
      label: 'Open at 2 AM when overthinking',
      seal: '#9C8CC4',
      icon: '☾',
      tag: 'envelope 04 · night note',
      title: 'Nothing Is As Urgent After Midnight',
      body: 'Brains love inventing dramatic plots after midnight. Park the worries on a shelf until sunlight hits the room again. Almost everything looks ten times gentler in the morning — and tomorrow still has room for good surprises you haven’t met yet.'
    },
    {
      id: 'win',
      label: 'Open when you win something big',
      seal: '#B33E57',
      icon: '★',
      tag: 'envelope 05 · celebration',
      title: 'I Knew You Had That in You',
      body: 'Do NOT brush this off with “oh it wasn’t a big deal.” It WAS a big deal. You earned it with real effort, real patience, and real heart. Screenshot the moment, buy yourself the good treat, and let yourself be loudly proud — because I definitely am.'
    },
    {
      id: 'laugh',
      label: 'Open when you want an honest laugh',
      seal: '#D97A6E',
      icon: '♪',
      tag: 'envelope 06 · chaotic truth',
      title: 'Official Best-Friend Fact Check',
      body: 'Scientifically proven stats about Dipti: 100% chance of turning a five-minute chat into a full documentary, 0% chance of letting a bad joke escape unnoticed, and an unfair natural talent for giving the exact advice nobody wanted to admit was right. Please never update this software.'
    },
    {
      id: 'lonely',
      label: 'Open when you miss someone',
      seal: '#C97B93',
      icon: '♥',
      tag: 'envelope 07 · warmth',
      title: 'Distance Doesn’t Shrink Real Friendship',
      body: 'Even when schedules get messy and days blur past, the right friendships don’t go stale — they pick right back up mid-sentence. Send that random photo, that half-thought, or a plain “hey.” You are never as far from people who care about you as your quiet days claim.'
    },
    {
      id: 'promise',
      label: 'Open for my birthday promise to you',
      seal: '#2E6A52',
      icon: '❦',
      tag: 'envelope 08 · birthday vow',
      title: 'One Honest Promise for Your New Year',
      body: 'Here is what I promise you this year, Dipti: I’ll keep cheering for your big wins, listening cleanly through the tangled days, reminding you who you are whenever you forget, and never letting your birthday pass feeling ordinary. Happy Birthday — the world really did strike gold with you.'
    }
  ];

  var BLESSINGS = [
    'May this year hand you a morning so peaceful you forget to check your phone for an entire hour.',
    'May the courage you’ve been saving quietly turn into the exact door you hoped would open.',
    'May you find yourself surrounded by laughter that doesn’t ask you to behave.',
    'May good news catch you off guard on a completely ordinary afternoon.',
    'May every lesson this past year taught you pay off twice as softly in the next one.',
    'May your favorite people stay close, and may the right new ones find you effortlessly.',
    'May you feel proud of who you are becoming — not just when you finish, but right in the middle.',
    'May your coffee/tea always hit the right temperature and your playlists never miss.',
    'May your worries shrink to the size of dandelion seeds and scatter in the breeze.',
    'May this be the year you stop apologizing for taking up space and start enjoying the view.',
    'May unexpected detours lead you to stories you’ll still grin about ten years from now.',
    'May every wish you tucked inside a lantern tonight travel straight where it needs to go.'
  ];

  function createDefaultData() {
    return {
      openedEnvelopes: [],
      skyWishes: [],
      balloonsPopped: 0,
      seenWelcome: false,
      blessingIndex: 0
    };
  }

  function loadData() {
    var base = createDefaultData();
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      if (Array.isArray(parsed.openedEnvelopes)) {
        base.openedEnvelopes = parsed.openedEnvelopes.filter(function (x) { return typeof x === 'string'; });
      }
      if (Array.isArray(parsed.skyWishes)) {
        base.skyWishes = parsed.skyWishes.slice(0, 30).filter(function (w) {
          return w && typeof w.text === 'string';
        });
      }
      if (typeof parsed.balloonsPopped === 'number' && isFinite(parsed.balloonsPopped)) {
        base.balloonsPopped = Math.max(0, Math.floor(parsed.balloonsPopped));
      }
      base.seenWelcome = !!parsed.seenWelcome;
      if (typeof parsed.blessingIndex === 'number' && isFinite(parsed.blessingIndex)) {
        base.blessingIndex = Math.max(0, Math.floor(parsed.blessingIndex)) % BLESSINGS.length;
      }
    } catch (_) {
      /* private browsing / file:// fallback stays in memory */
    }
    return base;
  }

  var state = loadData();
  function saveData() {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORE_KEY, JSON.stringify(state));
      }
    } catch (_) {
      /* ignore */
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function playSound(name, opts) {
    if (DW.Audio) {
      try {
        if (typeof DW.Audio.unlock === 'function') DW.Audio.unlock();
        if (typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx(name, opts);
      } catch (_) { /* silent */ }
    }
  }

  function announce(msg) {
    if (DW.UI && typeof DW.UI.announce === 'function') {
      DW.UI.announce(msg);
    }
  }

  function toast(title, sub, dur) {
    if (DW.UI && typeof DW.UI.showToast === 'function') {
      DW.UI.showToast(title, sub, dur || 3800);
    }
  }

  function isWorldVisible() {
    var hud = document.getElementById('world-hud');
    return !!(hud && !hud.hidden && hud.classList.contains('is-visible'));
  }

  function isMainModalOpen() {
    var mr = document.getElementById('modal-root');
    return !!(mr && mr.children.length > 0);
  }

  function reducedMotion() {
    return !!(DW.env && DW.env.reducedMotion);
  }

  /* ---- DOM Handles ---- */
  var fxCanvas = null;
  var fxCtx = null;
  var balloonLayer = null;
  var fabBtn = null;
  var fabBadge = null;
  var modalBackdrop = null;
  var lastFocused = null;
  var activeTab = 'lantern';
  var openEnvelopeId = null;
  var fireworksActiveUntil = 0;
  var rafId = 0;
  var lastFrameTime = 0;
  var worldWelcomeFired = false;
  var wishCursor = 0;

  /* ---- Particle / Lantern / Firework Canvas Engine ---- */
  var sparks = [];
  var confetti = [];
  var lanterns = [];
  var rockets = [];

  function resizeFx() {
    if (!fxCanvas || !fxCtx) return;
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    var w = root.innerWidth || 1280;
    var h = root.innerHeight || 720;
    fxCanvas.width = Math.max(1, Math.floor(w * dpr));
    fxCanvas.height = Math.max(1, Math.floor(h * dpr));
    fxCanvas.style.width = w + 'px';
    fxCanvas.style.height = h + 'px';
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnConfettiBurst(x, y, count, palette) {
    var cols = palette || BALLOON_COLORS;
    var n = reducedMotion() ? Math.min(count, 10) : count;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 70 + Math.random() * 190;
      confetti.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 4,
        color: cols[i % cols.length],
        life: 0,
        maxLife: 1.0 + Math.random() * 0.9,
        shape: i % 3 === 0 ? 'circle' : 'petal'
      });
    }
    ensureFxLoop();
  }

  function spawnFireworkBurst(x, y, color) {
    var mainColor = color || BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    var count = reducedMotion() ? 18 : 34;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      var spd = 65 + Math.random() * 115;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 4 === 0 ? '#FFF6DA' : mainColor,
        r: 2.0 + Math.random() * 2.2,
        life: 0,
        maxLife: 1.15 + Math.random() * 0.65,
        trail: []
      });
    }
    // Delicate inner gold core
    var inner = reducedMotion() ? 8 : 14;
    for (var j = 0; j < inner; j++) {
      var a2 = (Math.PI * 2 * j) / inner;
      var s2 = 28 + Math.random() * 34;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(a2) * s2,
        vy: Math.sin(a2) * s2,
        color: '#FFE599',
        r: 1.8,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.35,
        trail: []
      });
    }
    playSound('sparkle', { strength: 0.75, pan: ((x / (root.innerWidth || 1280)) - 0.5) * 1.4 });
    ensureFxLoop();
  }

  function launchRocket(targetX, targetY, color) {
    var h = root.innerHeight || 720;
    rockets.push({
      x: targetX + (Math.random() - 0.5) * 50,
      y: h + 18,
      targetX: targetX,
      targetY: targetY,
      speed: 360 + Math.random() * 110,
      color: color || BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
      done: false
    });
    ensureFxLoop();
  }

  function launchWishLantern(wishText, color) {
    var w = root.innerWidth || 1280;
    var h = root.innerHeight || 720;
    var cleanText = (wishText || '').trim();
    if (cleanText.length > 44) cleanText = cleanText.slice(0, 41) + '…';
    lanterns.push({
      x: w * (0.36 + Math.random() * 0.28),
      y: h + 40,
      vx: (Math.random() - 0.5) * 14,
      vy: reducedMotion() ? -46 : -(52 + Math.random() * 16),
      swayPhase: Math.random() * Math.PI * 2,
      scale: 0.95 + Math.random() * 0.22,
      color: color || '#FFD27D',
      label: cleanText || 'Quiet Birthday Wish',
      life: 0,
      maxLife: 16
    });
    playSound('lantern');
    spawnConfettiBurst(w * 0.5, h * 0.85, 16, ['#FCE9B6', '#F4A599', '#FFF8E6', '#F2C1CF']);
    ensureFxLoop();
  }

  function ensureFxLoop() {
    if (rafId) return;
    lastFrameTime = (root.performance && root.performance.now) ? root.performance.now() : Date.now();
    rafId = root.requestAnimationFrame(stepFx);
  }

  function stepFx(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    var w = root.innerWidth || 1280;
    var h = root.innerHeight || 720;

    if (!fxCtx) {
      rafId = 0;
      return;
    }
    fxCtx.clearRect(0, 0, w, h);

    // Rockets
    for (var ri = rockets.length - 1; ri >= 0; ri--) {
      var rk = rockets[ri];
      var dx = rk.targetX - rk.x;
      var dy = rk.targetY - rk.y;
      var d = Math.hypot(dx, dy);
      if (d < 14 || rk.y <= rk.targetY) {
        spawnFireworkBurst(rk.targetX, rk.targetY, rk.color);
        rockets.splice(ri, 1);
      } else {
        rk.x += (dx / d) * rk.speed * dt;
        rk.y += (dy / d) * rk.speed * dt;
        fxCtx.save();
        fxCtx.fillStyle = '#FFE59B';
        fxCtx.beginPath();
        fxCtx.arc(rk.x, rk.y, 3, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.fillStyle = 'rgba(255, 229, 155, 0.38)';
        fxCtx.beginPath();
        fxCtx.arc(rk.x, rk.y + 8, 2.2, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }
    }

    // Firework Sparks
    for (var si = sparks.length - 1; si >= 0; si--) {
      var sp = sparks[si];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sparks.splice(si, 1);
        continue;
      }
      sp.trail.push({ x: sp.x, y: sp.y });
      if (sp.trail.length > 5) sp.trail.shift();
      sp.vx *= Math.pow(0.28, dt);
      sp.vy *= Math.pow(0.28, dt);
      sp.vy += 42 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      var sa = 1 - (sp.life / sp.maxLife);
      fxCtx.save();
      if (sp.trail.length > 1) {
        fxCtx.strokeStyle = sp.color;
        fxCtx.globalAlpha = sa * 0.42;
        fxCtx.lineWidth = Math.max(1, sp.r * 0.85);
        fxCtx.beginPath();
        fxCtx.moveTo(sp.trail[0].x, sp.trail[0].y);
        for (var t = 1; t < sp.trail.length; t++) fxCtx.lineTo(sp.trail[t].x, sp.trail[t].y);
        fxCtx.stroke();
      }
      fxCtx.globalAlpha = sa;
      fxCtx.fillStyle = sp.color;
      fxCtx.beginPath();
      fxCtx.arc(sp.x, sp.y, sp.r * (0.55 + sa * 0.5), 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    // Confetti & petals
    for (var ci = confetti.length - 1; ci >= 0; ci--) {
      var c = confetti[ci];
      c.life += dt;
      if (c.life >= c.maxLife) {
        confetti.splice(ci, 1);
        continue;
      }
      c.vx *= Math.pow(0.35, dt);
      c.vy += 210 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      var ca = 1 - Math.pow(c.life / c.maxLife, 1.8);
      fxCtx.save();
      fxCtx.translate(c.x, c.y);
      fxCtx.rotate(c.rot);
      fxCtx.globalAlpha = Math.max(0, ca);
      fxCtx.fillStyle = c.color;
      if (c.shape === 'circle') {
        fxCtx.beginPath();
        fxCtx.arc(0, 0, c.w * 0.45, 0, Math.PI * 2);
        fxCtx.fill();
      } else {
        fxCtx.beginPath();
        fxCtx.ellipse(0, 0, c.w * 0.65, c.h * 0.5, 0, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    // Glowing Sky Wish Lanterns
    for (var li = lanterns.length - 1; li >= 0; li--) {
      var ln = lanterns[li];
      ln.life += dt;
      ln.swayPhase += dt * 1.4;
      ln.x += (ln.vx + Math.sin(ln.swayPhase) * 14) * dt;
      ln.y += ln.vy * dt;
      if (ln.life >= ln.maxLife || ln.y < -150) {
        lanterns.splice(li, 1);
        continue;
      }
      var la = ln.life < 0.7 ? (ln.life / 0.7) : (ln.y < 120 ? Math.max(0, (ln.y + 120) / 240) : 1);
      fxCtx.save();
      fxCtx.translate(ln.x, ln.y);
      fxCtx.scale(ln.scale, ln.scale);
      fxCtx.globalAlpha = la;

      // Soft ambient halo (simple layered circles, zero shadowBlur)
      fxCtx.fillStyle = 'rgba(255, 224, 145, 0.16)';
      fxCtx.beginPath();
      fxCtx.arc(0, 0, 54, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.fillStyle = 'rgba(255, 212, 122, 0.24)';
      fxCtx.beginPath();
      fxCtx.arc(0, 0, 34, 0, Math.PI * 2);
      fxCtx.fill();

      // Lantern paper body
      fxCtx.fillStyle = '#FFE4A3';
      fxCtx.strokeStyle = '#C98A3A';
      fxCtx.lineWidth = 1.5;
      fxCtx.beginPath();
      fxCtx.moveTo(-14, -22);
      fxCtx.quadraticCurveTo(-24, -4, -15, 20);
      fxCtx.lineTo(15, 20);
      fxCtx.quadraticCurveTo(24, -4, 14, -22);
      fxCtx.closePath();
      fxCtx.fill();
      fxCtx.stroke();

      // Inner warm flame
      fxCtx.fillStyle = '#FFF9E2';
      fxCtx.beginPath();
      fxCtx.ellipse(0, 4, 8, 12, 0, 0, Math.PI * 2);
      fxCtx.fill();

      // Rib lines
      fxCtx.strokeStyle = 'rgba(201, 138, 58, 0.35)';
      fxCtx.lineWidth = 1;
      fxCtx.beginPath();
      fxCtx.moveTo(0, -22);
      fxCtx.lineTo(0, 20);
      fxCtx.stroke();

      // Hanging wish ribbon tag
      fxCtx.strokeStyle = 'rgba(251, 246, 236, 0.85)';
      fxCtx.beginPath();
      fxCtx.moveTo(0, 20);
      fxCtx.lineTo(Math.sin(ln.swayPhase * 1.6) * 4, 38);
      fxCtx.stroke();

      fxCtx.font = 'italic 12px Georgia, serif';
      var tw = Math.min(220, fxCtx.measureText(ln.label).width + 20);
      fxCtx.fillStyle = 'rgba(251, 246, 236, 0.94)';
      fxCtx.strokeStyle = 'rgba(212, 158, 59, 0.6)';
      roundRect(fxCtx, -tw * 0.5, 38, tw, 24, 12);
      fxCtx.fill();
      fxCtx.stroke();

      fxCtx.fillStyle = '#1E3326';
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.fillText(ln.label, 0, 50, tw - 14);
      fxCtx.restore();
    }

    if (rockets.length || sparks.length || confetti.length || lanterns.length) {
      rafId = root.requestAnimationFrame(stepFx);
    } else {
      rafId = 0;
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---- Poppable Pastel Balloon Wish Shower ---- */
  function showPopCaption(x, y, text) {
    var cap = document.createElement('div');
    cap.className = 'wish-pop-caption';
    cap.textContent = text;
    cap.style.left = Math.max(90, Math.min((root.innerWidth || 1280) - 90, x)) + 'px';
    cap.style.top = Math.max(80, Math.min((root.innerHeight || 720) - 80, y)) + 'px';
    document.body.appendChild(cap);
    root.setTimeout(function () {
      if (cap.parentNode) cap.parentNode.removeChild(cap);
    }, 2700);
  }

  function launchBalloonShower(count, quiet) {
    if (!balloonLayer) return;
    var n = count || 12;
    var w = root.innerWidth || 1280;
    var sideOnly = !!quiet;
    for (var i = 0; i < n; i++) {
      (function (idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wish-balloon';
        var col = BALLOON_COLORS[idx % BALLOON_COLORS.length];
        var leftPx;
        if (sideOnly) {
          leftPx = idx % 2 === 0
            ? (24 + Math.random() * Math.max(60, w * 0.16))
            : (w - 86 - Math.random() * Math.max(60, w * 0.16));
        } else {
          var lane = (idx + 0.35 + Math.random() * 0.3) / n;
          leftPx = Math.max(18, Math.min(w - 78, lane * w));
        }
        var dur = (reducedMotion() ? 14 : (8.5 + Math.random() * 4.5)).toFixed(2) + 's';
        var delay = (idx * (sideOnly ? 0.38 : 0.24)).toFixed(2) + 's';
        var sway = ((idx % 2 === 0 ? 1 : -1) * (14 + Math.random() * 20)).toFixed(1) + 'px';

        btn.style.left = leftPx.toFixed(1) + 'px';
        btn.style.setProperty('--b-color', col);
        btn.style.setProperty('--b-dur', dur);
        btn.style.setProperty('--b-delay', delay);
        btn.style.setProperty('--b-sway', sway);
        btn.setAttribute('aria-label', 'Pop birthday wish balloon');
        btn.innerHTML =
          '<span class="wish-balloon-body"><span class="wish-balloon-hint" aria-hidden="true">' + (idx % 3 === 0 ? '♥' : '✦') + '</span></span>' +
          '<svg class="wish-balloon-string" viewBox="0 0 22 54" aria-hidden="true">' +
          '<path d="M11 0 C18 14, 4 28, 12 42 C14 47, 10 51, 9 54" fill="none" stroke="rgba(180,145,105,0.82)" stroke-width="1.5" stroke-linecap="round"/></svg>';

        function popBalloon() {
          if (btn.classList.contains('is-popping')) return;
          btn.classList.add('is-popping');
          var r = btn.getBoundingClientRect();
          var cx = r.left + r.width * 0.5;
          var cy = r.top + r.height * 0.42;
          var wish = BALLOON_WISHES[wishCursor % BALLOON_WISHES.length];
          wishCursor++;
          state.balloonsPopped++;
          saveData();
          playSound('pop');
          spawnConfettiBurst(cx, cy, 16, [col, '#FFF8E6', '#F4A599', '#FCE9B6']);
          showPopCaption(cx, cy - 10, wish);
          announce('Wish popped: ' + wish);
          root.setTimeout(function () {
            if (btn.parentNode) btn.parentNode.removeChild(btn);
          }, 190);
        }

        btn.addEventListener('click', popBalloon);
        btn.addEventListener('animationend', function (ev) {
          if (ev.animationName === 'wish-balloon-rise' && btn.parentNode) {
            btn.parentNode.removeChild(btn);
          }
        });
        balloonLayer.appendChild(btn);
      })(i);
    }
    if (!quiet) {
      playSound('chime');
      toast('Wish Balloons Released!', 'Tap any floating balloon to pop a birthday wish.', 3800);
    }
  }

  /* ---- Soft Botanical Sky Fireworks Show ---- */
  function launchFireworksShow() {
    var w = root.innerWidth || 1280;
    var h = root.innerHeight || 720;
    var spots = [
      [w * 0.24, h * 0.25, '#F4A599'],
      [w * 0.52, h * 0.19, '#FCE9B6'],
      [w * 0.77, h * 0.27, '#B9DCE8'],
      [w * 0.37, h * 0.22, '#F2C1CF'],
      [w * 0.66, h * 0.21, '#A9D5BA'],
      [w * 0.50, h * 0.28, '#C9BBE6']
    ];
    fireworksActiveUntil = Date.now() + 9000;
    playSound('whoosh');
    spots.forEach(function (s, idx) {
      root.setTimeout(function () {
        launchRocket(s[0], s[1], s[2]);
      }, idx * 620);
    });
    toast('Happy Birthday Fireworks!', 'Tap anywhere in the sky for extra bursts!', 4400);
  }

  /* ---- Modal Builder ---- */
  function updateBadge() {
    if (!fabBadge) return;
    var remaining = OPEN_WHEN_ENVELOPES.length - state.openedEnvelopes.length;
    if (remaining > 0) {
      fabBadge.textContent = String(remaining);
      fabBadge.hidden = false;
    } else {
      fabBadge.hidden = true;
    }
  }

  function closeModal() {
    if (!modalBackdrop) return;
    if (modalBackdrop.parentNode) modalBackdrop.parentNode.removeChild(modalBackdrop);
    modalBackdrop = null;
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (_) { /* ignore */ }
    }
    lastFocused = null;
  }

  function renderModalContent() {
    if (!modalBackdrop) return;
    var body = modalBackdrop.querySelector('.surprise-body');
    var tabs = modalBackdrop.querySelectorAll('.surprise-tab');
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      t.setAttribute('aria-selected', t.getAttribute('data-tab') === activeTab ? 'true' : 'false');
      if (t.getAttribute('data-tab') === 'envelopes') {
        t.textContent = 'Open When (' + state.openedEnvelopes.length + '/' + OPEN_WHEN_ENVELOPES.length + ')';
      }
    }
    if (!body) return;

    if (activeTab === 'lantern') {
      var historyHtml = '';
      if (state.skyWishes.length > 0) {
        historyHtml = '<div class="wish-history"><p class="wish-history-title">My Sky Wishes (' + state.skyWishes.length + ')</p><div class="wish-history-list">';
        for (var wi = 0; wi < state.skyWishes.length; wi++) {
          var item = state.skyWishes[wi];
          historyHtml +=
            '<div class="wish-history-item">' +
            '<p class="wish-history-text">“' + esc(item.text) + '”</p>' +
            '<button type="button" class="wish-relaunch-btn" data-relaunch="' + wi + '">Float again</button>' +
            '</div>';
        }
        historyHtml += '</div></div>';
      }
      body.innerHTML =
        '<p class="surprise-intro">Write one real wish for your new year, Dipti — fold it into a glowing paper lantern and watch it float across the meadow sky.</p>' +
        '<textarea id="wish-input" class="wish-textarea" maxlength="120" placeholder="I wish for…" aria-label="Write your birthday wish"></textarea>' +
        '<p class="wish-privacy-note">Kept privately in your own browser only — never sent anywhere.</p>' +
        '<div class="surprise-btn-row">' +
        '<button type="button" class="surprise-btn surprise-btn--primary" data-action="send-lantern">Fold &amp; Release Lantern</button>' +
        '<button type="button" class="surprise-btn surprise-btn--secondary" data-action="quiet-lantern">Send a Quiet Wish</button>' +
        '</div>' + historyHtml;

      var sendBtn = body.querySelector('[data-action="send-lantern"]');
      var quietBtn = body.querySelector('[data-action="quiet-lantern"]');
      var input = body.querySelector('#wish-input');
      if (sendBtn) {
        sendBtn.addEventListener('click', function () {
          var val = input ? input.value.trim() : '';
          var saved = val || 'A quiet secret wish';
          state.skyWishes.unshift({ text: saved, createdAt: Date.now() });
          if (state.skyWishes.length > 30) state.skyWishes.pop();
          saveData();
          closeModal();
          launchWishLantern(val || 'Quiet Secret Wish');
          toast('Wish Lantern Released', val ? 'Your wish is drifting upward into the sky.' : 'Your quiet secret wish is safely aloft.', 4200);
          announce('Sky lantern released into the meadow sky.');
        });
      }
      if (quietBtn) {
        quietBtn.addEventListener('click', function () {
          state.skyWishes.unshift({ text: 'A quiet secret wish', createdAt: Date.now() });
          if (state.skyWishes.length > 30) state.skyWishes.pop();
          saveData();
          closeModal();
          launchWishLantern('Quiet Secret Wish');
          toast('Quiet Wish Released', 'Only you and the sky know this one.', 4000);
        });
      }
      var relaunchBtns = body.querySelectorAll('[data-relaunch]');
      for (var rbi = 0; rbi < relaunchBtns.length; rbi++) {
        relaunchBtns[rbi].addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-relaunch'));
          var entry = state.skyWishes[idx];
          if (entry) {
            closeModal();
            launchWishLantern(entry.text);
          }
        });
      }
    } else if (activeTab === 'envelopes') {
      if (openEnvelopeId) {
        var found = null;
        for (var ei = 0; ei < OPEN_WHEN_ENVELOPES.length; ei++) {
          if (OPEN_WHEN_ENVELOPES[ei].id === openEnvelopeId) found = OPEN_WHEN_ENVELOPES[ei];
        }
        if (found) {
          body.innerHTML =
            '<div class="env-letter-box">' +
            '<span class="env-letter-tag">' + esc(found.tag) + '</span>' +
            '<h3 class="env-letter-heading">' + esc(found.title) + '</h3>' +
            '<p class="env-letter-copy">' + esc(found.body) + '</p>' +
            '<div class="surprise-btn-row">' +
            '<button type="button" class="surprise-btn surprise-btn--primary" data-action="env-back">Back to Envelopes</button>' +
            '<button type="button" class="surprise-btn surprise-btn--secondary" data-action="env-sparkles">Send Sparkles</button>' +
            '</div></div>';
          body.querySelector('[data-action="env-back"]').addEventListener('click', function () {
            openEnvelopeId = null;
            renderModalContent();
          });
          body.querySelector('[data-action="env-sparkles"]').addEventListener('click', function () {
            var w = root.innerWidth || 1280;
            var h = root.innerHeight || 720;
            spawnConfettiBurst(w * 0.5, h * 0.45, 28);
            playSound('sparkle');
          });
          return;
        }
      }

      var cards = '<p class="surprise-intro">Eight sealed notes tucked just for you — open them whenever a day calls for one. <strong>(' + state.openedEnvelopes.length + '/' + OPEN_WHEN_ENVELOPES.length + ' opened)</strong></p><div class="envelope-grid">';
      for (var k = 0; k < OPEN_WHEN_ENVELOPES.length; k++) {
        var env = OPEN_WHEN_ENVELOPES[k];
        var isOpen = state.openedEnvelopes.indexOf(env.id) !== -1;
        cards +=
          '<button type="button" class="env-card' + (isOpen ? ' is-opened' : '') + '" data-env="' + esc(env.id) + '" style="--seal-color:' + esc(env.seal) + '">' +
          '<span class="env-seal" aria-hidden="true">' + esc(env.icon) + '</span>' +
          '<span class="env-label">' + esc(env.label) + '</span>' +
          '<span class="env-status">' + (isOpen ? 'opened · read again' : 'tap to unseal') + '</span>' +
          '</button>';
      }
      cards += '</div>';
      body.innerHTML = cards;
      var envBtns = body.querySelectorAll('[data-env]');
      for (var eb = 0; eb < envBtns.length; eb++) {
        envBtns[eb].addEventListener('click', function () {
          var id = this.getAttribute('data-env');
          var firstTime = state.openedEnvelopes.indexOf(id) === -1;
          if (firstTime) {
            state.openedEnvelopes.push(id);
            saveData();
            updateBadge();
            playSound('discover');
            spawnConfettiBurst((root.innerWidth || 1280) * 0.5, (root.innerHeight || 720) * 0.4, 24);
          } else {
            playSound('pop');
          }
          openEnvelopeId = id;
          renderModalContent();
        });
      }
    } else if (activeTab === 'blessing') {
      var idxB = state.blessingIndex % BLESSINGS.length;
      body.innerHTML =
        '<p class="surprise-intro">Pull a warm blessing card for the year ahead — as many times as you like.</p>' +
        '<div class="blessing-card">' +
        '<p class="blessing-num">Birthday Blessing · ' + (idxB + 1) + ' of ' + BLESSINGS.length + '</p>' +
        '<p class="blessing-text">“' + esc(BLESSINGS[idxB]) + '”</p>' +
        '</div>' +
        '<div class="surprise-btn-row">' +
        '<button type="button" class="surprise-btn surprise-btn--primary" data-action="next-blessing">Draw Another Blessing</button>' +
        '<button type="button" class="surprise-btn surprise-btn--secondary" data-action="float-blessing">Float as Sky Lantern</button>' +
        '</div>';
      body.querySelector('[data-action="next-blessing"]').addEventListener('click', function () {
        state.blessingIndex = (state.blessingIndex + 1) % BLESSINGS.length;
        saveData();
        playSound('chime');
        spawnConfettiBurst((root.innerWidth || 1280) * 0.5, (root.innerHeight || 720) * 0.42, 14, ['#FCE9B6', '#F4A599', '#FFF8E6']);
        renderModalContent();
      });
      body.querySelector('[data-action="float-blessing"]').addEventListener('click', function () {
        var bText = BLESSINGS[state.blessingIndex % BLESSINGS.length];
        closeModal();
        launchWishLantern(bText.slice(0, 42));
      });
    } else {
      body.innerHTML =
        '<p class="surprise-intro">Launch instant birthday magic right over Dipti’s meadow anytime you want.</p>' +
        '<div class="party-grid">' +
        '<button type="button" class="party-tile" data-action="balloons">' +
        '<span class="party-tile-icon" aria-hidden="true">🎈</span>' +
        '<span class="party-tile-title">Balloon Wish Shower</span>' +
        '<span class="party-tile-desc">Send 12 pastel balloons drifting up — pop each one for a secret wish.</span>' +
        '</button>' +
        '<button type="button" class="party-tile" data-action="fireworks">' +
        '<span class="party-tile-icon" aria-hidden="true">🎆</span>' +
        '<span class="party-tile-title">Sky Fireworks</span>' +
        '<span class="party-tile-desc">Soft botanical bursts across the meadow (try tapping the sky too!).</span>' +
        '</button>' +
        '<button type="button" class="party-tile" data-action="confetti">' +
        '<span class="party-tile-icon" aria-hidden="true">🌸</span>' +
        '<span class="party-tile-title">Petal Confetti Blast</span>' +
        '<span class="party-tile-desc">Shower the screen in pastel blossoms and golden sparkles.</span>' +
        '</button>' +
        '<button type="button" class="party-tile" data-action="quick-lantern">' +
        '<span class="party-tile-icon" aria-hidden="true">🏮</span>' +
        '<span class="party-tile-title">Release 3 Lanterns</span>' +
        '<span class="party-tile-desc">Three warm sky lanterns lifting gently into the breeze.</span>' +
        '</button>' +
        '</div>' +
        '<p class="party-stats">Balloons popped: ' + state.balloonsPopped + ' · Envelopes opened: ' + state.openedEnvelopes.length + '/' + OPEN_WHEN_ENVELOPES.length + ' · Sky wishes: ' + state.skyWishes.length + '</p>';

      body.querySelector('[data-action="balloons"]').addEventListener('click', function () {
        closeModal();
        launchBalloonShower(12, false);
      });
      body.querySelector('[data-action="fireworks"]').addEventListener('click', function () {
        closeModal();
        launchFireworksShow();
      });
      body.querySelector('[data-action="confetti"]').addEventListener('click', function () {
        var w = root.innerWidth || 1280;
        var h = root.innerHeight || 720;
        closeModal();
        playSound('parade');
        spawnConfettiBurst(w * 0.28, h * 0.35, 30);
        spawnConfettiBurst(w * 0.72, h * 0.35, 30);
        spawnConfettiBurst(w * 0.5, h * 0.26, 36);
        toast('Happy Birthday, Dipti!', 'Sending you a shower of petals and good luck.', 3400);
      });
      body.querySelector('[data-action="quick-lantern"]').addEventListener('click', function () {
        closeModal();
        launchWishLantern('Peace & Light');
        root.setTimeout(function () { launchWishLantern('Big Joy Ahead'); }, 650);
        root.setTimeout(function () { launchWishLantern('Happy Birthday'); }, 1300);
      });
    }
  }

  function openModal(initialTab) {
    if (isMainModalOpen()) return;
    if (initialTab) activeTab = initialTab;
    openEnvelopeId = null;
    if (modalBackdrop) return;
    lastFocused = document.activeElement;
    playSound('pop');

    var bd = document.createElement('div');
    bd.className = 'surprise-backdrop';
    bd.innerHTML =
      '<div class="surprise-dialog" role="dialog" aria-modal="true" aria-labelledby="surprise-dialog-title">' +
      '<div class="surprise-header">' +
      '<div>' +
      '<p class="surprise-eyebrow">extra birthday surprises</p>' +
      '<h2 class="surprise-title" id="surprise-dialog-title">Wishes for Dipti</h2>' +
      '</div>' +
      '<button type="button" class="surprise-close" aria-label="Close wishes panel">×</button>' +
      '</div>' +
      '<div class="surprise-tabs" role="tablist" aria-label="Surprise sections">' +
      '<button type="button" class="surprise-tab" role="tab" data-tab="lantern" aria-selected="true">Sky Lantern</button>' +
      '<button type="button" class="surprise-tab" role="tab" data-tab="envelopes" aria-selected="false">Open When (' + state.openedEnvelopes.length + '/8)</button>' +
      '<button type="button" class="surprise-tab" role="tab" data-tab="blessing" aria-selected="false">Blessings</button>' +
      '<button type="button" class="surprise-tab" role="tab" data-tab="party" aria-selected="false">Party Sky</button>' +
      '</div>' +
      '<div class="surprise-body"></div>' +
      '</div>';

    bd.addEventListener('click', function (ev) {
      if (ev.target === bd) closeModal();
    });
    bd.querySelector('.surprise-close').addEventListener('click', closeModal);

    var tabs = bd.querySelectorAll('.surprise-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        activeTab = this.getAttribute('data-tab');
        openEnvelopeId = null;
        renderModalContent();
      });
    }

    document.body.appendChild(bd);
    modalBackdrop = bd;
    renderModalContent();

    var focusEl = bd.querySelector('#wish-input') || bd.querySelector('.surprise-close');
    if (focusEl && typeof focusEl.focus === 'function') focusEl.focus();
  }

  /* ---- Visibility sync with existing world HUD ---- */
  function syncVisibility() {
    if (!fabBtn) return;
    var show = isWorldVisible() && !isMainModalOpen() && !modalBackdrop;
    fabBtn.hidden = !show;
    if (isWorldVisible() && !worldWelcomeFired) {
      worldWelcomeFired = true;
      if (!state.seenWelcome) {
        state.seenWelcome = true;
        saveData();
        root.setTimeout(function () {
          if (isWorldVisible()) {
            launchBalloonShower(5, true);
            toast(
              'Extra Surprise Unlocked',
              'Tap Wishes ✨ (bottom-right) for sky lanterns, wish balloons, fireworks & sealed notes.',
              5400
            );
          }
        }, 1600);
      }
    }
  }

  function init() {
    if (fxCanvas) return;

    fxCanvas = document.createElement('canvas');
    fxCanvas.id = 'surprise-fx-canvas';
    fxCanvas.className = 'surprise-fx-canvas';
    fxCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext && fxCanvas.getContext('2d');
    resizeFx();

    balloonLayer = document.createElement('div');
    balloonLayer.id = 'surprise-balloon-layer';
    balloonLayer.className = 'surprise-balloon-layer';
    balloonLayer.setAttribute('aria-live', 'polite');
    document.body.appendChild(balloonLayer);

    fabBtn = document.createElement('button');
    fabBtn.type = 'button';
    fabBtn.id = 'wish-fab';
    fabBtn.className = 'wish-fab';
    fabBtn.hidden = true;
    fabBtn.setAttribute('aria-label', 'Open birthday wishes and surprises (U)');
    fabBtn.innerHTML =
      '<span class="wish-fab-spark" aria-hidden="true">✦</span>' +
      '<span>Wishes</span>' +
      '<span class="wish-fab-badge" aria-hidden="true"></span>';
    fabBadge = fabBtn.querySelector('.wish-fab-badge');
    updateBadge();
    fabBtn.addEventListener('click', function () {
      openModal();
    });
    document.body.appendChild(fabBtn);

    root.addEventListener('resize', resizeFx);

    // Clicking anywhere on the sky during fireworks triggers an extra pastel burst
    document.addEventListener('pointerdown', function (ev) {
      if (Date.now() > fireworksActiveUntil) return;
      if (ev.target && ev.target.closest && ev.target.closest('button, input, textarea, [role="dialog"], .wish-fab')) return;
      if (isMainModalOpen() || modalBackdrop) return;
      spawnFireworkBurst(ev.clientX, Math.min(ev.clientY, (root.innerHeight || 720) * 0.65));
    });

    // Keyboard shortcuts: Escape closes tray, Tab traps focus, U opens/closes tray
    document.addEventListener('keydown', function (ev) {
      if (modalBackdrop && ev.key === 'Tab') {
        var focusable = modalBackdrop.querySelectorAll('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (focusable.length > 0) {
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
        return;
      }
      if (ev.key === 'Escape' && modalBackdrop) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        closeModal();
        return;
      }
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || (ev.target && ev.target.isContentEditable)) return;
      if ((ev.key === 'u' || ev.key === 'U') && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (modalBackdrop) closeModal();
        else if (isWorldVisible() && !isMainModalOpen()) openModal();
      }
    }, true);

    // Observe HUD & modal-root changes cleanly (low cost)
    var obsTarget = document.getElementById('world-hud');
    var modalRoot = document.getElementById('modal-root');
    if (typeof root.MutationObserver === 'function') {
      var mo = new root.MutationObserver(syncVisibility);
      if (obsTarget) mo.observe(obsTarget, { attributes: true, attributeFilter: ['hidden', 'class'] });
      if (modalRoot) mo.observe(modalRoot, { childList: true });
    }
    syncVisibility();
  }

  DW.Surprises = {
    init: init,
    open: openModal,
    close: closeModal,
    launchBalloonShower: launchBalloonShower,
    launchFireworksShow: launchFireworksShow,
    launchWishLantern: launchWishLantern,
    getState: function () { return state; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
