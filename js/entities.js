/* ==========================================================================
   Dipti's Birthday Sanctuary — Entities, AI, Interactions & Particle Pools
   Module: window.DiptiWorld.Entities (js/entities.js)
   - Dual controls: WASD/Arrows + Shift run + Virtual Joystick + Click-to-Walk
   - 10 autonomous bunnies with hopping arcs, follow, hint_lead, parade AI
   - Generous hitForgiveness (80px touch / 48px mouse) with strict priority
   - Zero-GC fixed-capacity particle pools + dynamic brook proximity audio
   - Mochi 2-pat burrow door + Knock gently fallback + Cake 3-tap parade
   - Balloon sky cameo (45-70s), paper boat spline, 12 rising crest lanterns
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld || (root.DiptiWorld = {});

  var WALK_SPEED = 215;
  var RUN_SPEED = 285;
  var BUNNY_HOP_SPEED = 78;
  var STUCK_TIMEOUT = 0.65;
  var STARRING_IDS = ['pip', 'mochi', 'bramble', 'clover'];

  var DEFAULT_WISHES = [
    'May quiet mornings always find you unhurried and warm.',
    'May the right plot twists always land softly in your favor.',
    'May your laughter keep echoing longer than you expect.',
    'May ordinary Tuesdays feel suspiciously like small holidays.',
    'May someone always save you the corner slice with extra frosting.',
    'May every brave leap open a meadow wider than you pictured.',
    'May your coffee stay hot and your playlists always hit right.',
    'May you keep noticing the tiny good things nobody else sees.'
  ];

  var FLOWER_LABELS = {
    daisy: 'Daisy',
    cornflower: 'Cornflower',
    buttercup: 'Buttercup',
    lavender: 'Lavender',
    cosmos: 'Cosmos'
  };

  var PETAL_COLORS = ['#F7C2D0', '#FFF1F5', '#FCE9B6', '#F4A599', '#D9CBF2'];
  var CONFETTI_COLORS = ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF'];
  var BUTTERFLY_COLORS = ['#F9DA84', '#F4B6C6', '#B9DCE8', '#FFF2CC', '#C9B4EE'];
  var LANTERN_TINTS = ['#FFE29C', '#FFD09A', '#FFEBA8', '#F9C6B8'];

  var DEFAULT_BUNNIES = [
    { id: 'pip', name: 'Pip', x: 1516, y: 1236, coat: '#FBF7EE', accent: '#F2AEA4', accessory: 'bowtie' },
    { id: 'mochi', name: 'Mochi', x: 724, y: 1768, coat: '#FAF2E6', accent: '#EFC2B8', accessory: 'daisy' },
    { id: 'bramble', name: 'Bramble', x: 1628, y: 566, coat: '#C69E7B', accent: '#E3B2A8', accessory: 'glasses' },
    { id: 'clover', name: 'Clover', x: 1248, y: 1096, coat: '#DFD2C0', accent: '#E4AEB0', accessory: 'scarf' },
    { id: 'pippin', name: 'Pippin', x: 762, y: 1126, coat: '#D9A77C', accent: '#E8B3A7', accessory: 'acorn' },
    { id: 'sakura', name: 'Sakura', x: 1998, y: 1258, coat: '#F8ECEC', accent: '#F2A9BC', accessory: 'petals' },
    { id: 'thistle', name: 'Thistle', x: 2334, y: 720, coat: '#CFCAD6', accent: '#DCB8CE', accessory: 'lavender' },
    { id: 'truffle', name: 'Truffle', x: 628, y: 622, coat: '#9E7D67', accent: '#D8A39B', accessory: 'leaf' },
    { id: 'biscuit', name: 'Biscuit', x: 1724, y: 1806, coat: '#E9C89C', accent: '#EBB4A5', accessory: 'dutch' },
    { id: 'luna', name: 'Luna', x: 2684, y: 1948, coat: '#E9EDF4', accent: '#D6B8CA', accessory: 'silver' }
  ];

  // Shared live refs (so zero-arg API calls from UI/FSM always work smoothly)
  var currentState = null;
  var currentWorld = null;
  var currentCallbacks = {};

  var inputKeys = { up: false, down: false, left: false, right: false, shift: false };
  var inputJoy = { x: 0, y: 0 };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }
  function getConst(name, fallback) {
    return (DW.Constants && DW.Constants[name] !== undefined) ? DW.Constants[name] : fallback;
  }

  function resolveCallbacks(cb) {
    return cb || currentCallbacks || {};
  }
  function looksLikeState(obj) {
    return !!(obj && obj.player && Array.isArray(obj.bunnies));
  }
  function looksLikeWorld(obj) {
    return !!(obj && (Array.isArray(obj.riverSamples) || Array.isArray(obj.trees) || typeof obj.elevationAt === 'function'));
  }
  function resolvePair(a, b) {
    var st = currentState;
    var wd = currentWorld;
    if (looksLikeState(a)) st = a;
    else if (looksLikeWorld(a)) wd = a;
    if (looksLikeState(b)) st = b;
    else if (looksLikeWorld(b)) wd = b;
    return { state: st, world: wd };
  }
  function playSfx(name, opts) {
    if (DW.Audio && typeof DW.Audio.playSfx === 'function') {
      try { DW.Audio.playSfx(name, opts); } catch (e) { /* noop */ }
    }
  }
  function emitToast(cb, title, subtitle, duration) {
    if (cb && typeof cb.onToast === 'function') {
      cb.onToast(title, subtitle || '', duration || 2800);
    } else if (DW.UI && typeof DW.UI.showToast === 'function') {
      DW.UI.showToast(title, subtitle || '', duration || 2800);
    }
  }
  function announce(text) {
    if (DW.UI && typeof DW.UI.announce === 'function') DW.UI.announce(text);
  }

  // --- Fixed Zero-GC Particle Pools ---
  function makePool(cap) {
    var arr = new Array(cap);
    for (var i = 0; i < cap; i++) {
      arr[i] = {
        active: false, x: 0, y: 0, vx: 0, vy: 0,
        alpha: 0, life: 0, maxLife: 1, r: 4,
        color: '#FFFFFF', rot: 0, vrot: 0,
        phase: 0, glyph: '♪', angle: 0, homeX: 0, homeY: 0
      };
    }
    return arr;
  }
  function spawnFromPool(pool) {
    for (var i = 0; i < pool.length; i++) {
      if (!pool[i].active) return pool[i];
    }
    // Recycle oldest slot gracefully
    return pool[0];
  }

  function spawnPetal(state, x, y, vx, vy, color, life) {
    var p = spawnFromPool(state.particles.petals);
    p.active = true;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.alpha = 0.9; p.life = 0; p.maxLife = life || (3.2 + Math.random() * 2.5);
    p.r = 3.2 + Math.random() * 2.6;
    p.color = color || PETAL_COLORS[(Math.random() * PETAL_COLORS.length) | 0];
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = (Math.random() - 0.5) * 3.0;
    p.phase = Math.random() * Math.PI * 2;
  }
  function burstPetals(state, x, y, count, speed) {
    var sp = speed || 85;
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      var v = sp * (0.45 + Math.random() * 0.85);
      spawnPetal(state, x, y, Math.cos(a) * v, Math.sin(a) * v - 24, null, 2.2 + Math.random() * 1.4);
    }
  }
  function spawnHeart(state, x, y) {
    var h = spawnFromPool(state.particles.hearts);
    h.active = true;
    h.x = x + (Math.random() - 0.5) * 14;
    h.y = y;
    h.vx = (Math.random() - 0.5) * 18;
    h.vy = -34 - Math.random() * 22;
    h.alpha = 1; h.life = 0; h.maxLife = 1.4 + Math.random() * 0.5;
    h.r = 5.5 + Math.random() * 2.2;
    h.color = Math.random() > 0.35 ? '#EB8492' : '#F4A599';
  }
  function spawnNote(state, x, y, color) {
    var n = spawnFromPool(state.particles.notes);
    n.active = true;
    n.x = x; n.y = y;
    n.vx = (Math.random() - 0.5) * 20;
    n.vy = -38 - Math.random() * 18;
    n.alpha = 1; n.life = 0; n.maxLife = 1.35 + Math.random() * 0.45;
    n.glyph = Math.random() > 0.5 ? '♪' : '♫';
    n.color = color || '#FFF3C4';
  }
  function spawnSparkle(state, x, y, count) {
    var n = count || 8;
    for (var i = 0; i < n; i++) {
      var sp = spawnFromPool(state.particles.sparkles);
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      var v = 22 + Math.random() * 52;
      sp.active = true;
      sp.x = x; sp.y = y;
      sp.vx = Math.cos(a) * v;
      sp.vy = Math.sin(a) * v - 10;
      sp.alpha = 1; sp.life = 0; sp.maxLife = 0.65 + Math.random() * 0.45;
      sp.r = 4 + Math.random() * 4;
    }
  }
  function spawnSmoke(state, x, y, count) {
    var n = count || 1;
    for (var i = 0; i < n; i++) {
      var s = spawnFromPool(state.particles.smoke);
      s.active = true;
      s.x = x + (Math.random() - 0.5) * 6;
      s.y = y;
      s.vx = 6 + (Math.random() - 0.5) * 14;
      s.vy = -22 - Math.random() * 16;
      s.alpha = 0.72; s.life = 0; s.maxLife = 1.6 + Math.random() * 0.8;
      s.r = 4 + Math.random() * 3.5;
    }
  }
  function spawnRipple(state, x, y, maxR) {
    var r = spawnFromPool(state.particles.ripples);
    r.active = true;
    r.x = x; r.y = y;
    r.r = 6; r.vx = maxR || 38; // store target growth speed
    r.alpha = 0.85; r.life = 0; r.maxLife = 1.15;
  }
  function spawnFootstep(state, x, y, angle) {
    var f = spawnFromPool(state.particles.footsteps);
    f.active = true;
    f.x = x; f.y = y; f.angle = angle;
    f.alpha = 0.85; f.life = 0; f.maxLife = 2.6;
  }
  function burstConfetti(state, x, y, count) {
    for (var i = 0; i < count; i++) {
      var c = spawnFromPool(state.particles.confetti);
      var a = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
      var v = 65 + Math.random() * 120;
      c.active = true;
      c.x = x; c.y = y;
      c.vx = Math.cos(a) * v;
      c.vy = Math.sin(a) * v - 20;
      c.alpha = 1; c.life = 0; c.maxLife = 2.0 + Math.random() * 1.1;
      c.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      c.rot = Math.random() * Math.PI * 2;
      c.vrot = (Math.random() - 0.5) * 8;
    }
  }
  function burstSeeds(state, x, y, count) {
    for (var i = 0; i < count; i++) {
      var s = spawnFromPool(state.particles.seeds);
      s.active = true;
      s.x = x; s.y = y - 18;
      s.vx = 28 + Math.random() * 58;
      s.vy = -30 - Math.random() * 34;
      s.alpha = 0.95; s.life = 0; s.maxLife = 3.2 + Math.random() * 1.6;
      s.phase = Math.random() * Math.PI * 2;
    }
  }

  function seedAmbientParticles(world, state) {
    var wb = (world && world.width) || getConst('WORLD_W', 3200);
    var hb = (world && world.height) || getConst('WORLD_H', 2400);

    // Ambient butterflies near sunny meadows
    for (var i = 0; i < state.particles.butterflies.length; i++) {
      var b = state.particles.butterflies[i];
      b.active = true;
      b.homeX = 360 + Math.random() * (wb - 720);
      b.homeY = 300 + Math.random() * (hb - 600);
      b.x = b.homeX;
      b.y = b.homeY;
      b.vx = 0; b.vy = 0;
      b.phase = Math.random() * Math.PI * 2;
      b.color = BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length];
      b.angle = 0;
    }

    // Ambient fireflies clustered heavily near Firefly Hollow & pond + gentle meadow scatter
    for (var f = 0; f < state.particles.fireflies.length; f++) {
      var fi = state.particles.fireflies[f];
      fi.active = true;
      if (f < 14) {
        fi.homeX = 2740 + (Math.random() - 0.5) * 280;
        fi.homeY = 1920 + (Math.random() - 0.5) * 240;
      } else if (f < 22) {
        fi.homeX = 2180 + (Math.random() - 0.5) * 420;
        fi.homeY = 1960 + (Math.random() - 0.5) * 320;
      } else {
        fi.homeX = 300 + Math.random() * (wb - 600);
        fi.homeY = 260 + Math.random() * (hb - 520);
      }
      fi.x = fi.homeX;
      fi.y = fi.homeY;
      fi.phase = Math.random() * Math.PI * 2;
      fi.alpha = 0.85;
      fi.color = f % 3 === 0 ? '#D8FFC8' : '#FFF4B0';
    }

    // Soft floating petals near Cherry Picnic & Lavender Ridge
    for (var p = 0; p < 22; p++) {
      var cx = p < 12 ? 1940 + (Math.random() - 0.5) * 240 : 400 + Math.random() * (wb - 800);
      var cy = p < 12 ? 1160 + (Math.random() - 0.5) * 200 : 280 + Math.random() * (hb - 560);
      spawnPetal(state, cx, cy, 12 + Math.random() * 14, 10 + Math.random() * 14, p < 12 ? '#F7C2D0' : null, 4 + Math.random() * 4);
    }
  }

  // --- Collision / River Helpers ---
  function moveWithCollision(world, x, y, dx, dy, r) {
    if (DW.Collision && typeof DW.Collision.resolveMove === 'function') {
      return DW.Collision.resolveMove(world, x, y, dx, dy, r);
    }
    var wb = (world && world.width) || getConst('WORLD_W', 3200);
    var hb = (world && world.height) || getConst('WORLD_H', 2400);
    return {
      x: clamp(x + dx, 48, wb - 48),
      y: clamp(y + dy, 48, hb - 48),
      collided: false
    };
  }

  function getWaterDist(world, x, y) {
    if (DW.Collision && typeof DW.Collision.getRiverInfo === 'function') {
      try {
        var info = DW.Collision.getRiverInfo(world, x, y);
        var pond = (world && world.pond) || (DW.Data && DW.Data.POND) || { x: 2180, y: 1960, rx: 280, ry: 195 };
        var pDist = Math.max(0, Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry) - 1) * Math.min(pond.rx, pond.ry);
        return Math.min(Math.max(0, info.dist - (info.halfWidth || 56)), pDist);
      } catch (e) { /* fall through */ }
    }
    var samples = (world && world.riverSamples) || [];
    var minD = 9999;
    for (var i = 0; i < samples.length; i += 3) {
      var d = Math.hypot(x - samples[i].x, y - samples[i].y) - (samples[i].halfWidth || 56);
      if (d < minD) minD = d;
    }
    var pond2 = (world && world.pond) || { x: 2180, y: 1960, rx: 280, ry: 195 };
    var pd = Math.max(0, Math.hypot((x - pond2.x) / pond2.rx, (y - pond2.y) / pond2.ry) - 1) * 200;
    return Math.max(0, Math.min(minD, pd));
  }

  function getBiomeAt(world, x, y) {
    var biomes = (world && world.biomes) || (DW.Data && DW.Data.BIOMES) || [];
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < biomes.length; i++) {
      var bx = biomes[i].cx !== undefined ? biomes[i].cx : biomes[i].x;
      var by = biomes[i].cy !== undefined ? biomes[i].cy : biomes[i].y;
      var d = dist(x, y, bx, by);
      if (d < bestD) {
        bestD = d;
        best = biomes[i];
      }
    }
    return best;
  }

  function getSecretList(world) {
    if (world && Array.isArray(world.secrets) && world.secrets.length) return world.secrets;
    if (DW.Data && Array.isArray(DW.Data.SECRETS)) return DW.Data.SECRETS;
    return [];
  }
  function findSecret(world, id) {
    var list = getSecretList(world);
    for (var i = 0; i < list.length; i++) {
      if ((list[i].id || list[i].landmarkId) === id) return list[i];
    }
    return null;
  }
  function computeCrownTier(count) {
    if (count >= 12) return 4;
    if (count >= 9) return 3;
    if (count >= 6) return 2;
    if (count >= 3) return 1;
    return 0;
  }
  function setBunnyBubble(b, text, duration) {
    if (!b) return;
    b.bubbleText = text;
    b.bubbleTimer = duration || 3.4;
  }
  function findBunny(state, id) {
    if (!state || !state.bunnies) return null;
    for (var i = 0; i < state.bunnies.length; i++) {
      if (state.bunnies[i].id === id) return state.bunnies[i];
    }
    return null;
  }

  // --- Secret Discovery Helper ---
  function discoverSecret(id, state, world, cb) {
    if (!state || !id) return false;
    if (state.discoveredSecrets.has(id)) return false;
    state.discoveredSecrets.add(id);
    if (state.discovered.indexOf(id) === -1) state.discovered.push(id);
    state.discoveredCount = state.discoveredSecrets.size;
    state.player.crownTier = computeCrownTier(state.discoveredCount);

    var sec = findSecret(world, id);
    var sx = sec ? sec.x : state.player.x;
    var sy = sec ? sec.y : state.player.y;
    burstPetals(state, sx, sy - 18, 22, 110);
    spawnSparkle(state, sx, sy - 22, 14);

    if (id === 'clover-burrow') state.burrowDoorOpen = true;

    if (cb && typeof cb.onDiscoverSecret === 'function') {
      cb.onDiscoverSecret(sec || { id: id, title: id });
    } else if (cb && typeof cb.onDiscover === 'function') {
      playSfx('discover');
      cb.onDiscover(sec || { id: id, title: id });
      if (state.discoveredCount >= getConst('TOTAL_SECRETS', 12)) {
        Entities.triggerFinaleLanterns(state, world, cb);
        if (typeof cb.onAllDiscovered === 'function') cb.onAllDiscovered();
      }
    } else {
      playSfx('discover');
      if (state.discoveredCount >= getConst('TOTAL_SECRETS', 12)) {
        Entities.triggerFinaleLanterns(state, world, cb);
      }
    }
    saveProgress(state, cb);
    return true;
  }

  function saveProgress(state, cb) {
    if (cb && typeof cb.onSave === 'function') {
      cb.onSave(state);
    } else if (DW.Storage && typeof DW.Storage.save === 'function') {
      DW.Storage.save({
        discovered: state.discovered.slice(),
        flowers: Object.assign({}, state.flowers),
        flowerOrder: state.flowerOrder.slice(),
        pettedBunnies: Object.assign({}, state.pettedBunnies),
        starringPetted: state.starringPetted.slice(),
        wishCoins: state.wishCoins,
        wishesHeard: state.wishesHeard.slice(),
        lanternsReleased: state.lanternsReleased,
        dandelionsBlown: state.dandelionsBlown,
        paradeSeen: state.paradeSeen,
        balloonTaps: state.balloonTaps,
        cakeTaps: state.cakeTaps,
        boatTaps: state.boatTaps,
        stonesPlayed: state.stonesPlayed,
        burrowDoorOpen: state.burrowDoorOpen,
        mailboxFlagUp: state.mailboxFlagUp
      });
    }
  }

  // --- Launch glowing sky lantern ---
  function launchLantern(state, x, y, tint, cb) {
    if (state.lanterns.length >= 24) state.lanterns.shift();
    state.lanterns.push({
      active: true,
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 14 + 8,
      vy: -26 - Math.random() * 14,
      alpha: 0.96,
      scale: 0.9 + Math.random() * 0.25,
      tint: tint || LANTERN_TINTS[(Math.random() * LANTERN_TINTS.length) | 0],
      phase: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 18
    });
    state.lanternsReleased++;
    if (cb && typeof cb.onLanternRelease === 'function') cb.onLanternRelease();
    else playSfx('lantern');
  }

  // --- Paper boat spline update ---
  function computeBridgeSampleT(world) {
    var samples = (world && world.riverSamples) || [];
    if (samples.length < 4) return 0.30;
    var bridges = (world && world.bridges) || [];
    var wf = null;
    for (var i = 0; i < bridges.length; i++) {
      if (bridges[i].id === 'wildflower-bridge') { wf = bridges[i]; break; }
    }
    var tx = wf ? wf.x : 1320;
    var ty = wf ? wf.y : 1140;
    var bestIdx = 0;
    var bestD = Infinity;
    for (var s = 0; s < samples.length; s++) {
      var d = dist(samples[s].x, samples[s].y, tx, ty);
      if (d < bestD) { bestD = d; bestIdx = s; }
    }
    return bestIdx / (samples.length - 1);
  }

  function updatePaperBoat(world, state, dt) {
    var boat = state.paperBoat;
    var samples = (world && world.riverSamples) || [];
    if (!boat || samples.length < 4) return;

    boat.bobPhase += dt;
    if (boat.bounceTimer > 0) boat.bounceTimer = Math.max(0, boat.bounceTimer - dt);

    // Glide gracefully north & south centered right underneath wildflower-bridge
    if (typeof boat.minT !== 'number' || typeof boat.maxT !== 'number') {
      var centerT = computeBridgeSampleT(world);
      boat.minT = clamp(centerT - 0.085, 0.04, 0.85);
      boat.maxT = clamp(centerT + 0.085, boat.minT + 0.08, 0.96);
    }
    boat.t += dt * 0.032 * boat.dir;
    if (boat.t >= boat.maxT) { boat.t = boat.maxT; boat.dir = -1; }
    if (boat.t <= boat.minT) { boat.t = boat.minT; boat.dir = 1; }

    var fIdx = clamp(boat.t, 0, 0.999) * (samples.length - 1);
    var i0 = Math.floor(fIdx);
    var i1 = Math.min(samples.length - 1, i0 + 1);
    var u = fIdx - i0;
    var nx = lerp(samples[i0].x, samples[i1].x, u);
    var ny = lerp(samples[i0].y, samples[i1].y, u);
    var dx = (samples[i1].x - samples[i0].x) * boat.dir;
    var dy = (samples[i1].y - samples[i0].y) * boat.dir;
    boat.x = nx;
    boat.y = ny;
    boat.angle = Math.atan2(dy, dx);
  }

  // --- Public API ---
  var Entities = {
    createState: function (world, saveData) {
      var save = saveData || {};
      var spawn = getConst('SPAWN_POS', { x: 1600, y: 1315 });
      var discSrc = Array.isArray(save.discovered) ? save.discovered :
                    (Array.isArray(save.discoveredSecrets) ? save.discoveredSecrets : []);
      var discovered = new Set(discSrc);
      var picked = new Set(Array.isArray(save.pickedFlowerIds) ? save.pickedFlowerIds : []);
      var blown = new Set(Array.isArray(save.blownDandelionIds) ? save.blownDandelionIds : []);
      var leadSrc = Array.isArray(save.starringPetted) ? save.starringPetted :
                    (Array.isArray(save.leadPettedIds) ? save.leadPettedIds : []);
      var leadPetted = new Set(leadSrc);
      var flowerOrder = Array.isArray(save.flowerOrder) ? save.flowerOrder.slice() :
                        (Array.isArray(save.bouquet) ? save.bouquet.slice() :
                        (Array.isArray(save.collectedFlowers) ? save.collectedFlowers.slice() : []));
      var flowersMap = {};
      if (save.flowers && typeof save.flowers === 'object' && !Array.isArray(save.flowers)) {
        for (var fk in save.flowers) {
          if (Object.prototype.hasOwnProperty.call(save.flowers, fk)) flowersMap[fk] = save.flowers[fk];
        }
      } else {
        for (var fi2 = 0; fi2 < flowerOrder.length; fi2++) {
          var spKey = flowerOrder[fi2];
          flowersMap[spKey] = (flowersMap[spKey] || 0) + 1;
        }
      }
      var pettedMap = {};
      if (save.pettedBunnies && typeof save.pettedBunnies === 'object') {
        for (var pk in save.pettedBunnies) {
          if (Object.prototype.hasOwnProperty.call(save.pettedBunnies, pk)) pettedMap[pk] = save.pettedBunnies[pk];
        }
      }
      var mochiInitPats = (typeof save.mochiPats === 'number') ? save.mochiPats : (pettedMap.mochi || 0);

      var bunnySrc = (world && Array.isArray(world.bunnies) && world.bunnies.length) ? world.bunnies : DEFAULT_BUNNIES;
      var bunnies = [];
      for (var i = 0; i < bunnySrc.length; i++) {
        var b = bunnySrc[i];
        var isMochi = b.id === 'mochi';
        bunnies.push({
          id: b.id,
          name: b.name || b.id,
          coat: b.coat,
          coatShade: b.coatShade,
          accent: b.accent || b.earInner,
          earInner: b.earInner,
          earTip: b.earTip || b.coatShade,
          accessory: b.accessory,
          x: b.x,
          y: b.y,
          homeX: b.x,
          homeY: b.y,
          vx: 0,
          vy: 0,
          facing: 'right',
          state: i % 3 === 0 ? 'rest' : 'idle',
          stateTimer: 1.5 + Math.random() * 2.5,
          targetX: b.x,
          targetY: b.y,
          earPhase: i * 0.9,
          blinkTimer: 1.2 + Math.random() * 3.0,
          petCount: isMochi ? mochiInitPats : (pettedMap[b.id] || 0),
          followTimer: 0,
          hintCooldown: 0,
          hintTargetId: null,
          bubbleText: '',
          bubbleTimer: 0,
          hopZ: 0,
          hopVz: 0,
          squashX: 1,
          squashY: 1,
          isLead: STARRING_IDS.indexOf(b.id) !== -1,
          cloverPips: isMochi ? (discovered.has('clover-burrow') ? 3 : Math.min(2, mochiInitPats)) : 0
        });
      }

      var boatCenterT = computeBridgeSampleT(world);
      var boatMinT = clamp(boatCenterT - 0.085, 0.04, 0.85);
      var boatMaxT = clamp(boatCenterT + 0.085, boatMinT + 0.08, 0.96);
      var state = {
        player: {
          x: spawn.x,
          y: spawn.y,
          vx: 0,
          vy: 0,
          facing: 'right',
          facingAngle: 0,
          stepPhase: 0,
          stepTimer: 0,
          sitMode: false,
          crownTier: computeCrownTier(discovered.size),
          moveTarget: null,
          moveIntent: null,
          stuckTimer: 0,
          lastMoveDist: 0,
          scarfPts: [
            { x: spawn.x - 8, y: spawn.y },
            { x: spawn.x - 16, y: spawn.y + 2 },
            { x: spawn.x - 24, y: spawn.y + 4 }
          ],
          tapRipple: null
        },
        bunnies: bunnies,
        paperBoat: {
          t: clamp(boatCenterT - 0.02, boatMinT, boatMaxT),
          minT: boatMinT,
          maxT: boatMaxT,
          dir: 1,
          bobPhase: 0,
          bounceTimer: 0,
          x: 1320,
          y: 1140,
          angle: -Math.PI * 0.5
        },
        balloonCameo: { active: false, x: -120, y: 980, vx: 38, bobPhase: 0, nextSpawnTimer: 45 + Math.random() * 25, bounceTimer: 0, scale: 1 },
        lanterns: [],
        skyCrestLanterns: [],
        crestSpawnQueue: 0,
        crestSpawnTimer: 0,
        parade: { active: false, timer: 0, duration: 10.0, angle: 0, noteTimer: 0 },
        particles: {
          petals: makePool(110),
          butterflies: makePool(14),
          fireflies: makePool(42),
          seeds: makePool(48),
          hearts: makePool(32),
          notes: makePool(28),
          confetti: makePool(90),
          smoke: makePool(40),
          ripples: makePool(28),
          footsteps: makePool(36),
          sparkles: makePool(48)
        },
        discoveredSecrets: discovered,
        discovered: Array.from(discovered),
        discoveredCount: discovered.size,
        pickedFlowerIds: picked,
        bouquet: flowerOrder,
        flowerOrder: flowerOrder,
        flowers: flowersMap,
        blownDandelionIds: blown,
        dandelionsBlown: save.dandelionsBlown || blown.size,
        leadPettedIds: leadPetted,
        starringPetted: Array.from(leadPetted),
        pettedBunnies: pettedMap,
        mochiPats: mochiInitPats || (discovered.has('clover-burrow') ? 2 : 0),
        burrowDoorOpen: !!save.burrowDoorOpen || discovered.has('clover-burrow'),
        mailboxFlagUp: !!save.mailboxFlagUp,
        wishesTossed: save.wishCoins || save.wishesTossed || 0,
        wishCoins: save.wishCoins || save.wishesTossed || 0,
        wishesHeard: Array.isArray(save.wishesHeard) ? save.wishesHeard.slice() : [],
        lanternsReleased: save.lanternsReleased || 0,
        paradeSeen: !!save.paradeSeen,
        balloonTaps: save.balloonTaps || 0,
        cakeTaps: save.cakeTaps || 0,
        boatTaps: save.boatTaps || 0,
        stonesPlayed: save.stonesPlayed || 0,
        swingAngle: 0,
        swingVel: 0.14,
        cakeTapCount: 0,
        cakeTapTimer: 0,
        lastStepStoneIndex: -1,
        rainbowAlpha: discovered.size >= getConst('TOTAL_SECRETS', 12) ? 1.0 : 0.0,
        toastQueue: [],
        activeBiome: null,
        smokeTimer: 0,
        petalAmbientTimer: 0,
        brookTimer: 0,
        elapsed: 0
      };

      seedAmbientParticles(world, state);
      updatePaperBoat(world, state, 0);

      currentWorld = world;
      currentState = state;
      return state;
    },

    setMoveTarget: function (wx, wy, intent, stateArg) {
      var st = stateArg || currentState;
      if (!st || !st.player) return;
      st.player.sitMode = false;
      st.player.moveTarget = { x: wx, y: wy };
      st.player.moveIntent = intent || null;
      st.player.stuckTimer = 0;
      st.player.lastMoveDist = dist(st.player.x, st.player.y, wx, wy);
      st.player.tapRipple = { x: wx, y: wy, r: 6, alpha: 0.85 };
    },

    setKeys: function (keysObj) {
      if (!keysObj) return;
      inputKeys.up = !!(keysObj.up || keysObj.ArrowUp || keysObj.KeyW || keysObj.w);
      inputKeys.down = !!(keysObj.down || keysObj.ArrowDown || keysObj.KeyS || keysObj.s);
      inputKeys.left = !!(keysObj.left || keysObj.ArrowLeft || keysObj.KeyA || keysObj.a);
      inputKeys.right = !!(keysObj.right || keysObj.ArrowRight || keysObj.KeyD || keysObj.d);
      inputKeys.shift = !!(keysObj.shift || keysObj.ShiftLeft || keysObj.ShiftRight || keysObj.Shift);
    },

    setJoystick: function (vx, vy) {
      inputJoy.x = clamp(vx || 0, -1, 1);
      inputJoy.y = clamp(vy || 0, -1, 1);
    },

    clearInputs: function () {
      inputKeys.up = inputKeys.down = inputKeys.left = inputKeys.right = inputKeys.shift = false;
      inputJoy.x = inputJoy.y = 0;
      if (currentState && currentState.player) {
        currentState.player.moveTarget = null;
        currentState.player.moveIntent = null;
        currentState.player.vx = 0;
        currentState.player.vy = 0;
      }
    },

    triggerParade: function (a, b, cbArg) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      var cb = resolveCallbacks(cbArg);
      if (!st) return;
      st.parade.active = true;
      st.parade.timer = 0;
      st.parade.duration = 10.0;
      st.parade.noteTimer = 0;
      st.paradeSeen = true;
      for (var i = 0; i < st.bunnies.length; i++) {
        var bun = st.bunnies[i];
        bun.state = 'celebrate';
        bun.hopVz = 140 + (i % 3) * 28;
        if (i === 0) setBunnyBubble(bun, 'Bunny Parade for Dipti!', 3.6);
      }
      burstConfetti(st, st.player.x, st.player.y - 36, 42);
      if (cb && typeof cb.onParadeStart === 'function') {
        cb.onParadeStart();
      } else {
        playSfx('parade');
        emitToast(cb, 'Mini Bunny Parade!', 'All ten buns hopped over to celebrate you.', 3800);
      }
      announce('Mini Bunny Parade started!');
    },

    triggerFinaleLanterns: function (a, b) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      if (!st) return;
      st.crestSpawnQueue = 12;
      st.crestSpawnTimer = 0.05;
      for (var i = 0; i < st.bunnies.length; i++) {
        st.bunnies[i].state = 'celebrate';
        st.bunnies[i].hopVz = 125 + Math.random() * 45;
      }
      playSfx('finale');
    },

    triggerKnockBurrow: function (a, b, cbArg) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      var wd = pair.world;
      var cb = resolveCallbacks(cbArg);
      if (!st) return false;
      st.burrowDoorOpen = true;
      var mochi = findBunny(st, 'mochi');
      if (mochi) {
        mochi.cloverPips = 3;
        mochi.hopVz = 135;
        setBunnyBubble(mochi, 'Come on in!', 3.0);
      }
      playSfx('knock');
      spawnSparkle(st, 680, 1736, 12);
      if (!st.discoveredSecrets.has('clover-burrow')) {
        discoverSecret('clover-burrow', st, wd, cb);
      } else {
        emitToast(cb, 'Clover Burrow', 'A warm kettle is always humming inside.', 2600);
      }
      return true;
    },

    triggerCakeTap: function (a, b, cbArg) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      var wd = pair.world;
      var cb = resolveCallbacks(cbArg);
      if (!st) return false;
      if (st.cakeTapTimer <= 0) st.cakeTapCount = 0;
      st.cakeTapCount++;
      st.cakeTaps++;
      st.cakeTapTimer = 5.0;
      var cake = getConst('CAKE_POS', { x: 1600, y: 1220 });
      spawnSparkle(st, cake.x, cake.y - 72, 10);
      playSfx('sparkle');
      if (st.cakeTapCount >= 3) {
        st.cakeTapCount = 0;
        st.cakeTapTimer = 0;
        Entities.triggerParade(st, wd, cb);
      } else {
        emitToast(cb, 'Birthday Cake', st.cakeTapCount === 1 ? 'Make another wish… (tap twice more!)' : 'One more tap for a surprise!', 2200);
      }
      return true;
    },

    sitToggle: function (a, b, cbArg) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      var cb = resolveCallbacks(cbArg);
      if (!st) return false;
      st.player.sitMode = !st.player.sitMode;
      st.player.moveTarget = null;
      if (st.player.sitMode) {
        playSfx('chime');
        spawnPetal(st, st.player.x, st.player.y - 36, 12, -16, '#F7C2D0', 2.8);
        emitToast(cb, 'A quiet moment', 'Take a breath and watch the petals drift.', 2800);
      }
      return st.player.sitMode;
    },

    handleWorldTap: function (wx, wy, isTouch, a, b, cbArg) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      var wd = pair.world;
      var cb = resolveCallbacks(cbArg);
      if (!st || !wd) return { handled: false, action: null };

      var hitR = isTouch ? getConst('HIT_TOUCH', 80) : getConst('HIT_MOUSE', 48);

      // 1. Undiscovered Secret prop/landmark (wildflower-bridge boat OR plaque!)
      // Check if tap lands directly on a bunny closer than the secret plaque
      var nearestTapBunny = null;
      var nearestTapBD = hitR;
      for (var tbi = 0; tbi < st.bunnies.length; tbi++) {
        var tb = st.bunnies[tbi];
        var tbd = dist(wx, wy, tb.x, tb.y - 10);
        if (tbd < nearestTapBD) {
          nearestTapBD = tbd;
          nearestTapBunny = tb;
        }
      }

      var boat = st.paperBoat;
      if (boat && !st.discoveredSecrets.has('wildflower-bridge') && dist(wx, wy, boat.x, boat.y) <= hitR) {
        if (!nearestTapBunny || dist(wx, wy, boat.x, boat.y) <= nearestTapBD) {
          boat.bounceTimer = 0.8;
          spawnRipple(st, boat.x, boat.y, 44);
          discoverSecret('wildflower-bridge', st, wd, cb);
          return { handled: true, action: 'secret:wildflower-bridge' };
        }
      }

      var secrets = getSecretList(wd);
      for (var si = 0; si < secrets.length; si++) {
        var sec = secrets[si];
        var sid = sec.id || sec.landmarkId;
        if (!sid || st.discoveredSecrets.has(sid)) continue;
        var sDist = dist(wx, wy, sec.x, sec.y);
        var sHitR = sid === 'clover-burrow' ? Math.min(hitR, 44) : Math.max(hitR, sec.radius ? Math.min(82, sec.radius) : hitR);
        if (sDist <= sHitR) {
          // If the user tapped right on a companion bunny (e.g. Mochi by burrow door or Clover by bridge), pet first!
          if (nearestTapBunny && nearestTapBD < sDist) continue;
          // If clover-burrow door clicked directly -> knock gently!
          if (sid === 'clover-burrow') {
            Entities.triggerKnockBurrow(st, wd, cb);
            return { handled: true, action: 'knock:clover-burrow' };
          }
          discoverSecret(sid, st, wd, cb);
          return { handled: true, action: 'secret:' + sid };
        }
      }

      // 2. Drifting Balloon Sky Cameo
      var bal = st.balloonCameo;
      if (bal && bal.active && dist(wx, wy, bal.x, bal.y) <= hitR + 18) {
        bal.bounceTimer = 0.7;
        st.balloonTaps++;
        burstPetals(st, bal.x, bal.y, 22, 125);
        spawnSparkle(st, bal.x, bal.y, 12);
        if (cb && typeof cb.onBalloonTap === 'function') {
          cb.onBalloonTap();
        } else {
          playSfx('pop');
          emitToast(cb, "Pip's balloon says hi again!", 'Still floating happily above your meadow.', 3200);
        }
        return { handled: true, action: 'balloon_cameo' };
      }

      // 3. Paper Boat (even after secret found)
      if (boat && dist(wx, wy, boat.x, boat.y) <= hitR) {
        boat.bounceTimer = 0.8;
        st.boatTaps++;
        spawnRipple(st, boat.x, boat.y, 48);
        playSfx('pop');
        emitToast(cb, 'Little paper boat', 'Sailing safely under the bridge.', 2200);
        return { handled: true, action: 'paper_boat' };
      }

      // 4. Bunny petting!
      var hitBunny = null;
      var bestBD = hitR;
      for (var bi = 0; bi < st.bunnies.length; bi++) {
        var bun = st.bunnies[bi];
        var bd = dist(wx, wy, bun.x, bun.y - 10);
        if (bd <= bestBD) {
          bestBD = bd;
          hitBunny = bun;
        }
      }
      if (hitBunny) {
        handlePetBunny(hitBunny, st, wd, cb);
        return { handled: true, action: 'pet:' + hitBunny.id };
      }

      // 5. World Toys!
      var cake = getConst('CAKE_POS', { x: 1600, y: 1220 });
      if (dist(wx, wy, cake.x, cake.y - 32) <= Math.max(hitR, 62)) {
        Entities.triggerCakeTap(st, wd, cb);
        return { handled: true, action: 'cake_tap' };
      }
      if (dist(wx, wy, 820, 1080) <= hitR) {
        st.swingVel += (st.swingAngle >= 0 ? -0.95 : 0.95);
        playSfx('whoosh');
        burstPetals(st, 820, 1040, 8, 65);
        return { handled: true, action: 'oak_swing' };
      }
      if (dist(wx, wy, 1680, 520) <= hitR) {
        st.mailboxFlagUp = !st.mailboxFlagUp;
        playSfx('pop');
        emitToast(cb, st.mailboxFlagUp ? 'Mailbox flag up!' : 'Mailbox flag tucked down', st.mailboxFlagUp ? 'Sending best-friend wishes skyward.' : 'All notes delivered safely.', 2200);
        saveProgress(st, cb);
        return { handled: true, action: 'mailbox' };
      }
      if (dist(wx, wy, 580, 560) <= hitR) {
        spawnSmoke(st, 576, 548, 8);
        playSfx('pop');
        emitToast(cb, 'Warm chamomile tea', 'Freshly steeped and always unhurried.', 2300);
        return { handled: true, action: 'teapot' };
      }
      if (dist(wx, wy, 1660, 1760) <= hitR) {
        var wishes = (DW.Data && DW.Data.RANDOM_WISHES && DW.Data.RANDOM_WISHES.length) ? DW.Data.RANDOM_WISHES : DEFAULT_WISHES;
        var wish = wishes[st.wishCoins % wishes.length];
        st.wishesTossed++;
        st.wishCoins++;
        if (st.wishesHeard.indexOf(wish) === -1) st.wishesHeard.push(wish);
        spawnSparkle(st, 1660, 1738, 12);
        spawnRipple(st, 1660, 1738, 22);
        if (cb && typeof cb.onCoinToss === 'function') {
          cb.onCoinToss(wish);
        } else {
          playSfx('coin');
          emitToast(cb, 'Wish coin tossed', wish, 4200);
        }
        saveProgress(st, cb);
        return { handled: true, action: 'wishing_well' };
      }
      if (dist(wx, wy, 2280, 740) <= hitR) {
        for (var ch = 0; ch < 5; ch++) spawnNote(st, 2260 + ch * 10, 690, '#D9CBF2');
        if (DW.Audio && typeof DW.Audio.playStoneNote === 'function') {
          DW.Audio.playStoneNote(0);
          DW.Audio.playStoneNote(2);
          DW.Audio.playStoneNote(4);
        } else playSfx('chime');
        emitToast(cb, 'Lavender wind chimes', 'A tiny sunlit chord drifts through the purple.', 2400);
        return { handled: true, action: 'chimes' };
      }
      if (dist(wx, wy, 1940, 1200) <= hitR) {
        Entities.sitToggle(st, wd, cb);
        return { handled: true, action: 'picnic_sit' };
      }
      if (dist(wx, wy, 680, 1740) <= hitR) {
        Entities.triggerKnockBurrow(st, wd, cb);
        return { handled: true, action: 'knock:clover-burrow' };
      }

      // Dandelion puff clocks
      var dands = wd.dandelions || [];
      for (var di = 0; di < dands.length; di++) {
        var dl = dands[di];
        if (!st.blownDandelionIds.has(dl.id) && dist(wx, wy, dl.x, dl.y - 14) <= hitR) {
          st.blownDandelionIds.add(dl.id);
          st.dandelionsBlown++;
          burstSeeds(st, dl.x, dl.y, 18);
          if (cb && typeof cb.onDandelionBlow === 'function') cb.onDandelionBlow();
          else playSfx('blow');
          emitToast(cb, 'Dandelion wish sent!', 'Catching a ride on the warm breeze.', 2400);
          saveProgress(st, cb);
          return { handled: true, action: 'dandelion:' + dl.id };
        }
      }

      // Stepping stones musical tap
      var stones = wd.steppingStones || (DW.Data && DW.Data.STEPPING_STONES) || [];
      for (var ss = 0; ss < stones.length; ss++) {
        if (dist(wx, wy, stones[ss].x, stones[ss].y) <= (stones[ss].r || 36) + 12) {
          st.stonesPlayed++;
          spawnRipple(st, stones[ss].x, stones[ss].y, 46);
          spawnNote(st, stones[ss].x, stones[ss].y - 12, '#B9DCE8');
          if (cb && typeof cb.onStoneStep === 'function') cb.onStoneStep(ss);
          else if (DW.Audio && typeof DW.Audio.playStoneNote === 'function') DW.Audio.playStoneNote(ss);
          else playSfx('stone');
          return { handled: true, action: 'stone:' + ss };
        }
      }

      // Pond lantern launch! (tap pond edge / water away from islet & stones)
      var pond = wd.pond || (DW.Data && DW.Data.POND) || { x: 2180, y: 1960, rx: 280, ry: 195 };
      var islet = wd.islet || (DW.Data && DW.Data.ISLET) || { x: 2210, y: 1975, rx: 92, ry: 76 };
      var inPond = Math.hypot((wx - pond.x) / pond.rx, (wy - pond.y) / pond.ry) < 0.96;
      var onIslet = Math.hypot((wx - islet.x) / (islet.rx + 10), (wy - islet.y) / (islet.ry + 10)) < 1.0;
      if (inPond && !onIslet) {
        launchLantern(st, wx, wy, null, cb);
        spawnRipple(st, wx, wy, 44);
        if (!cb || typeof cb.onLanternRelease !== 'function') {
          emitToast(cb, 'Sky lantern released', 'Floating gently toward the horizon.', 2400);
        }
        saveProgress(st, cb);
        return { handled: true, action: 'pond_lantern' };
      }

      // 6. Pickable Wildflower
      var flowers = wd.flowers || [];
      for (var fi = 0; fi < flowers.length; fi++) {
        var fl = flowers[fi];
        if (!st.pickedFlowerIds.has(fl.id) && dist(wx, wy, fl.x, fl.y - 10) <= hitR) {
          pickFlower(fl, st, cb);
          return { handled: true, action: 'flower:' + fl.id };
        }
      }

      // 7. Walk target!
      Entities.setMoveTarget(wx, wy, null, st);
      return { handled: true, action: 'walk' };
    },

    getInteractTarget: function (a, b) {
      var pair = resolvePair(a, b);
      var wd = pair.world;
      var st = pair.state;
      if (!wd || !st || !st.player) return null;
      var px = st.player.x;
      var py = st.player.y;
      var rad = getConst('INTERACT_R', 72);

      var best = null;
      var bestD = Infinity;
      function consider(d, obj) {
        if (d <= obj.range && d < bestD) {
          bestD = d;
          best = obj;
        }
      }

      // Undiscovered secrets first (with extra generous prompt range for landmarks!)
      var secrets = getSecretList(wd);
      for (var si = 0; si < secrets.length; si++) {
        var sec = secrets[si];
        var sid = sec.id || sec.landmarkId;
        if (st.discoveredSecrets.has(sid)) continue;
        var sRange = sid === 'wildflower-bridge' ? 112 : (sid === 'clover-burrow' ? 92 : 96);
        consider(dist(px, py, sec.x, sec.y) * 0.72, {
          kind: sid === 'clover-burrow' ? 'knock' : 'secret',
          id: sid,
          label: sid === 'clover-burrow' ? 'Knock gently [E]' : 'Discover [E]',
          x: sec.x, y: sec.y, range: sRange * 0.75
        });
      }

      // Bunnies
      for (var bi = 0; bi < st.bunnies.length; bi++) {
        var b = st.bunnies[bi];
        consider(dist(px, py, b.x, b.y), {
          kind: 'bunny', id: b.id,
          label: 'Pet ' + (b.name || b.id) + ' [E]',
          x: b.x, y: b.y, range: rad
        });
      }

      // World toys
      consider(dist(px, py, 1660, 1760), { kind: 'well', id: 'wishing-well', label: 'Toss wish coin [E]', x: 1660, y: 1760, range: 86 });
      consider(dist(px, py, 1600, 1220), { kind: 'cake', id: 'cake', label: 'Tap cake [E]', x: 1600, y: 1220, range: 88 });
      consider(dist(px, py, 1940, 1200), { kind: 'sit', id: 'cherry-picnic', label: st.player.sitMode ? 'Stand up [E]' : 'Sit awhile [E]', x: 1940, y: 1200, range: 82 });
      consider(dist(px, py, 2210, 1975), { kind: 'lantern', id: 'islet-lantern', label: 'Release lantern [E]', x: 2210, y: 1975, range: 96 });
      consider(dist(px, py, 1680, 520), { kind: 'mailbox', id: 'mailbox', label: st.mailboxFlagUp ? 'Lower flag [E]' : 'Raise flag [E]', x: 1680, y: 520, range: 76 });
      consider(dist(px, py, 2280, 740), { kind: 'chimes', id: 'chimes', label: 'Ring chimes [E]', x: 2280, y: 740, range: 84 });

      // Pickable flowers
      var flowers = wd.flowers || [];
      for (var fi = 0; fi < flowers.length; fi++) {
        var fl = flowers[fi];
        if (st.pickedFlowerIds.has(fl.id)) continue;
        var spLabel = FLOWER_LABELS[fl.species] || 'Flower';
        consider(dist(px, py, fl.x, fl.y), {
          kind: 'flower', id: fl.id,
          label: 'Pick ' + spLabel + ' [E]',
          x: fl.x, y: fl.y, range: 64
        });
      }

      // Dandelions
      var dands = wd.dandelions || [];
      for (var di = 0; di < dands.length; di++) {
        var dl = dands[di];
        if (st.blownDandelionIds.has(dl.id)) continue;
        consider(dist(px, py, dl.x, dl.y), {
          kind: 'dandelion', id: dl.id,
          label: 'Blow dandelion [E]',
          x: dl.x, y: dl.y, range: 64
        });
      }

      return best;
    },

    interactNearest: function (a, b, cbArg) {
      var pair = resolvePair(a, b);
      var st = pair.state;
      var wd = pair.world;
      var cb = resolveCallbacks(cbArg);
      var target = Entities.getInteractTarget(wd, st);
      if (!target) return false;

      if (target.kind === 'knock') {
        return Entities.triggerKnockBurrow(st, wd, cb);
      }
      if (target.kind === 'secret') {
        return discoverSecret(target.id, st, wd, cb);
      }
      if (target.kind === 'bunny') {
        var b = findBunny(st, target.id);
        if (b) handlePetBunny(b, st, wd, cb);
        return true;
      }
      if (target.kind === 'well') {
        return Entities.handleWorldTap(1660, 1760, false, st, wd, cb).handled;
      }
      if (target.kind === 'cake') {
        return Entities.triggerCakeTap(st, wd, cb);
      }
      if (target.kind === 'sit') {
        Entities.sitToggle(st, wd, cb);
        return true;
      }
      if (target.kind === 'lantern') {
        launchLantern(st, target.x + 28, target.y - 12, null, cb);
        if (!cb || typeof cb.onLanternRelease !== 'function') {
          emitToast(cb, 'Sky lantern released', 'Carrying a warm birthday wish upward.', 2600);
        }
        saveProgress(st, cb);
        return true;
      }
      if (target.kind === 'mailbox') {
        return Entities.handleWorldTap(1680, 520, false, st, wd, cb).handled;
      }
      if (target.kind === 'chimes') {
        return Entities.handleWorldTap(2280, 740, false, st, wd, cb).handled;
      }
      if (target.kind === 'flower') {
        var flowers = wd.flowers || [];
        for (var i = 0; i < flowers.length; i++) {
          if (flowers[i].id === target.id) {
            pickFlower(flowers[i], st, cb);
            return true;
          }
        }
      }
      if (target.kind === 'dandelion') {
        return Entities.handleWorldTap(target.x, target.y - 10, false, st, wd, cb).handled;
      }
      return false;
    },

    update: function (dt, a, b, cbArg) {
      var pair = resolvePair(a, b);
      var wd = pair.world;
      var st = pair.state;
      var cb = resolveCallbacks(cbArg);
      if (!wd || !st) return;

      currentWorld = wd;
      currentState = st;
      if (cbArg) currentCallbacks = cbArg;

      var safeDt = clamp(dt || 0.016, 0, 0.08);
      st.elapsed += safeDt;

      // Cake tap window timer
      if (st.cakeTapTimer > 0) {
        st.cakeTapTimer = Math.max(0, st.cakeTapTimer - safeDt);
        if (st.cakeTapTimer === 0) st.cakeTapCount = 0;
      }

      // Rainbow smooth fade-in at 12/12
      var totalS = getConst('TOTAL_SECRETS', 12);
      var targetRainbow = st.discoveredCount >= totalS ? 1.0 : 0.0;
      st.rainbowAlpha = lerp(st.rainbowAlpha, targetRainbow, 1 - Math.exp(-1.5 * safeDt));

      // Oak swing pendulum decay
      var restSwing = Math.sin(st.elapsed * 1.25) * 0.09;
      var acc = -6.2 * (st.swingAngle - restSwing) - 1.15 * st.swingVel;
      st.swingVel += acc * safeDt;
      st.swingAngle += st.swingVel * safeDt;

      // Explorer movement (dual input!)
      updatePlayer(safeDt, wd, st, cb);

      // Update biome name & stepping stone notes
      var biome = getBiomeAt(wd, st.player.x, st.player.y);
      if (biome && (!st.activeBiome || st.activeBiome.id !== biome.id)) {
        st.activeBiome = biome;
        if (cb && typeof cb.onBiomeChange === 'function') cb.onBiomeChange(biome);
      }

      var stones = wd.steppingStones || (DW.Data && DW.Data.STEPPING_STONES) || [];
      var onIdx = -1;
      for (var ss = 0; ss < stones.length; ss++) {
        if (dist(st.player.x, st.player.y, stones[ss].x, stones[ss].y) < (stones[ss].r || 36) * 0.85) {
          onIdx = ss;
          break;
        }
      }
      if (onIdx !== -1 && onIdx !== st.lastStepStoneIndex) {
        spawnRipple(st, stones[onIdx].x, stones[onIdx].y, 44);
        spawnNote(st, stones[onIdx].x, stones[onIdx].y - 14, '#B9DCE8');
        if (DW.Audio && typeof DW.Audio.playStoneNote === 'function') DW.Audio.playStoneNote(onIdx);
        else playSfx('stone');
      }
      st.lastStepStoneIndex = onIdx;

      // Update brook proximity audio (~120ms cadence)
      st.brookTimer += safeDt;
      if (st.brookTimer >= 0.12) {
        st.brookTimer = 0;
        var wDist = getWaterDist(wd, st.player.x, st.player.y);
        var prox = clamp(1 - wDist / 360, 0, 1);
        if (DW.Audio && typeof DW.Audio.setBrookProximity === 'function') {
          DW.Audio.setBrookProximity(prox);
        }
      }

      // Autonomous bunny AI & parade
      updateBunnies(safeDt, wd, st);

      // Paper boat under bridge
      updatePaperBoat(wd, st, safeDt);

      // Drifting Balloon Sky Cameo (every 45-70s!)
      updateBalloonCameo(safeDt, st);

      // Rising 12 crest lanterns queue (220ms stagger)
      if (st.crestSpawnQueue > 0) {
        st.crestSpawnTimer -= safeDt;
        if (st.crestSpawnTimer <= 0) {
          st.crestSpawnTimer = 0.22;
          var idx = 12 - st.crestSpawnQueue;
          var base = getConst('CAKE_POS', { x: 1600, y: 1220 });
          st.skyCrestLanterns.push({
            active: true,
            x: base.x - 190 + idx * 34 + (Math.random() - 0.5) * 20,
            y: base.y + 40,
            vx: (Math.random() - 0.5) * 10,
            vy: -38 - (idx % 3) * 7,
            alpha: 1.0,
            scale: 1.08,
            tint: LANTERN_TINTS[idx % LANTERN_TINTS.length],
            phase: idx * 0.7,
            life: 0,
            maxLife: 24
          });
          st.crestSpawnQueue--;
        }
      }

      // Update ambient chimney/teapot smoke & cherry petals
      st.smokeTimer += safeDt;
      if (st.smokeTimer >= 0.65) {
        st.smokeTimer = 0;
        spawnSmoke(st, 715, 1678, 1); // Clover burrow chimney
        spawnSmoke(st, 576, 548, 1);  // Mossy teahouse teapot
      }
      st.petalAmbientTimer += safeDt;
      if (st.petalAmbientTimer >= 0.42) {
        st.petalAmbientTimer = 0;
        spawnPetal(st, 1940 + (Math.random() - 0.5) * 180, 1080 + (Math.random() - 0.5) * 60, 16 + Math.random() * 14, 16 + Math.random() * 12, '#F7C2D0', 4.5);
      }

      // Update pooled particles & sky lanterns
      updateParticles(safeDt, wd, st);
    }
  };

  function handlePetBunny(b, st, wd, cb) {
    b.petCount++;
    st.pettedBunnies[b.id] = (st.pettedBunnies[b.id] || 0) + 1;
    b.followTimer = 14 + Math.random() * 4;
    b.hopVz = 130;
    b.squashX = 0.84;
    b.squashY = 1.22;
    for (var h = 0; h < 3; h++) spawnHeart(st, b.x, b.y - 26 - h * 5);

    // Track starring 4 bunnies for Mini Bunny Parade!
    if (b.isLead && !st.leadPettedIds.has(b.id)) {
      st.leadPettedIds.add(b.id);
      if (st.starringPetted.indexOf(b.id) === -1) st.starringPetted.push(b.id);
      if (st.leadPettedIds.size >= STARRING_IDS.length && !st.parade.active) {
        Entities.triggerParade(st, wd, cb);
      }
    }

    // Mochi's special 2-pat burrow door secret!
    if (b.id === 'mochi' && !st.discoveredSecrets.has('clover-burrow')) {
      st.mochiPats++;
      if (st.mochiPats === 1) {
        b.cloverPips = 1;
        var mochiLine = "One more pat… I'll open the door.";
        setBunnyBubble(b, mochiLine, 4.2);
        if (cb && typeof cb.onPetBunny === 'function') cb.onPetBunny(b, mochiLine);
        else {
          playSfx('pet');
          emitToast(cb, 'Mochi wiggly ears', 'One more pat and Mochi will open the burrow!', 2800);
        }
      } else {
        b.cloverPips = 2;
        var mochiLine2 = 'Follow me — right inside!';
        setBunnyBubble(b, mochiLine2, 3.6);
        b.state = 'hop';
        b.targetX = 684;
        b.targetY = 1764;
        st.burrowDoorOpen = true;
        if (cb && typeof cb.onPetBunny === 'function') cb.onPetBunny(b, mochiLine2);
        else playSfx('pet');
        discoverSecret('clover-burrow', st, wd, cb);
      }
      saveProgress(st, cb);
      return;
    }

    // Lead player gently toward nearest undiscovered secret on 2nd+ pat
    if (b.petCount >= 2 && b.hintCooldown <= 0) {
      var nearest = findNearestUndiscovered(wd, st, b.x, b.y);
      if (nearest) {
        b.state = 'hint_lead';
        b.hintTargetId = nearest.id || nearest.landmarkId;
        b.hintCooldown = 8;
        b.stateTimer = 4.5;
        var hintLine = 'This way! Something sweet is nearby.';
        setBunnyBubble(b, hintLine, 3.6);
        if (cb && typeof cb.onPetBunny === 'function') cb.onPetBunny(b, hintLine);
        else playSfx('pet');
        saveProgress(st, cb);
        return;
      }
    }

    var lines = {
      pip: 'Happy birthday, Dipti!',
      bramble: 'A very fine day for secrets.',
      clover: 'Warm ears, happy heart.',
      pippin: 'Try the oak swing!',
      sakura: 'Catch a cherry petal!',
      thistle: 'Lavender smells like calm.',
      truffle: 'Tea is always warm here.',
      biscuit: 'Make a wish at the well!',
      luna: 'Wait till you see starlight.'
    };
    var line = lines[b.id] || 'Thump thump!';
    setBunnyBubble(b, line, 3.0);
    if (cb && typeof cb.onPetBunny === 'function') cb.onPetBunny(b, line);
    else playSfx('pet');
    saveProgress(st, cb);
  }

  function pickFlower(fl, st, cb) {
    st.pickedFlowerIds.add(fl.id);
    st.flowerOrder.push(fl.species);
    st.flowers[fl.species] = (st.flowers[fl.species] || 0) + 1;
    spawnSparkle(st, fl.x, fl.y - 12, 8);
    var label = FLOWER_LABELS[fl.species] || 'Wildflower';
    var msg = '+1 ' + label + ' tucked into your bouquet (' + st.flowerOrder.length + ').';
    if (st.flowerOrder.length === 5) msg = 'A Lovely Handful! 5 wildflowers in your kraft bouquet.';
    else if (st.flowerOrder.length === 12) msg = 'Full Meadow Bouquet! 12 blossoms blooming together.';
    if (cb && typeof cb.onPickFlower === 'function') {
      cb.onPickFlower(fl.species, msg);
    } else {
      playSfx('pick');
      emitToast(cb, '+1 ' + label, msg, 2800);
    }
    saveProgress(st, cb);
  }

  function findNearestUndiscovered(wd, st, x, y) {
    var list = getSecretList(wd);
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var sid = list[i].id || list[i].landmarkId;
      if (st.discoveredSecrets.has(sid)) continue;
      var d = dist(x, y, list[i].x, list[i].y);
      if (d < bestD) { bestD = d; best = list[i]; }
    }
    return best;
  }

  function updatePlayer(dt, wd, st, cb) {
    var p = st.player;
    var ix = (inputKeys.right ? 1 : 0) - (inputKeys.left ? 1 : 0) + inputJoy.x;
    var iy = (inputKeys.down ? 1 : 0) - (inputKeys.up ? 1 : 0) + inputJoy.y;
    var mag = Math.hypot(ix, iy);
    var moveSpeed = inputKeys.shift ? RUN_SPEED : WALK_SPEED;
    var vx = 0;
    var vy = 0;

    if (mag > 0.08) {
      // Manual keyboard / joystick overrides click-to-walk immediately
      p.moveTarget = null;
      p.moveIntent = null;
      p.sitMode = false;
      var scale = Math.min(1, mag);
      vx = (ix / mag) * moveSpeed * scale;
      vy = (iy / mag) * moveSpeed * scale;
    } else if (p.moveTarget) {
      var dx = p.moveTarget.x - p.x;
      var dy = p.moveTarget.y - p.y;
      var d = Math.hypot(dx, dy);
      if (d < 10) {
        p.moveTarget = null;
        p.moveIntent = null;
        p.stuckTimer = 0;
      } else {
        vx = (dx / d) * WALK_SPEED;
        vy = (dy / d) * WALK_SPEED;
        if (d < p.lastMoveDist - 2) {
          p.lastMoveDist = d;
          p.stuckTimer = 0;
        } else {
          p.stuckTimer += dt;
          if (p.stuckTimer >= STUCK_TIMEOUT) {
            p.moveTarget = null;
            p.moveIntent = null;
            p.stuckTimer = 0;
          }
        }
      }
    }

    var res = moveWithCollision(wd, p.x, p.y, vx * dt, vy * dt, getConst('PLAYER_R', 16));
    var moved = Math.hypot(res.x - p.x, res.y - p.y);
    p.x = res.x;
    p.y = res.y;
    p.vx = moved > 0.05 ? vx : 0;
    p.vy = moved > 0.05 ? vy : 0;

    if (moved > 0.15) {
      if (Math.abs(p.vx) > 4) p.facing = p.vx < 0 ? 'left' : 'right';
      p.facingAngle = Math.atan2(p.vy, p.vx);
      p.stepPhase += dt * (inputKeys.shift ? 13 : 9.5);
      p.stepTimer += dt;
      if (p.stepTimer >= (inputKeys.shift ? 0.24 : 0.34)) {
        p.stepTimer = 0;
        spawnFootstep(st, p.x + (Math.random() - 0.5) * 6, p.y + 4, p.facingAngle);
        var surf = 'grass';
        if (res && res.water) {
          if (res.water.onBridge) surf = 'wood';
          else if (res.water.onStone) surf = 'stone';
        }
        playSfx('step', { surface: surf });
      }
    } else {
      p.stepTimer = 0.22;
    }

    // 3-segment trailing sage scarf spring chain
    var anchorX = p.x + (p.facing === 'left' ? 4 : -4);
    var anchorY = p.y - 2;
    for (var s = 0; s < p.scarfPts.length; s++) {
      var prevX = s === 0 ? anchorX : p.scarfPts[s - 1].x;
      var prevY = s === 0 ? anchorY : p.scarfPts[s - 1].y;
      var pt = p.scarfPts[s];
      var windX = Math.sin(st.elapsed * 2.6 + s * 0.9) * 3.2 - (p.facing === 'left' ? -5 : 5);
      var targetX = prevX + windX * 0.55;
      var targetY = prevY + 2.5;
      pt.x = lerp(pt.x, targetX, 1 - Math.exp(-12 * dt));
      pt.y = lerp(pt.y, targetY, 1 - Math.exp(-12 * dt));
    }

    // Click target ripple ring decay
    if (p.tapRipple) {
      p.tapRipple.r += dt * 42;
      p.tapRipple.alpha = Math.max(0, p.tapRipple.alpha - dt * 1.4);
      if (p.tapRipple.alpha <= 0) p.tapRipple = null;
    }
  }

  function updateBunnies(dt, wd, st) {
    var parade = st.parade;
    if (parade.active) {
      parade.timer += dt;
      parade.angle += dt * 1.35;
      parade.noteTimer += dt;
      if (parade.noteTimer >= 0.34) {
        parade.noteTimer = 0;
        var nb = st.bunnies[(Math.random() * st.bunnies.length) | 0];
        if (nb) spawnNote(st, nb.x, nb.y - 32, '#FFE899');
      }
      if (parade.timer >= parade.duration) {
        parade.active = false;
        for (var r = 0; r < st.bunnies.length; r++) st.bunnies[r].state = 'idle';
      }
    }

    for (var i = 0; i < st.bunnies.length; i++) {
      var b = st.bunnies[i];

      // Blink & bubble timers
      b.blinkTimer -= dt;
      if (b.blinkTimer <= -0.1) b.blinkTimer = 2.4 + Math.random() * 3.2;
      if (b.bubbleTimer > 0) b.bubbleTimer = Math.max(0, b.bubbleTimer - dt);
      if (b.hintCooldown > 0) b.hintCooldown = Math.max(0, b.hintCooldown - dt);
      if (b.followTimer > 0) b.followTimer = Math.max(0, b.followTimer - dt);

      // Squash & stretch relax
      b.squashX = lerp(b.squashX, 1, 1 - Math.exp(-10 * dt));
      b.squashY = lerp(b.squashY, 1, 1 - Math.exp(-10 * dt));

      // Parabolic vertical hop arc
      if (b.hopZ > 0 || b.hopVz > 0) {
        b.hopVz -= 560 * dt;
        b.hopZ += b.hopVz * dt;
        if (b.hopZ <= 0) {
          b.hopZ = 0;
          b.hopVz = 0;
          b.squashX = 1.18;
          b.squashY = 0.84;
        }
      }

      var tx = b.x;
      var ty = b.y;
      var speed = 0;
      var dPlayer = dist(b.x, b.y, st.player.x, st.player.y);

      if (parade.active || b.state === 'celebrate') {
        var ringA = parade.angle + (i / st.bunnies.length) * Math.PI * 2;
        var ringR = 88 + (i % 2) * 20;
        tx = st.player.x + Math.cos(ringA) * ringR;
        ty = st.player.y + Math.sin(ringA) * ringR * 0.72;
        speed = 135;
        if (b.hopZ === 0 && Math.random() < dt * 3.5) {
          b.hopVz = 135 + Math.random() * 35;
          b.squashX = 0.88; b.squashY = 1.16;
        }
      } else if (b.state === 'hint_lead' && b.hintTargetId) {
        var sec = findSecret(wd, b.hintTargetId);
        if (sec) {
          var ang = Math.atan2(sec.y - b.y, sec.x - b.x);
          tx = b.x + Math.cos(ang) * 90;
          ty = b.y + Math.sin(ang) * 90;
          speed = 92;
        }
        b.stateTimer -= dt;
        if (b.stateTimer <= 0 || !sec) b.state = 'idle';
      } else if (b.followTimer > 0 && dPlayer > 60 && dPlayer < 360) {
        tx = st.player.x;
        ty = st.player.y;
        speed = dPlayer > 140 ? 118 : 82;
      } else {
        b.stateTimer -= dt;
        if (b.stateTimer <= 0) {
          var roll = Math.random();
          if (roll < 0.35) {
            b.state = 'idle';
            b.stateTimer = 2.0 + Math.random() * 3.0;
          } else if (roll < 0.62) {
            b.state = 'rest';
            b.stateTimer = 3.2 + Math.random() * 3.5;
          } else {
            b.state = 'hop';
            var ra = Math.random() * Math.PI * 2;
            var rr = 24 + Math.random() * 58;
            b.targetX = b.homeX + Math.cos(ra) * rr;
            b.targetY = b.homeY + Math.sin(ra) * rr;
            b.stateTimer = 1.8 + Math.random() * 2.2;
          }
        }
        if (b.state === 'hop') {
          tx = b.targetX;
          ty = b.targetY;
          speed = BUNNY_HOP_SPEED;
        } else if (dPlayer < 115 && b.state !== 'rest') {
          b.facing = st.player.x < b.x ? 'left' : 'right';
        }
      }

      if (speed > 0) {
        var dx = tx - b.x;
        var dy = ty - b.y;
        var d = Math.hypot(dx, dy);
        if (d > 6) {
          var mv = moveWithCollision(wd, b.x, b.y, (dx / d) * speed * dt, (dy / d) * speed * dt, getConst('BUNNY_R', 13));
          b.vx = mv.x - b.x;
          b.vy = mv.y - b.y;
          b.x = mv.x;
          b.y = mv.y;
          if (Math.abs(dx) > 3) b.facing = dx < 0 ? 'left' : 'right';
          if (b.hopZ === 0 && Math.random() < dt * 4.2) {
            b.hopVz = 105 + Math.random() * 28;
            b.squashX = 0.88; b.squashY = 1.14;
          }
        }
      }
    }
  }

  function updateBalloonCameo(dt, st) {
    var bal = st.balloonCameo;
    if (!bal) return;
    if (bal.bounceTimer > 0) bal.bounceTimer = Math.max(0, bal.bounceTimer - dt);
    if (!bal.active) {
      bal.nextSpawnTimer -= dt;
      if (bal.nextSpawnTimer <= 0) {
        bal.active = true;
        bal.bobPhase = Math.random() * Math.PI * 2;
        var dir = Math.random() > 0.5 ? 1 : -1;
        bal.vx = dir * (34 + Math.random() * 14);
        bal.x = st.player.x - dir * 560;
        bal.y = st.player.y - 210 + (Math.random() - 0.5) * 40;
      }
      return;
    }
    bal.x += bal.vx * dt;
    if (Math.abs(bal.x - st.player.x) > 840) {
      bal.active = false;
      bal.nextSpawnTimer = 45 + Math.random() * 25;
    }
  }

  function updateParticles(dt, wd, st) {
    var ps = st.particles;
    var i, p;

    for (i = 0; i < ps.petals.length; i++) {
      p = ps.petals[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += (p.vx + Math.sin(st.elapsed * 2 + p.phase) * 14) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.seeds.length; i++) {
      p = ps.seeds[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += (p.vx + Math.sin(st.elapsed * 1.8 + p.phase) * 16) * dt;
      p.y += (p.vy + Math.cos(st.elapsed * 2.2 + p.phase) * 10) * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.butterflies.length; i++) {
      p = ps.butterflies[i];
      if (!p.active) continue;
      var dp = dist(p.x, p.y, st.player.x, st.player.y);
      if (dp < 85) {
        var away = Math.atan2(p.y - st.player.y, p.x - st.player.x);
        p.vx += Math.cos(away) * 240 * dt;
        p.vy += Math.sin(away) * 240 * dt;
      } else {
        p.vx += (Math.cos(st.elapsed * 0.9 + p.phase) * 32 + (p.homeX - p.x) * 0.25) * dt;
        p.vy += (Math.sin(st.elapsed * 1.2 + p.phase) * 26 + (p.homeY - p.y) * 0.25) * dt;
      }
      p.vx *= 0.94; p.vy *= 0.94;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.angle = Math.atan2(p.vy, p.vx);
    }

    for (i = 0; i < ps.fireflies.length; i++) {
      p = ps.fireflies[i];
      if (!p.active) continue;
      p.x = p.homeX + Math.sin(st.elapsed * 0.65 + p.phase) * 36;
      p.y = p.homeY + Math.cos(st.elapsed * 0.85 + p.phase * 1.3) * 26;
    }

    for (i = 0; i < ps.hearts.length; i++) {
      p = ps.hearts[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += (p.vx + Math.sin(p.life * 6) * 12) * dt;
      p.y += p.vy * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.notes.length; i++) {
      p = ps.notes[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += (p.vx + Math.sin(p.life * 5) * 10) * dt;
      p.y += p.vy * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.confetti.length; i++) {
      p = ps.confetti[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.vy += 120 * dt;
      p.vx *= 0.98;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.smoke.length; i++) {
      p = ps.smoke[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 7 * dt;
      p.alpha = clamp((1 - p.life / p.maxLife) * 0.72, 0, 1);
    }

    for (i = 0; i < ps.ripples.length; i++) {
      p = ps.ripples[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.r += p.vx * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.footsteps.length; i++) {
      p = ps.footsteps[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    for (i = 0; i < ps.sparkles.length; i++) {
      p = ps.sparkles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.vx *= 0.92; p.vy *= 0.92;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.alpha = clamp(1 - p.life / p.maxLife, 0, 1);
    }

    // Update floating sky lanterns & 12 rising crest lanterns
    updateLanternArray(st.lanterns, dt, st.elapsed);
    updateLanternArray(st.skyCrestLanterns, dt, st.elapsed);
  }

  function updateLanternArray(list, dt, elapsed) {
    for (var i = list.length - 1; i >= 0; i--) {
      var l = list[i];
      l.life += dt;
      if (l.life >= l.maxLife) {
        list.splice(i, 1);
        continue;
      }
      l.x += (l.vx + Math.sin(elapsed * 1.1 + l.phase) * 14) * dt;
      l.y += l.vy * dt;
      l.alpha = clamp(1 - Math.max(0, (l.life - l.maxLife * 0.65) / (l.maxLife * 0.35)), 0, 1);
    }
  }

  DW.Entities = Entities;
})(typeof window !== 'undefined' ? window : globalThis);
