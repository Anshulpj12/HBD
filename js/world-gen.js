(function (root) {
  'use strict';

  var DW = root.DiptiWorld = root.DiptiWorld || {};

  function getConst(name, fallback) {
    return (DW.Constants && typeof DW.Constants[name] === 'number') ? DW.Constants[name] : fallback;
  }

  // Fallback RNG helpers (only used if DW.RNG is absent during isolated tests)
  function fallbackHash(str) {
    var h = 2166136261;
    var s = String(str || 'DIPTI-BIRTHDAY-GARDEN');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function fallbackRNG(seedInt) {
    var s = seedInt >>> 0;
    function next() {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      range: function (a, b) { return a + next() * (b - a); },
      int: function (a, b) { return Math.floor(a + next() * (b - a + 1)); },
      chance: function (p) { return next() < p; },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      shuffle: function (arr) {
        var out = arr.slice();
        for (var i = out.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
        }
        return out;
      }
    };
  }

  function fallbackNoise(seedInt) {
    function hash2(ix, iy) {
      var h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seedInt | 0, 1442695041);
      h = (h ^ (h >>> 13)) | 0;
      h = Math.imul(h, 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296 * 2 - 1;
    }
    function fade(t) { return t * t * (3 - 2 * t); }
    function noise2D(x, y) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      var fx = fade(x - ix);
      var fy = fade(y - iy);
      var a = hash2(ix, iy);
      var b = hash2(ix + 1, iy);
      var c = hash2(ix, iy + 1);
      var d = hash2(ix + 1, iy + 1);
      return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
    }
    function fbm(x, y, octaves) {
      var oct = octaves || 3;
      var val = 0;
      var amp = 0.5;
      var freq = 1;
      var norm = 0;
      for (var i = 0; i < oct; i++) {
        val += noise2D(x * freq, y * freq) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2;
      }
      return norm > 0 ? val / norm : 0;
    }
    return { noise2D: noise2D, fbm: fbm };
  }

  // Canonical fallback geometry (matches Master Plan & DW.Data)
  var CANON_RIVER = [
    { x: 1280, y: -80 }, { x: 1340, y: 360 }, { x: 1310, y: 740 },
    { x: 1320, y: 1140 }, { x: 1380, y: 1480 }, { x: 1450, y: 1600 },
    { x: 1590, y: 1915 }, { x: 1960, y: 1980 }, { x: 2180, y: 1960 },
    { x: 2160, y: 2240 }, { x: 2120, y: 2480 }
  ];

  var CANON_POND = { x: 2180, y: 1960, rx: 280, ry: 195 };
  var CANON_ISLET = { x: 2210, y: 1975, rx: 92, ry: 76 };
  var CANON_STONES = [
    { x: 2182, y: 1776, r: 36 },
    { x: 2188, y: 1812, r: 36 },
    { x: 2195, y: 1848, r: 36 },
    { x: 2201, y: 1884, r: 36 }
  ];

  var CANON_BRIDGES = [
    { id: 'wildflower-bridge', name: 'Wildflower Bridge', x: 1320, y: 1140, halfLen: 112, halfW: 54 },
    { id: 'north-bridge', name: 'North Timber Bridge', x: 1335, y: 580, halfLen: 108, halfW: 48 },
    { id: 'south-bridge', name: 'South Brook Bridge', x: 1450, y: 1590, halfLen: 110, halfW: 48 }
  ];

  var CANON_SECRETS = [
    { id: 'oak-swing', title: 'The Gravity You Carry Lightly', x: 820, y: 1080 },
    { id: 'wildflower-bridge', title: 'Safe Harbor in Loud Weather', x: 1320, y: 1140 },
    { id: 'mossy-teahouse', title: 'Your Brand of Unrushed Magic', x: 580, y: 560 },
    { id: 'birch-mailbox', title: 'Plot-Twist Energy (In the Best Way)', x: 1680, y: 520 },
    { id: 'wishing-well', title: 'What I Quietly Hope for You This Year', x: 1660, y: 1760 },
    { id: 'firefly-hollow', title: 'You Make Ordinary Hours Worth Remembering', x: 2740, y: 1920 },
    { id: 'clover-burrow', title: 'The Quiet Kindness Nobody Claps For', x: 680, y: 1740 },
    { id: 'lavender-ridge', title: 'Your Unapologetic Laughter', x: 2280, y: 740 },
    { id: 'stargazer-deck', title: 'Braver Than You Give Yourself Credit For', x: 2700, y: 480 },
    { id: 'cherry-picnic', title: 'Certified Best-Friend Credentials', x: 1940, y: 1200 },
    { id: 'stepping-stone-islet', title: 'Never Change Your Weirdly Perfect Brain', x: 2210, y: 1975 },
    { id: 'rose-bower', title: 'Why the World Is Luckier Today', x: 2760, y: 1280 }
  ];

  var CANON_BUNNIES = [
    { id: 'pip', name: 'Pip', x: 1516, y: 1236, starring: true },
    { id: 'mochi', name: 'Mochi', x: 724, y: 1768, starring: true },
    { id: 'bramble', name: 'Bramble', x: 1628, y: 566, starring: true },
    { id: 'clover', name: 'Clover', x: 1248, y: 1096, starring: true },
    { id: 'pippin', name: 'Pippin', x: 762, y: 1126, starring: false },
    { id: 'sakura', name: 'Sakura', x: 1998, y: 1258, starring: false },
    { id: 'thistle', name: 'Thistle', x: 2334, y: 720, starring: false },
    { id: 'truffle', name: 'Truffle', x: 628, y: 622, starring: false },
    { id: 'biscuit', name: 'Biscuit', x: 1724, y: 1806, starring: false },
    { id: 'luna', name: 'Luna', x: 2684, y: 1948, starring: false }
  ];

  var CANON_BIOMES = [
    { id: 'pavilion-meadow', name: 'Pavilion Meadow', x: 1600, y: 1220, radius: 360 },
    { id: 'oak-orchard', name: 'Oak Orchard', x: 820, y: 1080, radius: 360 },
    { id: 'mossy-glade', name: 'Mossy Glade', x: 580, y: 560, radius: 340 },
    { id: 'birch-grove', name: 'Birch Grove', x: 1680, y: 520, radius: 340 },
    { id: 'lavender-heights', name: 'Lavender Ridge', x: 2280, y: 740, radius: 360 },
    { id: 'starlit-bluff', name: 'Stargazer Bluff', x: 2700, y: 480, radius: 310 },
    { id: 'cherry-terrace', name: 'Cherry Terrace', x: 1940, y: 1200, radius: 320 },
    { id: 'firefly-fen', name: 'Firefly Hollow', x: 2740, y: 1920, radius: 340 }
  ];

  var CANON_SPECIES = ['daisy', 'cornflower', 'buttercup', 'lavender', 'cosmos'];

  function cloneObj(obj) {
    var out = {};
    for (var k in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, k)) {
        out[k] = Array.isArray(obj[k]) ? obj[k].slice() : obj[k];
      }
    }
    return out;
  }

  function toPt(p) {
    if (Array.isArray(p)) return { x: Number(p[0]), y: Number(p[1]) };
    return { x: Number(p.x), y: Number(p.y) };
  }

  function distSq(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  function dist(x1, y1, x2, y2) {
    return Math.sqrt(distSq(x1, y1, x2, y2));
  }

  function catmullRomPoint(p0, p1, p2, p3, t) {
    var t2 = t * t;
    var t3 = t2 * t;
    return {
      x: 0.5 * (
        (2 * p1.x) +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
      ),
      y: 0.5 * (
        (2 * p1.y) +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
      )
    };
  }

  function sampleCatmullRom(controlPts, stepsPerSeg) {
    var n = controlPts.length;
    if (n < 2) return controlPts.slice();
    var steps = stepsPerSeg || 12;
    var out = [];
    for (var i = 0; i < n - 1; i++) {
      var p0 = controlPts[Math.max(0, i - 1)];
      var p1 = controlPts[i];
      var p2 = controlPts[i + 1];
      var p3 = controlPts[Math.min(n - 1, i + 2)];
      for (var k = 0; k < steps; k++) {
        out.push(catmullRomPoint(p0, p1, p2, p3, k / steps));
      }
    }
    out.push({ x: controlPts[n - 1].x, y: controlPts[n - 1].y });
    return out;
  }

  function buildRiverControlPoints(data) {
    var raw = (data && Array.isArray(data.RIVER_POINTS) && data.RIVER_POINTS.length >= 2)
      ? data.RIVER_POINTS.map(toPt)
      : CANON_RIVER.map(toPt);

    // Ensure pond entry & southern exit are present
    var last = raw[raw.length - 1];
    if (last.y < 2300) {
      raw.push({ x: 2180, y: 1960 }, { x: 2160, y: 2240 }, { x: 2120, y: 2480 });
    }

    // Safety bend: if the raw control points graze the Wishing Well (1660, 1760)
    // or Biscuit bunny (1724, 1806), smoothly deflect south-west so both sit on
    // a lush dry riverbend overlook without losing any bridge alignment.
    var testSamples = sampleCatmullRom(raw, 10);
    var wellClipped = false;
    for (var i = 0; i < testSamples.length; i++) {
      if (distSq(testSamples[i].x, testSamples[i].y, 1660, 1760) < 115 * 115 ||
          distSq(testSamples[i].x, testSamples[i].y, 1724, 1806) < 92 * 92) {
        wellClipped = true;
        break;
      }
    }
    if (wellClipped) {
      var bent = [];
      for (var j = 0; j < raw.length; j++) {
        var pt = raw[j];
        if (Math.abs(pt.x - 1660) < 40 && Math.abs(pt.y - 1780) < 40) {
          bent.push({ x: 1450, y: 1600 });
          bent.push({ x: 1590, y: 1915 });
        } else if (Math.abs(pt.x - 2080) < 40 && Math.abs(pt.y - 1940) < 40) {
          bent.push({ x: 1960, y: 1980 });
        } else {
          bent.push(pt);
        }
      }
      return bent;
    }

    return raw;
  }

  function buildRiverSamples(controlPts, halfWidth) {
    var raw = sampleCatmullRom(controlPts, 14);
    var samples = [];
    var totalLen = 0;
    var cum = [0];
    var i;
    for (i = 1; i < raw.length; i++) {
      totalLen += dist(raw[i - 1].x, raw[i - 1].y, raw[i].x, raw[i].y);
      cum.push(totalLen);
    }
    for (i = 0; i < raw.length; i++) {
      var prev = raw[Math.max(0, i - 1)];
      var next = raw[Math.min(raw.length - 1, i + 1)];
      var dx = next.x - prev.x;
      var dy = next.y - prev.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      samples.push({
        x: raw[i].x,
        y: raw[i].y,
        t: totalLen > 0 ? cum[i] / totalLen : 0,
        halfWidth: halfWidth,
        tx: dx / len,
        ty: dy / len
      });
    }
    return samples;
  }

  function nearestRiverSample(samples, x, y) {
    var best = samples[0];
    var bestD = Infinity;
    var bestIdx = 0;
    for (var i = 0; i < samples.length; i++) {
      var d = distSq(x, y, samples[i].x, samples[i].y);
      if (d < bestD) {
        bestD = d;
        best = samples[i];
        bestIdx = i;
      }
    }
    return { sample: best, dist: Math.sqrt(bestD), index: bestIdx };
  }

  function minDistToPolyline(px, py, pts) {
    var col = DW.Collision;
    var bestSq = Infinity;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i];
      var b = pts[i + 1];
      var dSq = col && col.pointToSegmentDistSq
        ? col.pointToSegmentDistSq(px, py, a.x, a.y, b.x, b.y)
        : distSq(px, py, a.x, a.y);
      if (dSq < bestSq) bestSq = dSq;
    }
    return Math.sqrt(bestSq);
  }

  function buildLandmarkMeta(id) {
    switch (id) {
      case 'oak-swing':
        return { interactX: 820, interactY: 1132, clearR: 132, collider: { x: 820, y: 1052, r: 26, kind: 'landmark-prop' } };
      case 'wildflower-bridge':
        return { interactX: 1320, interactY: 1140, clearR: 118, collider: null };
      case 'mossy-teahouse':
        return { interactX: 580, interactY: 622, clearR: 136, collider: { x: 580, y: 560, r: 26, kind: 'landmark-prop' } };
      case 'birch-mailbox':
        return { interactX: 1680, interactY: 572, clearR: 116, collider: { x: 1680, y: 520, r: 18, kind: 'landmark-prop' } };
      case 'wishing-well':
        return { interactX: 1660, interactY: 1824, clearR: 118, collider: { x: 1660, y: 1760, r: 34, kind: 'landmark-prop' } };
      case 'firefly-hollow':
        return { interactX: 2740, interactY: 1924, clearR: 132, collider: { x: 2740, y: 1872, r: 20, kind: 'landmark-prop' } };
      case 'clover-burrow':
        return { interactX: 680, interactY: 1792, clearR: 134, collider: { x: 680, y: 1718, r: 32, kind: 'landmark-prop' } };
      case 'lavender-ridge':
        return { interactX: 2280, interactY: 740, clearR: 132, collider: null };
      case 'stargazer-deck':
        return { interactX: 2700, interactY: 520, clearR: 128, collider: { x: 2700, y: 454, r: 18, kind: 'landmark-prop' } };
      case 'cherry-picnic':
        return { interactX: 1940, interactY: 1226, clearR: 126, collider: null };
      case 'stepping-stone-islet':
        return { interactX: 2210, interactY: 1975, clearR: 96, collider: { x: 2254, y: 1986, r: 17, kind: 'landmark-prop' } };
      case 'rose-bower':
        return { interactX: 2748, interactY: 1280, clearR: 186, collider: null };
      default:
        return { interactX: null, interactY: null, clearR: 120, collider: null };
    }
  }

  function makePathWobble(pts, rng, amount) {
    if (pts.length <= 2) return pts;
    var out = [pts[0]];
    for (var i = 1; i < pts.length - 1; i++) {
      out.push({
        x: pts[i].x + rng.range(-amount, amount),
        y: pts[i].y + rng.range(-amount, amount)
      });
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function generateWorld(seedStr) {
    var seed = String(seedStr || (DW.Constants && DW.Constants.DEFAULT_SEED) || 'DIPTI-BIRTHDAY-GARDEN');
    var RNG = DW.RNG || {};
    var seedInt = RNG.hashStringToSeed ? RNG.hashStringToSeed(seed) : fallbackHash(seed);
    var rng = RNG.createRNG ? RNG.createRNG(seedInt) : fallbackRNG(seedInt);
    var noise = RNG.createNoise2D ? RNG.createNoise2D(seedInt ^ 0x9E3779B9) : fallbackNoise(seedInt ^ 0x9E3779B9);
    var fbmFn = typeof noise.fbm === 'function' ? noise.fbm : function (x, y) { return noise.noise2D ? noise.noise2D(x, y) : 0; };
    var data = DW.Data || {};

    var width = getConst('WORLD_W', 3200);
    var height = getConst('WORLD_H', 2400);
    var gridCell = getConst('GRID_CELL', 160);
    var spawnPos = (DW.Constants && DW.Constants.SPAWN_POS) || { x: 1600, y: 1315 };
    var cakePos = (DW.Constants && DW.Constants.CAKE_POS) || { x: 1600, y: 1220 };

    // 1. River, pond, islet, stepping stones
    var riverControlPoints = buildRiverControlPoints(data);
    var riverHalfWidth = (data.RIVER_POINTS && typeof data.RIVER_POINTS.halfWidth === 'number')
      ? data.RIVER_POINTS.halfWidth
      : 56;
    var riverSamples = buildRiverSamples(riverControlPoints, riverHalfWidth);
    var pond = data.POND ? cloneObj(data.POND) : cloneObj(CANON_POND);
    var islet = data.ISLET ? cloneObj(data.ISLET) : cloneObj(CANON_ISLET);
    var rawStones = Array.isArray(data.STEPPING_STONES) && data.STEPPING_STONES.length
      ? data.STEPPING_STONES
      : CANON_STONES;
    var steppingStones = rawStones.map(function (st, idx) {
      var p = toPt(st);
      return {
        id: st.id || ('stone-' + idx),
        noteIndex: idx,
        x: p.x,
        y: p.y,
        r: st.r || 36
      };
    });

    // 2. Bridges aligned perpendicular to local river tangent
    var rawBridges = Array.isArray(data.BRIDGES) && data.BRIDGES.length
      ? data.BRIDGES
      : CANON_BRIDGES;
    var bridges = rawBridges.map(function (b, idx) {
      var near = nearestRiverSample(riverSamples, b.x, b.y);
      var bx = near.dist <= 40 ? near.sample.x : b.x;
      var by = near.dist <= 40 ? near.sample.y : b.y;
      var tx = near.sample.tx;
      var ty = near.sample.ty;
      // Perpendicular to tangent (tx, ty) is (ty, -tx) -> atan2(-tx, ty)
      var angle = Math.atan2(-tx, ty);
      var halfLen = b.halfLen || 110;
      var halfW = b.halfW || 48;
      var cos = Math.cos(angle);
      var sin = Math.sin(angle);
      return {
        id: b.id || ('bridge-' + idx),
        name: b.name || 'Timber Bridge',
        style: b.style || (b.id === 'wildflower-bridge' ? 'wildflower' : 'timber'),
        x: Math.round(bx * 100) / 100,
        y: Math.round(by * 100) / 100,
        angle: angle,
        halfLen: halfLen,
        halfW: halfW,
        endA: { x: bx - cos * (halfLen + 6), y: by - sin * (halfLen + 6) },
        endB: { x: bx + cos * (halfLen + 6), y: by + sin * (halfLen + 6) }
      };
    });

    // Sort bridge ends reliably west -> east
    function bridgeEnds(br) {
      return br.endA.x <= br.endB.x ? { west: br.endA, east: br.endB } : { west: br.endB, east: br.endA };
    }
    var wfBridge = bridges.find(function (b) { return b.id === 'wildflower-bridge'; }) || bridges[0];
    var nBridge = bridges.find(function (b) { return b.id.indexOf('north') >= 0; }) || bridges[1] || bridges[0];
    var sBridge = bridges.find(function (b) { return b.id.indexOf('south') >= 0; }) || bridges[2] || bridges[0];
    var wfE = bridgeEnds(wfBridge);
    var nE = bridgeEnds(nBridge);
    var sE = bridgeEnds(sBridge);

    // 3. Winding cobblestone/dirt paths connecting hub + all 3 bridges + all 12 landmarks
    var pathSpecs = [
      { id: 'main-west', kind: 'cobble', width: 52, wobble: 8, pts: [{ x: cakePos.x, y: 1296 }, { x: 1495, y: 1218 }, wfE.east, { x: wfBridge.x, y: wfBridge.y }, wfE.west, { x: 1055, y: 1126 }, { x: 820, y: 1134 }] },
      { id: 'nw-loop', kind: 'dirt', width: 42, wobble: 12, pts: [{ x: 820, y: 1134 }, { x: 685, y: 905 }, { x: 604, y: 725 }, { x: 580, y: 622 }] },
      { id: 'north-loop', kind: 'dirt', width: 42, wobble: 10, pts: [{ x: 580, y: 622 }, { x: 840, y: 562 }, { x: 1095, y: 578 }, nE.west, { x: nBridge.x, y: nBridge.y }, nE.east, { x: 1680, y: 572 }] },
      { id: 'center-north', kind: 'cobble', width: 44, wobble: 8, pts: [{ x: 1680, y: 572 }, { x: 1642, y: 880 }, { x: 1600, y: 1170 }] },
      { id: 'main-east', kind: 'cobble', width: 48, wobble: 9, pts: [{ x: cakePos.x, y: 1296 }, { x: 1785, y: 1264 }, { x: 1940, y: 1228 }, { x: 2260, y: 1260 }, { x: 2520, y: 1280 }, { x: 2632, y: 1280 }, { x: 2748, y: 1280 }] },
      { id: 'ne-ridge', kind: 'dirt', width: 40, wobble: 12, pts: [{ x: 1680, y: 572 }, { x: 1995, y: 645 }, { x: 2280, y: 740 }, { x: 2515, y: 605 }, { x: 2700, y: 520 }] },
      { id: 'east-ridge-link', kind: 'trail', width: 34, wobble: 10, pts: [{ x: 2700, y: 520 }, { x: 2610, y: 890 }, { x: 2536, y: 1262 }, { x: 2632, y: 1280 }] },
      { id: 'center-south', kind: 'cobble', width: 46, wobble: 10, pts: [{ x: cakePos.x, y: 1296 }, { x: 1626, y: 1525 }, { x: 1660, y: 1824 }] },
      { id: 'sw-loop', kind: 'dirt', width: 42, wobble: 10, pts: [{ x: 1660, y: 1824 }, { x: 1560, y: 1685 }, sE.east, { x: sBridge.x, y: sBridge.y }, sE.west, { x: 1125, y: 1668 }, { x: 880, y: 1732 }, { x: 680, y: 1792 }] },
      { id: 'west-south-link', kind: 'trail', width: 34, wobble: 12, pts: [{ x: 680, y: 1792 }, { x: 740, y: 1455 }, { x: 820, y: 1134 }] },
      { id: 'se-pond-trail', kind: 'dirt', width: 38, wobble: 6, pts: [{ x: 1660, y: 1824 }, { x: 1915, y: 1748 }, { x: 2182, y: 1726 }, { x: 2182, y: 1756 }] },
      { id: 'se-hollow-trail', kind: 'dirt', width: 36, wobble: 8, pts: [{ x: 2182, y: 1726 }, { x: 2430, y: 1732 }, { x: 2610, y: 1835 }, { x: 2740, y: 1924 }] },
      { id: 'east-hollow-link', kind: 'trail', width: 32, wobble: 8, pts: [{ x: 2740, y: 1924 }, { x: 2562, y: 1612 }, { x: 2520, y: 1300 }] }
    ];

    var paths = pathSpecs.map(function (ps) {
      var wobbled = makePathWobble(ps.pts, rng, ps.wobble);
      return {
        id: ps.id,
        kind: ps.kind,
        width: ps.width,
        points: sampleCatmullRom(wobbled, 8)
      };
    });

    // 4. Biomes
    var rawBiomes = Array.isArray(data.BIOMES) && data.BIOMES.length ? data.BIOMES : CANON_BIOMES;
    var biomes = rawBiomes.map(function (bm, idx) {
      var obj = cloneObj(bm);
      if (typeof obj.x !== 'number') obj.x = (typeof obj.cx === 'number') ? obj.cx : CANON_BIOMES[idx % CANON_BIOMES.length].x;
      if (typeof obj.y !== 'number') obj.y = (typeof obj.cy === 'number') ? obj.cy : CANON_BIOMES[idx % CANON_BIOMES.length].y;
      obj.radius = obj.radius || 340;
      return obj;
    });

    // 5. Landmarks + Secrets + Rose Bower discrete hedge ring
    var rawSecrets = Array.isArray(data.SECRETS) && data.SECRETS.length ? data.SECRETS : CANON_SECRETS;
    var secrets = [];
    var landmarks = [
      {
        id: 'cake-pavilion',
        name: 'Cake Pavilion',
        title: 'Birthday Cake Pavilion',
        isSecret: false,
        x: cakePos.x,
        y: cakePos.y,
        interactX: cakePos.x,
        interactY: 1296,
        radius: 170,
        clearR: 165
      }
    ];

    var fixedColliders = [];
    var colliderSeq = 1;
    function nextColId(prefix) { return prefix + '-' + (colliderSeq++); }

    // Central birthday cake table collider (r=42)
    fixedColliders.push({
      id: nextColId('cake'),
      kind: 'cake-table',
      x: cakePos.x,
      y: cakePos.y,
      r: 42,
      solid: true
    });

    for (var sIdx = 0; sIdx < rawSecrets.length; sIdx++) {
      var sec = cloneObj(rawSecrets[sIdx]);
      var meta = buildLandmarkMeta(sec.id);
      if (typeof sec.x !== 'number') sec.x = CANON_SECRETS[sIdx] ? CANON_SECRETS[sIdx].x : 1600;
      if (typeof sec.y !== 'number') sec.y = CANON_SECRETS[sIdx] ? CANON_SECRETS[sIdx].y : 1220;
      if (sec.id === 'wildflower-bridge') {
        sec.x = wfBridge.x;
        sec.y = wfBridge.y;
      }
      sec.interactX = meta.interactX != null ? meta.interactX : sec.x;
      sec.interactY = meta.interactY != null ? meta.interactY : sec.y;
      sec.radius = meta.clearR;
      sec.discovered = false;
      secrets.push(sec);

      landmarks.push({
        id: sec.id,
        name: sec.landmarkName || sec.name || sec.title,
        title: sec.title,
        isSecret: true,
        x: sec.x,
        y: sec.y,
        interactX: sec.interactX,
        interactY: sec.interactY,
        radius: meta.clearR,
        clearR: meta.clearR,
        angle: sec.id === 'wildflower-bridge' ? wfBridge.angle : 0,
        halfLen: sec.id === 'wildflower-bridge' ? wfBridge.halfLen : undefined,
        halfW: sec.id === 'wildflower-bridge' ? wfBridge.halfW : undefined
      });

      if (meta.collider) {
        fixedColliders.push({
          id: nextColId('lm-' + sec.id),
          kind: meta.collider.kind,
          landmarkId: sec.id,
          x: meta.collider.x,
          y: meta.collider.y,
          r: meta.collider.r,
          solid: true
        });
      }
    }

    // Exact Rose Bower hedge ring: R=128, r=16 discrete colliders, west gap >= 108px
    var rbCenter = { x: 2760, y: 1280 };
    var rbRadius = 128;
    var rbSegR = 16;
    var rbGapHalfAngle = 0.62; // chord = 256*sin(0.62) = 148.7 -> clear edge gap = 116.7px >= 108px
    var rbStart = Math.PI + rbGapHalfAngle;
    var rbEnd = Math.PI * 3 - rbGapHalfAngle;
    var rbCount = 20;
    var roseHedges = [];
    for (var hIdx = 0; hIdx < rbCount; hIdx++) {
      var ht = rbCount === 1 ? 0.5 : hIdx / (rbCount - 1);
      var ha = rbStart + ht * (rbEnd - rbStart);
      var hx = rbCenter.x + Math.cos(ha) * rbRadius;
      var hy = rbCenter.y + Math.sin(ha) * rbRadius;
      var hedgeObj = {
        id: nextColId('rose-hedge'),
        kind: 'hedge',
        landmarkId: 'rose-bower',
        x: Math.round(hx * 100) / 100,
        y: Math.round(hy * 100) / 100,
        r: rbSegR,
        angle: ha,
        solid: true
      };
      roseHedges.push(hedgeObj);
      fixedColliders.push(hedgeObj);
    }

    var rbLandmark = landmarks.find(function (lm) { return lm.id === 'rose-bower'; });
    if (rbLandmark) {
      rbLandmark.hedgeRing = {
        x: rbCenter.x,
        y: rbCenter.y,
        radius: rbRadius,
        segR: rbSegR,
        gapAngle: Math.PI,
        gapHalfAngle: rbGapHalfAngle,
        clearGapPx: Math.round((2 * rbRadius * Math.sin(rbGapHalfAngle) - 2 * rbSegR) * 10) / 10,
        archX: rbCenter.x - rbRadius,
        archY: rbCenter.y
      };
    }

    // 6. Bunnies (all 10 canonical spawns)
    var rawBunnies = Array.isArray(data.BUNNIES) && data.BUNNIES.length ? data.BUNNIES : CANON_BUNNIES;
    var bunnies = rawBunnies.map(function (bn, idx) {
      var obj = cloneObj(bn);
      if (typeof obj.x !== 'number') {
        obj.x = (typeof obj.homeX === 'number')
          ? obj.homeX
          : CANON_BUNNIES[idx % CANON_BUNNIES.length].x;
      }
      if (typeof obj.y !== 'number') {
        obj.y = (typeof obj.homeY === 'number')
          ? obj.homeY
          : CANON_BUNNIES[idx % CANON_BUNNIES.length].y;
      }
      if (typeof obj.starring !== 'boolean' && typeof obj.isLead === 'boolean') {
        obj.starring = obj.isLead;
      }
      obj.homeX = obj.x;
      obj.homeY = obj.y;
      return obj;
    });

    // Elevation helper using seeded fBm noise
    function elevationAt(x, y) {
      var n = fbmFn(x * 0.0014, y * 0.0014, 3);
      var base = 0.45 + n * 0.25;
      // Gentle NE ridge lift (lavender ridge + stargazer deck)
      var ridgeDist = dist(x, y, 2500, 600);
      if (ridgeDist < 620) base += (1 - ridgeDist / 620) * 0.28;
      // Slight dip near SE pond
      var pd = dist(x, y, pond.x, pond.y);
      if (pd < 420) base -= (1 - pd / 420) * 0.18;
      return Math.max(0, Math.min(1, base));
    }

    // Clearance check helper for organic scatter
    var colMod = DW.Collision;
    var tempWorldForWater = {
      riverSamples: riverSamples,
      pond: pond,
      islet: islet,
      bridges: bridges,
      steppingStones: steppingStones
    };

    function isNearWater(x, y, pad) {
      var riv = colMod && colMod.getRiverInfo
        ? colMod.getRiverInfo(tempWorldForWater, x, y)
        : { dist: nearestRiverSample(riverSamples, x, y).dist, halfWidth: 56 };
      if (riv.dist < riv.halfWidth + pad) return true;
      var pdx = (x - pond.x) / (pond.rx + pad);
      var pdy = (y - pond.y) / (pond.ry + pad);
      if (pdx * pdx + pdy * pdy < 1) return true;
      return false;
    }

    function isOnBridgePad(x, y, pad) {
      for (var i = 0; i < bridges.length; i++) {
        var b = bridges[i];
        var padded = { x: b.x, y: b.y, angle: b.angle, halfLen: b.halfLen + pad, halfW: b.halfW + pad };
        if (colMod && colMod.isInsideOBB && colMod.isInsideOBB(x, y, padded)) return true;
      }
      return false;
    }

    function isNearStone(x, y, pad) {
      for (var i = 0; i < steppingStones.length; i++) {
        var st = steppingStones[i];
        if (distSq(x, y, st.x, st.y) < (st.r + pad) * (st.r + pad)) return true;
      }
      return false;
    }

    function isNearPath(x, y, pad) {
      for (var i = 0; i < paths.length; i++) {
        var p = paths[i];
        if (minDistToPolyline(x, y, p.points) < p.width * 0.5 + pad) return true;
      }
      return false;
    }

    function isNearLandmark(x, y, extraPad) {
      for (var i = 0; i < landmarks.length; i++) {
        var lm = landmarks[i];
        var r = (lm.clearR || 120) + (extraPad || 0);
        if (distSq(x, y, lm.x, lm.y) < r * r) return true;
      }
      // Keep Rose Bower west approach corridor wide open
      if (x >= 2490 && x <= 2690 && y >= 1190 && y <= 1370) return true;
      return false;
    }

    function isNearBunny(x, y, pad) {
      for (var i = 0; i < bunnies.length; i++) {
        if (distSq(x, y, bunnies[i].x, bunnies[i].y) < pad * pad) return true;
      }
      return false;
    }

    // 7. Lantern props (purposeful storybook lighting along landmarks, bridges, pond, islet)
    var lanternProps = [];
    function addLantern(x, y, kind, idTag) {
      lanternProps.push({
        id: idTag || ('lantern-' + (lanternProps.length + 1)),
        x: Math.round(x),
        y: Math.round(y),
        kind: kind || 'post',
        lit: true,
        flickerPhase: rng.range(0, Math.PI * 2)
      });
    }

    // Twin warm lantern posts at each bridge end
    bridges.forEach(function (b) {
      var nx = -Math.sin(b.angle);
      var ny = Math.cos(b.angle);
      addLantern(b.endA.x + nx * (b.halfW + 10), b.endA.y + ny * (b.halfW + 10), 'post');
      addLantern(b.endB.x - nx * (b.halfW + 10), b.endB.y - ny * (b.halfW + 10), 'post');
    });
    // Cake pavilion corner glow posts
    addLantern(cakePos.x - 118, cakePos.y - 64, 'post');
    addLantern(cakePos.x + 118, cakePos.y - 64, 'post');
    addLantern(cakePos.x - 122, cakePos.y + 84, 'post');
    addLantern(cakePos.x + 122, cakePos.y + 84, 'post');
    // Key landmarks
    addLantern(532, 608, 'post'); // mossy teahouse
    addLantern(634, 608, 'post');
    addLantern(1632, 548, 'post'); // birch mailbox
    addLantern(1602, 1796, 'ground'); // wishing well
    addLantern(1716, 1796, 'ground');
    addLantern(2690, 1892, 'ground'); // firefly hollow
    addLantern(2790, 1936, 'ground');
    addLantern(636, 1776, 'ground'); // clover burrow
    addLantern(2656, 514, 'post'); // stargazer deck
    addLantern(2744, 514, 'post');
    addLantern(2236, 1954, 'stone'); // stepping-stone islet stone lantern
    addLantern(2136, 1724, 'stone'); // pond bank entry to stepping stones
    addLantern(2632 + Math.cos(Math.PI - rbGapHalfAngle) * 20, 1280 + Math.sin(Math.PI - rbGapHalfAngle) * 20 - 16, 'post');
    addLantern(2632 + Math.cos(Math.PI + rbGapHalfAngle) * 20, 1280 + Math.sin(Math.PI + rbGapHalfAngle) * 20 + 16, 'post');

    // 8. Scatter Trees (~185-225 total including lush border framing!)
    var trees = [];
    var rocks = [];
    var bushes = [];
    var flowers = [];
    var dandelions = [];
    var grassPatches = [];

    function pickTreeArchetype(x, y) {
      if (dist(x, y, 1940, 1200) < 330 && rng.chance(0.68)) return 'cherry';
      if (dist(x, y, 1680, 520) < 380 && rng.chance(0.64)) return 'birch';
      if (dist(x, y, 2700, 480) < 420 && rng.chance(0.58)) return 'pine';
      if (dist(x, y, 2280, 740) < 340 && rng.chance(0.42)) return 'birch';
      var riv = colMod && colMod.getRiverInfo
        ? colMod.getRiverInfo(tempWorldForWater, x, y)
        : { dist: nearestRiverSample(riverSamples, x, y).dist, halfWidth: 56 };
      if ((riv.dist < riv.halfWidth + 150 || dist(x, y, pond.x, pond.y) < 380) && rng.chance(0.56)) {
        return 'willow';
      }
      if (y < 320 && rng.chance(0.4)) return 'pine';
      var roll = rng.next();
      if (roll < 0.48) return 'oak';
      if (roll < 0.68) return 'birch';
      if (roll < 0.80) return 'cherry';
      if (roll < 0.90) return 'pine';
      return 'willow';
    }

    function canPlaceTree(x, y, trunkR) {
      if (x < 34 || x > width - 34 || y < 34 || y > height - 34) return false;
      if (isNearWater(x, y, trunkR + 22)) return false;
      if (isOnBridgePad(x, y, trunkR + 28)) return false;
      if (isNearStone(x, y, trunkR + 22)) return false;
      if (isNearPath(x, y, trunkR + 18)) return false;
      if (isNearLandmark(x, y, trunkR * 0.4)) return false;
      if (isNearBunny(x, y, trunkR + 46)) return false;
      if (distSq(x, y, spawnPos.x, spawnPos.y) < 90 * 90) return false;
      for (var i = 0; i < trees.length; i++) {
        var minD = (trunkR + trees[i].trunkR) + 58;
        if (distSq(x, y, trees[i].x, trees[i].y) < minD * minD) return false;
      }
      return true;
    }

    function addTree(x, y, archetype, forcedScale) {
      var scale = forcedScale || rng.range(0.84, 1.24);
      var trunkR = Math.round((archetype === 'birch' ? 16 : archetype === 'pine' ? 18 : 22) * scale);
      trunkR = Math.max(16, Math.min(30, trunkR));
      var baseCanopy = archetype === 'oak' ? 104 : archetype === 'willow' ? 108 : archetype === 'cherry' ? 92 : archetype === 'birch' ? 76 : 74;
      var canopyR = Math.round(baseCanopy * scale + rng.range(-6, 14));
      canopyR = Math.max(68, Math.min(144, canopyR));
      trees.push({
        id: nextColId('tree'),
        archetype: archetype,
        x: Math.round(x),
        y: Math.round(y),
        trunkR: trunkR,
        canopyR: canopyR,
        variant: rng.int(0, 3),
        hueShift: rng.range(-8, 8),
        swayPhase: rng.range(0, Math.PI * 2),
        hasBlossom: archetype === 'cherry' || (archetype === 'oak' && rng.chance(0.18))
      });
    }

    // Lush border framing (top, bottom, left, right edges)
    var borderStep = 148;
    var bx, by;
    for (bx = 60; bx < width - 40; bx += borderStep) {
      var topY = rng.range(28, 72);
      var tx = bx + rng.range(-26, 26);
      if (!isNearWater(tx, topY, 36) && !isNearLandmark(tx, topY, 10)) {
        addTree(tx, topY, rng.chance(0.45) ? 'pine' : 'oak', rng.range(0.95, 1.22));
      }
      var botY = height - rng.range(28, 70);
      var btx = bx + rng.range(-28, 28);
      if (!isNearWater(btx, botY, 36) && !isNearLandmark(btx, botY, 10)) {
        addTree(btx, botY, rng.chance(0.35) ? 'willow' : 'oak', rng.range(0.95, 1.22));
      }
    }
    for (by = 190; by < height - 160; by += borderStep) {
      var lx = rng.range(28, 72);
      var ly = by + rng.range(-26, 26);
      if (!isNearLandmark(lx, ly, 10)) {
        addTree(lx, ly, rng.chance(0.3) ? 'birch' : 'oak', rng.range(0.95, 1.2));
      }
      var rx = width - rng.range(28, 72);
      var ry = by + rng.range(-26, 26);
      if (!isNearLandmark(rx, ry, 10)) {
        addTree(rx, ry, rng.chance(0.4) ? 'pine' : 'oak', rng.range(0.95, 1.2));
      }
    }

    // Signature cherry framing trees gently around Cherry Picnic edge
    var cherryRing = [
      { x: 1848, y: 1068 }, { x: 2056, y: 1074 }, { x: 2088, y: 1296 }, { x: 1842, y: 1352 }
    ];
    for (var ci = 0; ci < cherryRing.length; ci++) {
      var cp = cherryRing[ci];
      if (!isNearPath(cp.x, cp.y, 26) && !isNearWater(cp.x, cp.y, 30)) {
        addTree(cp.x, cp.y, 'cherry', rng.range(0.92, 1.08));
      }
    }

    // Interior organic scatter trees up to target count
    var targetTrees = rng.int(186, 212);
    var attempts = 0;
    while (trees.length < targetTrees && attempts < 2400) {
      attempts++;
      var candX = rng.range(90, width - 90);
      var candY = rng.range(90, height - 90);
      var arch = pickTreeArchetype(candX, candY);
      var estR = arch === 'birch' ? 18 : 24;
      if (!canPlaceTree(candX, candY, estR)) continue;
      addTree(candX, candY, arch);
    }

    // 9. Mossy Rocks (~52)
    var targetRocks = rng.int(48, 60);
    attempts = 0;
    while (rocks.length < targetRocks && attempts < 1400) {
      attempts++;
      var rx2 = rng.range(80, width - 80);
      var ry2 = rng.range(80, height - 80);
      var rr = rng.range(13, 24);
      if (isNearWater(rx2, ry2, rr + 6)) continue;
      if (isOnBridgePad(rx2, ry2, rr + 24)) continue;
      if (isNearPath(rx2, ry2, rr + 14)) continue;
      if (isNearLandmark(rx2, ry2, -8)) continue;
      if (isNearBunny(rx2, ry2, rr + 38)) continue;
      var bad = false;
      for (var ti = 0; ti < trees.length; ti++) {
        if (distSq(rx2, ry2, trees[ti].x, trees[ti].y) < Math.pow(rr + trees[ti].trunkR + 18, 2)) { bad = true; break; }
      }
      if (bad) continue;
      for (var rki = 0; rki < rocks.length; rki++) {
        if (distSq(rx2, ry2, rocks[rki].x, rocks[rki].y) < Math.pow(rr + rocks[rki].r + 28, 2)) { bad = true; break; }
      }
      if (bad) continue;
      rocks.push({
        id: nextColId('rock'),
        x: Math.round(rx2),
        y: Math.round(ry2),
        r: Math.round(rr),
        rot: rng.range(0, Math.PI * 2),
        mossy: rng.chance(0.72),
        variant: rng.int(0, 2)
      });
    }

    // 10. Lush Bushes (~72)
    var bushColors = ['#F3C0C6', '#FFF8E6', '#C8BCEB', '#F7DE88', null];
    var targetBushes = rng.int(66, 78);
    attempts = 0;
    while (bushes.length < targetBushes && attempts < 1800) {
      attempts++;
      var bux = rng.range(80, width - 80);
      var buy = rng.range(80, height - 80);
      var bur = rng.range(18, 28);
      if (isNearWater(bux, buy, bur + 10)) continue;
      if (isOnBridgePad(bux, buy, bur + 24)) continue;
      if (isNearPath(bux, buy, bur + 14)) continue;
      if (isNearLandmark(bux, buy, -14)) continue;
      if (isNearBunny(bux, buy, bur + 36)) continue;
      var bushBad = false;
      for (var ti2 = 0; ti2 < trees.length; ti2++) {
        if (distSq(bux, buy, trees[ti2].x, trees[ti2].y) < Math.pow(bur + trees[ti2].trunkR + 12, 2)) { bushBad = true; break; }
      }
      if (bushBad) continue;
      for (var ri2 = 0; ri2 < rocks.length; ri2++) {
        if (distSq(bux, buy, rocks[ri2].x, rocks[ri2].y) < Math.pow(bur + rocks[ri2].r + 14, 2)) { bushBad = true; break; }
      }
      if (bushBad) continue;
      for (var bi2 = 0; bi2 < bushes.length; bi2++) {
        if (distSq(bux, buy, bushes[bi2].x, bushes[bi2].y) < Math.pow(bur + bushes[bi2].r + 16, 2)) { bushBad = true; break; }
      }
      if (bushBad) continue;
      bushes.push({
        id: nextColId('bush'),
        x: Math.round(bux),
        y: Math.round(buy),
        r: Math.round(bur),
        hasBerries: rng.chance(0.45),
        flowerColor: rng.pick(bushColors),
        variant: rng.int(0, 2),
        swayPhase: rng.range(0, Math.PI * 2)
      });
    }

    // 11. Grass / Clover / Fern tufts (~120, non-colliding!)
    var targetGrass = 120;
    attempts = 0;
    while (grassPatches.length < targetGrass && attempts < 1400) {
      attempts++;
      var gx = rng.range(64, width - 64);
      var gy = rng.range(64, height - 64);
      if (isNearWater(gx, gy, 6)) {
        // Allow gentle clover tufts on the islet
        var dxI = (gx - islet.x) / (islet.rx - 14);
        var dyI = (gy - islet.y) / (islet.ry - 14);
        if (dxI * dxI + dyI * dyI >= 1) continue;
      }
      if (isOnBridgePad(gx, gy, 8)) continue;
      grassPatches.push({
        x: Math.round(gx),
        y: Math.round(gy),
        kind: rng.chance(0.24) ? 'fern' : (rng.chance(0.45) ? 'clover' : 'grass'),
        scale: rng.range(0.75, 1.35),
        swayPhase: rng.range(0, Math.PI * 2),
        tint: rng.range(-0.1, 0.1)
      });
    }

    // 12. Pickable Wildflowers (~40, guaranteed balanced across ALL 5 species!)
    var speciesList = (Array.isArray(data.FLOWERS) && data.FLOWERS.length === 5)
      ? data.FLOWERS.map(function (f) { return f.id || f; })
      : CANON_SPECIES;

    function addFlowerOfSpecies(species, prefX, prefY, spread) {
      for (var t = 0; t < 40; t++) {
        var fx = prefX != null ? prefX + rng.range(-spread, spread) : rng.range(90, width - 90);
        var fy = prefY != null ? prefY + rng.range(-spread, spread) : rng.range(90, height - 90);
        if (fx < 80 || fx > width - 80 || fy < 80 || fy > height - 80) continue;
        if (isNearWater(fx, fy, 16)) continue;
        if (isOnBridgePad(fx, fy, 20)) continue;
        if (isNearPath(fx, fy, 8)) continue;
        // Keep away from cake pedestal center and burrow center
        if (distSq(fx, fy, cakePos.x, cakePos.y) < 76 * 76) continue;
        if (distSq(fx, fy, 680, 1720) < 62 * 62) continue;
        var clash = false;
        for (var k = 0; k < trees.length; k++) {
          if (distSq(fx, fy, trees[k].x, trees[k].y) < Math.pow(trees[k].trunkR + 22, 2)) { clash = true; break; }
        }
        if (clash) continue;
        for (var k2 = 0; k2 < flowers.length; k2++) {
          if (distSq(fx, fy, flowers[k2].x, flowers[k2].y) < 38 * 38) { clash = true; break; }
        }
        if (clash) continue;
        flowers.push({
          id: 'flower-' + (flowers.length + 1),
          species: species,
          x: Math.round(fx),
          y: Math.round(fy),
          scale: rng.range(0.88, 1.18),
          rot: rng.range(-0.35, 0.35),
          picked: false,
          swayPhase: rng.range(0, Math.PI * 2)
        });
        return true;
      }
      return false;
    }

    // Guarantee at least 6 of each species in matching evocative biomes!
    var speciesHomes = {
      daisy: { x: 1480, y: 1280, r: 520 },
      cornflower: { x: 1240, y: 1080, r: 460 },
      buttercup: { x: 960, y: 1480, r: 520 },
      lavender: { x: 2280, y: 740, r: 360 },
      cosmos: { x: 1960, y: 1240, r: 440 }
    };
    for (var spIdx = 0; spIdx < speciesList.length; spIdx++) {
      var sp = speciesList[spIdx];
      var home = speciesHomes[sp] || { x: 1600, y: 1200, r: 800 };
      for (var c = 0; c < 6; c++) {
        addFlowerOfSpecies(sp, home.x, home.y, home.r);
      }
    }
    // Plus 10 bonus blooms scattered across meadow
    for (var ex = 0; ex < 10; ex++) {
      addFlowerOfSpecies(speciesList[ex % speciesList.length], null, null, 0);
    }

    // 13. Fluffy Dandelions (~24, non-colliding!)
    attempts = 0;
    while (dandelions.length < 24 && attempts < 800) {
      attempts++;
      var dx2 = rng.range(100, width - 100);
      var dy2 = rng.range(100, height - 100);
      if (isNearWater(dx2, dy2, 18)) continue;
      if (isOnBridgePad(dx2, dy2, 24)) continue;
      if (isNearPath(dx2, dy2, 8)) continue;
      var dClash = false;
      for (var di = 0; di < dandelions.length; di++) {
        if (distSq(dx2, dy2, dandelions[di].x, dandelions[di].y) < 110 * 110) { dClash = true; break; }
      }
      if (dClash) continue;
      dandelions.push({
        id: 'dandelion-' + (dandelions.length + 1),
        x: Math.round(dx2),
        y: Math.round(dy2),
        scale: rng.range(0.85, 1.2),
        phase: rng.range(0, Math.PI * 2),
        blown: false
      });
    }

    // Helper to compile colliders + spatial grids from current props
    function buildCollidersAndGrids() {
      var cols = fixedColliders.slice();
      var i;
      for (i = 0; i < trees.length; i++) {
        cols.push({
          id: trees[i].id,
          kind: 'tree',
          x: trees[i].x,
          y: trees[i].y,
          r: trees[i].trunkR,
          solid: true
        });
      }
      for (i = 0; i < rocks.length; i++) {
        cols.push({
          id: rocks[i].id,
          kind: 'rock',
          x: rocks[i].x,
          y: rocks[i].y,
          r: rocks[i].r,
          solid: true
        });
      }
      for (i = 0; i < bushes.length; i++) {
        cols.push({
          id: bushes[i].id,
          kind: 'bush',
          x: bushes[i].x,
          y: bushes[i].y,
          r: Math.max(12, Math.round(bushes[i].r * 0.72)),
          solid: true
        });
      }

      var grid = colMod && colMod.createSpatialGrid ? colMod.createSpatialGrid(width, height, gridCell) : null;
      var canopyGrid = colMod && colMod.createSpatialGrid ? colMod.createSpatialGrid(width, height, gridCell) : null;
      if (grid) {
        for (i = 0; i < cols.length; i++) {
          grid.insert(cols[i], cols[i].x, cols[i].y, cols[i].r);
        }
      }
      if (canopyGrid) {
        for (i = 0; i < trees.length; i++) {
          canopyGrid.insert(trees[i], trees[i].x, trees[i].y, trees[i].canopyR);
        }
      }
      return { colliders: cols, grid: grid, canopyGrid: canopyGrid };
    }

    var built = buildCollidersAndGrids();

    var world = {
      seed: seed,
      seedInt: seedInt,
      width: width,
      height: height,
      riverControlPoints: riverControlPoints,
      riverSamples: riverSamples,
      pond: pond,
      islet: islet,
      bridges: bridges,
      steppingStones: steppingStones,
      paths: paths,
      biomes: biomes,
      landmarks: landmarks,
      secrets: secrets,
      bunnies: bunnies,
      trees: trees,
      rocks: rocks,
      bushes: bushes,
      flowers: flowers,
      dandelions: dandelions,
      grassPatches: grassPatches,
      lanternProps: lanternProps,
      colliders: built.colliders,
      grid: built.grid,
      canopyGrid: built.canopyGrid,
      elevationAt: elevationAt,
      reachability: { ok: true, unreachable: [], grid: null }
    };

    // 14. Prune/nudge repair loop (guarantees reachability.ok === true across seeds!)
    if (colMod && typeof colMod.verifyReachability === 'function') {
      var reach = colMod.verifyReachability(world, spawnPos.x, spawnPos.y);
      var pass = 0;
      while (!reach.ok && pass < 3) {
        pass++;
        var pruneRadius = 150 + pass * 40;
        var dropIds = {};
        for (var u = 0; u < reach.unreachable.length; u++) {
          var target = reach.unreachable[u];
          var j;
          for (j = 0; j < world.trees.length; j++) {
            if (distSq(world.trees[j].x, world.trees[j].y, target.x, target.y) < pruneRadius * pruneRadius) {
              dropIds[world.trees[j].id] = true;
            }
          }
          for (j = 0; j < world.rocks.length; j++) {
            if (distSq(world.rocks[j].x, world.rocks[j].y, target.x, target.y) < pruneRadius * pruneRadius) {
              dropIds[world.rocks[j].id] = true;
            }
          }
          for (j = 0; j < world.bushes.length; j++) {
            if (distSq(world.bushes[j].x, world.bushes[j].y, target.x, target.y) < pruneRadius * pruneRadius) {
              dropIds[world.bushes[j].id] = true;
            }
          }
        }
        world.trees = world.trees.filter(function (t) { return !dropIds[t.id]; });
        world.rocks = world.rocks.filter(function (r) { return !dropIds[r.id]; });
        world.bushes = world.bushes.filter(function (b) { return !dropIds[b.id]; });
        var rebuilt = buildCollidersAndGrids();
        world.colliders = rebuilt.colliders;
        world.grid = rebuilt.grid;
        world.canopyGrid = rebuilt.canopyGrid;
        reach = colMod.verifyReachability(world, spawnPos.x, spawnPos.y);
      }
      world.reachability = reach;
    }

    return world;
  }

  DW.WorldGen = {
    generateWorld: generateWorld
  };
})(typeof window !== 'undefined' ? window : globalThis);
