/* ==========================================================================
   Dipti's Birthday Sanctuary — Safe Storage Wrapper (with Memory Fallback)
   Handles private browsing, file:// restrictions, quota & malformed JSON.
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld || (root.DiptiWorld = {});
  var STORAGE_KEY = (DW.Constants && DW.Constants.STORAGE_KEY) ? DW.Constants.STORAGE_KEY : 'dipti_hbd_v1';

  var VALID_MOODS = {
    auto: true,
    morning: true,
    golden: true,
    peach: true,
    starlight: true
  };

  function makeFresh() {
    if (typeof DW.createInitialSession === 'function') {
      return DW.createInitialSession();
    }
    return {
      version: 1,
      seed: 'DIPTI-BIRTHDAY-GARDEN',
      discovered: [],
      flowers: { daisy: 0, cornflower: 0, buttercup: 0, lavender: 0, cosmos: 0 },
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

  function clonePlain(val) {
    if (Array.isArray(val)) {
      var arr = [];
      for (var i = 0; i < val.length; i++) arr.push(clonePlain(val[i]));
      return arr;
    }
    if (val && typeof val === 'object') {
      var obj = {};
      for (var k in val) {
        if (Object.prototype.hasOwnProperty.call(val, k)) {
          obj[k] = clonePlain(val[k]);
        }
      }
      return obj;
    }
    return val;
  }

  function probeLocalStorage() {
    try {
      var ls = root.localStorage;
      if (!ls) return false;
      var testKey = STORAGE_KEY + '__probe__';
      ls.setItem(testKey, '1');
      var ok = ls.getItem(testKey) === '1';
      ls.removeItem(testKey);
      return ok;
    } catch (_) {
      return false;
    }
  }

  var persistent = probeLocalStorage();
  var memoryState = makeFresh();

  function sanitizeCountMap(target, src) {
    var out = clonePlain(target || {});
    if (src && typeof src === 'object' && !Array.isArray(src)) {
      for (var k in src) {
        if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
        var n = Number(src[k]);
        if (isFinite(n) && n >= 0) out[k] = Math.floor(n);
      }
    }
    return out;
  }

  function uniqueStringArray(arr) {
    if (!Array.isArray(arr)) return [];
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (typeof item === 'string' && !seen[item]) {
        seen[item] = true;
        out.push(item);
      }
    }
    return out;
  }

  function stringArray(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      if (typeof arr[i] === 'string') out.push(arr[i]);
    }
    return out;
  }

  function intArray(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var n = Number(arr[i]);
      if (isFinite(n) && n >= 0) out.push(Math.floor(n));
    }
    return out;
  }

  function nonNegInt(val, fallback) {
    var n = Number(val);
    return (isFinite(n) && n >= 0) ? Math.floor(n) : fallback;
  }

  function mergeAndSanitize(base, patch) {
    var out = clonePlain(base);
    if (!patch || typeof patch !== 'object') return out;

    if (typeof patch.seed === 'string' && patch.seed.trim().length > 0) {
      out.seed = patch.seed.trim().slice(0, 64);
    }
    if (patch.discovered !== undefined) out.discovered = uniqueStringArray(patch.discovered);
    if (patch.flowers !== undefined) out.flowers = sanitizeCountMap(out.flowers, patch.flowers);
    if (patch.flowerOrder !== undefined) out.flowerOrder = stringArray(patch.flowerOrder);
    if (patch.pettedBunnies !== undefined) out.pettedBunnies = sanitizeCountMap(out.pettedBunnies, patch.pettedBunnies);
    if (patch.starringPetted !== undefined) out.starringPetted = uniqueStringArray(patch.starringPetted);
    if (patch.wishCoins !== undefined) out.wishCoins = nonNegInt(patch.wishCoins, out.wishCoins);
    if (patch.wishesHeard !== undefined) out.wishesHeard = intArray(patch.wishesHeard);
    if (patch.lanternsReleased !== undefined) out.lanternsReleased = nonNegInt(patch.lanternsReleased, out.lanternsReleased);
    if (patch.dandelionsBlown !== undefined) out.dandelionsBlown = nonNegInt(patch.dandelionsBlown, out.dandelionsBlown);
    if (typeof patch.candlesBlown === 'boolean') out.candlesBlown = patch.candlesBlown;
    if (typeof patch.moodMode === 'string' && VALID_MOODS[patch.moodMode]) out.moodMode = patch.moodMode;
    if (typeof patch.muted === 'boolean') out.muted = patch.muted;
    if (typeof patch.paradeSeen === 'boolean') out.paradeSeen = patch.paradeSeen;
    if (patch.balloonTaps !== undefined) out.balloonTaps = nonNegInt(patch.balloonTaps, out.balloonTaps);
    if (typeof patch.finaleShown === 'boolean') out.finaleShown = patch.finaleShown;
    if (patch.cakeTaps !== undefined) out.cakeTaps = nonNegInt(patch.cakeTaps, out.cakeTaps);
    if (patch.boatTaps !== undefined) out.boatTaps = nonNegInt(patch.boatTaps, out.boatTaps);
    if (patch.stonesPlayed !== undefined) out.stonesPlayed = nonNegInt(patch.stonesPlayed, out.stonesPlayed);
    if (typeof patch.hasExplored === 'boolean') out.hasExplored = patch.hasExplored;
    if (patch.lastVisitedAt !== undefined) out.lastVisitedAt = nonNegInt(patch.lastVisitedAt, out.lastVisitedAt);

    // Preserve any forward-compatible extra fields cleanly without breaking schema
    for (var key in patch) {
      if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
      if (!Object.prototype.hasOwnProperty.call(out, key)) {
        out[key] = clonePlain(patch[key]);
      }
    }

    out.version = 1;
    return out;
  }

  function load() {
    var fresh = makeFresh();
    if (persistent) {
      var raw = null;
      try {
        raw = root.localStorage.getItem(STORAGE_KEY);
      } catch (_) {
        persistent = false;
      }
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            memoryState = mergeAndSanitize(fresh, parsed);
            return clonePlain(memoryState);
          }
        } catch (_) {
          /* ignore corrupt JSON; keep persistent=true so future saves heal it */
        }
      }
    }
    memoryState = mergeAndSanitize(fresh, memoryState);
    return clonePlain(memoryState);
  }

  function save(patch) {
    memoryState = mergeAndSanitize(memoryState, patch);
    memoryState.lastVisitedAt = Date.now();
    if (persistent) {
      try {
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
      } catch (_) {
        persistent = false;
      }
    }
    return clonePlain(memoryState);
  }

  function reset() {
    memoryState = makeFresh();
    if (persistent) {
      try {
        root.localStorage.removeItem(STORAGE_KEY);
      } catch (_) {
        persistent = false;
      }
    }
    return clonePlain(memoryState);
  }

  function isPersistent() {
    return persistent;
  }

  DW.Storage = {
    load: load,
    save: save,
    reset: reset,
    isPersistent: isPersistent
  };
})(typeof window !== 'undefined' ? window : globalThis);
