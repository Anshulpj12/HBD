/* ==========================================================================
   Dipti's Birthday Sanctuary — Shared Namespace, Events & Constants
   Pure module (zero DOM requirement; safe in Node.js vm tests).
   ========================================================================== */
(function (root) {
  'use strict';

  var existing = root.DiptiWorld || {};
  var listeners = Object.create(null);

  var Constants = Object.freeze({
    WORLD_W: 3200,
    WORLD_H: 2400,
    CHUNK_SIZE: 800,
    GRID_CELL: 160,
    NAV_CELL: 40,
    PLAYER_R: 16,
    BUNNY_R: 13,
    INTERACT_R: 72,
    HIT_TOUCH: 80,
    HIT_MOUSE: 48,
    TOTAL_SECRETS: 12,
    TOTAL_BUNNIES: 10,
    STORAGE_KEY: 'dipti_hbd_v1',
    DEFAULT_SEED: 'DIPTI-BIRTHDAY-GARDEN',
    CAKE_POS: Object.freeze({ x: 1600, y: 1220 }),
    SPAWN_POS: Object.freeze({ x: 1600, y: 1315 })
  });

  function detectReducedMotion() {
    if (typeof root.matchMedia !== 'function') return false;
    try {
      return !!root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_) {
      return false;
    }
  }

  function detectTouchDevice() {
    try {
      if (typeof root.matchMedia === 'function') {
        if (root.matchMedia('(pointer: coarse)').matches) return true;
        if (root.matchMedia('(any-pointer: coarse)').matches) return true;
      }
      if (typeof root.navigator !== 'undefined' && root.navigator && root.navigator.maxTouchPoints > 0) {
        return true;
      }
      if (typeof root.ontouchstart !== 'undefined') return true;
    } catch (_) {
      /* ignore capability probe errors */
    }
    return false;
  }

  function detectDpr() {
    var raw = typeof root.devicePixelRatio === 'number' && isFinite(root.devicePixelRatio)
      ? root.devicePixelRatio
      : 1;
    return Math.max(1, Math.min(2, raw));
  }

  var env = {
    reducedMotion: detectReducedMotion(),
    touchDevice: detectTouchDevice(),
    dpr: detectDpr()
  };

  function on(evt, fn) {
    if (typeof evt !== 'string' || typeof fn !== 'function') return function () {};
    if (!listeners[evt]) listeners[evt] = [];
    listeners[evt].push(fn);
    return function unsubscribe() {
      off(evt, fn);
    };
  }

  function off(evt, fn) {
    var list = listeners[evt];
    if (!list) return;
    if (typeof fn !== 'function') {
      delete listeners[evt];
      return;
    }
    var idx = list.indexOf(fn);
    if (idx !== -1) list.splice(idx, 1);
    if (list.length === 0) delete listeners[evt];
  }

  function emit(evt, payload) {
    var list = listeners[evt];
    if (!list || list.length === 0) return;
    var snapshot = list.slice();
    for (var i = 0; i < snapshot.length; i++) {
      snapshot[i](payload);
    }
  }

  if (typeof root.matchMedia === 'function') {
    try {
      var mq = root.matchMedia('(prefers-reduced-motion: reduce)');
      var onMotionChange = function (e) {
        env.reducedMotion = !!e.matches;
        emit('env:change', { reducedMotion: env.reducedMotion, touchDevice: env.touchDevice, dpr: env.dpr });
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onMotionChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(onMotionChange);
      }
    } catch (_) {
      /* ignore matchMedia listener issues */
    }
  }

  function createInitialSession() {
    return {
      version: 1,
      seed: Constants.DEFAULT_SEED,
      discovered: [],
      flowers: {
        daisy: 0,
        cornflower: 0,
        buttercup: 0,
        lavender: 0,
        cosmos: 0
      },
      flowerOrder: [],
      pettedBunnies: {},
      starringPetted: [],
      wishCoins: 0,
      wishesHeard: [],
      lanternsReleased: 0,
      dandelionsBlown: 0,
      candlesBlown: false,
      moodMode: 'auto',
      muted: true,
      paradeSeen: false,
      balloonTaps: 0,
      finaleShown: false,
      cakeTaps: 0,
      boatTaps: 0,
      stonesPlayed: 0,
      hasExplored: false,
      lastVisitedAt: 0
    };
  }

  var DW = existing;
  DW.Constants = Constants;
  DW.env = env;
  DW.on = on;
  DW.off = off;
  DW.emit = emit;
  DW.createInitialSession = createInitialSession;

  root.DiptiWorld = DW;
})(typeof window !== 'undefined' ? window : globalThis);
