/* ==========================================================================
   Dipti's Birthday Sanctuary — Deterministic PRNG, 2D Noise & Easing Helpers
   Pure module (zero DOM requirement; safe in Node.js vm tests).
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld || (root.DiptiWorld = {});

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    if (edge0 === edge1) return x < edge0 ? 0 : 1;
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function damp(a, b, lambda, dt) {
    if (dt <= 0) return a;
    return lerp(a, b, 1 - Math.exp(-lambda * dt));
  }

  function easeOutCubic(t) {
    var u = clamp(t, 0, 1) - 1;
    return u * u * u + 1;
  }

  function easeInOutQuart(t) {
    var x = clamp(t, 0, 1);
    if (x < 0.5) return 8 * x * x * x * x;
    var u = -2 * x + 2;
    return 1 - (u * u * u * u) / 2;
  }

  function easeOutBack(t) {
    var x = clamp(t, 0, 1);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    var u = x - 1;
    return 1 + c3 * u * u * u + c1 * u * u;
  }

  function easeOutBounce(t) {
    var x = clamp(t, 0, 1);
    var n1 = 7.5625;
    var d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) {
      x -= 1.5 / d1;
      return n1 * x * x + 0.75;
    }
    if (x < 2.5 / d1) {
      x -= 2.25 / d1;
      return n1 * x * x + 0.9375;
    }
    x -= 2.625 / d1;
    return n1 * x * x + 0.984375;
  }

  function dist(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * FNV-1a 32-bit hash returning a stable unsigned non-zero seed integer.
   */
  function hashStringToSeed(str) {
    var s = typeof str === 'string' ? str : String(str === undefined || str === null ? '' : str);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h === 0 ? 0x6d2b79f5 : h;
  }

  /**
   * Mulberry32 deterministic PRNG.
   */
  function createRNG(seedInt) {
    var state = (typeof seedInt === 'number' && isFinite(seedInt))
      ? (seedInt >>> 0)
      : hashStringToSeed(seedInt);

    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function range(min, max) {
      return min + (max - min) * next();
    }

    function int(min, max) {
      var lo = Math.ceil(Math.min(min, max));
      var hi = Math.floor(Math.max(min, max));
      return lo + Math.floor(next() * (hi - lo + 1));
    }

    function chance(p) {
      return next() < p;
    }

    function pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(next() * arr.length)];
    }

    function shuffle(arr) {
      var out = Array.prototype.slice.call(arr || []);
      for (var i = out.length - 1; i > 0; i--) {
        var j = Math.floor(next() * (i + 1));
        var tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    }

    return {
      next: next,
      range: range,
      int: int,
      chance: chance,
      pick: pick,
      shuffle: shuffle
    };
  }

  function fadeQuintic(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  /**
   * Seeded continuous 2D gradient noise with quintic curve + multi-octave fBM.
   * Returns values cleanly in [-1, 1].
   */
  function createNoise2D(seedInt) {
    var rng = createRNG(typeof seedInt === 'number' ? seedInt : hashStringToSeed(seedInt));
    var perm = new Uint8Array(512);
    var base = new Uint8Array(256);
    var i;
    for (i = 0; i < 256; i++) base[i] = i;
    for (i = 255; i > 0; i--) {
      var j = Math.floor(rng.next() * (i + 1));
      var tmp = base[i];
      base[i] = base[j];
      base[j] = tmp;
    }
    for (i = 0; i < 512; i++) perm[i] = base[i & 255];

    var gradX = [1, -1, 1, -1, 1, -1, 0, 0, 0.70710678, -0.70710678, 0.70710678, -0.70710678];
    var gradY = [1, 1, -1, -1, 0, 0, 1, -1, 0.70710678, 0.70710678, -0.70710678, -0.70710678];

    function dotGrad(hash, x, y) {
      var g = hash % 12;
      return gradX[g] * x + gradY[g] * y;
    }

    function noise2D(x, y) {
      var xi = Math.floor(x) & 255;
      var yi = Math.floor(y) & 255;
      var xf = x - Math.floor(x);
      var yf = y - Math.floor(y);
      var u = fadeQuintic(xf);
      var v = fadeQuintic(yf);

      var aa = perm[perm[xi] + yi];
      var ab = perm[perm[xi] + yi + 1];
      var ba = perm[perm[xi + 1] + yi];
      var bb = perm[perm[xi + 1] + yi + 1];

      var n00 = dotGrad(aa, xf, yf);
      var n10 = dotGrad(ba, xf - 1, yf);
      var n01 = dotGrad(ab, xf, yf - 1);
      var n11 = dotGrad(bb, xf - 1, yf - 1);

      var nx0 = lerp(n00, n10, u);
      var nx1 = lerp(n01, n11, u);
      return clamp(lerp(nx0, nx1, v) * 0.92, -1, 1);
    }

    function fbm(x, y, octaves, lacunarity, gain) {
      var count = typeof octaves === 'number' && octaves >= 1 ? Math.floor(octaves) : 3;
      var lac = typeof lacunarity === 'number' ? lacunarity : 2;
      var g = typeof gain === 'number' ? gain : 0.5;
      var sum = 0;
      var amp = 1;
      var freq = 1;
      var maxAmp = 0;
      for (var o = 0; o < count; o++) {
        sum += noise2D(x * freq, y * freq) * amp;
        maxAmp += amp;
        amp *= g;
        freq *= lac;
      }
      return maxAmp > 0 ? clamp(sum / maxAmp, -1, 1) : 0;
    }

    return {
      noise2D: noise2D,
      fbm: fbm
    };
  }

  DW.RNG = {
    hashStringToSeed: hashStringToSeed,
    createRNG: createRNG,
    createNoise2D: createNoise2D,
    clamp: clamp,
    lerp: lerp,
    smoothstep: smoothstep,
    damp: damp,
    easeOutCubic: easeOutCubic,
    easeInOutQuart: easeInOutQuart,
    easeOutBack: easeOutBack,
    easeOutBounce: easeOutBounce,
    dist: dist
  };
})(typeof window !== 'undefined' ? window : globalThis);
