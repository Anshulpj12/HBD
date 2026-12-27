/* ==========================================================================
   Dipti's Birthday Sanctuary — Finite State Machine & Loop Orchestrator
   Module: DW.FSM (Builder E)
   dt-accumulated clocks, TimerBag leak prevention, pixel-aligned handoff.
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld = root.DiptiWorld || {};
  var C = DW.Constants || {
    WORLD_W: 3200,
    WORLD_H: 2400,
    TOTAL_SECRETS: 12,
    DEFAULT_SEED: 'DIPTI-BIRTHDAY-GARDEN',
    CAKE_POS: { x: 1600, y: 1220 },
    SPAWN_POS: { x: 1600, y: 1315 }
  };

  var MOOD_CYCLE = ['auto', 'morning', 'golden', 'peach', 'starlight'];
  var MAX_DT = 0.05;

  /* ---- dt-driven TimerBag (automatically pauses & clears on exit) ---- */
  function createTimerBag() {
    var items = [];
    return {
      after: function (delaySec, fn) {
        if (typeof fn !== 'function') return;
        items.push({ left: Math.max(0, Number(delaySec) || 0), fn: fn });
      },
      tick: function (dt) {
        if (!items.length) return;
        var ready = [];
        var keep = [];
        for (var i = 0; i < items.length; i++) {
          var t = items[i];
          t.left -= dt;
          if (t.left <= 0) ready.push(t.fn);
          else keep.push(t);
        }
        items = keep;
        for (var j = 0; j < ready.length; j++) {
          try { ready[j](); } catch (err) {
            if (root.console && root.console.warn) root.console.warn('FSM timer error:', err);
          }
        }
      },
      clear: function () {
        items = [];
      }
    };
  }

  /* ---- Math helpers ---- */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOutQuart(t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
  }
  function damp(a, b, lambda, dt) {
    return lerp(a, b, 1 - Math.exp(-lambda * dt));
  }
  function isReducedMotion() {
    return !!(DW.env && DW.env.reducedMotion);
  }

  /* ---- Module State ---- */
  var _worldCanvas = null;
  var _parachuteCanvas = null;
  var _rafId = 0;
  var _lastTs = 0;
  var _running = false;
  var _started = false;
  var _pausedManual = false;
  var _pausedHidden = false;

  var _stateName = 'intro_question';
  var _stateTime = 0;
  var _overlay = null;
  var _timers = createTimerBag();

  var _session = null;
  var _world = null;
  var _entityState = null;
  var _worldReady = false;

  var _popupStep = 0;
  var _userToggledMute = false;
  var _lastHudSync = 0;
  var _lastActiveBiome = 'Cake Pavilion';
  var _camX = C.CAKE_POS.x;
  var _camY = C.SPAWN_POS.y;
  var _camZoom = 1.0;
  var _handoffStartZoom = 1.0;
  var _pendingFinaleTrigger = false;
  var _finaleUnlockScheduled = false;
  var _spaceBlowing = false;
  var _keys = Object.create(null);
  var _eventUnsubs = [];
  var _resizeObserver = null;
  var _pointerDownPos = null;
  var _cakeHudCacheTick = 0;
  var _entityCallbacks = null;

  /* ---- Persistence & Mood Helpers ---- */
  function saveSession(patch) {
    if (DW.Storage && typeof DW.Storage.save === 'function') {
      _session = DW.Storage.save(patch || {});
    } else {
      _session = Object.assign(_session || {}, patch || {});
    }
    return _session;
  }

  function getDiscoveredList() {
    return (_session && Array.isArray(_session.discovered)) ? _session.discovered : [];
  }

  function getDiscoveredCount() {
    return getDiscoveredList().length;
  }

  function resolveMoodKey(mode, count) {
    if (mode && mode !== 'auto') return mode;
    var n = typeof count === 'number' ? count : getDiscoveredCount();
    if (n >= (C.TOTAL_SECRETS || 12)) return 'starlight';
    if (n >= 9) return 'peach';
    if (n >= 5) return 'golden';
    return 'morning';
  }

  function applyMood(instant) {
    var mode = (_session && _session.moodMode) || 'auto';
    var count = getDiscoveredCount();
    var resolved = resolveMoodKey(mode, count);
    if (document.documentElement) {
      document.documentElement.setAttribute('data-mood', resolved);
    }
    if (DW.WorldRender && typeof DW.WorldRender.setMood === 'function') {
      DW.WorldRender.setMood(mode, count, !!instant);
    }
    if (DW.Audio && typeof DW.Audio.setMood === 'function') {
      DW.Audio.setMood(resolved);
    }
    updateHudSnapshot(true);
    return resolved;
  }

  function getHudState() {
    var flowers = (_session && _session.flowers) || {};
    var flowerOrder = (_session && _session.flowerOrder) || [];
    return {
      discovered: getDiscoveredList(),
      flowers: flowers,
      flowerOrder: flowerOrder,
      moodMode: (_session && _session.moodMode) || 'auto',
      activeMood: resolveMoodKey((_session && _session.moodMode) || 'auto', getDiscoveredCount()),
      muted: DW.Audio && typeof DW.Audio.isMuted === 'function' ? DW.Audio.isMuted() : !!(_session && _session.muted),
      biomeName: _lastActiveBiome,
      seed: (_world && _world.seed) || (_session && _session.seed) || C.DEFAULT_SEED,
      wishCoins: (_session && _session.wishCoins) || 0,
      lanternsReleased: (_session && _session.lanternsReleased) || 0
    };
  }

  function detectActiveBiome() {
    if (!_world || !_entityState || !_entityState.player || !Array.isArray(_world.biomes)) {
      return 'Cake Pavilion';
    }
    var px = _entityState.player.x;
    var py = _entityState.player.y;
    var bestName = 'Cake Pavilion';
    var bestNorm = Infinity;
    for (var i = 0; i < _world.biomes.length; i++) {
      var b = _world.biomes[i];
      var bx = b.cx !== undefined ? b.cx : b.x;
      var by = b.cy !== undefined ? b.cy : b.y;
      var dx = (px - bx) / (b.rx || b.radius || 260);
      var dy = (py - by) / (b.ry || b.radius || 220);
      var d = dx * dx + dy * dy;
      if (d < bestNorm) {
        bestNorm = d;
        bestName = b.name || b.id;
      }
    }
    return bestName;
  }

  function updateHudSnapshot(force) {
    if (!DW.UI || typeof DW.UI.updateWorldHud !== 'function') return;
    if (!force && _lastHudSync < 0.14) return;
    _lastHudSync = 0;
    _lastActiveBiome = detectActiveBiome();
    DW.UI.updateWorldHud(getHudState());
  }

  /* ---- World Initialization & Rebuild ---- */
  function ensureWorldReady() {
    if (_worldReady) return true;
    var seed = (_session && _session.seed) || C.DEFAULT_SEED;
    if (!DW.WorldGen || typeof DW.WorldGen.generateWorld !== 'function') return false;
    _world = DW.WorldGen.generateWorld(seed);

    if (_worldCanvas && DW.WorldRender && typeof DW.WorldRender.init === 'function') {
      DW.WorldRender.init(_worldCanvas, _world);
      var vw = root.innerWidth || 1280;
      var vh = root.innerHeight || 720;
      DW.WorldRender.resize(vw, vh, (DW.env && DW.env.dpr) || 1);
      DW.WorldRender.setCamera(_camX, _camY, _camZoom);
    }

    function buildEntitySavePayload() {
      var s = _session || {};
      return {
        discoveredSecrets: Array.isArray(s.discovered) ? s.discovered.slice() : [],
        bouquet: Array.isArray(s.flowerOrder) ? s.flowerOrder.slice() : [],
        pickedFlowerIds: Array.isArray(s.pickedFlowerIds) ? s.pickedFlowerIds.slice() : [],
        blownDandelionIds: Array.isArray(s.blownDandelionIds) ? s.blownDandelionIds.slice() : [],
        leadPettedIds: Array.isArray(s.starringPetted) ? s.starringPetted.slice() : [],
        pettedBunnies: (s.pettedBunnies && typeof s.pettedBunnies === 'object') ? Object.assign({}, s.pettedBunnies) : {},
        mochiPats: (s.pettedBunnies && typeof s.pettedBunnies.mochi === 'number') ? s.pettedBunnies.mochi : 0,
        burrowDoorOpen: !!s.burrowDoorOpen,
        mailboxFlagUp: !!s.mailboxFlagUp,
        wishesTossed: typeof s.wishCoins === 'number' ? s.wishCoins : 0,
        wishCoins: typeof s.wishCoins === 'number' ? s.wishCoins : 0,
        wishesHeard: Array.isArray(s.wishesHeard) ? s.wishesHeard.slice() : [],
        dandelionsBlown: typeof s.dandelionsBlown === 'number' ? s.dandelionsBlown : 0,
        lanternsReleased: typeof s.lanternsReleased === 'number' ? s.lanternsReleased : 0,
        balloonTaps: typeof s.balloonTaps === 'number' ? s.balloonTaps : 0,
        cakeTaps: typeof s.cakeTaps === 'number' ? s.cakeTaps : 0,
        boatTaps: typeof s.boatTaps === 'number' ? s.boatTaps : 0,
        stonesPlayed: typeof s.stonesPlayed === 'number' ? s.stonesPlayed : 0,
        paradeSeen: !!s.paradeSeen
      };
    }

    if (DW.Entities && typeof DW.Entities.createState === 'function') {
      _entityState = DW.Entities.createState(_world, buildEntitySavePayload());
    } else {
      _entityState = {
        player: { x: C.SPAWN_POS.x, y: C.SPAWN_POS.y, vx: 0, vy: 0 },
        discoveredSecrets: new Set(getDiscoveredList()),
        discoveredCount: getDiscoveredList().length,
        bouquet: ((_session && _session.flowerOrder) || []).slice()
      };
    }

    applyMood(true);
    _worldReady = true;
    return true;
  }

  function syncSessionFromEntityState() {
    if (!_entityState) return;
    var patch = {};
    if (_entityState.discoveredSecrets instanceof Set) {
      patch.discovered = Array.from(_entityState.discoveredSecrets);
    } else if (Array.isArray(_entityState.discoveredSecrets)) {
      patch.discovered = _entityState.discoveredSecrets.slice();
    } else if (Array.isArray(_entityState.discovered)) {
      patch.discovered = _entityState.discovered.slice();
    }
    if (Array.isArray(_entityState.bouquet)) {
      var counts = { daisy: 0, cornflower: 0, buttercup: 0, lavender: 0, cosmos: 0 };
      for (var bi = 0; bi < _entityState.bouquet.length; bi++) {
        var sp = _entityState.bouquet[bi];
        if (sp) counts[sp] = (counts[sp] || 0) + 1;
      }
      patch.flowerOrder = _entityState.bouquet.slice();
      patch.flowers = counts;
    } else if (_entityState.flowers && typeof _entityState.flowers === 'object') {
      patch.flowers = Object.assign({}, _entityState.flowers);
    }
    if (_entityState.pickedFlowerIds instanceof Set) {
      patch.pickedFlowerIds = Array.from(_entityState.pickedFlowerIds);
    }
    if (_entityState.blownDandelionIds instanceof Set) {
      patch.blownDandelionIds = Array.from(_entityState.blownDandelionIds);
    }
    if (_entityState.leadPettedIds instanceof Set) {
      patch.starringPetted = Array.from(_entityState.leadPettedIds);
    }
    if (_entityState.pettedBunnies && typeof _entityState.pettedBunnies === 'object') {
      patch.pettedBunnies = Object.assign({}, (_session && _session.pettedBunnies) || {}, _entityState.pettedBunnies);
    }
    if (typeof _entityState.mochiPats === 'number') {
      var pb = Object.assign({}, patch.pettedBunnies || (_session && _session.pettedBunnies) || {});
      pb.mochi = _entityState.mochiPats;
      patch.pettedBunnies = pb;
    }
    if (typeof _entityState.burrowDoorOpen === 'boolean') patch.burrowDoorOpen = _entityState.burrowDoorOpen;
    if (typeof _entityState.mailboxFlagUp === 'boolean') patch.mailboxFlagUp = _entityState.mailboxFlagUp;
    if (typeof _entityState.wishesTossed === 'number') patch.wishCoins = _entityState.wishesTossed;
    if (Array.isArray(_entityState.wishesHeard)) patch.wishesHeard = _entityState.wishesHeard.slice();
    if (typeof _entityState.dandelionsBlown === 'number') patch.dandelionsBlown = _entityState.dandelionsBlown;
    if (typeof _entityState.lanternsReleased === 'number') patch.lanternsReleased = _entityState.lanternsReleased;
    if (typeof _entityState.balloonTaps === 'number') patch.balloonTaps = _entityState.balloonTaps;
    if (typeof _entityState.cakeTaps === 'number') patch.cakeTaps = _entityState.cakeTaps;
    if (typeof _entityState.boatTaps === 'number') patch.boatTaps = _entityState.boatTaps;
    if (typeof _entityState.stonesPlayed === 'number') patch.stonesPlayed = _entityState.stonesPlayed;
    if (_entityState.paradeSeen || (_entityState.parade && _entityState.parade.active)) patch.paradeSeen = true;
    saveSession(patch);
  }

  function clearInputs() {
    _keys = Object.create(null);
    _spaceBlowing = false;
    if (DW.Entities && typeof DW.Entities.clearInputs === 'function') {
      DW.Entities.clearInputs();
    }
    if (DW.ParachuteScene && typeof DW.ParachuteScene.setBlowInput === 'function') {
      DW.ParachuteScene.setBlowInput(0);
    }
  }

  /* ---- Canvas Visibility Helpers ---- */
  function setParachuteCanvasVisible(show, interactive) {
    if (!_parachuteCanvas) return;
    _parachuteCanvas.style.display = show ? 'block' : 'none';
    _parachuteCanvas.style.pointerEvents = (show && interactive) ? 'auto' : 'none';
    _parachuteCanvas.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  /* ---- Secret Discovery & Finale Unlock Flow ---- */
  function findSecretById(id) {
    var list = (DW.Data && Array.isArray(DW.Data.SECRETS)) ? DW.Data.SECRETS : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function recordSecretDiscovery(secretOrId) {
    var secret = typeof secretOrId === 'string' ? findSecretById(secretOrId) : secretOrId;
    if (!secret) return;
    var disc = getDiscoveredList().slice();
    var wasNew = disc.indexOf(secret.id) === -1;
    if (wasNew) {
      disc.push(secret.id);
      saveSession({ discovered: disc, hasExplored: true });
      if (_entityState && _entityState.discoveredSecrets instanceof Set) {
        _entityState.discoveredSecrets.add(secret.id);
        _entityState.discoveredCount = _entityState.discoveredSecrets.size;
      } else if (_entityState && Array.isArray(_entityState.discovered) && _entityState.discovered.indexOf(secret.id) === -1) {
        _entityState.discovered.push(secret.id);
      }
      if (DW.Audio && typeof DW.Audio.playSfx === 'function') {
        DW.Audio.playSfx('discover');
      }
      applyMood(false);
    }
    openSecretPostcard(secret, { fromWorld: true, isTwelfth: wasNew && disc.length >= (C.TOTAL_SECRETS || 12) });
  }

  function openSecretPostcard(secret, opts) {
    opts = opts || {};
    var disc = getDiscoveredList();
    var foundSecrets = [];
    var all = (DW.Data && Array.isArray(DW.Data.SECRETS)) ? DW.Data.SECRETS : [];
    for (var i = 0; i < all.length; i++) {
      if (disc.indexOf(all[i].id) !== -1) foundSecrets.push(all[i]);
    }
    var curIdx = -1;
    for (var j = 0; j < foundSecrets.length; j++) {
      if (foundSecrets[j].id === secret.id) { curIdx = j; break; }
    }

    var moodKey = resolveMoodKey((_session && _session.moodMode) || 'auto', disc.length);
    clearInputs();
    _overlay = 'secret_modal';

    var returnTo = opts.returnTo || null;
    var nav = {};
    if (foundSecrets.length > 1 && curIdx !== -1) {
      nav.onPrev = function () {
        var prevIdx = (curIdx - 1 + foundSecrets.length) % foundSecrets.length;
        openSecretPostcard(foundSecrets[prevIdx], { returnTo: returnTo });
      };
      nav.onNext = function () {
        var nextIdx = (curIdx + 1) % foundSecrets.length;
        openSecretPostcard(foundSecrets[nextIdx], { returnTo: returnTo });
      };
    }
    if (returnTo === 'journal') nav.returnLabel = 'Back to journal';
    else if (returnTo === 'finale') nav.returnLabel = 'Back to letter';

    DW.UI.openSecretModal(
      secret,
      { found: disc.length, total: C.TOTAL_SECRETS || 12 },
      moodKey,
      function onClosed() {
        if (returnTo === 'journal') {
          openJournal('secrets');
          return;
        }
        if (returnTo === 'finale') {
          openFinale();
          return;
        }
        _overlay = null;
        if (opts.isTwelfth && !_finaleUnlockScheduled) {
          triggerFinaleUnlockSequence();
        }
      },
      nav
    );
  }

  function getEntityCallbacks() {
    if (!_entityCallbacks) _entityCallbacks = buildEntityCallbacks();
    return _entityCallbacks;
  }

  function triggerFinaleUnlockSequence() {
    _finaleUnlockScheduled = true;
    saveSession({ finaleShown: true });
    applyMood(false);

    if (DW.Entities && typeof DW.Entities.triggerFinaleLanterns === 'function') {
      try { DW.Entities.triggerFinaleLanterns(_entityState, _world, getEntityCallbacks()); } catch (e) {
        try { DW.Entities.triggerFinaleLanterns(); } catch (e2) { /* ignore */ }
      }
    }
    if (DW.Audio && typeof DW.Audio.playSfx === 'function') {
      DW.Audio.playSfx('finale');
    }
    if (DW.Audio && !DW.Audio.isMuted() && typeof DW.Audio.playBirthdayMelody === 'function') {
      DW.Audio.playBirthdayMelody({ loop: false });
    }

    var announceMsg = 'All twelve secrets found! Look toward the bridge — the lanterns are rising for you.';
    DW.UI.announce(announceMsg);
    DW.UI.showToast('All 12 secrets discovered!', 'Look toward the bridge — the lanterns are rising for you.', 5200);
    updateHudSnapshot(true);

    _timers.after(isReducedMotion() ? 1.2 : 3.5, function () {
      _finaleUnlockScheduled = false;
      if (_stateName === 'world_explore' && !_overlay) {
        goTo('finale_modal');
      }
    });
  }

  /* ---- Overlays ---- */
  function openJournal(initialTab) {
    if (_stateName !== 'world_explore' && _stateName !== 'finale_modal') return;
    clearInputs();
    _overlay = 'journal_drawer';
    DW.UI.openJournalDrawer(
      getHudState(),
      _world,
      {
        initialTab: initialTab || 'secrets',
        onSelectSecret: function (secret) {
          openSecretPostcard(secret, { returnTo: 'journal' });
        },
        onReplayDrop: function () { replayDrop(); },
        onOpenFinale: function () { goTo('finale_modal'); }
      },
      function () {
        if (_overlay === 'journal_drawer') _overlay = null;
      }
    );
  }

  function openMap() {
    if (_stateName !== 'world_explore') return;
    clearInputs();
    _overlay = 'map_overlay';
    DW.UI.openMapModal(
      function drawMap(canvas) {
        if (DW.WorldRender && typeof DW.WorldRender.drawMinimap === 'function') {
          DW.WorldRender.drawMinimap(canvas, _entityState);
        }
      },
      {
        seed: (_world && _world.seed) || (_session && _session.seed) || C.DEFAULT_SEED,
        onReseed: function () { return reseedWorld(); }
      },
      function () {
        if (_overlay === 'map_overlay') _overlay = null;
      }
    );
  }

  function openHelp() {
    if (_stateName !== 'world_explore') return;
    clearInputs();
    _overlay = 'help_modal';
    DW.UI.openHelpModal(
      {
        onReplayDrop: function () { replayDrop(); },
        onResetProgress: function () { resetAllProgress(); }
      },
      function () {
        if (_overlay === 'help_modal') _overlay = null;
      }
    );
  }

  function openFinale() {
    clearInputs();
    _overlay = 'finale_modal';
    var hudState = getHudState();
    DW.UI.preparePrintCard(hudState);
    DW.UI.openFinaleModal(
      { state: hudState },
      {
        onSelectSecret: function (secret) {
          openSecretPostcard(secret, { returnTo: 'finale' });
        },
        onExplore: function () {
          _overlay = null;
          if (_stateName === 'finale_modal') goTo('world_explore', { fromFinale: true });
        },
        onClose: function () {
          _overlay = null;
          if (_stateName === 'finale_modal') goTo('world_explore', { fromFinale: true });
        },
        onReplayDrop: function () { replayDrop(); },
        onPrint: function () {
          DW.UI.preparePrintCard(getHudState());
          root.setTimeout(function () { root.print(); }, 60);
        },
        onDownloadPng: function () {
          DW.UI.downloadGreetingPng(getHudState());
        }
      }
    );
  }

  /* ---- Entity Event Callbacks Bridge ---- */
  function buildEntityCallbacks() {
    return {
      onDiscover: function (secret) {
        recordSecretDiscovery(secret);
        syncSessionFromEntityState();
      },
      onDiscoverSecret: function (secret) {
        recordSecretDiscovery(secret);
        syncSessionFromEntityState();
      },
      onAllDiscovered: function () {
        syncSessionFromEntityState();
        applyMood(false);
        updateHudSnapshot(true);
      },
      onBiomeChange: function (biome) {
        if (biome && (biome.name || biome.id)) {
          _lastActiveBiome = biome.name || biome.id;
          updateHudSnapshot(true);
        }
      },
      onPickFlower: function (speciesId, toastMsg) {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('pick');
        DW.UI.showToast('Wildflower gathered', toastMsg || ('Added a ' + speciesId + ' to your bouquet.'), 2800);
        updateHudSnapshot(true);
      },
      onPetBunny: function (bunny, line) {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('pet');
        if (line) DW.UI.showToast(bunny && bunny.name ? bunny.name : 'Bunny', line, 3200);
      },
      onCoinToss: function (wishText) {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('coin');
        DW.UI.showToast('Wishing Well', wishText || 'Plink! Wish dropped safely into the ripple.', 4400);
      },
      onLanternRelease: function () {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('lantern');
        DW.UI.showToast('Sky lantern lit', 'Watch it drift upward across the meadow.', 3000);
      },
      onDandelionBlow: function () {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('blow');
      },
      onStoneStep: function (idx) {
        if (DW.Audio && typeof DW.Audio.playStoneNote === 'function') DW.Audio.playStoneNote(idx || 0);
        else if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('stone');
      },
      onBalloonTap: function () {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('pop');
        DW.UI.showToast('Sky cameo!', 'Pip’s balloon dipped down to wave hello.', 3200);
      },
      onParadeStart: function () {
        syncSessionFromEntityState();
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('parade');
        DW.UI.showToast('Bunny Parade!', 'All ten bunnies are hopping in a circle for you!', 4200);
      },
      onSfx: function (name, opts) {
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx(name, opts);
      },
      onToast: function (title, sub, dur) {
        DW.UI.showToast(title, sub, dur);
      },
      onSave: function () {
        syncSessionFromEntityState();
        updateHudSnapshot(true);
      }
    };
  }

  /* ---- State Lifecycle Handlers ---- */
  var STATES = {
    intro_question: {
      enter: function () {
        _overlay = null;
        clearInputs();
        setParachuteCanvasVisible(true, false);
        if (DW.ParachuteScene && typeof DW.ParachuteScene.setMode === 'function') {
          DW.ParachuteScene.setMode('intro');
        }
        DW.UI.hideInteractPrompt();
        DW.UI.closeAllModals(false);
        DW.UI.showIntroQuestion();

        var rm = isReducedMotion();
        _timers.after(rm ? 0.1 : 0.9, function () {
          if (_stateName === 'intro_question') DW.UI.showIntroIdleHint();
        });
        _timers.after(rm ? 0.45 : 2.0, function () {
          if (_stateName === 'intro_question') goTo('popup_prompt');
        });
      },
      update: function (dt) {
        if (DW.ParachuteScene) {
          DW.ParachuteScene.update(dt);
          DW.ParachuteScene.render();
        }
      },
      exit: function () {
        _timers.clear();
      }
    },

    popup_prompt: {
      enter: function () {
        _popupStep = 0;
        clearInputs();
        setParachuteCanvasVisible(true, false);
        if (DW.ParachuteScene && typeof DW.ParachuteScene.setMode === 'function') {
          DW.ParachuteScene.setMode('intro');
        }
        DW.UI.showPopupPrompt();
      },
      update: function (dt) {
        if (DW.ParachuteScene) {
          DW.ParachuteScene.update(dt);
          DW.ParachuteScene.render();
        }
      },
      exit: function () {
        _timers.clear();
      }
    },

    parachute_drop: {
      enter: function (payload) {
        payload = payload || {};
        clearInputs();
        DW.UI.hideIntro();
        DW.UI.hideInteractPrompt();
        DW.UI.closeAllModals(false);
        ensureWorldReady();
        setParachuteCanvasVisible(true, false);

        if (DW.ParachuteScene) {
          DW.ParachuteScene.startDrop({ instantSky: !!payload.instantSky });
          var dm = DW.ParachuteScene.getStageMetrics();
          DW.UI.showCakeHud(Object.assign({}, DW.ParachuteScene.getStatus(), {
            pipScreenPos: dm.pipScreenPos,
            showSkip: false
          }));
        }
        if (DW.Audio && typeof DW.Audio.startAmbient === 'function') {
          DW.Audio.startAmbient();
        }
      },
      update: function (dt) {
        if (DW.ParachuteScene) {
          DW.ParachuteScene.update(dt);
          DW.ParachuteScene.render();
          _cakeHudCacheTick += dt;
          if (_cakeHudCacheTick >= 0.08) {
            _cakeHudCacheTick = 0;
            var st = DW.ParachuteScene.getStatus();
            var dm2 = DW.ParachuteScene.getStageMetrics();
            DW.UI.updateCakeHud(Object.assign({}, st, {
              pipScreenPos: dm2.pipScreenPos,
              showSkip: false
            }));
          }
        }
      },
      exit: function () {
        _timers.clear();
      }
    },

    cake_presentation: {
      enter: function () {
        clearInputs();
        setParachuteCanvasVisible(true, true);
        if (DW.Audio && !DW.Audio.isMuted() && typeof DW.Audio.playBirthdayMelody === 'function') {
          DW.Audio.playBirthdayMelody({ loop: false });
        }
        if (DW.ParachuteScene) {
          var st = DW.ParachuteScene.getStatus();
          var m = DW.ParachuteScene.getStageMetrics();
          DW.UI.showCakeHud(Object.assign({}, st, {
            candleScreenRects: m.candleScreenRects,
            pipScreenPos: m.pipScreenPos,
            showSkip: false
          }));
        }
        _timers.after(isReducedMotion() ? 0.5 : 2.0, function () {
          if (_stateName === 'cake_presentation' && DW.ParachuteScene) {
            var st2 = DW.ParachuteScene.getStatus();
            var m2 = DW.ParachuteScene.getStageMetrics();
            DW.UI.updateCakeHud(Object.assign({}, st2, {
              candleScreenRects: m2.candleScreenRects,
              pipScreenPos: m2.pipScreenPos,
              showSkip: true
            }));
          }
        });
      },
      update: function (dt) {
        if (DW.ParachuteScene) {
          DW.ParachuteScene.setBlowInput(_spaceBlowing ? 1 : 0);
          DW.ParachuteScene.update(dt);
          DW.ParachuteScene.render();
          _cakeHudCacheTick += dt;
          if (_cakeHudCacheTick >= 0.05) {
            _cakeHudCacheTick = 0;
            var st = DW.ParachuteScene.getStatus();
            var m = DW.ParachuteScene.getStageMetrics();
            DW.UI.updateCakeHud(Object.assign({}, st, {
              candleScreenRects: m.candleScreenRects,
              pipScreenPos: m.pipScreenPos,
              showSkip: _stateTime >= (isReducedMotion() ? 0.5 : 2.0)
            }));
          }
        }
      },
      exit: function () {
        _timers.clear();
        clearInputs();
        if (DW.ParachuteScene && typeof DW.ParachuteScene.disableMicBlow === 'function') {
          DW.ParachuteScene.disableMicBlow();
        }
        DW.UI.hideCakeHud();
      }
    },

    celebration_transition: {
      enter: function () {
        clearInputs();
        ensureWorldReady();
        DW.UI.hideCakeHud();

        var metrics = DW.ParachuteScene ? DW.ParachuteScene.getStageMetrics() : { scale: 0.54 };
        _handoffStartZoom = clamp((metrics.scale || 0.54) / 0.54, 0.72, 2.8);
        _camX = C.CAKE_POS.x;
        _camY = C.CAKE_POS.y;
        _camZoom = _handoffStartZoom;

        if (DW.WorldRender) {
          DW.WorldRender.setCamera(_camX, _camY, _camZoom);
        }
        if (DW.ParachuteScene && typeof DW.ParachuteScene.triggerTransitionOut === 'function') {
          DW.ParachuteScene.triggerTransitionOut();
        }
        setParachuteCanvasVisible(true, false);

        var curtain = document.getElementById('transition-curtain');
        if (curtain) {
          curtain.classList.add('is-active');
          _timers.after(0.32, function () { curtain.classList.remove('is-active'); });
        }
      },
      update: function (dt) {
        var totalDur = isReducedMotion() ? 0.45 : 2.2;
        var u = clamp(_stateTime / totalDur, 0, 1);
        var eased = easeInOutQuart(u);

        _camX = C.CAKE_POS.x;
        _camY = lerp(C.CAKE_POS.y, C.SPAWN_POS.y, eased);
        _camZoom = lerp(_handoffStartZoom, 1.0, eased);

        if (DW.WorldRender) {
          DW.WorldRender.setCamera(_camX, _camY, _camZoom);
          DW.WorldRender.render(_entityState, dt);
        }
        if (DW.ParachuteScene) {
          DW.ParachuteScene.update(dt);
          DW.ParachuteScene.render();
          if (u >= 0.35 || _stateTime >= 0.45) {
            setParachuteCanvasVisible(false, false);
          }
        }
        if (u >= 1) {
          goTo('world_explore', { justLanded: true });
        }
      },
      exit: function () {
        _timers.clear();
        setParachuteCanvasVisible(false, false);
        var curtain = document.getElementById('transition-curtain');
        if (curtain) curtain.classList.remove('is-active');
      }
    },

    world_explore: {
      enter: function (payload) {
        payload = payload || {};
        ensureWorldReady();
        setParachuteCanvasVisible(false, false);
        DW.UI.hideIntro();
        DW.UI.hideCakeHud();
        _camZoom = 1.0;

        DW.UI.showWorldHud(getHudState());
        if (DW.Audio && typeof DW.Audio.startAmbient === 'function') {
          DW.Audio.startAmbient();
        }
        if (payload.justLanded && getDiscoveredCount() === 0) {
          DW.UI.showToast(
            'Welcome to your meadow, Dipti',
            'Wander freely — 12 quiet notes are tucked around the garden.',
            4800
          );
        }
        updateHudSnapshot(true);
      },
      update: function (dt) {
        if (!_worldReady) return;
        var active = !_overlay;
        if (active && DW.Entities && typeof DW.Entities.setKeys === 'function') {
          DW.Entities.setKeys(_keys);
        } else if (!active && DW.Entities && typeof DW.Entities.clearInputs === 'function') {
          DW.Entities.clearInputs();
        }

        if (active && DW.Entities && typeof DW.Entities.update === 'function') {
          DW.Entities.update(dt, _world, _entityState, getEntityCallbacks());
        }

        if (_entityState && _entityState.player) {
          var vw = root.innerWidth || 1280;
          var vh = root.innerHeight || 720;
          var targetX = clamp(_entityState.player.x, Math.min(vw * 0.5, C.WORLD_W * 0.5), Math.max(vw * 0.5, C.WORLD_W - vw * 0.5));
          var targetY = clamp(_entityState.player.y, Math.min(vh * 0.5, C.WORLD_H * 0.5), Math.max(vh * 0.5, C.WORLD_H - vh * 0.5));
          _camX = damp(_camX, targetX, 7.5, dt);
          _camY = damp(_camY, targetY, 7.5, dt);
        }

        if (DW.WorldRender) {
          DW.WorldRender.setCamera(_camX, _camY, _camZoom);
          DW.WorldRender.render(_entityState, dt);
        }

        // Floating interact prompt
        if (active && DW.Entities && typeof DW.Entities.getInteractTarget === 'function' && DW.WorldRender && typeof DW.WorldRender.worldToScreen === 'function') {
          var tgt = DW.Entities.getInteractTarget(_world, _entityState);
          if (tgt && typeof tgt.x === 'number' && typeof tgt.y === 'number') {
            var sp = DW.WorldRender.worldToScreen(tgt.x, tgt.y - 26);
            DW.UI.showInteractPrompt(tgt.label || 'Interact', sp, function () {
              if (DW.Entities.interactNearest) DW.Entities.interactNearest(_entityState, _world, getEntityCallbacks());
            });
          } else {
            DW.UI.hideInteractPrompt();
          }
        } else {
          DW.UI.hideInteractPrompt();
        }

        _lastHudSync += dt;
        updateHudSnapshot(false);
      },
      exit: function () {
        _timers.clear();
        clearInputs();
        DW.UI.hideInteractPrompt();
      }
    },

    finale_modal: {
      enter: function () {
        ensureWorldReady();
        setParachuteCanvasVisible(false, false);
        DW.UI.showWorldHud(getHudState());
        openFinale();
      },
      update: function (dt) {
        if (DW.WorldRender) {
          DW.WorldRender.setCamera(_camX, _camY, _camZoom);
          DW.WorldRender.render(_entityState, dt);
        }
      },
      exit: function () {
        _timers.clear();
        clearInputs();
      }
    }
  };

  function goTo(name, payload) {
    if (!STATES[name]) return;
    var prev = STATES[_stateName];
    if (prev && _started && typeof prev.exit === 'function') {
      prev.exit();
    }
    _stateName = name;
    _stateTime = 0;
    var next = STATES[name];
    if (next && typeof next.enter === 'function') {
      next.enter(payload);
    }
  }

  /* ---- Actions ---- */
  function handleIntroAdvance() {
    if (_stateName === 'intro_question') {
      goTo('popup_prompt');
    }
  }

  function handlePopupYes() {
    if (_stateName !== 'popup_prompt') return;
    if (DW.Audio) {
      if (typeof DW.Audio.unlock === 'function') DW.Audio.unlock();
      if (!_userToggledMute && typeof DW.Audio.setMuted === 'function') {
        DW.Audio.setMuted(false);
        saveSession({ muted: false });
      }
      if (typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('pop');
    }
    goTo('parachute_drop');
  }

  function handlePopupMaybe() {
    if (_stateName !== 'popup_prompt') return;
    if (DW.Audio && typeof DW.Audio.unlock === 'function') DW.Audio.unlock();
    if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('pop');

    var steps = (DW.Data && DW.Data.INTRO_COPY && DW.Data.INTRO_COPY.act2 && DW.Data.INTRO_COPY.act2.steps) || [
      { body: 'Psst… I carried something a little heavy for this.', btnText: 'Wait, really?' },
      { body: 'Okay fine — tiny hint: there is frosting involved.', btnText: 'Alright, show me!' },
      { body: 'Alright, I am dropping it gently — watch the sky!', btnText: 'Here we go!' }
    ];

    _popupStep += 1;
    var idx = Math.min(_popupStep - 1, steps.length - 1);
    var copy = steps[idx];
    DW.UI.updatePopupStep(_popupStep, copy.body, copy.btnText);

    if (_popupStep >= 3) {
      if (!_userToggledMute && DW.Audio && typeof DW.Audio.setMuted === 'function') {
        DW.Audio.setMuted(false);
        saveSession({ muted: false });
      }
      _timers.after(isReducedMotion() ? 0.2 : 0.62, function () {
        if (_stateName === 'popup_prompt') goTo('parachute_drop');
      });
    }
  }

  function handleToggleMute() {
    _userToggledMute = true;
    if (!DW.Audio) return;
    if (typeof DW.Audio.unlock === 'function') DW.Audio.unlock();
    var nextMuted = !DW.Audio.isMuted();
    DW.Audio.setMuted(nextMuted);
    saveSession({ muted: nextMuted });
    if (!nextMuted && typeof DW.Audio.startAmbient === 'function') {
      DW.Audio.startAmbient();
    }
    updateHudSnapshot(true);
    DW.UI.announce(nextMuted ? 'Sound muted.' : 'Soft meadow audio enabled.');
  }

  function handleCycleMood() {
    var cur = (_session && _session.moodMode) || 'auto';
    var nextIdx = (MOOD_CYCLE.indexOf(cur) + 1) % MOOD_CYCLE.length;
    var nextMode = MOOD_CYCLE[nextIdx];
    saveSession({ moodMode: nextMode });
    var resolved = applyMood(false);
    DW.UI.showToast(
      'Lighting: ' + nextMode.charAt(0).toUpperCase() + nextMode.slice(1),
      nextMode === 'auto' ? ('Following your discoveries (' + resolved + ').') : ('Holding ' + nextMode + ' light across the meadow.'),
      2400
    );
  }

  function replayDrop() {
    _overlay = null;
    DW.UI.closeAllModals(false);
    goTo('parachute_drop', { instantSky: true });
  }

  function reseedWorld(newSeed) {
    var seedStr = typeof newSeed === 'string' && newSeed.trim()
      ? newSeed.trim()
      : ('MEADOW-' + Math.random().toString(36).slice(2, 7).toUpperCase());
    saveSession({ seed: seedStr });
    if (DW.WorldGen && typeof DW.WorldGen.generateWorld === 'function') {
      _world = DW.WorldGen.generateWorld(seedStr);
      if (DW.WorldRender && typeof DW.WorldRender.rebuildForWorld === 'function') {
        DW.WorldRender.rebuildForWorld(_world);
      }
      if (DW.Entities && typeof DW.Entities.createState === 'function') {
        var keepPlayer = _entityState && _entityState.player ? { x: C.SPAWN_POS.x, y: C.SPAWN_POS.y } : C.SPAWN_POS;
        var reseedSave = {
          discoveredSecrets: getDiscoveredList().slice(),
          bouquet: ((_session && _session.flowerOrder) || []).slice(),
          pickedFlowerIds: [],
          blownDandelionIds: [],
          leadPettedIds: ((_session && _session.starringPetted) || []).slice(),
          mochiPats: (_session && _session.pettedBunnies && _session.pettedBunnies.mochi) || 0,
          burrowDoorOpen: !!(_session && _session.burrowDoorOpen),
          mailboxFlagUp: !!(_session && _session.mailboxFlagUp),
          wishesTossed: (_session && _session.wishCoins) || 0,
          lanternsReleased: (_session && _session.lanternsReleased) || 0
        };
        _entityState = DW.Entities.createState(_world, reseedSave);
        if (_entityState && _entityState.player) {
          _entityState.player.x = keepPlayer.x;
          _entityState.player.y = keepPlayer.y;
        }
      }
      _camX = C.SPAWN_POS.x;
      _camY = C.SPAWN_POS.y;
      applyMood(true);
      DW.UI.showToast('Meadow reseeded', 'Fresh trees & flowers — your discovered secrets stay safe!', 3400);
    }
    return seedStr;
  }

  function resetAllProgress() {
    _timers.clear();
    clearInputs();
    _finaleUnlockScheduled = false;
    _userToggledMute = false;
    _lastActiveBiome = 'Cake Pavilion';
    if (DW.Storage && typeof DW.Storage.reset === 'function') {
      _session = DW.Storage.reset();
    } else if (typeof DW.createInitialSession === 'function') {
      _session = DW.createInitialSession();
    }
    _worldReady = false;
    _world = null;
    _entityState = null;
    DW.UI.closeAllModals(false);
    if (DW.Audio && typeof DW.Audio.stopMusic === 'function') DW.Audio.stopMusic();
    if (DW.Audio && typeof DW.Audio.stopAmbient === 'function') DW.Audio.stopAmbient();
    DW.UI.showToast('Garden reset', 'Starting fresh from the quiet dawn question.', 3000);
    goTo('intro_question');
  }

  /* ---- Input & System Listeners ---- */
  function bindGlobalListeners() {
    function onKeyDown(e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (typing) return;

      var k = e.key.toLowerCase();

      if (_stateName === 'intro_question' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleIntroAdvance();
        return;
      }

      if (_stateName === 'cake_presentation' && e.code === 'Space') {
        e.preventDefault();
        _spaceBlowing = true;
        return;
      }

      if (k === 'v' && !e.ctrlKey && !e.metaKey) {
        handleToggleMute();
        return;
      }

      if (_stateName === 'world_explore' && !_overlay) {
        if (k === 'm') { e.preventDefault(); openMap(); return; }
        if (k === 'j') { e.preventDefault(); openJournal('secrets'); return; }
        if (k === 'h' || e.key === '?') { e.preventDefault(); openHelp(); return; }
        if (k === 'e' || e.code === 'Space') {
          e.preventDefault();
          if (DW.Entities && typeof DW.Entities.interactNearest === 'function') {
            DW.Entities.interactNearest(_entityState, _world, getEntityCallbacks());
          }
          return;
        }
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].indexOf(k) !== -1) {
          _keys[k] = true;
        }
      }
    }

    function onKeyUp(e) {
      var k = e.key.toLowerCase();
      delete _keys[k];
      if (e.code === 'Space') _spaceBlowing = false;
    }

    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('keyup', onKeyUp);
    root.addEventListener('blur', clearInputs);

    document.addEventListener('visibilitychange', function () {
      _pausedHidden = !!document.hidden;
      if (_pausedHidden) {
        clearInputs();
        if (DW.ParachuteScene && typeof DW.ParachuteScene.disableMicBlow === 'function') {
          DW.ParachuteScene.disableMicBlow();
        }
      } else {
        _lastTs = performance.now();
      }
    });

    function handleResize() {
      var vw = root.innerWidth || 1280;
      var vh = root.innerHeight || 720;
      var dpr = Math.max(1, Math.min(2, root.devicePixelRatio || 1));
      if (DW.env) DW.env.dpr = dpr;
      if (DW.ParachuteScene && typeof DW.ParachuteScene.resize === 'function') {
        DW.ParachuteScene.resize(vw, vh, dpr);
      }
      if (DW.WorldRender && typeof DW.WorldRender.resize === 'function') {
        DW.WorldRender.resize(vw, vh, dpr);
      }
    }
    root.addEventListener('resize', handleResize);
    if (typeof root.ResizeObserver === 'function' && document.body) {
      _resizeObserver = new root.ResizeObserver(handleResize);
      _resizeObserver.observe(document.documentElement);
    }

    // World canvas tap/click to wander or interact
    if (_worldCanvas) {
      _worldCanvas.addEventListener('pointerdown', function (e) {
        if (_stateName !== 'world_explore' || _overlay) return;
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        _pointerDownPos = { x: e.clientX, y: e.clientY, isTouch: e.pointerType === 'touch' };
      });
      _worldCanvas.addEventListener('pointerup', function (e) {
        if (!_pointerDownPos || _stateName !== 'world_explore' || _overlay) return;
        var dx = e.clientX - _pointerDownPos.x;
        var dy = e.clientY - _pointerDownPos.y;
        var wasTouch = _pointerDownPos.isTouch;
        _pointerDownPos = null;
        if (Math.hypot(dx, dy) > 22) return;
        if (DW.WorldRender && typeof DW.WorldRender.screenToWorld === 'function' && DW.Entities && typeof DW.Entities.handleWorldTap === 'function') {
          var rect = _worldCanvas.getBoundingClientRect();
          var wp = DW.WorldRender.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
          DW.Entities.handleWorldTap(wp.x, wp.y, wasTouch, _entityState, _world, getEntityCallbacks());
        }
      });
    }

    // Listen to ParachuteScene & cross-module events on DW bus
    if (typeof DW.on === 'function') {
      _eventUnsubs.push(DW.on('parachute:dropComplete', function () {
        if (_stateName === 'parachute_drop') goTo('cake_presentation');
      }));
      _eventUnsubs.push(DW.on('cake:candleBlown', function () {
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') DW.Audio.playSfx('blow');
      }));
      _eventUnsubs.push(DW.on('cake:allBlown', function () {
        if (_stateName !== 'cake_presentation') return;
        saveSession({ candlesBlown: true });
        if (DW.Audio && typeof DW.Audio.playSfx === 'function') {
          DW.Audio.playSfx('sparkle');
          DW.Audio.playSfx('chime');
        }
        DW.UI.showToast('Wish tucked safely in the breeze.', 'Now come wander your meadow whenever you are ready.', 3800);
        DW.UI.announce('All candles blown out! Wish tucked safely in the breeze.');
        _timers.after(isReducedMotion() ? 0.8 : 2.3, function () {
          if (_stateName === 'cake_presentation') goTo('celebration_transition');
        });
      }));
      _eventUnsubs.push(DW.on('secret:discover', function (payload) {
        if (payload) recordSecretDiscovery(payload.secret || payload.id || payload);
      }));
    }
  }

  /* ---- Frame Loop ---- */
  function frame(ts) {
    if (!_running) return;
    _rafId = root.requestAnimationFrame(frame);

    var rawDt = _lastTs ? (ts - _lastTs) / 1000 : 0.016;
    _lastTs = ts;
    var dt = clamp(rawDt, 0, MAX_DT);

    if (_pausedManual || _pausedHidden) return;

    _stateTime += dt;
    _timers.tick(dt);

    var st = STATES[_stateName];
    if (st && typeof st.update === 'function') {
      st.update(dt);
    }
  }

  /* ---- Public API ---- */
  DW.FSM = {
    start: function () {
      if (_started) return;
      _worldCanvas = document.getElementById('world-canvas');
      _parachuteCanvas = document.getElementById('parachute-canvas');
      _session = DW.Storage && typeof DW.Storage.load === 'function'
        ? DW.Storage.load()
        : (typeof DW.createInitialSession === 'function' ? DW.createInitialSession() : {});

      if (DW.Audio && typeof DW.Audio.setMuted === 'function') {
        DW.Audio.setMuted(true); // Start safely muted until first gesture
      }
      if (_parachuteCanvas && DW.ParachuteScene && typeof DW.ParachuteScene.mount === 'function') {
        DW.ParachuteScene.mount(_parachuteCanvas);
      }

      if (DW.UI && typeof DW.UI.init === 'function') {
        DW.UI.init({
          onIntroAdvance: handleIntroAdvance,
          onPopupYes: handlePopupYes,
          onPopupMaybe: handlePopupMaybe,
          onToggleMute: handleToggleMute,
          onCycleMood: handleCycleMood,
          onOpenJournal: function (tab) { openJournal(tab || 'secrets'); },
          onOpenMap: openMap,
          onOpenHelp: openHelp,
          onOpenFinale: function () { goTo('finale_modal'); },
          onReseed: function () { return reseedWorld(); },
          onReplayDrop: replayDrop,
          onResetProgress: resetAllProgress,
          onCandleClick: function (idx) {
            if (DW.ParachuteScene && typeof DW.ParachuteScene.extinguishCandle === 'function') {
              DW.ParachuteScene.extinguishCandle(idx);
            }
          },
          onBlowWish: function () {
            if (DW.Audio && typeof DW.Audio.unlock === 'function') DW.Audio.unlock();
            if (DW.ParachuteScene && typeof DW.ParachuteScene.extinguishAll === 'function') {
              DW.ParachuteScene.extinguishAll();
            }
          },
          onToggleMic: function () {
            if (!DW.ParachuteScene || typeof DW.ParachuteScene.enableMicBlow !== 'function') return;
            DW.ParachuteScene.enableMicBlow(function (res) {
              if (res && res.error) {
                DW.UI.showToast('Microphone resting', res.error, 3600);
              }
              var st = DW.ParachuteScene.getStatus();
              var m = DW.ParachuteScene.getStageMetrics();
              DW.UI.updateCakeHud(Object.assign({}, st, {
                candleScreenRects: m.candleScreenRects,
                pipScreenPos: m.pipScreenPos,
                showSkip: _stateTime >= (isReducedMotion() ? 0.5 : 2.0)
              }));
            });
          },
          onSkipToMeadow: function () {
            if (_stateName === 'cake_presentation' || _stateName === 'parachute_drop') {
              goTo('celebration_transition');
            }
          },
          onReplayMelody: function () {
            if (!DW.Audio) return;
            if (typeof DW.Audio.unlock === 'function') DW.Audio.unlock();
            if (DW.Audio.isMuted()) {
              DW.Audio.setMuted(false);
              saveSession({ muted: false });
            }
            if (typeof DW.Audio.playBirthdayMelody === 'function') {
              DW.Audio.playBirthdayMelody({ loop: false });
            }
            updateHudSnapshot(true);
          },
          onJoystick: function (vx, vy) {
            if (DW.Entities && typeof DW.Entities.setJoystick === 'function') {
              DW.Entities.setJoystick(vx, vy);
            }
          }
        });
      }

      bindGlobalListeners();
      _started = true;
      _running = true;
      _lastTs = performance.now();

      applyMood(true);
      goTo('intro_question');
      _rafId = root.requestAnimationFrame(frame);
    },
    goTo: goTo,
    getState: function () { return _stateName; },
    setOverlay: function (name) {
      _overlay = name || null;
      if (!name && DW.UI) DW.UI.closeAllModals(false);
    },
    getOverlay: function () { return _overlay; },
    setMoodMode: function (mode) {
      if (MOOD_CYCLE.indexOf(mode) === -1) return;
      saveSession({ moodMode: mode });
      applyMood(false);
    },
    reseedWorld: reseedWorld,
    resetAllProgress: resetAllProgress,
    replayDrop: replayDrop,
    pause: function () { _pausedManual = true; clearInputs(); },
    resume: function () { _pausedManual = false; _lastTs = performance.now(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
