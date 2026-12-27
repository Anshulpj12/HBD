/* ==========================================================================
   Dipti's Birthday Sanctuary — Generative Greenery World Renderer
   Module: window.DiptiWorld.WorldRender (js/world-render.js)
   - Zero runtime shadowBlur, zero per-frame createRadialGradient
   - 4x4 lazy offscreen terrain chunks (800x600, dpr=1)
   - 5-layer 900ms mood crossfade (morning / golden / peach / starlight / auto)
   - 5 lush painterly tree archetypes + smooth canopy fade
   - 12+ bespoke animated landmarks, 10 articulated bunnies, explorer + scarf
   - Shared 0.54x cake matching DW.ParachuteScene proportions
   - 7-band pastel rainbow arch, drifting balloon cameo, watercolor minimap
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld || (root.DiptiWorld = {});

  var CHUNK_W = 800;
  var CHUNK_H = 600;
  var CHUNK_COLS = 4;
  var CHUNK_ROWS = 4;
  var MOOD_TRANSITION_SEC = 0.9;
  var CAKE_SCALE = 0.54;
  var TWO_PI = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;
  var BALLOON_GORES = ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF'];

  var RAINBOW_BANDS = [
    'rgba(244, 165, 153, 0.34)', // soft coral
    'rgba(251, 206, 154, 0.34)', // apricot
    'rgba(252, 233, 182, 0.34)', // buttercream
    'rgba(169, 213, 186, 0.34)', // sage mint
    'rgba(185, 220, 232, 0.34)', // sky blue
    'rgba(200, 189, 230, 0.32)', // lavender
    'rgba(242, 193, 207, 0.32)'  // blush rose
  ];

  // Numeric mood vectors for seamless 900ms easeInOutQuart interpolation
  var MOOD_VECTORS = {
    morning: {
      gradeR: 255, gradeG: 248, gradeB: 224, gradeA: 0.055, mulA: 0.0,
      waterShallowR: 138, waterShallowG: 205, waterShallowB: 199,
      waterDeepR: 62, waterDeepG: 132, waterDeepB: 141,
      foamA: 0.56, glintA: 0.42, glowScale: 0.52,
      sunbeamA: 0.11, starA: 0.0, fireflyBoost: 0.32,
      shadowA: 0.25, shadowSkew: 0.32, vignetteA: 0.10,
      rainbowA: 0.92, skyR: 225, skyG: 243, skyB: 236,
      horizonWarm: 0.12
    },
    golden: {
      gradeR: 255, gradeG: 204, gradeB: 122, gradeA: 0.145, mulA: 0.03,
      waterShallowR: 158, waterShallowG: 196, waterShallowB: 178,
      waterDeepR: 72, waterDeepG: 118, waterDeepB: 128,
      foamA: 0.54, glintA: 0.62, glowScale: 0.85,
      sunbeamA: 0.17, starA: 0.04, fireflyBoost: 0.68,
      shadowA: 0.30, shadowSkew: 0.72, vignetteA: 0.15,
      rainbowA: 0.96, skyR: 252, skyG: 225, skyB: 178,
      horizonWarm: 0.48
    },
    peach: {
      gradeR: 244, gradeG: 158, gradeB: 156, gradeA: 0.165, mulA: 0.09,
      waterShallowR: 164, waterShallowG: 174, waterShallowB: 190,
      waterDeepR: 76, waterDeepG: 94, waterDeepB: 126,
      foamA: 0.48, glintA: 0.55, glowScale: 1.08,
      sunbeamA: 0.08, starA: 0.34, fireflyBoost: 1.0,
      shadowA: 0.28, shadowSkew: 0.92, vignetteA: 0.20,
      rainbowA: 0.90, skyR: 242, skyG: 190, skyB: 186,
      horizonWarm: 0.68
    },
    starlight: {
      gradeR: 48, gradeG: 66, gradeB: 122, gradeA: 0.08, mulA: 0.27,
      waterShallowR: 92, waterShallowG: 132, waterShallowB: 164,
      waterDeepR: 38, waterDeepG: 62, waterDeepB: 102,
      foamA: 0.34, glintA: 0.82, glowScale: 1.38,
      sunbeamA: 0.0, starA: 0.95, fireflyBoost: 1.45,
      shadowA: 0.20, shadowSkew: -0.25, vignetteA: 0.24,
      rainbowA: 0.78, skyR: 62, skyG: 82, skyB: 132,
      horizonWarm: 0.0
    }
  };

  var FLOWER_STYLES = {
    daisy: { petal: '#FFFDF6', center: '#F2BE4E', count: 8, r: 6.5 },
    cornflower: { petal: '#7196E8', center: '#3A539B', count: 7, r: 6.5 },
    buttercup: { petal: '#F8D64E', center: '#DC9A28', count: 5, r: 5.8 },
    lavender: { petal: '#9C82DC', center: '#C9B8F2', count: 6, r: 7.5 },
    cosmos: { petal: '#F08DB1', center: '#F4CE5A', count: 8, r: 7.2 }
  };

  var BUNNY_DEFAULTS = {
    pip: { coat: '#FBF7EE', accent: '#F2AEA4', earTip: '#EFE5D6', accessory: 'bowtie' },
    mochi: { coat: '#FAF2E6', accent: '#EFC2B8', earTip: '#E8D5C2', accessory: 'daisy' },
    bramble: { coat: '#C69E7B', accent: '#E3B2A8', earTip: '#8E6A4C', accessory: 'glasses' },
    clover: { coat: '#DFD2C0', accent: '#E4AEB0', earTip: '#BDA993', accessory: 'scarf' },
    pippin: { coat: '#D9A77C', accent: '#E8B3A7', earTip: '#A5744B', accessory: 'acorn' },
    sakura: { coat: '#F8ECEC', accent: '#F2A9BC', earTip: '#ECC6CF', accessory: 'petals' },
    thistle: { coat: '#CFCAD6', accent: '#DCB8CE', earTip: '#9A92A8', accessory: 'lavender' },
    truffle: { coat: '#9E7D67', accent: '#D8A39B', earTip: '#6E5341', accessory: 'leaf' },
    biscuit: { coat: '#E9C89C', accent: '#EBB4A5', earTip: '#A97C50', accessory: 'dutch' },
    luna: { coat: '#E9EDF4', accent: '#D6B8CA', earTip: '#9BA8BF', accessory: 'silver' }
  };

  var DEFAULT_LANDMARKS = [
    { id: 'cake-pavilion', x: 1600, y: 1220, radius: 95 },
    { id: 'oak-swing', x: 820, y: 1080, radius: 80 },
    { id: 'wildflower-bridge', x: 1320, y: 1140, radius: 112 },
    { id: 'mossy-teahouse', x: 580, y: 560, radius: 88 },
    { id: 'birch-mailbox', x: 1680, y: 520, radius: 60 },
    { id: 'wishing-well', x: 1660, y: 1760, radius: 74 },
    { id: 'firefly-hollow', x: 2740, y: 1920, radius: 78 },
    { id: 'clover-burrow', x: 680, y: 1740, radius: 88 },
    { id: 'lavender-ridge', x: 2280, y: 740, radius: 105 },
    { id: 'stargazer-deck', x: 2700, y: 480, radius: 88 },
    { id: 'cherry-picnic', x: 1940, y: 1200, radius: 92 },
    { id: 'stepping-stone-islet', x: 2210, y: 1975, radius: 92 },
    { id: 'rose-bower', x: 2760, y: 1280, radius: 95 }
  ];

  // --- Utilities ---
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function damp(a, b, lambda, dt) {
    return lerp(a, b, 1 - Math.exp(-lambda * dt));
  }
  function easeInOutQuart(t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) * 0.5;
  }
  function hash2D(x, y, seed) {
    var h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263 + ((seed || 17) | 0) * 2147483647, 1274126177);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }
  function cloneObj(o) {
    var out = {};
    for (var k in o) {
      if (Object.prototype.hasOwnProperty.call(o, k)) out[k] = o[k];
    }
    return out;
  }
  function rgbStr(r, g, b, a) {
    if (a === undefined) return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(3) + ')';
  }
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function makeRadialSprite(size, stops) {
    var c = makeCanvas(size, size);
    var g = c.getContext('2d');
    var half = size * 0.5;
    var grad = g.createRadialGradient(half, half, 0, half, half, half);
    for (var i = 0; i < stops.length; i++) {
      grad.addColorStop(stops[i][0], stops[i][1]);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  function hasDiscovered(state, id) {
    if (!state || !id) return false;
    var d = state.discoveredSecrets;
    if (d) {
      if (typeof d.has === 'function' && d.has(id)) return true;
      if (Array.isArray(d) && d.indexOf(id) !== -1) return true;
      if (typeof d === 'object' && d[id]) return true;
    }
    var arr = state.discovered;
    if (Array.isArray(arr) && arr.indexOf(id) !== -1) return true;
    if (arr && typeof arr.has === 'function' && arr.has(id)) return true;
    return false;
  }
  function getDiscoveredCount(state) {
    if (!state) return 0;
    if (typeof state.discoveredCount === 'number') return state.discoveredCount;
    var d = state.discoveredSecrets;
    if (d) {
      if (typeof d.size === 'number') return d.size;
      if (Array.isArray(d)) return d.length;
    }
    if (Array.isArray(state.discovered)) return state.discovered.length;
    return 0;
  }
  function isPicked(state, id) {
    if (!state || !id) return false;
    var p = state.pickedFlowerIds;
    if (!p) return false;
    if (typeof p.has === 'function') return p.has(id);
    if (Array.isArray(p)) return p.indexOf(id) !== -1;
    return !!p[id];
  }
  function isBlown(state, id) {
    if (!state || !id) return false;
    var b = state.blownDandelionIds;
    if (!b) return false;
    if (typeof b.has === 'function') return b.has(id);
    if (Array.isArray(b)) return b.indexOf(id) !== -1;
    return !!b[id];
  }

  // --- Module State ---
  var canvas = null;
  var ctx = null;
  var world = null;
  var viewW = 1280;
  var viewH = 720;
  var viewDpr = 1;
  var cam = { x: 1600, y: 1300, zoom: 1.0 };

  var sprites = null; // { glowWarm, glowMint, glowPearl, shadowOval, glintStar }
  var chunks = [];
  var treeFadeMap = new Map();
  var teahouseFade = 1.0;
  var timeSec = 0;

  var moodMode = 'auto';
  var targetMoodKey = 'morning';
  var moodFrom = cloneObj(MOOD_VECTORS.morning);
  var moodTo = cloneObj(MOOD_VECTORS.morning);
  var moodCur = cloneObj(MOOD_VECTORS.morning);
  var moodLerpT = 1.0;

  var cachedLandmarks = [];
  var landmarkById = {};
  var cachedLilyPads = [];
  var cachedSkyStars = [];
  var cachedReeds = [];
  var renderList = []; // reused every frame for y-sort
  var lightList = [];  // reused every frame for additive glow sprites

  function ensureSprites() {
    if (sprites) return sprites;
    sprites = {
      glowWarm: makeRadialSprite(128, [
        [0.0, 'rgba(255, 240, 196, 0.95)'],
        [0.24, 'rgba(255, 208, 128, 0.56)'],
        [0.58, 'rgba(244, 162, 92, 0.16)'],
        [1.0, 'rgba(244, 162, 92, 0.0)']
      ]),
      glowMint: makeRadialSprite(128, [
        [0.0, 'rgba(232, 255, 224, 0.92)'],
        [0.28, 'rgba(154, 232, 186, 0.48)'],
        [0.62, 'rgba(116, 202, 168, 0.14)'],
        [1.0, 'rgba(116, 202, 168, 0.0)']
      ]),
      glowPearl: makeRadialSprite(128, [
        [0.0, 'rgba(255, 252, 246, 0.95)'],
        [0.26, 'rgba(214, 226, 255, 0.50)'],
        [0.62, 'rgba(176, 198, 242, 0.14)'],
        [1.0, 'rgba(176, 198, 242, 0.0)']
      ])
    };

    // Soft contact shadow oval
    var sc = makeCanvas(64, 32);
    var sg = sc.getContext('2d');
    sg.save();
    sg.translate(32, 16);
    sg.scale(1, 0.48);
    var sgrad = sg.createRadialGradient(0, 0, 2, 0, 0, 30);
    sgrad.addColorStop(0, 'rgba(20, 42, 28, 0.85)');
    sgrad.addColorStop(0.55, 'rgba(22, 46, 30, 0.45)');
    sgrad.addColorStop(1, 'rgba(22, 46, 30, 0.0)');
    sg.fillStyle = sgrad;
    sg.beginPath();
    sg.arc(0, 0, 30, 0, TWO_PI);
    sg.fill();
    sg.restore();
    sprites.shadowOval = sc;

    // 4-point star glint sprite
    var gc = makeCanvas(64, 64);
    var gg = gc.getContext('2d');
    var ggrad = gg.createRadialGradient(32, 32, 0, 32, 32, 28);
    ggrad.addColorStop(0, 'rgba(255,253,240,0.95)');
    ggrad.addColorStop(0.35, 'rgba(255,244,198,0.35)');
    ggrad.addColorStop(1, 'rgba(255,244,198,0)');
    gg.fillStyle = ggrad;
    gg.beginPath();
    gg.arc(32, 32, 28, 0, TWO_PI);
    gg.fill();
    gg.fillStyle = 'rgba(255,255,248,0.95)';
    gg.beginPath();
    gg.moveTo(32, 4);
    gg.quadraticCurveTo(35, 29, 60, 32);
    gg.quadraticCurveTo(35, 35, 32, 60);
    gg.quadraticCurveTo(29, 35, 4, 32);
    gg.quadraticCurveTo(29, 29, 32, 4);
    gg.closePath();
    gg.fill();
    sprites.glintStar = gc;

    return sprites;
  }

  function resolveMoodKey(mode, discoveredCount) {
    if (mode === 'auto' || !mode) {
      var n = discoveredCount || 0;
      if (n >= 12) return 'starlight';
      if (n >= 9) return 'peach';
      if (n >= 5) return 'golden';
      return 'morning';
    }
    if (MOOD_VECTORS[mode]) return mode;
    return 'morning';
  }

  function getWorldBounds() {
    return {
      w: (world && world.width) || (DW.Constants && DW.Constants.WORLD_W) || 3200,
      h: (world && world.height) || (DW.Constants && DW.Constants.WORLD_H) || 2400
    };
  }

  function getElevation(wx, wy) {
    if (world && typeof world.elevationAt === 'function') {
      return clamp(world.elevationAt(wx, wy), 0, 1);
    }
    // Graceful deterministic meadow rolling fallback
    var n1 = Math.sin(wx * 0.0021) * Math.cos(wy * 0.0025);
    var n2 = Math.sin((wx + wy) * 0.0041) * 0.5;
    return clamp(0.5 + (n1 + n2) * 0.25, 0, 1);
  }

  function extractPaths(w) {
    var raw = (w && w.paths) || (DW.Data && DW.Data.PATHS) || [];
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var p = raw[i];
      if (Array.isArray(p)) out.push({ points: p, width: 46 });
      else if (p && Array.isArray(p.points)) out.push({ points: p.points, width: p.width || 46 });
    }
    return out;
  }

  function buildSmoothPath(g, pts, ox, oy) {
    if (!pts || pts.length < 2) return;
    g.beginPath();
    g.moveTo(pts[0].x - ox, pts[0].y - oy);
    if (pts.length === 2) {
      g.lineTo(pts[1].x - ox, pts[1].y - oy);
      return;
    }
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) * 0.5;
      var my = (pts[i].y + pts[i + 1].y) * 0.5;
      g.quadraticCurveTo(pts[i].x - ox, pts[i].y - oy, mx - ox, my - oy);
    }
    var last = pts[pts.length - 1];
    g.lineTo(last.x - ox, last.y - oy);
  }

  function sampleWorldMetadata(w) {
    cachedLandmarks = [];
    landmarkById = {};

    var src = (w && Array.isArray(w.landmarks) && w.landmarks.length) ? w.landmarks : [];
    for (var i = 0; i < src.length; i++) {
      var lm = src[i];
      cachedLandmarks.push(lm);
      landmarkById[lm.id] = lm;
    }
    // Ensure all 12 secrets + cake-pavilion exist visually
    var secSrc = (w && Array.isArray(w.secrets) && w.secrets.length) ? w.secrets : [];
    for (var s = 0; s < secSrc.length; s++) {
      var sec = secSrc[s];
      var sid = sec.id || sec.landmarkId;
      if (sid && !landmarkById[sid]) {
        var added = { id: sid, x: sec.x, y: sec.y, radius: sec.radius || 75 };
        cachedLandmarks.push(added);
        landmarkById[sid] = added;
      }
    }
    for (var d = 0; d < DEFAULT_LANDMARKS.length; d++) {
      var def = DEFAULT_LANDMARKS[d];
      if (!landmarkById[def.id]) {
        cachedLandmarks.push(def);
        landmarkById[def.id] = def;
      }
    }

    // Seed lily pads around pond
    cachedLilyPads = [];
    var pond = (w && w.pond) || (DW.Data && DW.Data.POND) || { x: 2180, y: 1960, rx: 280, ry: 195 };
    var islet = (w && w.islet) || (DW.Data && DW.Data.ISLET) || { x: 2210, y: 1975, rx: 92, ry: 76 };
    var seedInt = (w && w.seedInt) || 12345;
    for (var lp = 0; lp < 16; lp++) {
      var ang = (lp / 16) * TWO_PI + (hash2D(lp, 3, seedInt) - 0.5) * 0.35;
      var radScale = 0.56 + hash2D(lp, 9, seedInt) * 0.30;
      var lx = pond.x + Math.cos(ang) * pond.rx * radScale;
      var ly = pond.y + Math.sin(ang) * pond.ry * radScale;
      // Avoid islet overlap
      var dxI = (lx - islet.x) / (islet.rx + 28);
      var dyI = (ly - islet.y) / (islet.ry + 28);
      if (dxI * dxI + dyI * dyI < 1.0) continue;
      // Avoid stepping stone corridor (north of islet)
      if (Math.abs(lx - 2190) < 52 && ly < 1910 && ly > 1740) continue;
      cachedLilyPads.push({
        x: lx,
        y: ly,
        r: 9 + hash2D(lp, 15, seedInt) * 8,
        angle: hash2D(lp, 21, seedInt) * TWO_PI,
        phase: hash2D(lp, 27, seedInt) * TWO_PI,
        hasFlower: hash2D(lp, 33, seedInt) > 0.45,
        flowerColor: hash2D(lp, 39, seedInt) > 0.5 ? '#F7D2DC' : '#FFF8EE'
      });
    }

    // Seed gentle river reeds along banks
    cachedReeds = [];
    var samples = (w && w.riverSamples) || [];
    for (var rs = 4; rs < samples.length - 4; rs += 6) {
      var cur = samples[rs];
      var nxt = samples[Math.min(samples.length - 1, rs + 1)];
      var tx = nxt.x - cur.x;
      var ty = nxt.y - cur.y;
      var len = Math.hypot(tx, ty) || 1;
      var nx = -ty / len;
      var ny = tx / len;
      var hw = cur.halfWidth || 56;
      for (var side = -1; side <= 1; side += 2) {
        if (hash2D(rs, side + 5, seedInt) > 0.56) continue;
        var rx = cur.x + nx * side * (hw + 6 + hash2D(rs, 12, seedInt) * 14);
        var ry = cur.y + ny * side * (hw + 6 + hash2D(rs, 18, seedInt) * 14);
        // Skip near bridges
        var nearBridge = false;
        var bridges = (w && w.bridges) || [];
        for (var bi = 0; bi < bridges.length; bi++) {
          if (Math.hypot(rx - bridges[bi].x, ry - bridges[bi].y) < 115) {
            nearBridge = true;
            break;
          }
        }
        if (nearBridge) continue;
        // Skip inside pond center
        var pdx = (rx - pond.x) / (pond.rx * 0.96);
        var pdy = (ry - pond.y) / (pond.ry * 0.96);
        if (pdx * pdx + pdy * pdy < 1.0) continue;
        cachedReeds.push({
          x: rx,
          y: ry,
          h: 18 + hash2D(rs, 24 + side, seedInt) * 14,
          blades: 3 + ((hash2D(rs, 30, seedInt) * 3) | 0),
          phase: hash2D(rs, 36, seedInt) * TWO_PI,
          cattail: hash2D(rs, 42 + side, seedInt) > 0.58
        });
      }
    }

    // Pre-generate upper-screen twinkle stars (screen-normalized coords)
    cachedSkyStars = [];
    for (var st = 0; st < 58; st++) {
      cachedSkyStars.push({
        u: hash2D(st, 7, seedInt),
        v: hash2D(st, 19, seedInt) * 0.42,
        r: 0.9 + hash2D(st, 31, seedInt) * 1.9,
        phase: hash2D(st, 43, seedInt) * TWO_PI,
        speed: 1.0 + hash2D(st, 53, seedInt) * 2.2
      });
    }
  }

  function resetChunks() {
    chunks = [];
    for (var row = 0; row < CHUNK_ROWS; row++) {
      for (var col = 0; col < CHUNK_COLS; col++) {
        chunks.push({
          col: col,
          row: row,
          x: col * CHUNK_W,
          y: row * CHUNK_H,
          w: CHUNK_W,
          h: CHUNK_H,
          canvas: null,
          baked: false
        });
      }
    }
  }

  function drawBiomeTint(g, ox, oy) {
    var biomes = (world && world.biomes) || (DW.Data && DW.Data.BIOMES) || [];
    for (var i = 0; i < biomes.length; i++) {
      var b = biomes[i];
      var bx = (b.cx !== undefined ? b.cx : b.x) - ox;
      var by = (b.cy !== undefined ? b.cy : b.y) - oy;
      var br = b.rx || b.r || b.radius || 380;
      if (bx + br < -40 || bx - br > CHUNK_W + 40 || by + br < -40 || by - br > CHUNK_H + 40) continue;
      var grad = g.createRadialGradient(bx, by, br * 0.12, bx, by, br);
      var col = 'rgba(182, 214, 134, 0.24)';
      var bid = (b.id || '').toLowerCase();
      if (bid.indexOf('lavender') !== -1) col = 'rgba(176, 160, 214, 0.22)';
      else if (bid.indexOf('cherry') !== -1) col = 'rgba(242, 198, 206, 0.20)';
      else if (bid.indexOf('firefly') !== -1 || bid.indexOf('hollow') !== -1) col = 'rgba(72, 128, 102, 0.24)';
      else if (bid.indexOf('stargazer') !== -1 || bid.indexOf('ridge') !== -1) col = 'rgba(136, 174, 152, 0.20)';
      else if (bid.indexOf('rose') !== -1 || bid.indexOf('bower') !== -1) col = 'rgba(104, 164, 114, 0.22)';
      else if (bid.indexOf('birch') !== -1) col = 'rgba(202, 218, 146, 0.22)';
      else if (bid.indexOf('clover') !== -1 || bid.indexOf('burrow') !== -1) col = 'rgba(116, 166, 100, 0.20)';
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(130, 178, 110, 0.0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(bx, by, br, 0, TWO_PI);
      g.fill();
    }
  }

  function bakeChunk(chunk) {
    if (!chunk || chunk.baked || !world) return;
    if (!chunk.canvas) chunk.canvas = makeCanvas(CHUNK_W, CHUNK_H);
    var g = chunk.canvas.getContext('2d');
    var ox = chunk.x;
    var oy = chunk.y;
    var seedInt = world.seedInt || 918273;

    // 1. Base meadow wash
    g.fillStyle = '#7FB26D';
    g.fillRect(0, 0, CHUNK_W, CHUNK_H);

    // 2. Layered elevation contours (painterly 40x40 soft cells painted as overlapping dabs)
    var step = 40;
    for (var py = -20; py <= CHUNK_H + 20; py += step) {
      for (var px = -20; px <= CHUNK_W + 20; px += step) {
        var wx = ox + px;
        var wy = oy + py;
        var el = getElevation(wx, wy);
        var jx = (hash2D(wx, wy, seedInt + 1) - 0.5) * 26;
        var jy = (hash2D(wx, wy, seedInt + 2) - 0.5) * 26;
        var rx = 38 + hash2D(wx, wy, seedInt + 3) * 32;
        var ry = 28 + hash2D(wx, wy, seedInt + 4) * 24;
        var col;
        if (el > 0.72) col = 'rgba(182, 212, 134, 0.42)';      // warm sunlit ridge
        else if (el > 0.56) col = 'rgba(154, 198, 122, 0.36)'; // sunlit clover
        else if (el > 0.42) col = 'rgba(122, 174, 102, 0.28)'; // mid meadow
        else if (el > 0.28) col = 'rgba(92, 146, 90, 0.34)';   // cool fern shade
        else col = 'rgba(72, 124, 80, 0.38)';                  // mossy hollow
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(px + jx, py + jy, rx, ry, (hash2D(wx, wy, seedInt + 5) - 0.5) * 0.6, 0, TWO_PI);
        g.fill();
      }
    }

    // 3. Soft biome washes
    drawBiomeTint(g, ox, oy);

    // 4. Painterly dappled brush blotches & subtle clover sprigs
    for (var b = 0; b < 170; b++) {
      var bx = hash2D(chunk.col * 173 + b, chunk.row * 97 + 1, seedInt) * CHUNK_W;
      var by = hash2D(chunk.col * 173 + b, chunk.row * 97 + 2, seedInt) * CHUNK_H;
      var elB = getElevation(ox + bx, oy + by);
      var br = 12 + hash2D(b, chunk.col * 13 + chunk.row, seedInt + 7) * 26;
      g.fillStyle = elB > 0.52
        ? 'rgba(196, 224, 148, 0.14)'
        : 'rgba(66, 118, 74, 0.12)';
      g.beginPath();
      g.ellipse(bx, by, br, br * 0.62, hash2D(b, 8, seedInt) * Math.PI, 0, TWO_PI);
      g.fill();
    }

    // Tiny clover sprigs & grass blades baked into turf
    g.lineCap = 'round';
    for (var t = 0; t < 240; t++) {
      var gx = hash2D(chunk.col * 311 + t, chunk.row * 149 + 3, seedInt) * CHUNK_W;
      var gy = hash2D(chunk.col * 311 + t, chunk.row * 149 + 4, seedInt) * CHUNK_H;
      var h = 5 + hash2D(t, 11, seedInt) * 6;
      var lighter = hash2D(t, 17, seedInt) > 0.45;
      g.strokeStyle = lighter ? 'rgba(166, 206, 128, 0.48)' : 'rgba(64, 112, 68, 0.42)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx - 2, gy - h * 0.6, gx - 4, gy - h);
      g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + 1, gy - h * 0.7, gx + 2, gy - h * 1.1);
      if (t % 3 === 0) {
        g.moveTo(gx, gy);
        g.quadraticCurveTo(gx + 3, gy - h * 0.5, gx + 5, gy - h * 0.85);
      }
      g.stroke();

      // Occasional tiny sunlit daisy speck
      if (t % 17 === 0) {
        g.fillStyle = (t % 34 === 0) ? 'rgba(255, 250, 232, 0.68)' : 'rgba(248, 224, 122, 0.62)';
        g.beginPath();
        g.arc(gx + 2, gy - h * 0.4, 2.0, 0, TWO_PI);
        g.fill();
      }
      // Subtle clover triple leaf
      if (t % 11 === 0) {
        g.fillStyle = 'rgba(78, 134, 78, 0.45)';
        g.beginPath();
        g.arc(gx - 2, gy + 1, 2.1, 0, TWO_PI);
        g.arc(gx + 2, gy + 1, 2.1, 0, TWO_PI);
        g.arc(gx, gy - 1.8, 2.1, 0, TWO_PI);
        g.fill();
      }
    }

    // 5. Winding feathered cream dirt / cobblestone paths
    var paths = extractPaths(world);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (var pi = 0; pi < paths.length; pi++) {
      var pObj = paths[pi];
      var pw = pObj.width || 46;
      buildSmoothPath(g, pObj.points, ox, oy);
      g.strokeStyle = 'rgba(130, 148, 92, 0.42)';
      g.lineWidth = pw + 22;
      g.stroke();
      g.strokeStyle = 'rgba(196, 178, 136, 0.52)';
      g.lineWidth = pw + 8;
      g.stroke();
      g.strokeStyle = 'rgba(232, 218, 184, 0.86)';
      g.lineWidth = pw - 4;
      g.stroke();
      g.strokeStyle = 'rgba(244, 234, 206, 0.58)';
      g.lineWidth = pw - 16;
      g.stroke();

      // Warm flagstone pebbles along path segments
      var pts = pObj.points;
      for (var k = 0; k < pts.length - 1; k++) {
        var a = pts[k];
        var z = pts[k + 1];
        var segLen = Math.hypot(z.x - a.x, z.y - a.y);
        var count = Math.max(1, Math.floor(segLen / 34));
        for (var m = 0; m < count; m++) {
          var u = (m + 0.5) / count;
          var fx = lerp(a.x, z.x, u) + (hash2D(pi * 91 + k, m, seedInt + 21) - 0.5) * (pw * 0.55) - ox;
          var fy = lerp(a.y, z.y, u) + (hash2D(pi * 91 + k, m, seedInt + 22) - 0.5) * (pw * 0.55) - oy;
          if (fx < -20 || fx > CHUNK_W + 20 || fy < -20 || fy > CHUNK_H + 20) continue;
          var pr = 4 + hash2D(k, m + pi * 17, seedInt + 23) * 5;
          g.fillStyle = hash2D(k, m, seedInt + 24) > 0.5 ? 'rgba(210, 194, 160, 0.62)' : 'rgba(246, 238, 214, 0.60)';
          g.beginPath();
          g.ellipse(fx, fy, pr, pr * 0.68, hash2D(k, m, seedInt + 25) * Math.PI, 0, TWO_PI);
          g.fill();
        }
      }
    }

    // Cake pavilion sunny cobble plaza + wishing well cobble apron
    var cakeLm = landmarkById['cake-pavilion'] || { x: 1600, y: 1220 };
    var cpx = cakeLm.x - ox;
    var cpy = cakeLm.y - oy;
    if (cpx > -180 && cpx < CHUNK_W + 180 && cpy > -180 && cpy < CHUNK_H + 180) {
      g.fillStyle = 'rgba(232, 222, 186, 0.55)';
      g.beginPath();
      g.ellipse(cpx, cpy + 22, 134, 92, 0, 0, TWO_PI);
      g.fill();
      g.fillStyle = 'rgba(245, 236, 208, 0.50)';
      g.beginPath();
      g.ellipse(cpx, cpy + 22, 108, 72, 0, 0, TWO_PI);
      g.fill();
    }

    var wellLm = landmarkById['wishing-well'] || { x: 1660, y: 1760 };
    var wpx = wellLm.x - ox;
    var wpy = wellLm.y - oy;
    if (wpx > -120 && wpx < CHUNK_W + 120 && wpy > -120 && wpy < CHUNK_H + 120) {
      g.fillStyle = 'rgba(186, 178, 158, 0.72)';
      g.beginPath();
      g.ellipse(wpx, wpy + 8, 76, 56, 0, 0, TWO_PI);
      g.fill();
      for (var cs = 0; cs < 18; cs++) {
        var ca = (cs / 18) * TWO_PI;
        g.fillStyle = cs % 2 === 0 ? 'rgba(222, 214, 194, 0.75)' : 'rgba(166, 158, 138, 0.65)';
        g.beginPath();
        g.ellipse(wpx + Math.cos(ca) * 58, wpy + 8 + Math.sin(ca) * 42, 11, 7, ca, 0, TWO_PI);
        g.fill();
      }
    }

    // 6. Riverbed trench, sandy banks, pond basin & islet raised ground
    var samples = world.riverSamples || [];
    var pond = world.pond || (DW.Data && DW.Data.POND) || { x: 2180, y: 1960, rx: 280, ry: 195 };
    var islet = world.islet || (DW.Data && DW.Data.ISLET) || { x: 2210, y: 1975, rx: 92, ry: 76 };

    if (samples.length > 1) {
      g.lineCap = 'round';
      g.lineJoin = 'round';
      var rhw = samples[0].halfWidth || 56;

      // Soft mossy bank collar
      g.beginPath();
      g.moveTo(samples[0].x - ox, samples[0].y - oy);
      for (var s1 = 1; s1 < samples.length; s1++) g.lineTo(samples[s1].x - ox, samples[s1].y - oy);
      g.strokeStyle = 'rgba(84, 126, 78, 0.55)';
      g.lineWidth = rhw * 2 + 38;
      g.stroke();

      // Warm sandy pebble bank
      g.strokeStyle = '#DFCEAA';
      g.lineWidth = rhw * 2 + 16;
      g.stroke();

      // Shallow turquoise edge
      g.strokeStyle = '#84C6C0';
      g.lineWidth = rhw * 2;
      g.stroke();

      // Mid cerulean stream
      g.strokeStyle = '#58A2A6';
      g.lineWidth = rhw * 1.48;
      g.stroke();

      // Deep channel
      g.strokeStyle = '#3E828A';
      g.lineWidth = rhw * 0.9;
      g.stroke();
    }

    // SE Pond basin
    var pdx = pond.x - ox;
    var pdy = pond.y - oy;
    if (pdx + pond.rx + 40 > 0 && pdx - pond.rx - 40 < CHUNK_W && pdy + pond.ry + 40 > 0 && pdy - pond.ry - 40 < CHUNK_H) {
      g.fillStyle = 'rgba(84, 126, 78, 0.45)';
      g.beginPath();
      g.ellipse(pdx, pdy, pond.rx + 22, pond.ry + 20, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#DFCEAA';
      g.beginPath();
      g.ellipse(pdx, pdy, pond.rx + 10, pond.ry + 9, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#84C6C0';
      g.beginPath();
      g.ellipse(pdx, pdy, pond.rx, pond.ry, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#57A0A5';
      g.beginPath();
      g.ellipse(pdx - 4, pdy + 2, pond.rx * 0.84, pond.ry * 0.82, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#3B7C86';
      g.beginPath();
      g.ellipse(pdx - 8, pdy + 8, pond.rx * 0.62, pond.ry * 0.58, 0, 0, TWO_PI);
      g.fill();
    }

    // Raised grassy bank pebbles along river
    for (var rp = 0; rp < samples.length; rp += 5) {
      var rpt = samples[rp];
      var rNext = samples[Math.min(samples.length - 1, rp + 1)];
      var rtx = rNext.x - rpt.x;
      var rty = rNext.y - rpt.y;
      var rlen = Math.hypot(rtx, rty) || 1;
      var rnx = -rty / rlen;
      var rny = rtx / rlen;
      var hw2 = rpt.halfWidth || 56;
      for (var sgn = -1; sgn <= 1; sgn += 2) {
        var stoneX = rpt.x + rnx * sgn * (hw2 + 3 + hash2D(rp, sgn + 9, seedInt) * 8) - ox;
        var stoneY = rpt.y + rny * sgn * (hw2 + 3 + hash2D(rp, sgn + 11, seedInt) * 8) - oy;
        if (stoneX < -20 || stoneX > CHUNK_W + 20 || stoneY < -20 || stoneY > CHUNK_H + 20) continue;
        // Don't paint pebbles inside pond center
        var pCheckX = (stoneX + ox - pond.x) / (pond.rx * 0.9);
        var pCheckY = (stoneY + oy - pond.y) / (pond.ry * 0.9);
        if (pCheckX * pCheckX + pCheckY * pCheckY < 1.0) continue;
        var sr = 4 + hash2D(rp, sgn + 15, seedInt) * 5;
        g.fillStyle = hash2D(rp, sgn + 19, seedInt) > 0.5 ? '#C4B79C' : '#A8A294';
        g.beginPath();
        g.ellipse(stoneX, stoneY, sr, sr * 0.65, hash2D(rp, 2, seedInt) * Math.PI, 0, TWO_PI);
        g.fill();
      }
    }

    // Raised grassy Islet shoreline ring
    var idx = islet.x - ox;
    var idy = islet.y - oy;
    if (idx + islet.rx + 30 > 0 && idx - islet.rx - 30 < CHUNK_W && idy + islet.ry + 30 > 0 && idy - islet.ry - 30 < CHUNK_H) {
      g.fillStyle = 'rgba(232, 246, 242, 0.55)';
      g.beginPath();
      g.ellipse(idx, idy, islet.rx + 12, islet.ry + 11, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#E4D3AE';
      g.beginPath();
      g.ellipse(idx, idy, islet.rx + 5, islet.ry + 4, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#6FA663';
      g.beginPath();
      g.ellipse(idx, idy + 2, islet.rx - 2, islet.ry - 2, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = '#92C579';
      g.beginPath();
      g.ellipse(idx - 3, idy - 3, islet.rx - 10, islet.ry - 9, 0, 0, TWO_PI);
      g.fill();

      g.fillStyle = 'rgba(186, 222, 138, 0.65)';
      g.beginPath();
      g.ellipse(idx - 8, idy - 8, islet.rx * 0.58, islet.ry * 0.54, 0, 0, TWO_PI);
      g.fill();
    }

    // 7. Soft static ground contact occlusion ellipses under static trunks/rocks/landmarks
    var trees = world.trees || [];
    for (var ti = 0; ti < trees.length; ti++) {
      var tr = trees[ti];
      var tx = tr.x - ox;
      var ty = tr.y - oy;
      var cr = tr.canopyR || (tr.scale || 1) * 44;
      if (tx + cr + 20 < 0 || tx - cr - 20 > CHUNK_W || ty + cr + 20 < 0 || ty - cr - 20 > CHUNK_H) continue;
      g.fillStyle = 'rgba(28, 56, 36, 0.16)';
      g.beginPath();
      g.ellipse(tx + 8, ty + 6, cr * 0.85, cr * 0.44, 0, 0, TWO_PI);
      g.fill();
      g.fillStyle = 'rgba(22, 46, 28, 0.24)';
      g.beginPath();
      g.ellipse(tx, ty + 2, (tr.trunkR || 12) * 1.4, (tr.trunkR || 12) * 0.72, 0, 0, TWO_PI);
      g.fill();
    }

    var rocks = world.rocks || [];
    for (var ri = 0; ri < rocks.length; ri++) {
      var rk = rocks[ri];
      var rx2 = rk.x - ox;
      var ry2 = rk.y - oy;
      var rsz = rk.r || rk.radius || 16;
      if (rx2 + rsz * 2 < 0 || rx2 - rsz * 2 > CHUNK_W || ry2 + rsz * 2 < 0 || ry2 - rsz * 2 > CHUNK_H) continue;
      g.fillStyle = 'rgba(26, 48, 32, 0.24)';
      g.beginPath();
      g.ellipse(rx2 + 2, ry2 + rsz * 0.35, rsz * 1.15, rsz * 0.56, 0, 0, TWO_PI);
      g.fill();
    }

    // Soft occlusion under key structural landmarks
    for (var li = 0; li < cachedLandmarks.length; li++) {
      var lm = cachedLandmarks[li];
      if (lm.id === 'wildflower-bridge' || lm.id === 'stepping-stone-islet') continue;
      var lx = lm.x - ox;
      var ly = lm.y - oy;
      if (lx < -140 || lx > CHUNK_W + 140 || ly < -140 || ly > CHUNK_H + 140) continue;
      var rad = lm.radius || 60;
      g.fillStyle = 'rgba(28, 52, 34, 0.14)';
      g.beginPath();
      g.ellipse(lx + 4, ly + 8, rad * 0.85, rad * 0.45, 0, 0, TWO_PI);
      g.fill();
    }

    chunk.baked = true;
  }

  function getVisibleChunkBounds() {
    var halfW = (viewW * 0.5) / cam.zoom;
    var halfH = (viewH * 0.5) / cam.zoom;
    var minCol = clamp(Math.floor((cam.x - halfW - 60) / CHUNK_W), 0, CHUNK_COLS - 1);
    var maxCol = clamp(Math.floor((cam.x + halfW + 60) / CHUNK_W), 0, CHUNK_COLS - 1);
    var minRow = clamp(Math.floor((cam.y - halfH - 60) / CHUNK_H), 0, CHUNK_ROWS - 1);
    var maxRow = clamp(Math.floor((cam.y + halfH + 60) / CHUNK_H), 0, CHUNK_ROWS - 1);
    return { minCol: minCol, maxCol: maxCol, minRow: minRow, maxRow: maxRow };
  }

  function bakeInitialVisibleChunks() {
    var b = getVisibleChunkBounds();
    for (var r = b.minRow; r <= b.maxRow; r++) {
      for (var c = b.minCol; c <= b.maxCol; c++) {
        bakeChunk(chunks[r * CHUNK_COLS + c]);
      }
    }
  }

  function bakeOneIdleChunk() {
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < chunks.length; i++) {
      var ch = chunks[i];
      if (ch.baked) continue;
      var d = Math.hypot(ch.x + CHUNK_W * 0.5 - cam.x, ch.y + CHUNK_H * 0.5 - cam.y);
      if (d < bestDist) {
        bestDist = d;
        best = ch;
      }
    }
    if (best) bakeChunk(best);
  }

  // --- Spatial culling helper ---
  function queryItems(list, minX, minY, maxX, maxY, pad) {
    var out = [];
    if (!list) return out;
    var x0 = minX - pad;
    var y0 = minY - pad;
    var x1 = maxX + pad;
    var y1 = maxY + pad;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (item.x >= x0 && item.x <= x1 && item.y >= y0 && item.y <= y1) {
        out.push(item);
      }
    }
    return out;
  }

  function queryGridFiltered(grid, fallbackList, typeFilter, minX, minY, maxX, maxY, pad) {
    // Support DW.Collision spatial grid queryRect(minX, minY, maxX, maxY)
    if (grid && typeof grid.queryRect === 'function') {
      var raw = grid.queryRect(minX - pad, minY - pad, maxX + pad, maxY + pad);
      if (Array.isArray(raw) && raw.length) {
        if (!typeFilter) return raw;
        var filtered = [];
        for (var i = 0; i < raw.length; i++) {
          var e = raw[i];
          if (e && (e._kind === typeFilter || e.kind === typeFilter || e.category === typeFilter)) {
            filtered.push(e);
          }
        }
        if (filtered.length) return filtered;
      }
    }
    return queryItems(fallbackList, minX, minY, maxX, maxY, pad);
  }

  // --- Draw contact shadow helper ---
  function drawShadow(x, y, rx, ry, alpha) {
    var sp = ensureSprites().shadowOval;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(sp, x - rx, y - ry * 0.5, rx * 2, ry);
    ctx.globalAlpha = 1;
  }

  // --- Draw animated water caustics, foam streaks, lily pads, reeds, stepping stones & boat ---
  function drawWaterOverlay(state) {
    var samples = (world && world.riverSamples) || [];
    var pond = (world && world.pond) || (DW.Data && DW.Data.POND) || { x: 2180, y: 1960, rx: 280, ry: 195 };
    var islet = (world && world.islet) || (DW.Data && DW.Data.ISLET) || { x: 2210, y: 1975, rx: 92, ry: 76 };

    // Animated water tint glaze matching mood crossfade
    var shCol = rgbStr(moodCur.waterShallowR, moodCur.waterShallowG, moodCur.waterShallowB, 0.24);
    var dpCol = rgbStr(moodCur.waterDeepR, moodCur.waterDeepG, moodCur.waterDeepB, 0.26);

    if (samples.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(samples[0].x, samples[0].y);
      for (var i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
      ctx.strokeStyle = shCol;
      ctx.lineWidth = (samples[0].halfWidth || 56) * 1.92;
      ctx.stroke();
      ctx.strokeStyle = dpCol;
      ctx.lineWidth = (samples[0].halfWidth || 56) * 1.15;
      ctx.stroke();

      // Scrolling soft foam streaks
      ctx.strokeStyle = 'rgba(244, 252, 248,' + moodCur.foamA.toFixed(3) + ')';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([20, 48, 12, 34]);
      ctx.lineDashOffset = -(timeSec * 32);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 246, 244,' + (moodCur.foamA * 0.65).toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([14, 62]);
      ctx.lineDashOffset = -(timeSec * 22) + 28;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Pond gentle tint + concentric breathing ripple rings
    ctx.save();
    ctx.fillStyle = shCol;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, TWO_PI);
    ctx.fill();

    // Soft caustic ribbons drifting across pond
    ctx.strokeStyle = 'rgba(235, 250, 248,' + (moodCur.foamA * 0.42).toFixed(3) + ')';
    ctx.lineWidth = 2;
    for (var cr = 0; cr < 5; cr++) {
      var ph = timeSec * 0.55 + cr * 1.3;
      var cx = pond.x + Math.sin(ph * 0.7 + cr) * pond.rx * 0.48;
      var cy = pond.y + Math.cos(ph * 0.5 + cr * 2) * pond.ry * 0.42;
      var rw = 24 + Math.sin(ph) * 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rw * 0.45, 0, 0, TWO_PI);
      ctx.stroke();
    }

    // Islet shoreline breathing ring
    var isoRing = ((timeSec * 0.35) % 1);
    ctx.strokeStyle = 'rgba(246, 252, 250,' + ((1 - isoRing) * moodCur.foamA * 0.62).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(islet.x, islet.y, islet.rx + 8 + isoRing * 20, islet.ry + 7 + isoRing * 16, 0, 0, TWO_PI);
    ctx.stroke();

    // Starlight / Golden pond sparkle glints using pre-baked glintStar sprite
    var glintSp = ensureSprites().glintStar;
    var glintN = moodCur.starA > 0.25 ? 16 : 7;
    for (var gl = 0; gl < glintN; gl++) {
      var tw = 0.5 + 0.5 * Math.sin(timeSec * (1.8 + (gl % 3) * 0.7) + gl * 2.1);
      if (tw < 0.22) continue;
      var gx = pond.x + Math.cos(gl * 1.7 + 0.4) * pond.rx * (0.35 + (gl % 4) * 0.14);
      var gy = pond.y + Math.sin(gl * 2.3 + 0.8) * pond.ry * (0.35 + (gl % 3) * 0.16);
      var dI = Math.hypot((gx - islet.x) / (islet.rx + 18), (gy - islet.y) / (islet.ry + 18));
      if (dI < 1.0) continue;
      var gs = (9 + tw * 10);
      ctx.globalAlpha = tw * moodCur.glintA * 0.7;
      ctx.drawImage(glintSp, gx - gs * 0.5, gy - gs * 0.5, gs, gs);
    }
    ctx.globalAlpha = 1;

    // Crescent moon soft reflection on pond during starlight
    if (moodCur.starA > 0.18) {
      var mx = pond.x - 115;
      var my = pond.y + 42 + Math.sin(timeSec * 1.2) * 3;
      ctx.globalAlpha = moodCur.starA * 0.34;
      ctx.fillStyle = '#FDF6DC';
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = rgbStr(moodCur.waterDeepR, moodCur.waterDeepG, moodCur.waterDeepB, 0.9);
      ctx.beginPath();
      ctx.arc(mx + 8, my - 4, 21, 0, TWO_PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Lily pads with blossoms
    for (var lp = 0; lp < cachedLilyPads.length; lp++) {
      var pad = cachedLilyPads[lp];
      var bob = Math.sin(timeSec * 1.25 + pad.phase) * 1.8;
      ctx.save();
      ctx.translate(pad.x, pad.y + bob);
      ctx.rotate(pad.angle + Math.sin(timeSec * 0.55 + pad.phase) * 0.08);
      ctx.fillStyle = 'rgba(24, 64, 58, 0.25)';
      ctx.beginPath();
      ctx.arc(1.5, 2.5, pad.r, 0.25, TWO_PI - 0.25);
      ctx.lineTo(1.5, 2.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#5F9E65';
      ctx.beginPath();
      ctx.arc(0, 0, pad.r, 0.25, TWO_PI - 0.25);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#89BF79';
      ctx.beginPath();
      ctx.arc(-pad.r * 0.14, -pad.r * 0.14, pad.r * 0.65, 0.3, TWO_PI - 0.3);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      if (pad.hasFlower) {
        ctx.fillStyle = pad.flowerColor;
        for (var fp = 0; fp < 6; fp++) {
          var fa = (fp / 6) * TWO_PI;
          ctx.beginPath();
          ctx.ellipse(Math.cos(fa) * 3.8, Math.sin(fa) * 3.8, 3.2, 1.9, fa, 0, TWO_PI);
          ctx.fill();
        }
        ctx.fillStyle = '#F2C65A';
        ctx.beginPath();
        ctx.arc(0, 0, 2.1, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    // Stepping stones leading to islet (with concentric ripples!)
    var stones = (world && world.steppingStones) || (DW.Data && DW.Data.STEPPING_STONES) || [];
    for (var ss = 0; ss < stones.length; ss++) {
      var st = stones[ss];
      var sr = st.r || 36;
      var sWave = ((timeSec * 0.45 + ss * 0.28) % 1);
      ctx.strokeStyle = 'rgba(240, 252, 248,' + ((1 - sWave) * moodCur.foamA * 0.52).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(st.x, st.y, sr * 0.72 + sWave * 16, sr * 0.58 + sWave * 12, 0, 0, TWO_PI);
      ctx.stroke();

      // Stone contact rim
      ctx.fillStyle = 'rgba(32, 68, 72, 0.32)';
      ctx.beginPath();
      ctx.ellipse(st.x + 2, st.y + 4, sr * 0.80, sr * 0.62, ss * 0.4, 0, TWO_PI);
      ctx.fill();

      // Main mossy stone slab
      ctx.fillStyle = '#B8B1A0';
      ctx.beginPath();
      ctx.ellipse(st.x, st.y, sr * 0.76, sr * 0.58, ss * 0.4, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#D4CCB9';
      ctx.beginPath();
      ctx.ellipse(st.x - 2, st.y - 3, sr * 0.62, sr * 0.44, ss * 0.4, 0, TWO_PI);
      ctx.fill();
      // Moss patches
      ctx.fillStyle = 'rgba(116, 158, 92, 0.65)';
      ctx.beginPath();
      ctx.ellipse(st.x + sr * 0.28, st.y + sr * 0.14, sr * 0.22, sr * 0.16, 0.5, 0, TWO_PI);
      ctx.fill();
    }

    // Gliding clickable paper boat (drawn BEFORE wildflower-bridge so it glides UNDER the arch!)
    if (state && state.paperBoat) {
      drawPaperBoat(state.paperBoat, state);
    }

    ctx.restore();
  }

  function drawPaperBoat(boat, state) {
    var bob = Math.sin(timeSec * 2.1 + (boat.bobPhase || 0)) * 2.2;
    var bounce = boat.bounceTimer > 0 ? Math.sin(boat.bounceTimer * 18) * boat.bounceTimer * 6 : 0;
    var bx = boat.x;
    var by = boat.y + bob - Math.abs(bounce);
    var ang = (boat.angle || 0) + Math.sin(timeSec * 1.4) * 0.08;

    ctx.save();
    // V-wake ripple
    var wake = (timeSec * 0.9) % 1;
    ctx.strokeStyle = 'rgba(248, 254, 252,' + ((1 - wake) * 0.55).toFixed(3) + ')';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(bx, by + 4, 18 + wake * 16, 10 + wake * 8, ang, 0, TWO_PI);
    ctx.stroke();

    ctx.translate(bx, by);
    ctx.rotate(ang);
    // Tiny shadow
    ctx.fillStyle = 'rgba(28, 66, 72, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 18, 7, 0, 0, TWO_PI);
    ctx.fill();

    // Origami cream boat hull
    ctx.fillStyle = '#EFE3C8';
    ctx.strokeStyle = '#B8A07A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-12, 9);
    ctx.lineTo(12, 9);
    ctx.lineTo(20, 0);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp folded sail triangle
    ctx.fillStyle = '#FFFDF6';
    ctx.beginPath();
    ctx.moveTo(-10, 1);
    ctx.lineTo(0, -17);
    ctx.lineTo(10, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7E7CA';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(10, 1);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();

    // Tiny painted coral heart stamp on sail
    ctx.fillStyle = '#E58A8E';
    ctx.beginPath();
    ctx.arc(-1.8, -5.5, 1.5, 0, TWO_PI);
    ctx.arc(1.8, -5.5, 1.5, 0, TWO_PI);
    ctx.moveTo(-3.2, -5.0);
    ctx.lineTo(0, -1.6);
    ctx.lineTo(3.2, -5.0);
    ctx.fill();
    ctx.restore();

    // Subtle shimmer if wildflower-bridge secret still undiscovered
    if (!hasDiscovered(state, 'wildflower-bridge')) {
      var glintSp = ensureSprites().glintStar;
      var tw = 0.55 + 0.45 * Math.sin(timeSec * 3.4);
      ctx.globalAlpha = tw * 0.85;
      ctx.drawImage(glintSp, bx - 10, by - 26, 20, 20);
      ctx.globalAlpha = 1;
      lightList.push({ type: 'pearl', x: bx, y: by - 8, r: 50, a: 0.35 * tw });
    }
  }

  // --- 5 Lush Painterly Tree Archetypes ---
  function drawTree(tr, state, dt) {
    var x = tr.x;
    var y = tr.y;
    var kind = (tr.archetype || tr.type || tr.kind || 'oak').toLowerCase();
    var sc = typeof tr.scale === 'number'
      ? tr.scale
      : (typeof tr.canopyR === 'number' ? clamp(tr.canopyR / 98, 0.80, 1.24) : 1.0);
    var seed = tr.seed || ((x * 7 + y * 13) | 0);
    var canopyR = tr.canopyR || (sc * 44);
    var trunkR = tr.trunkR || (sc * 10);

    // Smooth canopy fade when Dipti walks behind/under canopy
    var targetFade = 1.0;
    if (state && state.player) {
      var px = state.player.x;
      var py = state.player.y;
      var dx = px - x;
      var dy = py - (y - canopyR * 0.55);
      if (py < y + 8 && (dx * dx) / ((canopyR * 1.15) * (canopyR * 1.15)) + (dy * dy) / ((canopyR * 0.95) * (canopyR * 0.95)) < 1.0) {
        targetFade = 0.30;
      }
    }
    var tid = tr.id !== undefined ? tr.id : (x + ':' + y);
    var curFade = treeFadeMap.has(tid) ? treeFadeMap.get(tid) : 1.0;
    curFade = damp(curFade, targetFade, 8.5, dt || 0.016);
    treeFadeMap.set(tid, curFade);

    var sway = Math.sin(timeSec * 1.15 + seed * 0.17) * (2.6 * sc);

    ctx.save();
    ctx.translate(x, y);

    // Trunk (always solid grounded!)
    if (kind === 'birch') {
      ctx.fillStyle = '#EAE4D8';
      ctx.strokeStyle = '#9C9488';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-trunkR * 0.72, 2);
      ctx.quadraticCurveTo(-trunkR * 0.45 + sway * 0.1, -38 * sc, -trunkR * 0.38 + sway * 0.3, -64 * sc);
      ctx.lineTo(trunkR * 0.38 + sway * 0.3, -64 * sc);
      ctx.quadraticCurveTo(trunkR * 0.52, -32 * sc, trunkR * 0.76, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Birch horizontal bark marks
      ctx.fillStyle = '#554E46';
      for (var bm = 0; bm < 5; bm++) {
        var my = -10 * sc - bm * 11 * sc;
        var side = (bm % 2 === 0 ? -1 : 1) * trunkR * 0.25;
        ctx.fillRect(side - 3.5 * sc, my, 7 * sc, 2.2 * sc);
      }
    } else if (kind === 'pine') {
      ctx.fillStyle = '#73503A';
      ctx.beginPath();
      ctx.moveTo(-trunkR * 0.75, 2);
      ctx.lineTo(-trunkR * 0.48, -42 * sc);
      ctx.lineTo(trunkR * 0.48, -42 * sc);
      ctx.lineTo(trunkR * 0.75, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      var trunkCol = kind === 'cherry' ? '#6D4B4A' : (kind === 'willow' ? '#6A5B44' : '#74543B');
      var hiCol = kind === 'cherry' ? '#8C6664' : '#967252';
      ctx.fillStyle = trunkCol;
      ctx.beginPath();
      ctx.moveTo(-trunkR * 1.15, 4);
      ctx.quadraticCurveTo(-trunkR * 0.65, -16 * sc, -trunkR * 0.62 + sway * 0.16, -48 * sc);
      ctx.lineTo(trunkR * 0.62 + sway * 0.16, -48 * sc);
      ctx.quadraticCurveTo(trunkR * 0.68, -16 * sc, trunkR * 1.18, 4);
      ctx.closePath();
      ctx.fill();
      // Bark highlight side
      ctx.fillStyle = hiCol;
      ctx.beginPath();
      ctx.moveTo(-trunkR * 0.65, 2);
      ctx.quadraticCurveTo(-trunkR * 0.35, -24 * sc, -trunkR * 0.32 + sway * 0.16, -46 * sc);
      ctx.lineTo(0, -46 * sc);
      ctx.lineTo(-trunkR * 0.1, 2);
      ctx.closePath();
      ctx.fill();
    }

    // Canopy with smooth fade alpha
    ctx.globalAlpha = curFade;
    if (kind === 'pine') {
      drawPineCanopy(sc, sway);
    } else if (kind === 'cherry') {
      drawCloudCanopy(sc, sway, '#C97B93', '#EAA6BA', '#F8CDD9', '#FFF1F5', 1.05, true);
    } else if (kind === 'birch') {
      drawCloudCanopy(sc, sway, '#62934A', '#8FC064', '#BFD97B', '#E2EB9E', 0.86, false);
    } else if (kind === 'willow') {
      drawWillowCanopy(sc, sway);
    } else {
      drawCloudCanopy(sc, sway, '#386A42', '#569354', '#86BC68', '#B8D984', 1.08, false);
    }

    ctx.restore();
  }

  function drawCloudCanopy(sc, sway, cShadow, cMid, cLight, cRim, spread, blossomDots) {
    var cy = -58 * sc;
    ctx.save();
    ctx.translate(sway, cy);
    ctx.scale(spread, 1);

    // 1. Deep shadow underside cloud
    ctx.fillStyle = cShadow;
    var puffs = [
      [-28, 12, 24], [28, 12, 23], [0, 16, 28], [-16, 2, 25], [16, 2, 25]
    ];
    for (var i = 0; i < puffs.length; i++) {
      ctx.beginPath();
      ctx.arc(puffs[i][0] * sc, puffs[i][1] * sc, puffs[i][2] * sc, 0, TWO_PI);
      ctx.fill();
    }
    // 2. Mid rich body
    ctx.fillStyle = cMid;
    var mid = [
      [-24, 2, 23], [24, 3, 21], [0, -8, 28], [-14, -14, 22], [15, -12, 21]
    ];
    for (var m = 0; m < mid.length; m++) {
      ctx.beginPath();
      ctx.arc(mid[m][0] * sc, mid[m][1] * sc, mid[m][2] * sc, 0, TWO_PI);
      ctx.fill();
    }
    // 3. Sunlit upper-left crown
    ctx.fillStyle = cLight;
    var hi = [
      [-16, -15, 19], [4, -19, 20], [-24, -6, 15], [16, -10, 15]
    ];
    for (var h = 0; h < hi.length; h++) {
      ctx.beginPath();
      ctx.arc(hi[h][0] * sc, hi[h][1] * sc, hi[h][2] * sc, 0, TWO_PI);
      ctx.fill();
    }
    // 4. Crisp painterly rim highlight dabs
    ctx.fillStyle = cRim;
    ctx.beginPath();
    ctx.arc(-14 * sc, -22 * sc, 11 * sc, 0, TWO_PI);
    ctx.arc(1 * sc, -26 * sc, 10 * sc, 0, TWO_PI);
    ctx.arc(-25 * sc, -11 * sc, 7 * sc, 0, TWO_PI);
    ctx.fill();

    if (blossomDots) {
      ctx.fillStyle = '#E67A98';
      for (var d = 0; d < 8; d++) {
        var dx = Math.sin(d * 2.4) * 24 * sc;
        var dy = Math.cos(d * 1.9) * 14 * sc - 6 * sc;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.4 * sc, 0, TWO_PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPineCanopy(sc, sway) {
    var tiers = [
      { y: -26, w: 46, h: 36, s: '#254C3C', m: '#366B50', hi: '#548E65' },
      { y: -48, w: 38, h: 34, s: '#285240', m: '#3E7656', hi: '#629E6E' },
      { y: -70, w: 29, h: 30, s: '#2D5944', m: '#46825D', hi: '#74AE76' },
      { y: -90, w: 19, h: 26, s: '#34644B', m: '#529066', hi: '#8CC482' }
    ];
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i];
      var ox = sway * (0.25 + i * 0.28);
      ctx.fillStyle = t.s;
      ctx.beginPath();
      ctx.moveTo(ox, (t.y - t.h) * sc);
      ctx.quadraticCurveTo(ox + t.w * 0.65 * sc, (t.y - t.h * 0.2) * sc, ox + t.w * sc, (t.y + 4) * sc);
      ctx.quadraticCurveTo(ox, (t.y + 12) * sc, ox - t.w * sc, (t.y + 4) * sc);
      ctx.quadraticCurveTo(ox - t.w * 0.65 * sc, (t.y - t.h * 0.2) * sc, ox, (t.y - t.h) * sc);
      ctx.fill();

      ctx.fillStyle = t.m;
      ctx.beginPath();
      ctx.moveTo(ox, (t.y - t.h) * sc);
      ctx.quadraticCurveTo(ox + t.w * 0.48 * sc, (t.y - t.h * 0.22) * sc, ox + t.w * 0.8 * sc, t.y * sc);
      ctx.quadraticCurveTo(ox - t.w * 0.1 * sc, (t.y + 6) * sc, ox - t.w * 0.9 * sc, t.y * sc);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = t.hi;
      ctx.beginPath();
      ctx.moveTo(ox, (t.y - t.h) * sc);
      ctx.quadraticCurveTo(ox - t.w * 0.3 * sc, (t.y - t.h * 0.3) * sc, ox - t.w * 0.72 * sc, (t.y - 2) * sc);
      ctx.lineTo(ox - t.w * 0.08 * sc, (t.y - 2) * sc);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWillowCanopy(sc, sway) {
    drawCloudCanopy(sc, sway * 0.7, '#3E6E4E', '#5E9864', '#86BC7A', '#B2D896', 1.15, false);
    // Cascading swaying curtains
    var strands = 11;
    for (var i = 0; i < strands; i++) {
      var u = (i / (strands - 1)) - 0.5;
      var sx = u * 86 * sc + sway * 0.7;
      var sy = -44 * sc + Math.abs(u) * 14 * sc;
      var drop = (38 + (i % 3) * 12) * sc;
      var wSway = Math.sin(timeSec * 1.4 + i * 0.7) * 6 * sc + sway * 0.45;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 148, 92, 0.85)' : 'rgba(138, 190, 118, 0.82)';
      ctx.lineWidth = 4.2 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + wSway * 0.5, sy + drop * 0.55, sx + wSway, sy + drop);
      ctx.stroke();
    }
  }

  function drawRock(rk) {
    var r = rk.r || rk.radius || 16;
    ctx.save();
    ctx.translate(rk.x, rk.y);
    ctx.fillStyle = '#7E8276';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.08, r * 0.74, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#A8AB9E';
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, -r * 0.16, r * 0.82, r * 0.52, -0.15, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#CFD1C4';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.30, r * 0.42, r * 0.24, -0.25, 0, TWO_PI);
    ctx.fill();
    // Moss cap
    ctx.fillStyle = 'rgba(104, 152, 86, 0.76)';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, -r * 0.22, r * 0.38, r * 0.22, 0.4, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  function drawBush(bu) {
    var r = bu.r || bu.radius || 18;
    var sway = Math.sin(timeSec * 1.4 + bu.x * 0.05) * 1.2;
    ctx.save();
    ctx.translate(bu.x + sway, bu.y);
    drawShadow(0, r * 0.25, r * 1.05, r * 0.55, moodCur.shadowA * 0.8);
    ctx.fillStyle = '#3B6F46';
    ctx.beginPath();
    ctx.arc(-r * 0.42, 0, r * 0.62, 0, TWO_PI);
    ctx.arc(r * 0.42, 2, r * 0.56, 0, TWO_PI);
    ctx.arc(0, -r * 0.25, r * 0.68, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#5D9B5A';
    ctx.beginPath();
    ctx.arc(-r * 0.34, -r * 0.18, r * 0.48, 0, TWO_PI);
    ctx.arc(r * 0.28, -r * 0.12, r * 0.44, 0, TWO_PI);
    ctx.arc(0, -r * 0.38, r * 0.52, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#8CC270';
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.45, r * 0.3, 0, TWO_PI);
    ctx.arc(r * 0.15, -r * 0.36, r * 0.22, 0, TWO_PI);
    ctx.fill();
    if (bu.flowerColor || bu.hasFlowers || ((bu.x | 0) % 3 === 0)) {
      var fCol = bu.flowerColor || ((bu.y | 0) % 2 === 0 ? '#F7CAD6' : '#FFF4D8');
      ctx.fillStyle = fCol;
      ctx.beginPath();
      ctx.arc(-r * 0.38, -r * 0.26, 2.8, 0, TWO_PI);
      ctx.arc(r * 0.18, -r * 0.42, 2.6, 0, TWO_PI);
      ctx.arc(r * 0.34, -r * 0.06, 2.5, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawReedClump(rd) {
    var sway = Math.sin(timeSec * 1.9 + rd.phase) * 3.5;
    ctx.save();
    ctx.translate(rd.x, rd.y);
    ctx.lineCap = 'round';
    for (var b = 0; b < rd.blades; b++) {
      var ox = (b - (rd.blades - 1) * 0.5) * 4.5;
      var h = rd.h * (0.8 + (b % 2) * 0.28);
      ctx.strokeStyle = b % 2 === 0 ? '#4D7D4E' : '#73A662';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(ox, 2);
      ctx.quadraticCurveTo(ox + sway * 0.4, -h * 0.5, ox + sway + (b - 1) * 2.5, -h);
      ctx.stroke();
      if (rd.cattail && b === 1) {
        ctx.strokeStyle = '#6E4B32';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(ox + sway * 0.72, -h * 0.72);
        ctx.lineTo(ox + sway * 0.9, -h * 0.92);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // --- Shared 3-tier birthday cake matching DW.ParachuteScene proportions at 0.54x ---
  function drawBirthdayCake(x, y, state, scale) {
    var tapFlare = (state && state.cakeTapTimer > 0) ? 1.06 : 1.0;
    if (DW.ParachuteScene && typeof DW.ParachuteScene.drawSharedCake === 'function') {
      DW.ParachuteScene.drawSharedCake(ctx, x, y, scale, timeSec, [true, true, true, true, true], {
        windTilt: Math.sin(timeSec * 2.1) * 0.14,
        scaleX: tapFlare,
        scaleY: tapFlare
      });
      lightList.push({
        type: 'warm',
        x: x,
        y: y - 148 * scale,
        r: 138 * ((state && state.cakeTapTimer > 0) ? 1.3 : 1.0),
        a: 0.56 + Math.sin(timeSec * 6.5) * 0.06
      });
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Scalloped porcelain plate with gold rim (local origin 0,0)
    ctx.fillStyle = 'rgba(28, 36, 28, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 102, 24, 0, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = '#D4AF5A';
    ctx.beginPath();
    ctx.ellipse(0, 2, 100, 22, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#FFF9EE';
    ctx.beginPath();
    ctx.ellipse(0, -1, 94, 19, 0, 0, TWO_PI);
    ctx.fill();

    // Bottom Tier: Vanilla sponge & berry ring
    ctx.fillStyle = '#EFE3CF';
    ctx.beginPath();
    ctx.ellipse(0, -6, 76, 17, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#FFF6E6';
    ctx.fillRect(-76, -54, 152, 48);
    ctx.fillStyle = '#F3E6D2';
    ctx.beginPath();
    ctx.ellipse(0, -6, 76, 17, 0, 0, Math.PI);
    ctx.fill();
    // Bottom tier top ellipse
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.ellipse(0, -54, 76, 17, 0, 0, TWO_PI);
    ctx.fill();
    // Cream swags around base
    ctx.fillStyle = '#FFFDF7';
    for (var s = -3; s <= 3; s++) {
      ctx.beginPath();
      ctx.arc(s * 21, -4, 10, 0, TWO_PI);
      ctx.fill();
    }
    // Berries around bottom tier rim
    for (var br = -4; br <= 4; br++) {
      var bx = br * 15;
      var by = -46 + Math.abs(br) * 1.4;
      ctx.fillStyle = br % 2 === 0 ? '#D95D6F' : '#586BA4';
      ctx.beginPath();
      ctx.arc(bx, by, 5.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(bx - 1.6, by - 1.6, 1.8, 0, TWO_PI);
      ctx.fill();
    }

    // Middle Tier: Strawberry blush with berry drip & gold pearls
    ctx.fillStyle = '#EAB8C2';
    ctx.fillRect(-57, -96, 114, 42);
    ctx.fillStyle = '#EAB8C2';
    ctx.beginPath();
    ctx.ellipse(0, -54, 57, 13, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FADBE1';
    ctx.beginPath();
    ctx.ellipse(0, -96, 57, 13, 0, 0, TWO_PI);
    ctx.fill();
    // Berry drip frosting
    ctx.fillStyle = '#E38496';
    ctx.beginPath();
    ctx.moveTo(-57, -96);
    for (var dr = -5; dr <= 5; dr++) {
      var dx = dr * 11.4;
      var dip = (dr % 2 === 0) ? -72 : -82;
      ctx.quadraticCurveTo(dx - 5.5, dip, dx, -88);
    }
    ctx.lineTo(57, -96);
    ctx.closePath();
    ctx.fill();
    // Gold pearls
    ctx.fillStyle = '#E6C267';
    for (var gp = -4; gp <= 4; gp++) {
      ctx.beginPath();
      ctx.arc(gp * 12, -52 + (1 - Math.abs(gp) / 5) * 4, 2.8, 0, TWO_PI);
      ctx.fill();
    }

    // Top Tier: Honey-lemon cream with gold 'D' monogram
    ctx.fillStyle = '#F3DB98';
    ctx.fillRect(-40, -130, 80, 34);
    ctx.beginPath();
    ctx.ellipse(0, -96, 40, 10, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FEF1C7';
    ctx.beginPath();
    ctx.ellipse(0, -130, 40, 10, 0, 0, TWO_PI);
    ctx.fill();
    // Gold 'D' monogram plaque
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#D4AF5A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -112, 13, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B98C34';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('D', 0, -111);

    // Waving miniature DIPTI bunting strung above cake sides
    var flagCols = ['#F4A599', '#A9D5BA', '#F2C1CF', '#B9DCE8', '#FCE9B6'];
    var letters = ['D', 'I', 'P', 'T', 'I'];
    ctx.strokeStyle = '#8F734F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-66, -166);
    ctx.quadraticCurveTo(0, -148 + Math.sin(timeSec * 2.2) * 3, 66, -166);
    ctx.stroke();
    ctx.strokeStyle = '#8F734F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-66, -168);
    ctx.lineTo(-66, -42);
    ctx.moveTo(66, -168);
    ctx.lineTo(66, -42);
    ctx.stroke();
    for (var f = 0; f < 5; f++) {
      var fx = -44 + f * 22;
      var fy = -156 + Math.sin(f * 0.78) * 5 + Math.sin(timeSec * 2.6 + f) * 1.6;
      ctx.fillStyle = flagCols[f];
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy);
      ctx.lineTo(fx + 9, fy);
      ctx.lineTo(fx, fy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4A3A28';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.fillText(letters[f], fx, fy + 6.5);
    }

    // 5 Pastel candles with flickering golden flames
    var cCols = ['#F4A599', '#A9D5BA', '#B9DCE8', '#F2C1CF', '#FCE9B6'];
    tapFlare = (state && state.cakeTapTimer > 0) ? 1.35 : 1.0;
    for (var ci = 0; ci < 5; ci++) {
      var cx = -24 + ci * 12;
      var cy = -132 + Math.abs(ci - 2) * 1.2;
      var ch = 22 + (ci % 2 === 0 ? 4 : 0);
      ctx.fillStyle = cCols[ci];
      ctx.fillRect(cx - 2.6, cy - ch, 5.2, ch);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(cx - 1, cy - ch, 1.4, ch);
      // Wick
      ctx.fillStyle = '#4A3628';
      ctx.fillRect(cx - 0.8, cy - ch - 4, 1.6, 4);
      // Flickering flame
      var fl = Math.sin(timeSec * 12 + ci * 2.1) * 1.6;
      ctx.fillStyle = '#FFA94D';
      ctx.beginPath();
      ctx.ellipse(cx + fl * 0.4, cy - ch - 10, 4.2 * tapFlare, 7.6 * tapFlare, fl * 0.08, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#FFF6C8';
      ctx.beginPath();
      ctx.ellipse(cx + fl * 0.25, cy - ch - 8.5, 2.2 * tapFlare, 4.2 * tapFlare, 0, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();

    // Register warm candlelight glow in Layer 4
    lightList.push({
      type: 'warm',
      x: x,
      y: y - 148 * scale,
      r: 135 * ((state && state.cakeTapTimer > 0) ? 1.3 : 1.0),
      a: 0.52 + Math.sin(timeSec * 6.5) * 0.06
    });
  }

  // --- All 12+ Bespoke Animated Landmarks ---
  function drawLandmark(lm, state) {
    var id = lm.id;
    var x = lm.x;
    var y = lm.y;

    switch (id) {
      case 'cake-pavilion':
        drawCakePavilion(x, y, state);
        break;
      case 'oak-swing':
        drawOakSwing(x, y, state);
        break;
      case 'wildflower-bridge':
        drawStoneBridge(x, y, lm);
        break;
      case 'mossy-teahouse':
        drawMossyTeahouse(x, y, state);
        break;
      case 'birch-mailbox':
        drawBirchMailbox(x, y, state);
        break;
      case 'wishing-well':
        drawWishingWell(x, y);
        break;
      case 'firefly-hollow':
        drawFireflyHollow(x, y);
        break;
      case 'clover-burrow':
        drawCloverBurrow(x, y, state);
        break;
      case 'lavender-ridge':
        drawLavenderRidge(x, y);
        break;
      case 'stargazer-deck':
        drawStargazerDeck(x, y);
        break;
      case 'cherry-picnic':
        drawCherryPicnic(x, y);
        break;
      case 'stepping-stone-islet':
        drawIsletPlinth(x, y);
        break;
      case 'rose-bower':
        drawRoseBower(x, y, lm);
        break;
      default:
        break;
    }

    // Diegetic secret glint for undiscovered secrets (plus warm proximity ring)
    if (id !== 'cake-pavilion' && !hasDiscovered(state, id)) {
      drawSecretGlint(x, y, id, state);
    }
  }

  function drawSecretGlint(x, y, id, state) {
    var tw = 0.55 + 0.45 * Math.sin(timeSec * 2.8 + x * 0.02);
    var near = state && state.player && Math.hypot(state.player.x - x, state.player.y - y) < 145;
    if (near) {
      ctx.save();
      ctx.strokeStyle = 'rgba(252, 232, 168,' + (0.28 + tw * 0.24).toFixed(3) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 42 + tw * 6, 26 + tw * 4, 0, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    }
    var glintSp = ensureSprites().glintStar;
    var gy = y - 28 + Math.sin(timeSec * 2.1 + y * 0.03) * 5;
    var gs = 18 + tw * 10;
    ctx.globalAlpha = 0.45 + tw * 0.45;
    ctx.drawImage(glintSp, x - gs * 0.5, gy - gs * 0.5, gs, gs);
    ctx.globalAlpha = 1;
    lightList.push({ type: 'pearl', x: x, y: gy, r: near ? 72 : 48, a: 0.26 * tw + (near ? 0.14 : 0) });
  }

  function drawCakePavilion(x, y, state) {
    ctx.save();
    // Gingham picnic blanket underneath table
    ctx.save();
    ctx.translate(x, y + 26);
    ctx.fillStyle = '#FFF5E8';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-108, -48, 216, 98, 12) : ctx.rect(-108, -48, 216, 98);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-108, -48, 216, 98, 12) : ctx.rect(-108, -48, 216, 98);
    ctx.clip();
    ctx.fillStyle = 'rgba(232, 152, 154, 0.28)';
    for (var gx = -108; gx < 108; gx += 24) ctx.fillRect(gx, -48, 12, 98);
    for (var gy = -48; gy < 50; gy += 22) ctx.fillRect(-108, gy, 216, 11);
    ctx.restore();
    ctx.strokeStyle = 'rgba(218, 148, 146, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-106, -46, 212, 94);
    ctx.restore();

    // Party bunting poles behind table
    ctx.strokeStyle = '#7F6246';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 102, y + 20);
    ctx.lineTo(x - 102, y - 92);
    ctx.moveTo(x + 102, y + 20);
    ctx.lineTo(x + 102, y - 92);
    ctx.stroke();

    // Overhead sagging bunting ribbon
    ctx.strokeStyle = '#9E8565';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 102, y - 84);
    ctx.quadraticCurveTo(x, y - 56 + Math.sin(timeSec * 1.9) * 3, x + 102, y - 84);
    ctx.stroke();
    var pCols = ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF', '#F4A599', '#A9D5BA'];
    for (var p = 0; p < 7; p++) {
      var u = (p + 1) / 8;
      var px = lerp(x - 102, x + 102, u);
      var py = (1 - u) * (1 - u) * (y - 84) + 2 * (1 - u) * u * (y - 56) + u * u * (y - 84);
      ctx.fillStyle = pCols[p];
      ctx.beginPath();
      ctx.moveTo(px - 8, py);
      ctx.lineTo(px + 8, py);
      ctx.lineTo(px, py + 15);
      ctx.closePath();
      ctx.fill();
    }

    // Wooden low picnic table & cream runner
    drawShadow(x, y + 24, 62, 24, moodCur.shadowA);
    ctx.fillStyle = '#8C6846';
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 56, 16, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#B88D63';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 58, 17, 0, 0, TWO_PI);
    ctx.fill();
    // Cream lace runner rim
    ctx.fillStyle = '#FAF2E2';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 54, 14, 0, 0, TWO_PI);
    ctx.fill();

    // Small blossom sprigs on blanket corners
    ctx.fillStyle = '#F7CAD4';
    ctx.beginPath();
    ctx.arc(x - 86, y + 48, 5, 0, TWO_PI);
    ctx.arc(x + 88, y + 52, 5, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#FFF4D4';
    ctx.beginPath();
    ctx.arc(x - 76, y + 54, 4, 0, TWO_PI);
    ctx.arc(x + 76, y + 44, 4.5, 0, TWO_PI);
    ctx.fill();

    // THE 3-tier birthday cake scaled 0.54x with base at (1600, 1220)
    drawBirthdayCake(x, y, state, CAKE_SCALE);
    ctx.restore();
  }

  function drawOakSwing(x, y, state) {
    var ang = (state && typeof state.swingAngle === 'number')
      ? state.swingAngle
      : Math.sin(timeSec * 1.35) * 0.14;
    ctx.save();
    // Great sunlit oak trunk + reaching horizontal bough
    drawShadow(x + 6, y + 12, 82, 34, moodCur.shadowA * 0.9);
    ctx.fillStyle = '#6A4C35';
    ctx.beginPath();
    ctx.moveTo(x - 66, y + 14);
    ctx.quadraticCurveTo(x - 58, y - 48, x - 52, y - 92);
    ctx.lineTo(x - 32, y - 92);
    ctx.quadraticCurveTo(x - 30, y - 34, x - 26, y + 14);
    ctx.closePath();
    ctx.fill();

    // Reaching stout branch
    ctx.strokeStyle = '#6A4C35';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 44, y - 82);
    ctx.quadraticCurveTo(x + 4, y - 96, x + 52, y - 82);
    ctx.stroke();
    ctx.strokeStyle = '#8B6849';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 40, y - 86);
    ctx.quadraticCurveTo(x + 4, y - 100, x + 46, y - 86);
    ctx.stroke();

    // Swinging ropes & plank seat
    ctx.save();
    ctx.translate(x + 4, y - 90);
    ctx.rotate(ang);
    ctx.strokeStyle = '#C9B189';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-18, 76);
    ctx.moveTo(16, 0);
    ctx.lineTo(18, 76);
    ctx.stroke();

    // Wooden seat
    ctx.fillStyle = '#9C734B';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-24, 72, 48, 10, 4) : ctx.rect(-24, 72, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#C2986B';
    ctx.fillRect(-22, 72, 44, 4);

    // Fluttering cream ribbons tied to rope
    var rWave = Math.sin(timeSec * 3.8) * 6;
    ctx.strokeStyle = '#FAF2DE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 52);
    ctx.quadraticCurveTo(-28 + rWave * 0.5, 62, -26 + rWave, 76);
    ctx.moveTo(18, 52);
    ctx.quadraticCurveTo(28 - rWave * 0.5, 62, 26 + rWave, 76);
    ctx.stroke();
    ctx.restore();

    // Canopy crown framing the top
    ctx.save();
    ctx.translate(x - 16, y - 56);
    drawCloudCanopy(1.32, Math.sin(timeSec * 1.1) * 2, '#356640', '#549052', '#82B967', '#B5D882', 1.38, false);
    ctx.restore();
    ctx.restore();
  }

  function drawStoneBridge(x, y, lm) {
    var halfLen = (lm && lm.halfLen) || 112;
    var halfW = (lm && lm.halfW) || 54;
    ctx.save();
    ctx.translate(x, y);
    if (lm && lm.angle) ctx.rotate(lm.angle);

    // Subtle dark reflection under arch on river
    ctx.fillStyle = 'rgba(22, 52, 58, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 12, halfLen * 0.72, halfW * 0.65, 0, 0, TWO_PI);
    ctx.fill();

    // Arched stone deck
    ctx.fillStyle = '#C5BBAA';
    ctx.strokeStyle = '#8F8778';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfLen, -halfW * 0.78);
    ctx.quadraticCurveTo(0, -halfW * 1.05, halfLen, -halfW * 0.78);
    ctx.lineTo(halfLen, halfW * 0.78);
    ctx.quadraticCurveTo(0, halfW * 0.92, -halfLen, halfW * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cobble paver ribs
    ctx.strokeStyle = 'rgba(138, 128, 112, 0.48)';
    ctx.lineWidth = 1.6;
    for (var i = -5; i <= 5; i++) {
      var rx = i * (halfLen / 6.2);
      ctx.beginPath();
      ctx.moveTo(rx, -halfW * 0.8);
      ctx.lineTo(rx, halfW * 0.78);
      ctx.stroke();
    }

    // Back & front flower-draped balustrades
    var rails = [-halfW * 0.76, halfW * 0.74];
    for (var ri = 0; ri < 2; ri++) {
      var ry = rails[ri];
      ctx.strokeStyle = '#E0D6C4';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-halfLen + 6, ry);
      ctx.quadraticCurveTo(0, ry - 10, halfLen - 6, ry);
      ctx.stroke();
      ctx.strokeStyle = '#9D9382';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Corner stone posts with warm mini lanterns
      for (var sgn = -1; sgn <= 1; sgn += 2) {
        var px = sgn * (halfLen - 4);
        ctx.fillStyle = '#D6CCBA';
        ctx.fillRect(px - 8, ry - 16, 16, 22);
        ctx.fillStyle = '#B8AE9B';
        ctx.fillRect(px - 10, ry - 19, 20, 5);
        if (ri === 0) {
          ctx.fillStyle = '#FCE6A4';
          ctx.beginPath();
          ctx.arc(px, ry - 25, 4.5, 0, TWO_PI);
          ctx.fill();
          lightList.push({ type: 'warm', x: x + px, y: y + ry - 25, r: 62, a: 0.42 });
        }
      }

      // Draped flowering vines
      for (var f = -4; f <= 4; f++) {
        var fx = f * 22;
        var fy = ry - 6 + Math.abs(f) * 0.9;
        ctx.fillStyle = '#5F9A58';
        ctx.beginPath();
        ctx.arc(fx, fy + 4, 6, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = (f % 3 === 0) ? '#F7B7C8' : ((f % 3 === 1) ? '#FCE48A' : '#C9B4EE');
        ctx.beginPath();
        ctx.arc(fx + 2, fy + 3, 3.6, 0, TWO_PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTimberBridge(br) {
    var halfLen = br.halfLen || 108;
    var halfW = br.halfW || 46;
    ctx.save();
    ctx.translate(br.x, br.y);
    ctx.rotate(br.angle || 0);

    // Shadow on stream
    ctx.fillStyle = 'rgba(20, 50, 56, 0.30)';
    ctx.fillRect(-halfLen * 0.72, -halfW + 8, halfLen * 1.44, halfW * 2);

    // Deck planks
    ctx.fillStyle = '#9C734B';
    ctx.fillRect(-halfLen, -halfW, halfLen * 2, halfW * 2);
    for (var px = -halfLen + 6; px < halfLen; px += 12) {
      ctx.fillStyle = ((px / 12) | 0) % 2 === 0 ? '#B78C60' : '#A67C52';
      ctx.fillRect(px, -halfW + 2, 10, halfW * 2 - 4);
    }
    // Side rope rails & timber posts
    ctx.strokeStyle = '#6B4E33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-halfLen, -halfW + 3);
    ctx.lineTo(halfLen, -halfW + 3);
    ctx.moveTo(-halfLen, halfW - 3);
    ctx.lineTo(halfLen, halfW - 3);
    ctx.stroke();

    ctx.fillStyle = '#755336';
    for (var p = -halfLen; p <= halfLen; p += halfLen * 0.5) {
      ctx.fillRect(p - 5, -halfW - 6, 10, 12);
      ctx.fillRect(p - 5, halfW - 6, 10, 12);
    }
    ctx.restore();
  }

  function drawMossyTeahouse(x, y, state, dt) {
    // Fade pergola roof vine smoothly when Dipti steps under it
    var inside = state && state.player && Math.abs(state.player.x - x) < 76 && state.player.y > y - 58 && state.player.y < y + 40;
    teahouseFade = damp(teahouseFade, inside ? 0.34 : 1.0, 7.0, dt || 0.016);

    ctx.save();
    ctx.translate(x, y);
    // Mossy stone floor pad
    ctx.fillStyle = '#C9C0AA';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-72, -32, 144, 72, 14) : ctx.rect(-72, -32, 144, 72);
    ctx.fill();
    ctx.fillStyle = '#DFD6C0';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-64, -26, 128, 60, 10) : ctx.rect(-64, -26, 128, 60);
    ctx.fill();

    // Wooden bench & low tea table
    ctx.fillStyle = '#7E5D3F';
    ctx.fillRect(-46, -18, 92, 14);
    ctx.fillStyle = '#A8815B';
    ctx.fillRect(-44, -21, 88, 6);
    ctx.fillStyle = '#8C6542';
    ctx.beginPath();
    ctx.ellipse(0, 10, 26, 14, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#B88D63';
    ctx.beginPath();
    ctx.ellipse(0, 6, 26, 13, 0, 0, TWO_PI);
    ctx.fill();

    // Ceramic celadon teapot + two teacups
    ctx.fillStyle = '#9EC4B8';
    ctx.beginPath();
    ctx.arc(-4, 2, 7.5, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#6A948A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-12, 2, 4, HALF_PI, -HALF_PI);
    ctx.stroke();
    ctx.fillStyle = '#FAF3E6';
    ctx.beginPath();
    ctx.arc(10, 5, 3.2, 0, TWO_PI);
    ctx.arc(18, 1, 3.0, 0, TWO_PI);
    ctx.fill();

    // Four timber pillars
    var pillars = [[-60, 26], [60, 26], [-60, -24], [60, -24]];
    for (var pi = 0; pi < pillars.length; pi++) {
      ctx.fillStyle = '#6A4C34';
      ctx.fillRect(pillars[pi][0] - 4, pillars[pi][1] - 72, 8, 72);
      ctx.fillStyle = '#8C6847';
      ctx.fillRect(pillars[pi][0] - 2, pillars[pi][1] - 72, 3, 72);
    }

    // Fading pergola beam & flowering wisteria vine roof
    ctx.globalAlpha = teahouseFade;
    ctx.fillStyle = '#5F4630';
    ctx.fillRect(-74, -82, 148, 10);
    for (var ra = -60; ra <= 60; ra += 20) {
      ctx.fillStyle = '#7A5A3E';
      ctx.fillRect(ra - 3, -96, 6, 24);
    }
    // Lush flowering vine blanket
    ctx.fillStyle = '#4B824E';
    for (var v = -5; v <= 5; v++) {
      ctx.beginPath();
      ctx.ellipse(v * 14, -86 + (v % 2) * 3, 18, 14, 0, 0, TWO_PI);
      ctx.fill();
    }
    ctx.fillStyle = '#76B068';
    for (var v2 = -4; v2 <= 4; v2++) {
      ctx.beginPath();
      ctx.ellipse(v2 * 16, -90, 14, 10, 0, 0, TWO_PI);
      ctx.fill();
    }
    // Hanging wisteria clusters
    for (var w = -4; w <= 4; w += 2) {
      var sw = Math.sin(timeSec * 1.5 + w) * 2.5;
      ctx.fillStyle = w === 0 ? '#F2B8CD' : '#BBA6E6';
      ctx.beginPath();
      ctx.ellipse(w * 15 + sw, -66, 5.5, 11, 0.1, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Hanging warm paper lantern
    var ls = Math.sin(timeSec * 1.8) * 2;
    ctx.fillStyle = '#FCE6A4';
    ctx.beginPath();
    ctx.ellipse(38 + ls, -52, 6, 8, 0, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    lightList.push({ type: 'warm', x: x + 38, y: y - 52, r: 92, a: 0.46 });
  }

  function drawBirchMailbox(x, y, state) {
    var flagAngle = (state && state.mailboxFlagUp) ? -HALF_PI * 0.92 : 0.15;
    ctx.save();
    ctx.translate(x, y);
    // Wooden post
    ctx.fillStyle = '#7A5B3E';
    ctx.fillRect(-4, -36, 8, 42);
    // Tilted vintage cream & terracotta mailbox
    ctx.save();
    ctx.translate(0, -38);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#C96F56';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-22, -16, 44, 22, 8) : ctx.rect(-22, -16, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#F7EFE0';
    ctx.fillRect(-20, -10, 40, 14);
    ctx.fillStyle = '#DE866B';
    ctx.beginPath();
    ctx.arc(20, -4, 10, -HALF_PI, HALF_PI);
    ctx.fill();
    // Little 'D' heart mark
    ctx.fillStyle = '#B8544E';
    ctx.beginPath();
    ctx.arc(-4, -4, 2.5, 0, TWO_PI);
    ctx.arc(1, -4, 2.5, 0, TWO_PI);
    ctx.moveTo(-6.2, -3.2);
    ctx.lineTo(-1.5, 1.8);
    ctx.lineTo(3.2, -3.2);
    ctx.fill();
    // Animated brass flag
    ctx.save();
    ctx.translate(8, -2);
    ctx.rotate(flagAngle);
    ctx.strokeStyle = '#D4AF5A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    ctx.fillStyle = '#D95D52';
    ctx.fillRect(14, -7, 8, 7);
    ctx.restore();
    ctx.restore();
    ctx.restore();
  }

  function drawWishingWell(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Stone masonry cylinder
    ctx.fillStyle = '#8F8B80';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 19, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillRect(-34, -22, 68, 26);
    ctx.fillStyle = '#B5B0A3';
    ctx.beginPath();
    ctx.ellipse(0, -22, 34, 17, 0, 0, TWO_PI);
    ctx.fill();
    // Deep shimmering water inside well
    ctx.fillStyle = '#2F6878';
    ctx.beginPath();
    ctx.ellipse(0, -22, 24, 11, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(205, 242, 248,' + (0.45 + 0.35 * Math.sin(timeSec * 3.0)).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(-6, -24, 8, 3.2, 0, 0, TWO_PI);
    ctx.fill();
    // Moss accents
    ctx.fillStyle = 'rgba(104, 152, 86, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-18, -6, 11, 7, 0.3, 0, TWO_PI);
    ctx.ellipse(22, 0, 9, 6, -0.3, 0, TWO_PI);
    ctx.fill();
    // Side support beams
    ctx.fillStyle = '#6E4E33';
    ctx.fillRect(-32, -74, 7, 56);
    ctx.fillRect(25, -74, 7, 56);
    // Rope & bucket windlass
    ctx.fillStyle = '#9C734B';
    ctx.fillRect(-30, -56, 60, 6);
    ctx.strokeStyle = '#C9B38C';
    ctx.lineWidth = 2;
    var bSway = Math.sin(timeSec * 1.4) * 3;
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(bSway, -30);
    ctx.stroke();
    ctx.fillStyle = '#8C623D';
    ctx.fillRect(bSway - 6, -32, 12, 10);
    // Pitched shingle roof
    ctx.fillStyle = '#735038';
    ctx.beginPath();
    ctx.moveTo(0, -98);
    ctx.lineTo(48, -66);
    ctx.lineTo(-48, -66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8E6647';
    ctx.beginPath();
    ctx.moveTo(0, -98);
    ctx.lineTo(0, -66);
    ctx.lineTo(-48, -66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(102, 148, 84, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-16, -74, 14, 6, -0.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
    lightList.push({ type: 'pearl', x: x, y: y - 22, r: 62, a: 0.25 });
  }

  function drawFireflyHollow(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Hollow mossy ancient stump
    ctx.fillStyle = '#584130';
    ctx.beginPath();
    ctx.moveTo(-42, 16);
    ctx.quadraticCurveTo(-36, -24, -28, -42);
    ctx.lineTo(28, -42);
    ctx.quadraticCurveTo(36, -24, 42, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7B5C43';
    ctx.beginPath();
    ctx.ellipse(0, -42, 28, 12, 0, 0, TWO_PI);
    ctx.fill();
    // Dark hollow arch
    ctx.fillStyle = '#2A1E16';
    ctx.beginPath();
    ctx.ellipse(0, -6, 16, 20, 0, Math.PI, TWO_PI);
    ctx.lineTo(16, 12);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.fill();
    // Glowing corked glass jar inside hollow
    var pulse = 0.8 + 0.2 * Math.sin(timeSec * 3.1);
    ctx.fillStyle = 'rgba(218, 250, 194, 0.88)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-8, -8, 16, 18, 4) : ctx.rect(-8, -8, 16, 18);
    ctx.fill();
    ctx.fillStyle = '#9C734B';
    ctx.fillRect(-6, -12, 12, 5);
    // Tiny pastel toadstools around stump base
    var shrooms = [[-36, 16, '#E88A8E'], [-24, 22, '#F4C5A8'], [34, 18, '#E88A8E']];
    for (var s = 0; s < shrooms.length; s++) {
      ctx.fillStyle = '#FAF2DE';
      ctx.fillRect(shrooms[s][0] - 2, shrooms[s][1] - 4, 4, 8);
      ctx.fillStyle = shrooms[s][2];
      ctx.beginPath();
      ctx.ellipse(shrooms[s][0], shrooms[s][1] - 4, 7.5, 4.5, 0, Math.PI, TWO_PI);
      ctx.fill();
    }
    // Orbiting tiny golden fireflies
    for (var f = 0; f < 5; f++) {
      var a = timeSec * (0.9 + f * 0.2) + f * 1.25;
      var fx = Math.cos(a) * (28 + (f % 2) * 14);
      var fy = -18 + Math.sin(a * 1.6) * 18;
      ctx.fillStyle = '#FFF7B8';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
    lightList.push({ type: 'mint', x: x, y: y - 2, r: 118 * pulse, a: 0.65 * pulse });
    lightList.push({ type: 'warm', x: x, y: y - 2, r: 66, a: 0.36 * pulse });
  }

  function drawCloverBurrow(x, y, state) {
    var open = !!(state && state.burrowDoorOpen);
    ctx.save();
    ctx.translate(x, y);
    // Lush grassy hobbit mound
    ctx.fillStyle = '#4B7D49';
    ctx.beginPath();
    ctx.ellipse(0, 14, 74, 34, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#6FA660';
    ctx.beginPath();
    ctx.arc(0, 8, 62, Math.PI, TWO_PI);
    ctx.lineTo(66, 18);
    ctx.lineTo(-66, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#92C775';
    ctx.beginPath();
    ctx.ellipse(-10, -24, 42, 22, -0.1, 0, TWO_PI);
    ctx.fill();

    // Little brick chimney puffing cozy smoke
    ctx.fillStyle = '#B87660';
    ctx.fillRect(28, -60, 14, 22);
    ctx.fillStyle = '#D99B84';
    ctx.fillRect(25, -63, 20, 5);

    // Circular stone doorstep & round hobbit door frame
    ctx.fillStyle = '#CEC6B2';
    ctx.beginPath();
    ctx.ellipse(0, 18, 28, 10, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#A89F8D';
    ctx.beginPath();
    ctx.arc(0, -4, 24, 0, TWO_PI);
    ctx.fill();

    // Interior golden warmth when door opens
    if (open) {
      ctx.fillStyle = '#FFE4A0';
      ctx.beginPath();
      ctx.arc(0, -4, 20, 0, TWO_PI);
      ctx.fill();
    }
    // Round wooden painted door (pivots slightly when open)
    ctx.save();
    ctx.translate(-18, -4);
    ctx.scale(open ? 0.34 : 1.0, 1.0);
    ctx.fillStyle = '#C97B6C';
    ctx.beginPath();
    ctx.arc(18, 0, 19, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#8F4D42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, -16); ctx.lineTo(11, 16);
    ctx.moveTo(18, -19); ctx.lineTo(18, 19);
    ctx.moveTo(25, -16); ctx.lineTo(25, 16);
    ctx.stroke();
    // Brass knob
    ctx.fillStyle = '#E8C568';
    ctx.beginPath();
    ctx.arc(30, 1, 3.2, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Round glowing cottage window
    ctx.fillStyle = '#8F7B5E';
    ctx.beginPath();
    ctx.arc(-36, -6, 10, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#FFE599';
    ctx.beginPath();
    ctx.arc(-36, -6, 7.5, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#8F7B5E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-43, -6); ctx.lineTo(-29, -6);
    ctx.moveTo(-36, -13); ctx.lineTo(-36, 1);
    ctx.stroke();
    ctx.restore();

    lightList.push({ type: 'warm', x: x - 36, y: y - 6, r: 72, a: 0.45 });
    if (open) lightList.push({ type: 'warm', x: x, y: y - 4, r: 112, a: 0.68 });
  }

  function drawLavenderRidge(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Terraced violet lavender rows
    for (var row = -2; row <= 1; row++) {
      var ry = row * 18 + 18;
      var sway = Math.sin(timeSec * 1.7 + row) * 2.5;
      ctx.fillStyle = '#5F875C';
      ctx.beginPath();
      ctx.ellipse(0, ry + 4, 66 - Math.abs(row) * 8, 9, 0, 0, TWO_PI);
      ctx.fill();
      for (var k = -5; k <= 5; k++) {
        var kx = k * 11;
        if (Math.abs(kx) > 62 - Math.abs(row) * 8) continue;
        ctx.fillStyle = (k + row) % 2 === 0 ? '#8B70CC' : '#A992E2';
        ctx.beginPath();
        ctx.ellipse(kx + sway, ry - 4, 4.5, 9, sway * 0.04, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = '#CFC0F2';
        ctx.beginPath();
        ctx.arc(kx + sway, ry - 10, 2.5, 0, TWO_PI);
        ctx.fill();
      }
    }
    // Arched bamboo wind chime frame
    ctx.strokeStyle = '#C4A86B';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -6);
    ctx.lineTo(-32, -62);
    ctx.quadraticCurveTo(0, -76, 32, -62);
    ctx.lineTo(36, -6);
    ctx.stroke();
    var cCols = ['#B9DCE8', '#F2C1CF', '#FCE9B6', '#A9D5BA', '#C9B4EE'];
    for (var ch = 0; ch < 5; ch++) {
      var cx = -20 + ch * 10;
      var cSw = Math.sin(timeSec * 2.6 + ch * 0.7) * 4;
      ctx.strokeStyle = '#E8DFC8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, -64);
      ctx.lineTo(cx + cSw, -44);
      ctx.stroke();
      ctx.fillStyle = cCols[ch];
      ctx.fillRect(cx + cSw - 2.5, -44, 5, 16 + (ch % 2) * 5);
    }
    ctx.restore();
  }

  function drawStargazerDeck(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Elevated weathered timber deck
    ctx.fillStyle = '#5F4834';
    ctx.fillRect(-62, 16, 124, 14);
    ctx.fillStyle = '#8F6F50';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-64, -28, 128, 48, 8) : ctx.rect(-64, -28, 128, 48);
    ctx.fill();
    for (var p = -22; p < 18; p += 10) {
      ctx.strokeStyle = 'rgba(72, 50, 32, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-60, p);
      ctx.lineTo(60, p);
      ctx.stroke();
    }
    // Compass rose inlaid brass medallion
    ctx.strokeStyle = '#DFC072';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -4, 18, 0, TWO_PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(223, 192, 114, 0.5)';
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(4, -4); ctx.lineTo(0, 12); ctx.lineTo(-4, -4); ctx.closePath();
    ctx.moveTo(-16, -4); ctx.lineTo(0, 0); ctx.lineTo(16, -4); ctx.lineTo(0, -8); ctx.closePath();
    ctx.fill();

    // Railing posts with warm string light glow
    ctx.strokeStyle = '#6E5238';
    ctx.lineWidth = 4;
    ctx.strokeRect(-62, -46, 124, 22);
    for (var l = -50; l <= 50; l += 25) {
      ctx.fillStyle = '#FCE6A4';
      ctx.beginPath();
      ctx.arc(l, -42, 3.2, 0, TWO_PI);
      ctx.fill();
    }

    // Rotating brass telescope on tripod
    var aim = -0.45 + Math.sin(timeSec * 0.45) * 0.14;
    ctx.strokeStyle = '#5B4534';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, -26); ctx.lineTo(10, 4);
    ctx.moveTo(22, -26); ctx.lineTo(34, 4);
    ctx.moveTo(22, -26); ctx.lineTo(22, 6);
    ctx.stroke();
    ctx.save();
    ctx.translate(22, -28);
    ctx.rotate(aim);
    ctx.fillStyle = '#D4AF5A';
    ctx.fillRect(-18, -5, 36, 10);
    ctx.fillStyle = '#F6DC8C';
    ctx.fillRect(-14, -3, 28, 3);
    ctx.fillStyle = '#B9DCE8';
    ctx.beginPath();
    ctx.ellipse(19, 0, 3, 6, 0, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    lightList.push({ type: 'pearl', x: x + 38, y: y - 36, r: 68, a: 0.34 });
    lightList.push({ type: 'warm', x: x, y: y - 42, r: 88, a: 0.32 });
  }

  function drawCherryPicnic(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Red-and-cream checkered picnic blanket
    ctx.fillStyle = '#FFF5EE';
    ctx.fillRect(-52, -16, 104, 52);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-52, -16, 104, 52);
    ctx.clip();
    ctx.fillStyle = 'rgba(218, 102, 114, 0.35)';
    for (var bx = -52; bx < 52; bx += 18) ctx.fillRect(bx, -16, 9, 52);
    for (var by = -16; by < 36; by += 16) ctx.fillRect(-52, by, 104, 8);
    ctx.restore();
    // Wicker basket & peeking treats
    ctx.fillStyle = '#B88D5B';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-24, -6, 30, 22, 5) : ctx.rect(-24, -6, 30, 22);
    ctx.fill();
    ctx.strokeStyle = '#7E5A32';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-9, -6, 12, Math.PI, TWO_PI);
    ctx.stroke();
    ctx.fillStyle = '#FAF3E4';
    ctx.fillRect(-20, -9, 12, 6);
    // Folded cream cushion & fallen petals
    ctx.fillStyle = '#F7E7CA';
    ctx.beginPath();
    ctx.ellipse(24, 12, 16, 10, 0.2, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#F7C2D0';
    for (var pt = 0; pt < 9; pt++) {
      ctx.beginPath();
      ctx.ellipse(-42 + pt * 11, -10 + Math.sin(pt * 2.1) * 18, 3.2, 2.0, pt, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawIsletPlinth(x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Carved mossy stone heart plinth
    ctx.fillStyle = '#A8A294';
    ctx.beginPath();
    ctx.ellipse(0, 6, 26, 12, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#C9C2B2';
    ctx.fillRect(-16, -24, 32, 30);
    // Heart emblem carved
    ctx.fillStyle = '#E8A8AE';
    ctx.beginPath();
    ctx.arc(-4, -10, 4, 0, TWO_PI);
    ctx.arc(4, -10, 4, 0, TWO_PI);
    ctx.moveTo(-7.6, -8.8); ctx.lineTo(0, -1); ctx.lineTo(7.6, -8.8);
    ctx.fill();
    // Ornate glowing lantern cradle on top
    var pulse = 0.8 + 0.2 * Math.sin(timeSec * 2.4);
    ctx.strokeStyle = '#736B5E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -24); ctx.quadraticCurveTo(0, -48, 12, -24);
    ctx.stroke();
    ctx.fillStyle = '#FFF5CC';
    ctx.beginPath();
    ctx.arc(0, -34, 8 * pulse, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
    lightList.push({ type: 'pearl', x: x, y: y - 34, r: 120 * pulse, a: 0.62 });
    lightList.push({ type: 'warm', x: x, y: y - 34, r: 68, a: 0.34 });
  }

  function drawRoseBower(x, y, lm) {
    var ring = (lm && lm.hedgeRing) || null;
    var rx = (ring && ring.radius) || 128;
    var segR = (ring && ring.segR) || 16;
    var gapHalf = (ring && ring.gapHalfAngle) || 0.62;
    var startAng = Math.PI + gapHalf;
    var endAng = Math.PI * 3 - gapHalf;
    var hedgePts = 20;

    ctx.save();
    ctx.translate(x, y);
    // Sunlit flagstone patio floor matching the real 128px hedge ring
    ctx.fillStyle = 'rgba(232, 224, 200, 0.52)';
    ctx.beginPath();
    ctx.arc(0, 0, rx - 10, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 236, 214, 0.62)';
    ctx.beginPath();
    ctx.ellipse(4, 4, 68, 56, 0, 0, TWO_PI);
    ctx.fill();
    // Blooming rose hedge aligned 1:1 with the 20 solid collision hedges (R=128, r=16)
    for (var i = 0; i < hedgePts; i++) {
      var ang = lerp(startAng, endAng, i / (hedgePts - 1));
      var hx = Math.cos(ang) * rx;
      var hy = Math.sin(ang) * rx;
      ctx.fillStyle = '#386C46';
      ctx.beginPath();
      ctx.arc(hx, hy, segR + 9, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#589458';
      ctx.beginPath();
      ctx.arc(hx - 2, hy - 3, segR + 3, 0, TWO_PI);
      ctx.fill();
      // Blooming rose buds
      ctx.fillStyle = i % 3 === 0 ? '#E67C92' : (i % 3 === 1 ? '#F7C2CC' : '#FFF4E6');
      ctx.beginPath();
      ctx.arc(hx - 5, hy - 6, 5, 0, TWO_PI);
      ctx.arc(hx + 6, hy + 2, 4.2, 0, TWO_PI);
      ctx.fill();
    }
    // Delicate floral welcome tufts flanking the wide west entrance gap
    for (var side = -1; side <= 1; side += 2) {
      var gAng = Math.PI + side * (gapHalf - 0.04);
      var gx = Math.cos(gAng) * rx;
      var gy = Math.sin(gAng) * rx;
      ctx.fillStyle = '#F7C2CC';
      ctx.beginPath();
      ctx.arc(gx - 6, gy - 4, 5.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#E67C92';
      ctx.beginPath();
      ctx.arc(gx - 2, gy + 5, 4.4, 0, TWO_PI);
      ctx.fill();
    }
    // Mossy stone sundial in center
    ctx.fillStyle = '#ABA496';
    ctx.beginPath();
    ctx.ellipse(8, 12, 16, 9, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#CFC8B8';
    ctx.fillRect(-1, -14, 18, 26);
    ctx.fillStyle = '#E6DEC8';
    ctx.beginPath();
    ctx.ellipse(8, -14, 18, 10, 0, 0, TWO_PI);
    ctx.fill();
    // Brass gnomon & shadow shifting subtly with mood
    ctx.strokeStyle = 'rgba(48, 52, 42, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, -14);
    ctx.lineTo(8 + moodCur.shadowSkew * 14, -12);
    ctx.stroke();
    ctx.fillStyle = '#D4AF5A';
    ctx.beginPath();
    ctx.moveTo(8, -14);
    ctx.lineTo(14, -22);
    ctx.lineTo(11, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- Pickable Wildflowers, Dandelions & Lantern Props ---
  function drawWildflower(fl) {
    var st = FLOWER_STYLES[fl.species] || FLOWER_STYLES.daisy;
    var sway = Math.sin(timeSec * 2.1 + fl.x * 0.04) * 2.0;
    ctx.save();
    ctx.translate(fl.x, fl.y);
    // Stem & leaves
    ctx.strokeStyle = '#538C4D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(sway * 0.5, -8, sway, -14);
    ctx.stroke();
    ctx.fillStyle = '#6FA85E';
    ctx.beginPath();
    ctx.ellipse(-4, -3, 4.5, 2.2, -0.5, 0, TWO_PI);
    ctx.ellipse(4, -5, 4.5, 2.2, 0.5, 0, TWO_PI);
    ctx.fill();

    ctx.translate(sway, -15);
    if (fl.species === 'lavender') {
      for (var k = 0; k < 4; k++) {
        ctx.fillStyle = k % 2 === 0 ? st.petal : st.center;
        ctx.beginPath();
        ctx.ellipse((k % 2 === 0 ? -1.5 : 1.5), -k * 3.5, 3.2, 2.6, 0, 0, TWO_PI);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = st.petal;
      for (var p = 0; p < st.count; p++) {
        var ang = (p / st.count) * TWO_PI;
        ctx.beginPath();
        ctx.ellipse(Math.cos(ang) * st.r * 0.72, Math.sin(ang) * st.r * 0.72, st.r * 0.45, st.r * 0.25, ang, 0, TWO_PI);
        ctx.fill();
      }
      ctx.fillStyle = st.center;
      ctx.beginPath();
      ctx.arc(0, 0, st.r * 0.34, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDandelion(dl, state) {
    var blown = isBlown(state, dl.id);
    var sway = Math.sin(timeSec * 1.9 + dl.x * 0.05) * 2.2;
    ctx.save();
    ctx.translate(dl.x, dl.y);
    ctx.strokeStyle = '#618F50';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(sway * 0.5, -10, sway, -20);
    ctx.stroke();
    if (!blown) {
      ctx.fillStyle = 'rgba(255, 253, 248, 0.85)';
      ctx.beginPath();
      ctx.arc(sway, -22, 8.5, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 234, 222, 0.9)';
      ctx.lineWidth = 1;
      for (var s = 0; s < 8; s++) {
        var a = (s / 8) * TWO_PI;
        ctx.beginPath();
        ctx.moveTo(sway, -22);
        ctx.lineTo(sway + Math.cos(a) * 10, -22 + Math.sin(a) * 10);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#A89D82';
      ctx.beginPath();
      ctx.arc(sway, -21, 2.5, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLanternProp(lp) {
    var sw = Math.sin(timeSec * 1.6 + lp.x * 0.03) * 1.5;
    ctx.save();
    ctx.translate(lp.x, lp.y);
    if (lp.style === 'jar' || lp.kind === 'jar' || lp.kind === 'ground') {
      drawShadow(0, 3, 10, 5, moodCur.shadowA);
      ctx.fillStyle = 'rgba(255, 238, 178, 0.9)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-6, -12, 12, 14, 3) : ctx.rect(-6, -12, 12, 14);
      ctx.fill();
      ctx.fillStyle = '#7C6248';
      ctx.fillRect(-5, -15, 10, 3);
      lightList.push({ type: 'warm', x: lp.x, y: lp.y - 6, r: 78, a: 0.44 });
    } else if (lp.kind === 'stone') {
      drawShadow(0, 4, 12, 6, moodCur.shadowA);
      ctx.fillStyle = '#9F9B8E';
      ctx.fillRect(-5, -14, 10, 16);
      ctx.fillStyle = '#C4BEB0';
      ctx.fillRect(-8, -24, 16, 10);
      ctx.fillStyle = '#FFE4A0';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-4.5, -22, 9, 7, 2) : ctx.rect(-4.5, -22, 9, 7);
      ctx.fill();
      ctx.fillStyle = '#8F8A7D';
      ctx.beginPath();
      ctx.moveTo(-11, -24);
      ctx.lineTo(0, -32);
      ctx.lineTo(11, -24);
      ctx.closePath();
      ctx.fill();
      lightList.push({ type: 'warm', x: lp.x, y: lp.y - 18, r: 92, a: 0.48 });
    } else {
      ctx.strokeStyle = '#6E5035';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -42);
      ctx.quadraticCurveTo(0, -52, 12, -46);
      ctx.stroke();
      ctx.fillStyle = '#FFE4A0';
      ctx.beginPath();
      ctx.ellipse(12 + sw, -38, 6, 8, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#5E442F';
      ctx.beginPath();
      ctx.arc(12 + sw, -46, 6.5, Math.PI, TWO_PI);
      ctx.fill();
      lightList.push({ type: 'warm', x: lp.x + 12, y: lp.y - 38, r: 108, a: 0.50 });
    }
    ctx.restore();
  }

  // --- Articulated Bunnies (All 10 with Signature Accessories) ---
  function drawBunny(b) {
    var def = BUNNY_DEFAULTS[b.id] || BUNNY_DEFAULTS.pip;
    var coat = b.coat || def.coat;
    var accent = b.accent || b.earInner || def.accent;
    var earTip = b.earTip || b.coatShade || def.earTip;
    var acc = b.accessory || def.accessory;
    var hopZ = b.hopZ || 0;
    var sqX = b.squashX || 1;
    var sqY = b.squashY || 1;
    var flip = (b.facing === 'left' || b.facing < 0) ? -1 : 1;
    var earWag = Math.sin(timeSec * 3.1 + (b.earPhase || 0)) * 0.14;
    var isBlinking = b.blinkTimer > 0 && b.blinkTimer < 0.14;
    var isRest = b.state === 'rest';

    // Contact shadow anchored to ground
    var shadowScale = clamp(1 - hopZ / 55, 0.55, 1.0);
    drawShadow(b.x, b.y + 4, 15 * shadowScale, 8 * shadowScale, moodCur.shadowA * shadowScale);

    ctx.save();
    ctx.translate(b.x, b.y - hopZ);
    ctx.scale(sqX * flip, sqY * (isRest ? 0.86 : 1));

    // Tiny cotton tail
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(-13, -4, 5.2, 0, TWO_PI);
    ctx.fill();

    // Rounded velvet torso
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-2, -6, 13.5, 11, -0.08, 0, TWO_PI);
    ctx.fill();

    // Dutch fur belt for Biscuit
    if (acc === 'dutch') {
      ctx.fillStyle = '#FAF5EB';
      ctx.beginPath();
      ctx.ellipse(2, -6, 7, 10.5, 0, 0, TWO_PI);
      ctx.fill();
    }

    // Little front paws
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.ellipse(7, 2, 4.2, 2.8, 0, 0, TWO_PI);
    ctx.ellipse(-6, 3, 4.6, 2.8, 0, 0, TWO_PI);
    ctx.fill();

    // Head
    ctx.save();
    ctx.translate(7, -16 + (isRest ? 3 : 0));

    // Back ear
    ctx.save();
    ctx.rotate(-0.28 + earWag * 0.8);
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-4, -13, 4.6, 12, -0.1, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = earTip;
    ctx.beginPath();
    ctx.ellipse(-4, -20, 3.3, 4.8, -0.1, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(-3.6, -12, 2.3, 7.6, -0.1, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Front ear
    ctx.save();
    ctx.rotate(0.14 - earWag);
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(2, -13, 4.8, 12.6, 0.1, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = earTip;
    ctx.beginPath();
    ctx.ellipse(2.6, -21, 3.4, 4.8, 0.1, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(2.2, -12, 2.4, 8, 0.1, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Plump head oval
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.6, 9.2, 0, 0, TWO_PI);
    ctx.fill();

    // Rosy cheek blush
    ctx.fillStyle = 'rgba(242, 165, 162, 0.55)';
    ctx.beginPath();
    ctx.ellipse(3.6, 2.8, 3.0, 1.9, 0, 0, TWO_PI);
    ctx.fill();

    // Eye (blinking or glossy dark)
    if (isBlinking || isRest) {
      ctx.strokeStyle = '#3B2F28';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(4.2, -1, 2.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#342720';
      ctx.beginPath();
      ctx.arc(4.4, -1.2, 2.1, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(5.1, -2.0, 0.8, 0, TWO_PI);
      ctx.fill();
    }

    // Pink nose
    ctx.fillStyle = '#E89298';
    ctx.beginPath();
    ctx.arc(9.4, 1.4, 1.6, 0, TWO_PI);
    ctx.fill();

    // Signature accessories!
    if (acc === 'bowtie') {
      ctx.fillStyle = '#8CCBB0';
      ctx.beginPath();
      ctx.moveTo(2, 8); ctx.lineTo(-3, 5); ctx.lineTo(-3, 11); ctx.closePath();
      ctx.moveTo(2, 8); ctx.lineTo(7, 5); ctx.lineTo(7, 11); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5FA387';
      ctx.beginPath();
      ctx.arc(2, 8, 2.0, 0, TWO_PI);
      ctx.fill();
    } else if (acc === 'daisy') {
      ctx.fillStyle = '#FFFDF5';
      for (var dp = 0; dp < 6; dp++) {
        var da = (dp / 6) * TWO_PI;
        ctx.beginPath();
        ctx.arc(-4 + Math.cos(da) * 3.2, -7 + Math.sin(da) * 3.2, 1.8, 0, TWO_PI);
        ctx.fill();
      }
      ctx.fillStyle = '#F2C04C';
      ctx.beginPath();
      ctx.arc(-4, -7, 1.9, 0, TWO_PI);
      ctx.fill();
    } else if (acc === 'glasses') {
      ctx.strokeStyle = '#C99B3E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(4.2, -1, 4.1, 0, TWO_PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.2, -1);
      ctx.lineTo(-5, -2.5);
      ctx.stroke();
    } else if (acc === 'scarf') {
      ctx.fillStyle = '#D98E94';
      ctx.beginPath();
      ctx.ellipse(0, 7.8, 7.5, 2.8, 0, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, 8);
      ctx.lineTo(-10 - Math.sin(timeSec * 3.2) * 2, 16);
      ctx.lineTo(-5, 16);
      ctx.closePath();
      ctx.fill();
    } else if (acc === 'acorn') {
      ctx.fillStyle = '#B87B44';
      ctx.beginPath();
      ctx.arc(2, 9.5, 3.0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#6E4524';
      ctx.beginPath();
      ctx.arc(2, 8.2, 3.2, Math.PI, TWO_PI);
      ctx.fill();
    } else if (acc === 'petals') {
      ctx.fillStyle = '#F4A6BE';
      ctx.beginPath();
      ctx.ellipse(-2, -8, 4, 2.3, -0.3, 0, TWO_PI);
      ctx.ellipse(3, -8.5, 3.4, 2.0, 0.4, 0, TWO_PI);
      ctx.fill();
    } else if (acc === 'lavender') {
      ctx.fillStyle = '#9E84DA';
      ctx.beginPath();
      ctx.ellipse(-3.5, -10, 2.5, 5, -0.5, 0, TWO_PI);
      ctx.fill();
    } else if (acc === 'leaf') {
      ctx.fillStyle = '#6DA660';
      ctx.beginPath();
      ctx.ellipse(-1, -9, 5.5, 2.6, -0.35, 0, TWO_PI);
      ctx.fill();
    } else if (acc === 'silver') {
      // Soft moonlight shimmer halo on Luna
      ctx.strokeStyle = 'rgba(218, 232, 255, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -1, 13, 0, TWO_PI);
      ctx.stroke();
    }

    ctx.restore(); // end head
    ctx.restore(); // end bunny

    // Luna's tiny orbiting blue-gold firefly buddy
    if (acc === 'silver') {
      var lx = b.x + Math.cos(timeSec * 2.2) * 24;
      var ly = b.y - 26 + Math.sin(timeSec * 3.1) * 8;
      ctx.fillStyle = '#FFF6C8';
      ctx.beginPath();
      ctx.arc(lx, ly, 2.6, 0, TWO_PI);
      ctx.fill();
      lightList.push({ type: 'mint', x: lx, y: ly, r: 44, a: 0.48 });
    }

    // Mochi's floating clover pips (hint for 2-pat burrow door)
    if (b.id === 'mochi' && b.cloverPips > 0 && b.cloverPips < 3) {
      for (var cp = 0; cp < 2; cp++) {
        var cpx = b.x - 9 + cp * 18;
        var cpy = b.y - 52 + Math.sin(timeSec * 3 + cp) * 2;
        ctx.fillStyle = cp < b.cloverPips ? '#8CCBB0' : 'rgba(255,255,255,0.45)';
        ctx.strokeStyle = '#3B6F4A';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cpx, cpy, 4.8, 0, TWO_PI);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Cute speech bubble above bunny
    if (b.bubbleText && b.bubbleTimer > 0) {
      drawSpeechBubble(b.x, b.y - 56 - hopZ, b.bubbleText, clamp(b.bubbleTimer * 2.5, 0, 1));
    }
  }

  function drawSpeechBubble(x, y, text, alpha) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.font = '600 12.5px Georgia, serif';
    var w = Math.max(48, Math.min(240, ctx.measureText(text).width + 22));
    var h = 28;
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#C9B796';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - w * 0.5, y - h, w, h, 10) : ctx.rect(x - w * 0.5, y - h, w, h);
    ctx.fill();
    ctx.stroke();
    // Tail triangle
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 1);
    ctx.lineTo(x + 6, y - 1);
    ctx.lineTo(x, y + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3D352C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - h * 0.5 + 1);
    ctx.restore();
  }

  // --- Explorer Character (Dipti's Avatar + 3-Segment Scarf + Living Flower Crown) ---
  function drawExplorer(p) {
    var moving = Math.hypot(p.vx || 0, p.vy || 0) > 8;
    var bob = moving ? Math.abs(Math.sin(p.stepPhase || 0)) * 4.5 : Math.sin(timeSec * 2.0) * 1.2;
    var sit = !!p.sitMode;
    var face = (p.facing === 'left') ? -1 : 1;
    var crownTier = p.crownTier || 0;

    drawShadow(p.x, p.y + 4, 17, 9, moodCur.shadowA * 1.05);

    // 3-segment trailing sage scarf drawn behind body
    if (p.scarfPts && p.scarfPts.length >= 3) {
      ctx.save();
      ctx.strokeStyle = '#6FA38A';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 24 - bob);
      for (var sp = 0; sp < p.scarfPts.length; sp++) {
        ctx.lineTo(p.scarfPts[sp].x, p.scarfPts[sp].y - 18 + sp * 2);
      }
      ctx.stroke();
      ctx.strokeStyle = '#9BC8AE';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(p.x, p.y + (sit ? 5 : -bob));

    // Tiny boots / feet stepping
    var footSwing = moving ? Math.sin(p.stepPhase || 0) * 5 : 0;
    ctx.fillStyle = '#6E4C37';
    ctx.beginPath();
    ctx.ellipse(-5 + footSwing, 1, 4.2, 2.8, 0, 0, TWO_PI);
    ctx.ellipse(5 - footSwing, 1, 4.2, 2.8, 0, 0, TWO_PI);
    ctx.fill();

    // Warm cream cloak / cardigan skirt
    ctx.fillStyle = '#F7EFE0';
    ctx.strokeStyle = '#C7B89E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.quadraticCurveTo(-15, -6, -13, sit ? 2 : -1);
    ctx.lineTo(13, sit ? 2 : -1);
    ctx.quadraticCurveTo(15, -6, 10, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sage trim ribbon
    ctx.strokeStyle = '#7FB094';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.quadraticCurveTo(0, 0, 12, -3);
    ctx.stroke();

    // Scarf collar around shoulders
    ctx.fillStyle = '#7FAF96';
    ctx.beginPath();
    ctx.ellipse(0, -24, 10.5, 4.2, 0, 0, TWO_PI);
    ctx.fill();

    // Head
    ctx.save();
    ctx.translate(0, -35);
    // Swaying chestnut hair back
    var hSway = Math.sin(timeSec * 2.2) * 1.4 - (p.vx || 0) * 0.015;
    ctx.fillStyle = '#5B3D2E';
    ctx.beginPath();
    ctx.ellipse(hSway, 2, 12.6, 12.8, 0, 0, TWO_PI);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-face * 5 + hSway, 8, 7.5, 7, 0, 0, TWO_PI);
    ctx.fill();

    // Warm skin face
    ctx.fillStyle = '#F2CDB2';
    ctx.beginPath();
    ctx.arc(face * 1.6, 1, 9.8, 0, TWO_PI);
    ctx.fill();
    // Hair bangs
    ctx.fillStyle = '#6A4735';
    ctx.beginPath();
    ctx.arc(0, -2, 11.4, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(face * 4, -5, 6.2, 3.8, face * 0.25, 0, TWO_PI);
    ctx.fill();

    // Rosy cheeks & eyes
    ctx.fillStyle = 'rgba(232, 146, 146, 0.45)';
    ctx.beginPath();
    ctx.ellipse(face * 5.2, 3.4, 2.5, 1.5, 0, 0, TWO_PI);
    ctx.ellipse(face * -2.2, 3.4, 2.2, 1.5, 0, 0, TWO_PI);
    ctx.fill();
    if (sit) {
      ctx.strokeStyle = '#3B2C24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(face * 4.5, 1.2, 2.0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#362720';
      ctx.beginPath();
      ctx.arc(face * 4.6, 0.8, 1.6, 0, TWO_PI);
      ctx.arc(face * -1.2, 0.8, 1.4, 0, TWO_PI);
      ctx.fill();
    }

    // Living Flower Crown blooming by secret progress (0..4)
    // Tier 0: delicate sprig; 1: +daisies; 2: +blossom; 3: +lavender/buttercup; 4: golden firefly wreath!
    ctx.strokeStyle = '#689E5D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -5, 10.6, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.fillStyle = '#7FB66E';
    ctx.beginPath();
    ctx.ellipse(-7, -9, 3.8, 2.0, -0.5, 0, TWO_PI);
    ctx.fill();
    if (crownTier >= 1) {
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath(); ctx.arc(-4, -12, 3.2, 0, TWO_PI); ctx.fill();
      ctx.fillStyle = '#F2C14C';
      ctx.beginPath(); ctx.arc(-4, -12, 1.5, 0, TWO_PI); ctx.fill();
    }
    if (crownTier >= 2) {
      ctx.fillStyle = '#F4A6BE';
      ctx.beginPath(); ctx.arc(4, -12.5, 3.4, 0, TWO_PI); ctx.fill();
      ctx.fillStyle = '#FFF0F4';
      ctx.beginPath(); ctx.arc(4, -12.5, 1.4, 0, TWO_PI); ctx.fill();
    }
    if (crownTier >= 3) {
      ctx.fillStyle = '#A68CE0';
      ctx.beginPath(); ctx.arc(-9, -8.5, 2.8, 0, TWO_PI); ctx.fill();
      ctx.fillStyle = '#F8D856';
      ctx.beginPath(); ctx.arc(9, -8.5, 2.8, 0, TWO_PI); ctx.fill();
    }
    if (crownTier >= 4) {
      ctx.fillStyle = '#FFE899';
      for (var wf = 0; wf < 3; wf++) {
        var wa = timeSec * 2.5 + wf * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(wa) * 14, -14 + Math.sin(wa * 1.5) * 3, 2.0, 0, TWO_PI);
        ctx.fill();
      }
      lightList.push({ type: 'warm', x: p.x, y: p.y - 46, r: 74, a: 0.36 });
    }

    ctx.restore(); // end head
    ctx.restore(); // end player
  }

  // --- Drifting Balloon Sky Cameo ---
  function drawBalloonCameo(bal) {
    if (!bal || !bal.active) return;
    var bob = Math.sin(timeSec * 1.9 + (bal.bobPhase || 0)) * 8;
    var sc = (bal.scale || 1.0) * (bal.bounceTimer > 0 ? 1 + Math.sin(bal.bounceTimer * 24) * 0.14 : 1);
    var bx = bal.x;
    var by = bal.y + bob;

    // Ground shadow far below
    drawShadow(bx, by + 135, 24, 10, moodCur.shadowA * 0.55);

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(sc, sc);
    ctx.rotate(Math.sin(timeSec * 1.1) * 0.08);

    // Bobbing trailing ribbon
    ctx.strokeStyle = '#E8D5BA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.quadraticCurveTo(-8 + Math.sin(timeSec * 3.5) * 8, 52, 2 + Math.cos(timeSec * 2.8) * 10, 74);
    ctx.stroke();

    // Scalloped hem & gold tassel
    ctx.fillStyle = '#D4AF5A';
    ctx.beginPath();
    ctx.arc(0, 30, 4.5, 0, TWO_PI);
    ctx.fill();

    // 5-gore pastel glossy balloon
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 30, 0, 0, TWO_PI);
    ctx.clip();
    for (var g = 0; g < 5; g++) {
      ctx.fillStyle = BALLOON_GORES[g];
      ctx.fillRect(-30 + g * 12, -32, 13, 64);
    }
    // Gloss highlight
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(-10, -12, 6, 12, -0.35, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(130, 110, 96, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 30, 0, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();
  }

  // --- 7-Band Pastel Rainbow Arch spanning wildflower-bridge (12/12!) ---
  function drawRainbowArch(alpha) {
    if (alpha <= 0.01) return;
    var br = landmarkById['wildflower-bridge'] || { x: 1320, y: 1140 };
    var rx = br.x;
    var ry = br.y + 42;
    ctx.save();
    ctx.globalAlpha = clamp(alpha * moodCur.rainbowA, 0, 1);
    ctx.lineCap = 'round';
    for (var i = 0; i < RAINBOW_BANDS.length; i++) {
      var rad = 228 - i * 11;
      ctx.strokeStyle = RAINBOW_BANDS[i];
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Pooled Particles Layer ---
  function drawParticles(state) {
    var ps = state && state.particles;
    if (!ps) return;

    // Ground footsteps
    if (ps.footsteps) {
      for (var fs = 0; fs < ps.footsteps.length; fs++) {
        var f = ps.footsteps[fs];
        if (!f || !f.active) continue;
        ctx.fillStyle = 'rgba(62, 92, 54,' + (f.alpha * 0.25).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(f.x, f.y, 4.5, 2.4, f.angle || 0, 0, TWO_PI);
        ctx.fill();
      }
    }

    // Water ripples
    if (ps.ripples) {
      for (var rp = 0; rp < ps.ripples.length; rp++) {
        var r = ps.ripples[rp];
        if (!r || !r.active) continue;
        ctx.strokeStyle = 'rgba(248, 254, 252,' + (r.alpha * 0.65).toFixed(3) + ')';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.r, r.r * 0.62, 0, 0, TWO_PI);
        ctx.stroke();
      }
    }

    // Curling smoke puffs
    if (ps.smoke) {
      for (var sm = 0; sm < ps.smoke.length; sm++) {
        var s = ps.smoke[sm];
        if (!s || !s.active) continue;
        ctx.fillStyle = 'rgba(250, 248, 242,' + (s.alpha * 0.55).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r || 6, 0, TWO_PI);
        ctx.fill();
      }
    }

    // Falling petals
    if (ps.petals) {
      for (var pt = 0; pt < ps.petals.length; pt++) {
        var p = ps.petals[pt];
        if (!p || !p.active) continue;
        ctx.save();
        ctx.globalAlpha = clamp(p.alpha, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color || '#F7C2D0';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r || 4, (p.r || 4) * 0.58, 0, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
    }

    // Dandelion seeds
    if (ps.seeds) {
      for (var sd = 0; sd < ps.seeds.length; sd++) {
        var se = ps.seeds[sd];
        if (!se || !se.active) continue;
        ctx.save();
        ctx.globalAlpha = clamp(se.alpha, 0, 1);
        ctx.strokeStyle = 'rgba(255,253,246,0.92)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(se.x, se.y);
        ctx.lineTo(se.x - 4, se.y - 6);
        ctx.moveTo(se.x, se.y);
        ctx.lineTo(se.x + 4, se.y - 6);
        ctx.moveTo(se.x, se.y);
        ctx.lineTo(se.x, se.y + 4);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Butterflies
    if (ps.butterflies) {
      for (var bf = 0; bf < ps.butterflies.length; bf++) {
        var b = ps.butterflies[bf];
        if (!b || !b.active) continue;
        var flap = Math.abs(Math.sin(timeSec * 12 + (b.phase || 0)));
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate((b.angle || 0) * 0.2);
        ctx.fillStyle = b.color || '#F9DA84';
        ctx.beginPath();
        ctx.ellipse(-3, 0, 4.5 * flap + 1, 3.6, -0.3, 0, TWO_PI);
        ctx.ellipse(3, 0, 4.5 * flap + 1, 3.6, 0.3, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
    }

    // Confetti
    if (ps.confetti) {
      for (var cf = 0; cf < ps.confetti.length; cf++) {
        var c = ps.confetti[cf];
        if (!c || !c.active) continue;
        ctx.save();
        ctx.globalAlpha = clamp(c.alpha, 0, 1);
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot || 0);
        ctx.fillStyle = c.color || '#F4A599';
        ctx.fillRect(-3.5, -2, 7, 4);
        ctx.restore();
      }
    }

    // Floating hearts
    if (ps.hearts) {
      for (var ht = 0; ht < ps.hearts.length; ht++) {
        var h = ps.hearts[ht];
        if (!h || !h.active) continue;
        ctx.save();
        ctx.globalAlpha = clamp(h.alpha, 0, 1);
        ctx.translate(h.x, h.y);
        var hs = (h.r || 6) / 6;
        ctx.scale(hs, hs);
        ctx.fillStyle = h.color || '#EC8894';
        ctx.beginPath();
        ctx.arc(-2.6, -2, 2.8, 0, TWO_PI);
        ctx.arc(2.6, -2, 2.8, 0, TWO_PI);
        ctx.moveTo(-5.2, -0.8); ctx.lineTo(0, 5.2); ctx.lineTo(5.2, -0.8);
        ctx.fill();
        ctx.restore();
      }
    }

    // Tiny floating musical notes
    if (ps.notes) {
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (var nt = 0; nt < ps.notes.length; nt++) {
        var n = ps.notes[nt];
        if (!n || !n.active) continue;
        ctx.save();
        ctx.globalAlpha = clamp(n.alpha, 0, 1);
        ctx.fillStyle = n.color || '#FFF3C4';
        ctx.fillText(n.glyph || '♪', n.x, n.y);
        ctx.restore();
      }
    }

    // Sparkles
    if (ps.sparkles) {
      var glintSp = ensureSprites().glintStar;
      for (var sk = 0; sk < ps.sparkles.length; sk++) {
        var sp = ps.sparkles[sk];
        if (!sp || !sp.active) continue;
        var sz = (sp.r || 7) * 2.2;
        ctx.globalAlpha = clamp(sp.alpha, 0, 1);
        ctx.drawImage(glintSp, sp.x - sz * 0.5, sp.y - sz * 0.5, sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    // Ambient Fireflies
    if (ps.fireflies) {
      var boost = moodCur.fireflyBoost;
      for (var ff = 0; ff < ps.fireflies.length; ff++) {
        var fi = ps.fireflies[ff];
        if (!fi || !fi.active) continue;
        var tw = 0.5 + 0.5 * Math.sin(timeSec * 3.4 + (fi.phase || 0));
        var a = clamp(tw * boost * (fi.alpha || 1), 0, 1);
        if (a < 0.08) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = fi.color || '#FFF5B8';
        ctx.beginPath();
        ctx.arc(fi.x, fi.y, 2.3, 0, TWO_PI);
        ctx.fill();
        if (a > 0.35) {
          lightList.push({ type: 'mint', x: fi.x, y: fi.y, r: 34, a: a * 0.42 });
        }
      }
      ctx.globalAlpha = 1;
    }

    // Floating sky lanterns + 12 rising crest lanterns
    drawSkyLanternList(state.lanterns);
    drawSkyLanternList(state.skyCrestLanterns);
  }

  function drawSkyLanternList(list) {
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      var ln = list[i];
      if (!ln || (ln.active === false)) continue;
      ctx.save();
      ctx.globalAlpha = clamp(ln.alpha !== undefined ? ln.alpha : 1, 0, 1);
      ctx.translate(ln.x, ln.y);
      var sc = ln.scale || 1.0;
      ctx.scale(sc, sc);
      ctx.fillStyle = ln.tint || '#FFE29C';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-8, -11, 16, 20, 5) : ctx.rect(-8, -11, 16, 20);
      ctx.fill();
      ctx.fillStyle = '#FFF9DF';
      ctx.beginPath();
      ctx.ellipse(0, -1, 5, 7, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#C48A4A';
      ctx.fillRect(-5, 8, 10, 2.5);
      ctx.restore();
      lightList.push({ type: 'warm', x: ln.x, y: ln.y, r: 96 * sc, a: 0.56 * (ln.alpha !== undefined ? ln.alpha : 1) });
    }
  }

  // --- Soft edge vignette via 4 linear gradients (zero per-frame createRadialGradient!) ---
  function drawEdgeVignette(a) {
    if (a <= 0.01) return;
    var edgeX = viewW * 0.22;
    var edgeY = viewH * 0.22;
    var col = 'rgba(20, 32, 34,' + a.toFixed(3) + ')';
    var clr = 'rgba(20, 32, 34, 0)';

    var gL = ctx.createLinearGradient(0, 0, edgeX, 0);
    gL.addColorStop(0, col); gL.addColorStop(1, clr);
    ctx.fillStyle = gL; ctx.fillRect(0, 0, edgeX, viewH);

    var gR = ctx.createLinearGradient(viewW, 0, viewW - edgeX, 0);
    gR.addColorStop(0, col); gR.addColorStop(1, clr);
    ctx.fillStyle = gR; ctx.fillRect(viewW - edgeX, 0, edgeX, viewH);

    var gT = ctx.createLinearGradient(0, 0, 0, edgeY);
    gT.addColorStop(0, col); gT.addColorStop(1, clr);
    ctx.fillStyle = gT; ctx.fillRect(0, 0, viewW, edgeY);

    var gB = ctx.createLinearGradient(0, viewH, 0, viewH - edgeY);
    gB.addColorStop(0, col); gB.addColorStop(1, clr);
    ctx.fillStyle = gB; ctx.fillRect(0, viewH - edgeY, viewW, edgeY);
  }

  // --- Public API ---
  var WorldRender = {
    init: function (targetCanvas, worldData) {
      canvas = targetCanvas || null;
      ctx = canvas ? canvas.getContext('2d') : null;
      ensureSprites();
      world = worldData || null;
      treeFadeMap.clear();
      teahouseFade = 1.0;
      if (world) {
        sampleWorldMetadata(world);
        resetChunks();
        bakeInitialVisibleChunks();
      }
      return WorldRender;
    },

    rebuildForWorld: function (worldData) {
      world = worldData || null;
      treeFadeMap.clear();
      teahouseFade = 1.0;
      if (world) {
        sampleWorldMetadata(world);
        resetChunks();
        bakeInitialVisibleChunks();
      }
      return WorldRender;
    },

    resize: function (vw, vh, dpr) {
      viewW = Math.max(1, vw || 1280);
      viewH = Math.max(1, vh || 720);
      viewDpr = clamp(dpr || (root.devicePixelRatio || 1), 1, 2);
      if (canvas) {
        canvas.width = Math.round(viewW * viewDpr);
        canvas.height = Math.round(viewH * viewDpr);
        canvas.style.width = viewW + 'px';
        canvas.style.height = viewH + 'px';
      }
    },

    setCamera: function (x, y, zoom) {
      if (typeof x === 'number' && !isNaN(x)) cam.x = x;
      if (typeof y === 'number' && !isNaN(y)) cam.y = y;
      if (typeof zoom === 'number' && !isNaN(zoom) && zoom > 0.05) cam.zoom = zoom;
    },

    getCamera: function () {
      return { x: cam.x, y: cam.y, zoom: cam.zoom };
    },

    setMood: function (mode, discoveredCount, instant) {
      moodMode = mode || 'auto';
      var nextKey = resolveMoodKey(moodMode, discoveredCount);
      var targetVec = MOOD_VECTORS[nextKey];
      if (instant) {
        targetMoodKey = nextKey;
        moodFrom = cloneObj(targetVec);
        moodTo = cloneObj(targetVec);
        moodCur = cloneObj(targetVec);
        moodLerpT = 1.0;
      } else if (nextKey !== targetMoodKey) {
        targetMoodKey = nextKey;
        moodFrom = cloneObj(moodCur);
        moodTo = cloneObj(targetVec);
        moodLerpT = 0.0;
      }
    },

    getActiveMood: function () {
      return targetMoodKey;
    },

    screenToWorld: function (sx, sy) {
      return {
        x: (sx - viewW * 0.5) / cam.zoom + cam.x,
        y: (sy - viewH * 0.5) / cam.zoom + cam.y
      };
    },

    worldToScreen: function (wx, wy) {
      return {
        x: (wx - cam.x) * cam.zoom + viewW * 0.5,
        y: (wy - cam.y) * cam.zoom + viewH * 0.5
      };
    },

    render: function (state, dt) {
      if (!ctx || !canvas || !world) return;
      var safeDt = clamp(dt || 0.016, 0, 0.1);
      timeSec += safeDt;

      // Update mood crossfade vector smoothly (900ms easeInOutQuart)
      if (moodLerpT < 1.0) {
        moodLerpT = Math.min(1.0, moodLerpT + safeDt / MOOD_TRANSITION_SEC);
        var e = easeInOutQuart(moodLerpT);
        for (var k in moodTo) {
          if (Object.prototype.hasOwnProperty.call(moodTo, k)) {
            moodCur[k] = lerp(moodFrom[k], moodTo[k], e);
          }
        }
      }

      // Bake at most 1 remaining offscreen chunk during idle frames
      bakeOneIdleChunk();

      // Viewport world rectangle
      var halfW = (viewW * 0.5) / cam.zoom;
      var halfH = (viewH * 0.5) / cam.zoom;
      var minX = cam.x - halfW;
      var maxX = cam.x + halfW;
      var minY = cam.y - halfH;
      var maxY = cam.y + halfH;

      ctx.save();
      ctx.setTransform(viewDpr, 0, 0, viewDpr, 0, 0);

      // Fill outer margin gently if zoomed out during transition
      ctx.fillStyle = '#5E8E5A';
      ctx.fillRect(0, 0, viewW, viewH);

      // World camera transform
      ctx.save();
      ctx.translate(viewW * 0.5, viewH * 0.5);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      lightList.length = 0;

      // ============== LAYER 1: Offscreen Terrain Chunks + Animated Water ==============
      var cb = getVisibleChunkBounds();
      for (var r = cb.minRow; r <= cb.maxRow; r++) {
        for (var c = cb.minCol; c <= cb.maxCol; c++) {
          var ch = chunks[r * CHUNK_COLS + c];
          if (!ch.baked) bakeChunk(ch);
          if (ch.canvas) ctx.drawImage(ch.canvas, ch.x, ch.y);
        }
      }
      drawWaterOverlay(state);

      // Soft click-to-walk target ripple ring
      if (state && state.player && state.player.tapRipple && state.player.tapRipple.alpha > 0.02) {
        var tr = state.player.tapRipple;
        ctx.strokeStyle = 'rgba(255, 250, 232,' + tr.alpha.toFixed(3) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(tr.x, tr.y, tr.r, tr.r * 0.58, 0, 0, TWO_PI);
        ctx.stroke();
      }

      // Draw North & South timber bridges beneath actors so people walk cleanly OVER them!
      var bridges = world.bridges || [];
      for (var bi = 0; bi < bridges.length; bi++) {
        var br = bridges[bi];
        if (br.id === 'wildflower-bridge') continue;
        if (br.x + 150 < minX || br.x - 150 > maxX || br.y + 120 < minY || br.y - 120 > maxY) continue;
        drawTimberBridge(br);
      }

      // ============== LAYER 2: Y-Sorted Dynamic World ==============
      renderList.length = 0;
      var pad = 180;

      // Reeds
      for (var rd = 0; rd < cachedReeds.length; rd++) {
        var reed = cachedReeds[rd];
        if (reed.x >= minX - pad && reed.x <= maxX + pad && reed.y >= minY - pad && reed.y <= maxY + pad) {
          renderList.push({ sortY: reed.y, type: 'reed', item: reed });
        }
      }
      // Rocks (use full world.rocks so properties like moss/tint stay intact)
      var rocks = queryItems(world.rocks, minX, minY, maxX, maxY, pad);
      for (var rk = 0; rk < rocks.length; rk++) {
        renderList.push({ sortY: rocks[rk].y, type: 'rock', item: rocks[rk] });
      }
      // Bushes (use full world.bushes so hasFlowers stays intact)
      var bushes = queryItems(world.bushes, minX, minY, maxX, maxY, pad);
      for (var bs = 0; bs < bushes.length; bs++) {
        renderList.push({ sortY: bushes[bs].y, type: 'bush', item: bushes[bs] });
      }
      // Pickable flowers
      var flowers = queryItems(world.flowers, minX, minY, maxX, maxY, pad);
      for (var fl = 0; fl < flowers.length; fl++) {
        if (!isPicked(state, flowers[fl].id)) {
          renderList.push({ sortY: flowers[fl].y, type: 'flower', item: flowers[fl] });
        }
      }
      // Dandelion clocks
      var dands = queryItems(world.dandelions, minX, minY, maxX, maxY, pad);
      for (var dl = 0; dl < dands.length; dl++) {
        renderList.push({ sortY: dands[dl].y, type: 'dandelion', item: dands[dl] });
      }
      // Lantern props
      var lprops = queryItems(world.lanternProps, minX, minY, maxX, maxY, pad);
      for (var lp = 0; lp < lprops.length; lp++) {
        renderList.push({ sortY: lprops[lp].y, type: 'lanternProp', item: lprops[lp] });
      }
      // Trees (canopyGrid stores full tree objects; spatial culling padded wider for tall canopies)
      var trees = queryGridFiltered(world.canopyGrid, world.trees, null, minX, minY, maxX, maxY, pad + 80);
      for (var ti = 0; ti < trees.length; ti++) {
        renderList.push({ sortY: trees[ti].y, type: 'tree', item: trees[ti] });
      }
      // Landmarks (note wildflower-bridge sorts below people crossing on deck)
      for (var li = 0; li < cachedLandmarks.length; li++) {
        var lm = cachedLandmarks[li];
        if (lm.x >= minX - 240 && lm.x <= maxX + 240 && lm.y >= minY - 240 && lm.y <= maxY + 240) {
          var lSortY = lm.id === 'wildflower-bridge' ? (lm.y - 72) :
                       lm.id === 'cherry-picnic' ? (lm.y - 54) :
                       lm.id === 'stargazer-deck' ? (lm.y - 36) :
                       lm.id === 'cake-pavilion' ? (lm.y + 8) :
                       lm.id === 'rose-bower' ? (lm.y - 16) : lm.y;
          renderList.push({ sortY: lSortY, type: 'landmark', item: lm });
        }
      }
      // Bunnies
      if (state && state.bunnies) {
        for (var bn = 0; bn < state.bunnies.length; bn++) {
          var bun = state.bunnies[bn];
          if (bun.x >= minX - pad && bun.x <= maxX + pad && bun.y >= minY - pad && bun.y <= maxY + pad) {
            renderList.push({ sortY: bun.y + 2, type: 'bunny', item: bun });
          }
        }
      }
      // Explorer (Dipti)
      if (state && state.player) {
        renderList.push({ sortY: state.player.y + 3, type: 'player', item: state.player });
      }

      renderList.sort(function (a, b) {
        return a.sortY - b.sortY;
      });

      for (var ri = 0; ri < renderList.length; ri++) {
        var entry = renderList[ri];
        if (entry.type === 'reed') drawReedClump(entry.item);
        else if (entry.type === 'rock') drawRock(entry.item);
        else if (entry.type === 'bush') drawBush(entry.item);
        else if (entry.type === 'flower') drawWildflower(entry.item);
        else if (entry.type === 'dandelion') drawDandelion(entry.item, state);
        else if (entry.type === 'lanternProp') drawLanternProp(entry.item);
        else if (entry.type === 'tree') drawTree(entry.item, state, safeDt);
        else if (entry.type === 'landmark') {
          if (entry.item.id === 'mossy-teahouse') {
            drawMossyTeahouse(entry.item.x, entry.item.y, state, safeDt);
            if (!hasDiscovered(state, 'mossy-teahouse')) {
              drawSecretGlint(entry.item.x, entry.item.y, 'mossy-teahouse', state);
            }
          } else {
            drawLandmark(entry.item, state);
          }
        }
        else if (entry.type === 'bunny') drawBunny(entry.item);
        else if (entry.type === 'player') drawExplorer(entry.item);
      }

      // Floating world particles + sky lanterns + rainbow arch
      if (state) {
        drawParticles(state);
        if (state.balloonCameo && state.balloonCameo.active) {
          drawBalloonCameo(state.balloonCameo);
        }
        var rAlpha = (typeof state.rainbowAlpha === 'number')
          ? state.rainbowAlpha
          : (getDiscoveredCount(state) >= 12 ? 1.0 : 0.0);
        if (rAlpha > 0.01) drawRainbowArch(rAlpha);
      }

      ctx.restore(); // exit world camera transform

      // ============== LAYER 3: Atmospheric Mood Color Grade ==============
      if (moodCur.mulA > 0.005) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = rgbStr(64, 78, 128, clamp(moodCur.mulA, 0, 0.28));
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.restore();
      }
      if (moodCur.gradeA > 0.005) {
        ctx.fillStyle = rgbStr(moodCur.gradeR, moodCur.gradeG, moodCur.gradeB, moodCur.gradeA);
        ctx.fillRect(0, 0, viewW, viewH);
      }
      drawEdgeVignette(moodCur.vignetteA);

      // ============== LAYER 4: Pre-Cached Additive Radial Light Sprites ==============
      if (lightList.length > 0 && moodCur.glowScale > 0.05) {
        var spSet = ensureSprites();
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var lg = 0; lg < lightList.length; lg++) {
          var l = lightList[lg];
          var scPos = WorldRender.worldToScreen(l.x, l.y);
          var lr = l.r * cam.zoom;
          if (scPos.x + lr < 0 || scPos.x - lr > viewW || scPos.y + lr < 0 || scPos.y - lr > viewH) continue;
          var spr = l.type === 'mint' ? spSet.glowMint : (l.type === 'pearl' ? spSet.glowPearl : spSet.glowWarm);
          ctx.globalAlpha = clamp(l.a * moodCur.glowScale * 0.72, 0, 0.85);
          ctx.drawImage(spr, scPos.x - lr, scPos.y - lr, lr * 2, lr * 2);
        }
        ctx.restore();
      }

      // ============== LAYER 5: Sunbeam Shafts & Twinkling Stars ==============
      if (moodCur.sunbeamA > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        var beamBase = 'rgba(255, 240, 194,' + moodCur.sunbeamA.toFixed(3) + ')';
        ctx.fillStyle = beamBase;
        for (var sb = 0; sb < 3; sb++) {
          var sx = viewW * (0.18 + sb * 0.30) + Math.sin(timeSec * 0.18 + sb) * 24;
          var bw = viewW * (0.09 + (sb % 2) * 0.04);
          ctx.beginPath();
          ctx.moveTo(sx, -20);
          ctx.lineTo(sx + bw, -20);
          ctx.lineTo(sx + bw - viewH * 0.42, viewH + 20);
          ctx.lineTo(sx - viewH * 0.42, viewH + 20);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (moodCur.starA > 0.05) {
        ctx.save();
        var glintStar = ensureSprites().glintStar;
        for (var st = 0; st < cachedSkyStars.length; st++) {
          var star = cachedSkyStars[st];
          var tw2 = 0.45 + 0.55 * Math.sin(timeSec * star.speed + star.phase);
          var alpha = tw2 * moodCur.starA * (1 - star.v * 1.45) * 0.82;
          if (alpha <= 0.04) continue;
          var px = star.u * viewW;
          var py = star.v * viewH;
          if (star.r > 2.0) {
            ctx.globalAlpha = alpha;
            ctx.drawImage(glintStar, px - 6, py - 6, 12, 12);
          } else {
            ctx.fillStyle = 'rgba(255, 252, 236,' + alpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(px, py, star.r, 0, TWO_PI);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      ctx.restore(); // reset DPR transform
    },

    drawMinimap: function (miniCanvas, state) {
      if (!miniCanvas || !world) return;
      var mc = miniCanvas.getContext('2d');
      if (!mc) return;
      var mw = miniCanvas.width;
      var mh = miniCanvas.height;
      var wb = getWorldBounds();
      var sx = mw / wb.w;
      var sy = mh / wb.h;

      mc.clearRect(0, 0, mw, mh);

      // Warm parchment watercolor wash background
      var bgGrad = mc.createLinearGradient(0, 0, 0, mh);
      bgGrad.addColorStop(0, '#EFE6CE');
      bgGrad.addColorStop(1, '#E3D5B6');
      mc.fillStyle = bgGrad;
      mc.fillRect(0, 0, mw, mh);

      // Soft botanical grass wash inside inner map frame
      mc.save();
      mc.beginPath();
      mc.roundRect ? mc.roundRect(6, 6, mw - 12, mh - 12, 8) : mc.rect(6, 6, mw - 12, mh - 12);
      mc.clip();
      mc.fillStyle = '#B8CFA2';
      mc.fillRect(0, 0, mw, mh);

      // Biome watercolor blotches
      var biomes = world.biomes || (DW.Data && DW.Data.BIOMES) || [];
      for (var bi = 0; bi < biomes.length; bi++) {
        var bm = biomes[bi];
        var bmx = bm.cx !== undefined ? bm.cx : bm.x;
        var bmy = bm.cy !== undefined ? bm.cy : bm.y;
        var bmr = bm.rx || bm.r || bm.radius || 360;
        mc.fillStyle = 'rgba(134, 174, 114, 0.35)';
        mc.beginPath();
        mc.arc(bmx * sx, bmy * sy, bmr * sx, 0, TWO_PI);
        mc.fill();
      }

      // Winding paths
      var paths = extractPaths(world);
      mc.strokeStyle = '#EFE4C8';
      mc.lineWidth = Math.max(2, 34 * sx);
      mc.lineCap = 'round';
      mc.lineJoin = 'round';
      for (var pi = 0; pi < paths.length; pi++) {
        var pts = paths[pi].points;
        if (!pts || pts.length < 2) continue;
        mc.beginPath();
        mc.moveTo(pts[0].x * sx, pts[0].y * sy);
        for (var p = 1; p < pts.length; p++) mc.lineTo(pts[p].x * sx, pts[p].y * sy);
        mc.stroke();
      }

      // River & SE pond
      var samples = world.riverSamples || [];
      if (samples.length > 1) {
        mc.strokeStyle = '#6AAAB0';
        mc.lineWidth = Math.max(4, 114 * sx);
        mc.beginPath();
        mc.moveTo(samples[0].x * sx, samples[0].y * sy);
        for (var rs = 1; rs < samples.length; rs++) mc.lineTo(samples[rs].x * sx, samples[rs].y * sy);
        mc.stroke();
      }
      var pond = world.pond || (DW.Data && DW.Data.POND) || { x: 2180, y: 1960, rx: 280, ry: 195 };
      var islet = world.islet || (DW.Data && DW.Data.ISLET) || { x: 2210, y: 1975, rx: 92, ry: 76 };
      mc.fillStyle = '#6AAAB0';
      mc.beginPath();
      mc.ellipse(pond.x * sx, pond.y * sy, pond.rx * sx, pond.ry * sy, 0, 0, TWO_PI);
      mc.fill();
      mc.fillStyle = '#92BC7A';
      mc.beginPath();
      mc.ellipse(islet.x * sx, islet.y * sy, islet.rx * sx, islet.ry * sy, 0, 0, TWO_PI);
      mc.fill();

      // Tiny timber/stone bridges
      var bridges = world.bridges || [];
      mc.fillStyle = '#9C734B';
      for (var br = 0; br < bridges.length; br++) {
        mc.save();
        mc.translate(bridges[br].x * sx, bridges[br].y * sy);
        if (bridges[br].angle) mc.rotate(bridges[br].angle);
        var bw = Math.max(8, ((bridges[br].halfLen || 110) * 2) * sx);
        var bh = Math.max(4, ((bridges[br].halfW || 48) * 1.4) * sy);
        mc.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        mc.restore();
      }

      // All 10 bunnies as tiny cream dots
      if (state && state.bunnies) {
        mc.fillStyle = '#FFFDF5';
        mc.strokeStyle = 'rgba(92, 76, 58, 0.5)';
        mc.lineWidth = 0.8;
        for (var bn = 0; bn < state.bunnies.length; bn++) {
          mc.beginPath();
          mc.arc(state.bunnies[bn].x * sx, state.bunnies[bn].y * sy, 2.5, 0, TWO_PI);
          mc.fill();
          mc.stroke();
        }
      }

      // Cake Pavilion hub icon
      var cakeLm = landmarkById['cake-pavilion'] || { x: 1600, y: 1220 };
      mc.fillStyle = '#E88B98';
      mc.strokeStyle = '#FFFDF5';
      mc.lineWidth = 1.4;
      mc.beginPath();
      mc.arc(cakeLm.x * sx, cakeLm.y * sy, 4.5, 0, TWO_PI);
      mc.fill();
      mc.stroke();

      // 12 Secret pins (gold star if discovered, delicate '?' glint if undiscovered)
      var secrets = (world.secrets && world.secrets.length) ? world.secrets : DEFAULT_LANDMARKS;
      mc.textAlign = 'center';
      mc.textBaseline = 'middle';
      for (var sc = 0; sc < secrets.length; sc++) {
        var sec = secrets[sc];
        var sid = sec.id || sec.landmarkId;
        if (sid === 'cake-pavilion') continue;
        var mx = sec.x * sx;
        var my = sec.y * sy;
        if (hasDiscovered(state, sid)) {
          mc.fillStyle = '#F2C14C';
          mc.strokeStyle = '#8C621E';
          mc.lineWidth = 1.1;
          mc.beginPath();
          mc.arc(mx, my, 4.2, 0, TWO_PI);
          mc.fill();
          mc.stroke();
        } else {
          mc.fillStyle = 'rgba(255, 250, 232, 0.85)';
          mc.strokeStyle = 'rgba(116, 98, 72, 0.55)';
          mc.lineWidth = 1.0;
          mc.beginPath();
          mc.arc(mx, my, 5.2, 0, TWO_PI);
          mc.fill();
          mc.stroke();
          mc.fillStyle = '#6A583E';
          mc.font = 'bold 8px Georgia, serif';
          mc.fillText('?', mx, my + 0.5);
        }
      }

      // Dipti's live pin (berry-rose teardrop halo)
      if (state && state.player) {
        var px = state.player.x * sx;
        var py = state.player.y * sy;
        mc.fillStyle = 'rgba(220, 88, 108, 0.28)';
        mc.beginPath();
        mc.arc(px, py, 9.5, 0, TWO_PI);
        mc.fill();
        mc.fillStyle = '#DC586C';
        mc.strokeStyle = '#FFFDF5';
        mc.lineWidth = 2;
        mc.beginPath();
        mc.arc(px, py, 4.8, 0, TWO_PI);
        mc.fill();
        mc.stroke();
      }
      mc.restore();

      // Delicate sepia parchment border
      mc.strokeStyle = '#A89472';
      mc.lineWidth = 2;
      mc.beginPath();
      mc.roundRect ? mc.roundRect(6, 6, mw - 12, mh - 12, 8) : mc.rect(6, 6, mw - 12, mh - 12);
      mc.stroke();
    }
  };

  DW.WorldRender = WorldRender;
})(typeof window !== 'undefined' ? window : globalThis);
