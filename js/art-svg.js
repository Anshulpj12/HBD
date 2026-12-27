(function (root) {
  'use strict';

  var DW = root.DiptiWorld = root.DiptiWorld || {};

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeId(str) {
    return String(str == null ? 'x' : str).replace(/[^a-zA-Z0-9_-]/g, '-');
  }

  function hashStr(s) {
    var h = 2166136261;
    var str = String(s || '');
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRand(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function num(n) {
    return (Math.round(n * 100) / 100).toString();
  }

  var MOODS = {
    morning: {
      isNight: false,
      skyTop: '#A8D4DF',
      skyMid: '#DCEEEB',
      skyBot: '#FBF0D9',
      orb: '#FFF6D8',
      orbHalo: '#FDE8B4',
      cloud: '#FFFDF7',
      cloudShade: '#D7E8E5',
      hillFar: '#8BB39C',
      hillMid: '#6E9B7D',
      hillNear: '#588664',
      grass: '#79A86C',
      grassLight: '#A8CB84',
      grassShade: '#426B4D',
      leafDark: '#365C41',
      leafMid: '#528056',
      leafLight: '#85B16D',
      leafTip: '#CBE09E',
      bark: '#6E503D',
      barkDark: '#4D3629',
      wood: '#9A6F4C',
      woodLight: '#C59A70',
      stone: '#B8BDB3',
      stoneDark: '#7F8A82',
      stoneLight: '#E1E5DC',
      waterTop: '#76B7BA',
      waterBot: '#467D84',
      ripple: '#DDF2F1',
      cream: '#FFF9EF',
      glow: '#FFE69D',
      rose: '#DC7F86',
      roseLight: '#F3C0C6',
      sage: '#78A28A',
      gold: '#DFAF58',
      lavender: '#9B89C7',
      lavLight: '#C9BEE6',
      cherry: '#F2BAC7',
      cherryDark: '#D9869C',
      daisy: '#FFFDF5',
      cornflower: '#6F92CE',
      buttercup: '#F4C84E',
      cosmos: '#E38BA3',
      path: '#E5D3B3',
      pathShade: '#C8B28E',
      vignette: 'rgba(30,52,44,0.16)',
      beamOpacity: 0.17
    },
    golden: {
      isNight: false,
      skyTop: '#7CA3B8',
      skyMid: '#E3B98E',
      skyBot: '#FCE2AE',
      orb: '#FFF2C2',
      orbHalo: '#F5B86E',
      cloud: '#FFF0D6',
      cloudShade: '#E0AE88',
      hillFar: '#7E8E76',
      hillMid: '#647C5D',
      hillNear: '#4D6B48',
      grass: '#7B9350',
      grassLight: '#B6B966',
      grassShade: '#3C5438',
      leafDark: '#334C32',
      leafMid: '#597443',
      leafLight: '#9DA758',
      leafTip: '#E6CF7B',
      bark: '#624130',
      barkDark: '#41291D',
      wood: '#8F5E39',
      woodLight: '#C78E58',
      stone: '#BEB3A1',
      stoneDark: '#827668',
      stoneLight: '#ECE1CE',
      waterTop: '#9AAEA8',
      waterBot: '#4E6B6B',
      ripple: '#FCE5B6',
      cream: '#FFF5E2',
      glow: '#FFD170',
      rose: '#DC756B',
      roseLight: '#F4B4A2',
      sage: '#7F9675',
      gold: '#EBA641',
      lavender: '#A27EB5',
      lavLight: '#D4B4DC',
      cherry: '#F4B7AC',
      cherryDark: '#D97C78',
      daisy: '#FFF4DC',
      cornflower: '#6F88B8',
      buttercup: '#F8BE3D',
      cosmos: '#E4847F',
      path: '#E4C698',
      pathShade: '#BE9B6E',
      vignette: 'rgba(54,32,18,0.22)',
      beamOpacity: 0.25
    },
    peach: {
      isNight: false,
      skyTop: '#8A8FB5',
      skyMid: '#E4A8A4',
      skyBot: '#FBD6B9',
      orb: '#FFF0D1',
      orbHalo: '#F59F95',
      cloud: '#FFE8DC',
      cloudShade: '#CFA0A8',
      hillFar: '#7E7F8C',
      hillMid: '#5E6E6B',
      hillNear: '#445C50',
      grass: '#638462',
      grassLight: '#9CB07B',
      grassShade: '#314C3F',
      leafDark: '#2A4738',
      leafMid: '#486C52',
      leafLight: '#849E6F',
      leafTip: '#E9C39F',
      bark: '#5B3E38',
      barkDark: '#3A2624',
      wood: '#895B48',
      woodLight: '#BF8E72',
      stone: '#C1B3B3',
      stoneDark: '#7C6E75',
      stoneLight: '#EDE0DE',
      waterTop: '#A69DB4',
      waterBot: '#4C5B6E',
      ripple: '#FAD9C9',
      cream: '#FFF1E8',
      glow: '#FFC98B',
      rose: '#DE7784',
      roseLight: '#F7C1C5',
      sage: '#729285',
      gold: '#E7A85C',
      lavender: '#A384BD',
      lavLight: '#D8BCE5',
      cherry: '#F7BDC5',
      cherryDark: '#D77F96',
      daisy: '#FFF0EA',
      cornflower: '#7988BE',
      buttercup: '#F4BD5A',
      cosmos: '#EA8BA0',
      path: '#DFC0AD',
      pathShade: '#B69180',
      vignette: 'rgba(42,26,38,0.24)',
      beamOpacity: 0.22
    },
    starlight: {
      isNight: true,
      skyTop: '#132231',
      skyMid: '#213D4D',
      skyBot: '#395E63',
      orb: '#FFF7DF',
      orbHalo: '#A8D8D4',
      cloud: '#4A6E74',
      cloudShade: '#28424D',
      hillFar: '#27434B',
      hillMid: '#1F3B3E',
      hillNear: '#193231',
      grass: '#26493E',
      grassLight: '#47705B',
      grassShade: '#142925',
      leafDark: '#122723',
      leafMid: '#22453B',
      leafLight: '#3F6A58',
      leafTip: '#76A68D',
      bark: '#3B2F2B',
      barkDark: '#241C1B',
      wood: '#5A4436',
      woodLight: '#816552',
      stone: '#6B7C7E',
      stoneDark: '#3F4F54',
      stoneLight: '#9EB1AF',
      waterTop: '#315A6A',
      waterBot: '#18303E',
      ripple: '#9FD3CE',
      cream: '#EDE9DC',
      glow: '#FFE58A',
      rose: '#C5707E',
      roseLight: '#E8A8B3',
      sage: '#537C6D',
      gold: '#E7BF68',
      lavender: '#7E72B3',
      lavLight: '#B6ACE0',
      cherry: '#CE9EB3',
      cherryDark: '#9A6B84',
      daisy: '#DCE8E2',
      cornflower: '#7999CC',
      buttercup: '#DFBA58',
      cosmos: '#CA7E98',
      path: '#5B6D67',
      pathShade: '#3B4A47',
      vignette: 'rgba(8,18,24,0.42)',
      beamOpacity: 0.12
    }
  };

  var LANDMARK_META = {
    'oak-swing': {
      title: 'Old Oak Swing',
      aria: 'Illustration of a sunlit oak tree with a wooden rope swing drifting gently in the breeze',
      seal: '#6B8E5C',
      sealRim: '#4A683F'
    },
    'wildflower-bridge': {
      title: 'Wildflower Bridge',
      aria: 'Illustration of an arched timber footbridge over a flower-lined brook with a tiny paper boat',
      seal: '#5E8FA0',
      sealRim: '#3E6575'
    },
    'mossy-teahouse': {
      title: 'Mossy Teahouse',
      aria: 'Illustration of a cozy mossy garden teahouse with glowing lanterns and steaming teacups',
      seal: '#5B8A72',
      sealRim: '#3B614D'
    },
    'birch-mailbox': {
      title: 'Birchwood Mailbox',
      aria: 'Illustration of a cream wooden mailbox nestled among slender white birch trees with a letter peeking out',
      seal: '#C49A5E',
      sealRim: '#8E6B38'
    },
    'wishing-well': {
      title: 'Wishing Well',
      aria: 'Illustration of a mossy stone wishing well with a wooden canopy roof and shimmering coins',
      seal: '#7A8C94',
      sealRim: '#516068'
    },
    'firefly-hollow': {
      title: 'Firefly Hollow',
      aria: 'Illustration of a quiet mossy glade filled with glowing golden fireflies and hanging willow vines',
      seal: '#4B7C6A',
      sealRim: '#2E5245'
    },
    'clover-burrow': {
      title: 'Clover Burrow',
      aria: 'Illustration of a tiny arched wooden burrow door tucked into a lush mound of clover and daisies',
      seal: '#CC7D6E',
      sealRim: '#995346'
    },
    'lavender-ridge': {
      title: 'Lavender Ridge',
      aria: 'Illustration of sweeping purple lavender rows curving over a sunlit hillside toward distant peaks',
      seal: '#8874B2',
      sealRim: '#5E4D84'
    },
    'stargazer-deck': {
      title: 'Stargazer Deck',
      aria: 'Illustration of a cedar hilltop deck with a brass telescope, lantern, and folded quilt under the sky',
      seal: '#4F6A8E',
      sealRim: '#324864'
    },
    'cherry-picnic': {
      title: 'Cherry Picnic',
      aria: 'Illustration of a picnic blanket with wicker basket and cake beneath blooming pink cherry branches',
      seal: '#CF7E95',
      sealRim: '#9D5368'
    },
    'stepping-stone-islet': {
      title: 'Stepping-Stone Islet',
      aria: 'Illustration of mossy stepping stones leading across a lotus pond to a tiny grassy islet with a stone lantern',
      seal: '#578F89',
      sealRim: '#38635E'
    },
    'rose-bower': {
      title: 'Rose Bower',
      aria: 'Illustration of an arched garden trellis overflowing with climbing pink and cream roses',
      seal: '#C46476',
      sealRim: '#8F3E4E'
    }
  };

  function getMoodKey(mood) {
    var k = String(mood || 'morning').toLowerCase();
    return MOODS[k] ? k : 'morning';
  }

  function renderStars(p, rand, count) {
    var out = '';
    for (var i = 0; i < count; i++) {
      var x = rand() * 320;
      var y = rand() * 112;
      var r = 0.6 + rand() * 1.4;
      var op = 0.45 + rand() * 0.5;
      out += '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(r) + '" fill="#FFF8E2" opacity="' + num(op) + '"/>';
      if (i % 7 === 0) {
        out += '<path d="M' + num(x - 3) + ' ' + num(y) + 'L' + num(x + 3) + ' ' + num(y) + 'M' + num(x) + ' ' + num(y - 3) + 'L' + num(x) + ' ' + num(y + 3) + '" stroke="#FFFDF0" stroke-width="0.6" opacity="0.65"/>';
      }
    }
    return out;
  }

  function renderCloud(cx, cy, s, m) {
    return '<g transform="translate(' + num(cx) + ' ' + num(cy) + ') scale(' + num(s) + ')">' +
      '<ellipse cx="0" cy="4" rx="34" ry="9" fill="' + m.cloudShade + '" opacity="0.55"/>' +
      '<path d="M-30 4 C-32 -8,-18 -13,-10 -8 C-6 -20,14 -21,18 -9 C28 -11,36 -2,32 5 Z" fill="' + m.cloud + '" opacity="0.92"/>' +
      '</g>';
  }

  function renderFlowerDot(x, y, col, center, r) {
    var rad = r || 2.6;
    return '<g>' +
      '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(rad) + '" fill="' + col + '"/>' +
      '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(rad * 0.42) + '" fill="' + (center || '#F4C84E') + '"/>' +
      '</g>';
  }

  function renderFoliagePuff(cx, cy, rx, ry, m, highlight) {
    var out = '<ellipse cx="' + num(cx) + '" cy="' + num(cy + ry * 0.18) + '" rx="' + num(rx) + '" ry="' + num(ry * 0.88) + '" fill="' + m.leafDark + '"/>' +
      '<ellipse cx="' + num(cx - rx * 0.08) + '" cy="' + num(cy) + '" rx="' + num(rx * 0.92) + '" ry="' + num(ry * 0.82) + '" fill="' + m.leafMid + '"/>' +
      '<ellipse cx="' + num(cx - rx * 0.18) + '" cy="' + num(cy - ry * 0.18) + '" rx="' + num(rx * 0.66) + '" ry="' + num(ry * 0.54) + '" fill="' + m.leafLight + '"/>';
    if (highlight) {
      out += '<ellipse cx="' + num(cx - rx * 0.24) + '" cy="' + num(cy - ry * 0.28) + '" rx="' + num(rx * 0.36) + '" ry="' + num(ry * 0.26) + '" fill="' + m.leafTip + '" opacity="0.72"/>';
    }
    return out;
  }

  function renderSparkle(cx, cy, r, col) {
    return '<path d="M' + num(cx) + ' ' + num(cy - r) +
      ' Q' + num(cx) + ' ' + num(cy) + ' ' + num(cx + r) + ' ' + num(cy) +
      ' Q' + num(cx) + ' ' + num(cy) + ' ' + num(cx) + ' ' + num(cy + r) +
      ' Q' + num(cx) + ' ' + num(cy) + ' ' + num(cx - r) + ' ' + num(cy) +
      ' Q' + num(cx) + ' ' + num(cy) + ' ' + num(cx) + ' ' + num(cy - r) + 'Z" fill="' + col + '"/>';
  }

  function renderFirefly(p, x, y, r, color) {
    return '<g>' +
      '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(r * 4.5) + '" fill="url(#' + p + 'glow)" opacity="0.75"/>' +
      '<circle cx="' + num(x) + '" cy="' + num(y) + '" r="' + num(r) + '" fill="' + (color || '#FFF7C2') + '"/>' +
      '</g>';
  }

  function renderSkyBackdrop(p, m, orbX, orbY, orbR, rand) {
    var s = '<rect x="0" y="0" width="320" height="200" fill="url(#' + p + 'sky)"/>';
    s += '<circle cx="' + num(orbX) + '" cy="' + num(orbY) + '" r="' + num(orbR * 3.1) + '" fill="url(#' + p + 'sunhalo)" opacity="' + (m.isNight ? '0.45' : '0.78') + '"/>';
    if (m.isNight) {
      s += renderStars(p, rand, 32);
      s += '<g transform="translate(' + num(orbX) + ' ' + num(orbY) + ')">' +
        '<circle r="' + num(orbR) + '" fill="' + m.orb + '"/>' +
        '<circle cx="' + num(orbR * 0.4) + '" cy="' + num(-orbR * 0.18) + '" r="' + num(orbR * 0.86) + '" fill="' + m.skyMid + '"/>' +
        '</g>';
    } else {
      s += '<circle cx="' + num(orbX) + '" cy="' + num(orbY) + '" r="' + num(orbR) + '" fill="' + m.orb + '" opacity="0.96"/>';
      s += renderCloud(64, 48, 0.9, m);
      s += renderCloud(242, 38, 0.72, m);
    }
    return s;
  }

  function renderVignetteScene(id, p, m, rand) {
    var g = '';
    var i;
    switch (id) {
      case 'oak-swing':
        g += renderSkyBackdrop(p, m, 244, 52, 17, rand);
        g += '<path d="M0 128 Q70 108 156 126 T320 116 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 140 Q108 122 214 142 T320 132 L320 200 L0 200 Z" fill="' + m.hillMid + '"/>';
        g += '<path d="M0 156 Q90 144 190 158 T320 150 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        g += '<path d="M0 174 Q112 162 240 178 L320 170 L320 200 L0 200 Z" fill="' + m.grassShade + '" opacity="0.45"/>';
        // Sunlight beams
        g += '<polygon points="220,30 268,30 165,190 118,190" fill="' + m.glow + '" opacity="' + m.beamOpacity + '"/>';
        // Ground shadow under oak
        g += '<ellipse cx="138" cy="166" rx="92" ry="13" fill="' + m.grassShade + '" opacity="0.48"/>';
        // Ancient oak trunk & sweeping bough
        g += '<path d="M62 170 Q76 138 72 96 Q68 62 48 36 L88 30 Q92 66 98 84 Q146 66 226 68 L226 78 Q166 78 112 96 Q102 104 102 138 Q106 160 124 170 Z" fill="' + m.bark + '"/>';
        g += '<path d="M74 166 Q82 128 80 86 Q88 94 94 140 Q96 156 108 168" fill="none" stroke="' + m.barkDark + '" stroke-width="2" opacity="0.55"/>';
        g += '<path d="M108 88 Q158 72 214 73" fill="none" stroke="' + m.woodLight + '" stroke-width="1.6" opacity="0.5"/>';
        // Twin swing ropes + gently tilted wooden plank
        g += '<line x1="176" y1="74" x2="188" y2="146" stroke="' + m.woodLight + '" stroke-width="2.1"/>';
        g += '<line x1="204" y1="74" x2="216" y2="142" stroke="' + m.woodLight + '" stroke-width="2.1"/>';
        g += '<g transform="translate(202 145) rotate(-7)">' +
          '<rect x="-22" y="-3.5" width="44" height="7" rx="3" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="1"/>' +
          '<rect x="-19" y="-2" width="38" height="2.2" rx="1" fill="' + m.woodLight + '"/>' +
          '</g>';
        // Layered canopy puffs
        g += renderFoliagePuff(58, 42, 62, 34, m, true);
        g += renderFoliagePuff(126, 28, 66, 36, m, true);
        g += renderFoliagePuff(204, 34, 58, 30, m, true);
        g += renderFoliagePuff(248, 52, 38, 22, m, false);
        g += renderFoliagePuff(84, 62, 48, 24, m, false);
        // Drifting leaves & meadow daisies
        g += '<ellipse cx="144" cy="112" rx="4" ry="2" transform="rotate(28 144 112)" fill="' + m.leafTip + '" opacity="0.85"/>';
        g += '<ellipse cx="238" cy="126" rx="3.5" ry="1.8" transform="rotate(-22 238 126)" fill="' + m.leafLight + '" opacity="0.8"/>';
        for (i = 0; i < 8; i++) {
          g += renderFlowerDot(24 + i * 38 + (i % 2) * 9, 174 + (i % 3) * 6, i % 2 ? m.buttercup : m.daisy, m.gold, 2.5);
        }
        if (m.isNight) {
          g += renderFirefly(p, 166, 134, 1.8) + renderFirefly(p, 232, 114, 1.4) + renderFirefly(p, 128, 152, 1.5);
        }
        break;

      case 'wildflower-bridge':
        g += renderSkyBackdrop(p, m, 96, 46, 16, rand);
        g += '<path d="M0 116 Q88 96 176 114 T320 104 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 130 Q96 118 206 132 T320 124 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        // Distant willow puff
        g += renderFoliagePuff(42, 92, 34, 24, m, true);
        g += renderFoliagePuff(282, 86, 40, 28, m, true);
        // Winding brook water
        g += '<path d="M126 114 Q158 134 140 162 Q122 184 98 200 L228 200 Q218 176 196 154 Q182 136 164 114 Z" fill="url(#' + p + 'water)"/>';
        // Ripples & lily pads
        g += '<path d="M148 164 Q166 160 184 166" stroke="' + m.ripple + '" stroke-width="1.4" fill="none" opacity="0.72"/>';
        g += '<path d="M132 184 Q158 178 190 186" stroke="' + m.ripple + '" stroke-width="1.2" fill="none" opacity="0.6"/>';
        g += '<ellipse cx="196" cy="176" rx="9" ry="4" fill="' + m.leafMid + '"/>';
        g += '<circle cx="194" cy="174" r="2.2" fill="' + m.roseLight + '"/>';
        // Tiny folded paper boat beneath bridge
        g += '<g transform="translate(154 176) rotate(-5)">' +
          '<path d="M-12 0 L12 0 L7 6 L-8 6 Z" fill="' + m.cream + '"/>' +
          '<path d="M-1 0 L-1 -9 L7 0 Z" fill="' + m.stoneLight + '"/>' +
          '<path d="M0 0 L0 -10 L-8 0 Z" fill="' + m.cream + '"/>' +
          '</g>';
        // Stone bank abutments
        g += '<ellipse cx="82" cy="144" rx="22" ry="9" fill="' + m.stoneDark + '"/>';
        g += '<ellipse cx="238" cy="144" rx="22" ry="9" fill="' + m.stoneDark + '"/>';
        // Arched bridge shadow on water
        g += '<path d="M88 144 Q160 112 232 144 L232 152 Q160 124 88 152 Z" fill="' + m.barkDark + '" opacity="0.34"/>';
        // Timber bridge arch deck & handrails
        g += '<path d="M76 142 Q160 98 244 142 L244 152 Q160 110 76 152 Z" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="1.1"/>';
        g += '<path d="M80 140 Q160 97 240 140" fill="none" stroke="' + m.woodLight + '" stroke-width="2.2"/>';
        g += '<path d="M82 120 Q160 76 238 120" fill="none" stroke="' + m.wood + '" stroke-width="3.6" stroke-linecap="round"/>';
        g += '<path d="M82 119 Q160 75 238 119" fill="none" stroke="' + m.woodLight + '" stroke-width="1.4" stroke-linecap="round"/>';
        for (i = 0; i <= 6; i++) {
          var bt = i / 6;
          var bx = 86 + bt * 148;
          var by = 138 - Math.sin(bt * Math.PI) * 20;
          g += '<line x1="' + num(bx) + '" y1="' + num(by) + '" x2="' + num(bx) + '" y2="' + num(by - 22) + '" stroke="' + m.barkDark + '" stroke-width="3"/>';
          g += '<line x1="' + num(bx - 0.5) + '" y1="' + num(by) + '" x2="' + num(bx - 0.5) + '" y2="' + num(by - 22) + '" stroke="' + m.woodLight + '" stroke-width="1.2"/>';
        }
        // Lush wildflower banks
        for (i = 0; i < 6; i++) {
          g += renderFlowerDot(18 + i * 16, 152 + (i % 3) * 12, i % 3 === 0 ? m.cosmos : (i % 2 ? m.buttercup : m.cornflower), m.cream, 3.3);
          g += renderFlowerDot(234 + i * 14, 154 + ((i + 1) % 3) * 12, i % 2 ? m.daisy : m.lavender, m.gold, 3.2);
        }
        if (m.isNight) {
          g += renderFirefly(p, 118, 112, 1.5) + renderFirefly(p, 206, 108, 1.6);
        }
        break;

      case 'mossy-teahouse':
        g += renderSkyBackdrop(p, m, 250, 44, 16, rand);
        g += '<path d="M0 116 Q104 94 210 118 T320 108 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 144 Q110 132 230 146 L320 138 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        // Lush garden framing trees
        g += renderFoliagePuff(38, 72, 48, 42, m, true);
        g += renderFoliagePuff(288, 78, 46, 40, m, true);
        // Stepping-stone garden path
        g += '<ellipse cx="160" cy="186" rx="18" ry="6" fill="' + m.stoneLight + '"/>';
        g += '<ellipse cx="152" cy="172" rx="14" ry="4.5" fill="' + m.stone + '"/>';
        // Teahouse base stone plinth
        g += '<rect x="92" y="150" width="136" height="14" rx="4" fill="' + m.stoneDark + '"/>';
        g += '<rect x="96" y="148" width="128" height="8" rx="3" fill="' + m.stoneLight + '"/>';
        // Warm interior glow
        g += '<rect x="110" y="92" width="100" height="58" fill="' + (m.isNight ? m.glow : m.cream) + '" opacity="' + (m.isNight ? '0.45' : '0.32') + '"/>';
        // Wooden lattice columns
        g += '<rect x="102" y="90" width="8" height="60" fill="' + m.bark + '"/>';
        g += '<rect x="210" y="90" width="8" height="60" fill="' + m.bark + '"/>';
        g += '<rect x="128" y="92" width="4" height="56" fill="' + m.wood + '" opacity="0.7"/>';
        g += '<rect x="188" y="92" width="4" height="56" fill="' + m.wood + '" opacity="0.7"/>';
        g += '<path d="M110 112 Q160 88 210 112" fill="none" stroke="' + m.wood + '" stroke-width="2.5"/>';
        // Low tea table + teapot + two teacups + steam wisps
        g += '<rect x="136" y="136" width="48" height="6" rx="2" fill="' + m.wood + '"/>';
        g += '<rect x="142" y="142" width="5" height="9" fill="' + m.barkDark + '"/>';
        g += '<rect x="173" y="142" width="5" height="9" fill="' + m.barkDark + '"/>';
        g += '<ellipse cx="156" cy="131" rx="7" ry="5.5" fill="' + m.cream + '" stroke="' + m.sage + '" stroke-width="1"/>';
        g += '<path d="M149 131 Q144 128 148 124" fill="none" stroke="' + m.cream + '" stroke-width="1.6"/>';
        g += '<path d="M163 130 Q168 126 164 134" fill="none" stroke="' + m.sage + '" stroke-width="1.3"/>';
        g += '<rect x="167" y="131" width="6" height="5" rx="1.5" fill="' + m.roseLight + '"/>';
        g += '<rect x="140" y="131" width="6" height="5" rx="1.5" fill="' + m.cream + '"/>';
        g += '<path d="M156 123 Q153 117 157 112 Q160 107 156 102" fill="none" stroke="' + m.cream + '" stroke-width="1.2" opacity="0.72"/>';
        // Scalloped mossy shingled roof + brass finial
        g += '<path d="M74 96 Q160 28 246 96 L236 101 Q160 88 84 101 Z" fill="' + m.leafDark + '"/>';
        g += '<path d="M78 93 Q160 32 242 93 Q160 82 78 93 Z" fill="' + m.sage + '"/>';
        g += '<ellipse cx="122" cy="74" rx="16" ry="6" fill="' + m.leafLight + '" opacity="0.75"/>';
        g += '<ellipse cx="196" cy="78" rx="14" ry="5" fill="' + m.leafLight + '" opacity="0.65"/>';
        g += '<circle cx="160" cy="48" r="5" fill="' + m.gold + '"/>';
        g += '<path d="M160 44 L160 34" stroke="' + m.gold + '" stroke-width="2" stroke-linecap="round"/>';
        // Hanging warm paper lanterns under eaves
        g += renderFirefly(p, 98, 108, 3.2, m.glow);
        g += renderFirefly(p, 222, 108, 3.2, m.glow);
        // Foreground fern fronds
        g += '<path d="M16 196 Q38 158 76 168 Q44 176 30 198 Z" fill="' + m.leafMid + '"/>';
        g += '<path d="M304 196 Q280 156 244 166 Q276 176 290 198 Z" fill="' + m.leafMid + '"/>';
        break;

      case 'birch-mailbox':
        g += renderSkyBackdrop(p, m, 80, 44, 15, rand);
        g += '<path d="M0 124 Q100 106 200 122 T320 112 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 144 Q90 132 190 148 T320 140 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        // Winding pale dirt path
        g += '<path d="M114 200 Q138 168 154 152 Q178 136 226 144 Q194 158 186 200 Z" fill="' + m.path + '"/>';
        // Birch trunks with dark lenticel marks
        var birches = [
          { x: 46, w: 12, lean: -6 },
          { x: 96, w: 9, lean: 4 },
          { x: 234, w: 13, lean: -3 },
          { x: 278, w: 10, lean: 7 }
        ];
        for (i = 0; i < birches.length; i++) {
          var bt2 = birches[i];
          g += '<path d="M' + num(bt2.x) + ' 176 Q' + num(bt2.x + bt2.lean) + ' 92 ' + num(bt2.x + bt2.lean * 1.4) + ' 0 L' + num(bt2.x + bt2.w + bt2.lean * 1.4) + ' 0 Q' + num(bt2.x + bt2.w + bt2.lean) + ' 92 ' + num(bt2.x + bt2.w) + ' 176 Z" fill="' + m.cream + '" stroke="' + m.stoneDark + '" stroke-width="0.7"/>';
          for (var k = 0; k < 5; k++) {
            var ly = 26 + k * 28 + (i * 5);
            g += '<rect x="' + num(bt2.x + bt2.lean * 0.4 + 1) + '" y="' + num(ly) + '" width="' + num(bt2.w * 0.65) + '" height="2.4" rx="1" fill="' + m.barkDark + '" opacity="0.65"/>';
          }
        }
        g += renderFoliagePuff(68, 22, 56, 26, m, true);
        g += renderFoliagePuff(252, 24, 58, 28, m, true);
        // Charming wooden postbox with raised red-rose flag & letter
        g += '<ellipse cx="164" cy="172" rx="22" ry="6" fill="' + m.grassShade + '" opacity="0.4"/>';
        g += '<rect x="158" y="114" width="12" height="58" rx="2" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="0.9"/>';
        // Mailbox body
        g += '<path d="M138 116 L138 94 Q138 78 158 78 L184 78 Q196 78 196 94 L196 116 Z" fill="' + m.sage + '" stroke="' + m.barkDark + '" stroke-width="1"/>';
        g += '<path d="M138 116 L138 94 Q138 78 156 78 Q174 78 174 94 L174 116 Z" fill="' + m.cream + '" stroke="' + m.barkDark + '" stroke-width="0.9"/>';
        // Open front flap & peeking cream envelope with rose heart seal
        g += '<path d="M136 116 L118 122 L120 127 L140 120 Z" fill="' + m.stoneLight + '" stroke="' + m.barkDark + '" stroke-width="0.8"/>';
        g += '<g transform="translate(132 104) rotate(-14)">' +
          '<rect x="-12" y="-8" width="24" height="16" rx="1.5" fill="' + m.cream + '" stroke="' + m.pathShade + '" stroke-width="1"/>' +
          '<path d="M-12 -8 L0 2 L12 -8" fill="none" stroke="' + m.pathShade + '" stroke-width="1"/>' +
          '<circle cx="0" cy="2" r="2.8" fill="' + m.rose + '"/>' +
          '</g>';
        // Raised brass/rose flag
        g += '<rect x="184" y="64" width="3" height="28" fill="' + m.gold + '"/>';
        g += '<rect x="185" y="62" width="13" height="9" rx="1.5" fill="' + m.rose + '"/>';
        // Clover tuft & fluttering butterfly
        g += renderFlowerDot(144, 174, m.daisy, m.gold, 2.8);
        g += renderFlowerDot(182, 170, m.buttercup, m.gold, 2.6);
        g += '<g transform="translate(206 72) rotate(12)">' +
          '<ellipse cx="-4" cy="-2" rx="4.5" ry="2.8" fill="' + m.buttercup + '"/>' +
          '<ellipse cx="4" cy="-2" rx="4.5" ry="2.8" fill="' + m.gold + '"/>' +
          '</g>';
        if (m.isNight) {
          g += renderFirefly(p, 134, 96, 1.6) + renderFirefly(p, 210, 128, 1.4);
        }
        break;

      case 'wishing-well':
        g += renderSkyBackdrop(p, m, 224, 48, 16, rand);
        g += '<path d="M0 120 Q80 100 180 118 T320 108 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 144 Q112 132 224 146 L320 138 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        g += renderFoliagePuff(52, 108, 44, 28, m, true);
        g += renderFoliagePuff(276, 114, 40, 26, m, false);
        // Well ground shadow
        g += '<ellipse cx="160" cy="172" rx="48" ry="12" fill="' + m.grassShade + '" opacity="0.45"/>';
        // Wooden canopy supports
        g += '<rect x="116" y="74" width="8" height="62" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="0.8"/>';
        g += '<rect x="196" y="74" width="8" height="62" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="0.8"/>';
        // Winch bar + bucket hanging
        g += '<rect x="114" y="96" width="94" height="5" fill="' + m.woodLight + '"/>';
        g += '<line x1="160" y1="98" x2="160" y2="122" stroke="' + m.barkDark + '" stroke-width="1.6"/>';
        g += '<path d="M153 122 L167 122 L165 133 L155 133 Z" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="0.9"/>';
        // Shingled pitched roof
        g += '<polygon points="94,82 160,36 226,82" fill="' + m.wood + '" stroke="' + m.barkDark + '" stroke-width="1.2"/>';
        g += '<polygon points="104,78 160,42 216,78" fill="' + m.woodLight + '" opacity="0.45"/>';
        g += '<ellipse cx="136" cy="64" rx="11" ry="4" fill="' + m.leafLight + '" opacity="0.8"/>';
        // Round mossy cobblestone well base + water gleam
        g += '<ellipse cx="160" cy="134" rx="42" ry="13" fill="' + m.stoneDark + '"/>';
        g += '<ellipse cx="160" cy="134" rx="34" ry="9" fill="' + m.waterBot + '"/>';
        g += '<ellipse cx="160" cy="133" rx="22" ry="5" fill="' + m.ripple + '" opacity="0.35"/>';
        g += '<path d="M118 134 L118 166 Q160 182 202 166 L202 134 Q160 148 118 134 Z" fill="' + m.stone + '" stroke="' + m.stoneDark + '" stroke-width="1"/>';
        // Stone course lines
        g += '<path d="M120 148 Q160 160 200 148 M120 160 Q160 172 200 160" fill="none" stroke="' + m.stoneDark + '" stroke-width="0.9" opacity="0.7"/>';
        g += '<line x1="142" y1="141" x2="142" y2="152" stroke="' + m.stoneDark + '" stroke-width="0.8"/>';
        g += '<line x1="176" y1="142" x2="176" y2="153" stroke="' + m.stoneDark + '" stroke-width="0.8"/>';
        g += '<line x1="160" y1="154" x2="160" y2="165" stroke="' + m.stoneDark + '" stroke-width="0.8"/>';
        // Floating wish coins & sparkles ascending
        g += renderFirefly(p, 160, 126, 2.2, m.gold);
        g += renderSparkle(150, 114, 4.5, m.glow);
        g += renderSparkle(173, 108, 3.8, m.cream);
        g += renderSparkle(162, 134, 3.2, m.glow);
        // Tiny mossy clumps & flowers around base
        g += renderFlowerDot(112, 174, m.cornflower, m.cream, 2.8);
        g += renderFlowerDot(208, 172, m.daisy, m.gold, 2.8);
        break;

      case 'firefly-hollow':
        g += renderSkyBackdrop(p, m, 160, 42, 15, rand);
        g += '<path d="M0 112 Q84 96 160 116 Q240 96 320 112 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 144 Q160 162 320 140 L320 200 L0 200 Z" fill="' + m.grassShade + '"/>';
        g += '<ellipse cx="160" cy="166" rx="96" ry="22" fill="' + m.grass + '"/>';
        // Framing curved ancient hollow trees + hanging vines
        g += '<path d="M0 0 L52 0 Q42 88 76 168 L0 184 Z" fill="' + m.barkDark + '"/>';
        g += '<path d="M320 0 L266 0 Q276 86 244 170 L320 186 Z" fill="' + m.barkDark + '"/>';
        g += renderFoliagePuff(58, 22, 72, 34, m, false);
        g += renderFoliagePuff(164, 14, 78, 30, m, true);
        g += renderFoliagePuff(268, 24, 68, 34, m, false);
        for (i = 0; i < 6; i++) {
          var vx = 72 + i * 36;
          g += '<path d="M' + num(vx) + ' 26 Q' + num(vx + (i % 2 ? 6 : -6)) + ' 64 ' + num(vx) + ' ' + num(76 + (i % 3) * 16) + '" fill="none" stroke="' + m.leafLight + '" stroke-width="1.4" opacity="0.65"/>';
        }
        // Hollow stump with warm tucked lantern
        g += '<path d="M126 166 Q128 144 142 138 L178 138 Q190 144 194 166 Z" fill="' + m.bark + '"/>';
        g += '<ellipse cx="160" cy="138" rx="18" ry="5" fill="' + m.woodLight + '"/>';
        g += '<rect x="152" y="122" width="16" height="17" rx="3" fill="' + m.glow + '" stroke="' + m.gold + '" stroke-width="1"/>';
        g += '<path d="M150 123 L160 115 L170 123 Z" fill="' + m.barkDark + '"/>';
        g += renderFirefly(p, 160, 130, 3.6, '#FFFCE0');
        // Little glowing mushrooms
        g += '<rect x="108" y="160" width="4" height="9" rx="1" fill="' + m.cream + '"/>' +
          '<path d="M102 162 Q110 150 118 162 Z" fill="' + m.roseLight + '"/>';
        g += '<rect x="208" y="158" width="4" height="10" rx="1" fill="' + m.cream + '"/>' +
          '<path d="M201 160 Q210 147 219 160 Z" fill="' + m.lavLight + '"/>';
        // Swarm of layered golden fireflies
        var flies = [
          [94, 118, 2.2], [116, 86, 1.9], [142, 102, 2.4], [182, 88, 2.3],
          [214, 112, 2.1], [234, 84, 1.6], [198, 146, 1.8], [112, 142, 1.7],
          [160, 74, 2.0], [78, 138, 1.5], [244, 134, 1.6]
        ];
        for (i = 0; i < flies.length; i++) {
          g += renderFirefly(p, flies[i][0], flies[i][1], flies[i][2], i % 3 === 0 ? '#D8FFDE' : m.glow);
        }
        break;

      case 'clover-burrow':
        g += renderSkyBackdrop(p, m, 248, 42, 15, rand);
        g += '<path d="M0 118 Q92 96 184 114 T320 106 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        // Cozy grassy burrow hill mound
        g += '<path d="M0 172 Q36 92 160 88 Q284 92 320 172 L320 200 L0 200 Z" fill="' + m.grassShade + '"/>';
        g += '<path d="M8 176 Q44 98 160 94 Q276 98 312 176 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        g += '<path d="M40 140 Q100 102 160 102 Q220 102 276 138" fill="none" stroke="' + m.grassLight + '" stroke-width="5" opacity="0.6"/>';
        // Round arched wooden hobbit door with warm fanlight
        g += '<circle cx="160" cy="144" r="38" fill="' + m.stoneDark + '"/>';
        g += '<circle cx="160" cy="144" r="33" fill="' + m.rose + '" stroke="' + m.woodLight + '" stroke-width="3"/>';
        g += '<line x1="149" y1="114" x2="149" y2="174" stroke="' + m.barkDark + '" stroke-width="1" opacity="0.4"/>';
        g += '<line x1="160" y1="111" x2="160" y2="177" stroke="' + m.barkDark + '" stroke-width="1" opacity="0.4"/>';
        g += '<line x1="171" y1="114" x2="171" y2="174" stroke="' + m.barkDark + '" stroke-width="1" opacity="0.4"/>';
        // Glowing arched window & brass doorknob
        g += '<path d="M148 134 A12 12 0 0 1 172 134 Z" fill="' + m.glow + '" stroke="' + m.woodLight + '" stroke-width="1.6"/>';
        g += '<circle cx="176" cy="149" r="3.4" fill="' + m.gold + '"/>';
        // Flagstones leading out
        g += '<ellipse cx="160" cy="182" rx="34" ry="8" fill="' + m.stoneLight + '"/>';
        g += '<ellipse cx="156" cy="195" rx="26" ry="7" fill="' + m.stone + '"/>';
        // Cute terracotta flower pot & sleepy bunny ears peeking beside hill
        g += '<path d="M108 156 L122 156 L119 170 L111 170 Z" fill="' + m.rose + '"/>';
        g += renderFlowerDot(115, 149, m.daisy, m.gold, 4);
        g += '<g transform="translate(216 148)">' +
          '<ellipse cx="-4" cy="-12" rx="3.2" ry="9" transform="rotate(-14 -4 -12)" fill="' + m.cream + '"/>' +
          '<ellipse cx="5" cy="-12" rx="3.2" ry="9" transform="rotate(14 5 -12)" fill="' + m.cream + '"/>' +
          '<ellipse cx="-4" cy="-12" rx="1.4" ry="5.5" transform="rotate(-14 -4 -12)" fill="' + m.roseLight + '"/>' +
          '<ellipse cx="5" cy="-12" rx="1.4" ry="5.5" transform="rotate(14 5 -12)" fill="' + m.roseLight + '"/>' +
          '<circle cx="0" cy="0" r="8" fill="' + m.cream + '"/>' +
          '</g>';
        // Clover clusters crowning the roof
        for (i = 0; i < 9; i++) {
          var cx = 56 + i * 26;
          var cy = 112 - Math.sin((i / 8) * Math.PI) * 14 + (i % 2) * 8;
          g += renderFlowerDot(cx, cy, i % 3 === 0 ? m.daisy : m.leafLight, i % 3 === 0 ? m.gold : m.grassShade, 3.2);
        }
        g += renderFirefly(p, 160, 128, 2.2, m.glow);
        break;

      case 'lavender-ridge':
        g += renderSkyBackdrop(p, m, 232, 54, 18, rand);
        // Distant hazy peaks
        g += '<path d="M0 108 L68 78 L124 102 L192 70 L254 98 L320 76 L320 140 L0 140 Z" fill="' + m.hillFar + '" opacity="0.7"/>';
        g += '<path d="M0 120 Q118 96 226 116 T320 106 L320 200 L0 200 Z" fill="' + m.grassLight + '"/>';
        // Sweeping rhythmic lavender rows
        for (i = 0; i < 7; i++) {
          var ly = 118 + i * 12;
          var col = i % 2 === 0 ? m.lavender : m.lavLight;
          g += '<path d="M0 ' + num(ly) + ' Q116 ' + num(ly - 14) + ' 216 ' + num(ly + 6) + ' T320 ' + num(ly - 6) + ' L320 ' + num(ly + 9) + ' Q216 ' + num(ly + 20) + ' 116 ' + num(ly - 2) + ' T0 ' + num(ly + 11) + ' Z" fill="' + col + '"/>';
        }
        // Winding pale crest path
        g += '<path d="M138 200 Q158 164 176 138 Q194 114 218 106 Q182 118 158 144 Q126 172 98 200 Z" fill="' + m.path + '"/>';
        // Rustic wooden fence
        for (i = 0; i < 4; i++) {
          var fx = 36 + i * 32;
          var fy = 116 - i * 3;
          g += '<rect x="' + num(fx) + '" y="' + num(fy) + '" width="4" height="22" fill="' + m.wood + '"/>';
        }
        g += '<path d="M32 122 L144 113 M32 130 L144 121" stroke="' + m.woodLight + '" stroke-width="2.2"/>';
        // Foreground tall swaying lavender spikes
        for (i = 0; i < 11; i++) {
          var sx = 12 + i * 30 + (i % 2) * 8;
          var sy = 198;
          var topY = 148 + (i % 3) * 10;
          g += '<path d="M' + num(sx) + ' ' + num(sy) + ' Q' + num(sx + (i % 2 ? 5 : -5)) + ' ' + num((sy + topY) / 2) + ' ' + num(sx) + ' ' + num(topY) + '" stroke="' + m.sage + '" stroke-width="1.6" fill="none"/>';
          g += '<ellipse cx="' + num(sx) + '" cy="' + num(topY + 4) + '" rx="3.4" ry="8" fill="' + (i % 2 ? m.lavender : m.lavLight) + '"/>';
          g += '<ellipse cx="' + num(sx) + '" cy="' + num(topY - 2) + '" rx="2.4" ry="5" fill="' + m.cream + '" opacity="0.55"/>';
        }
        if (m.isNight) {
          g += renderFirefly(p, 118, 92, 1.5) + renderFirefly(p, 212, 128, 1.6);
        }
        break;

      case 'stargazer-deck':
        g += renderSkyBackdrop(p, m, 224, 46, 17, rand);
        // Sweeping constellation arc
        g += '<path d="M58 46 L94 34 L126 56 L164 42" fill="none" stroke="' + m.cream + '" stroke-width="0.9" opacity="' + (m.isNight ? '0.58' : '0.28') + '" stroke-dasharray="3 3"/>';
        g += renderSparkle(58, 46, 3.2, m.cream) + renderSparkle(94, 34, 2.8, m.glow) + renderSparkle(126, 56, 3, m.cream) + renderSparkle(164, 42, 3.5, m.glow);
        // Far valley ridges
        g += '<path d="M0 132 Q74 102 152 126 Q230 98 320 124 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 150 Q120 136 226 154 L320 144 L320 200 L0 200 Z" fill="' + m.hillMid + '"/>';
        // Raised cedar deck & railings
        g += '<rect x="0" y="150" width="320" height="50" fill="' + m.wood + '"/>';
        for (i = 0; i < 4; i++) {
          g += '<line x1="0" y1="' + num(160 + i * 11) + '" x2="320" y2="' + num(160 + i * 11) + '" stroke="' + m.barkDark + '" stroke-width="1" opacity="0.5"/>';
        }
        g += '<rect x="0" y="114" width="320" height="6" fill="' + m.woodLight + '"/>';
        g += '<rect x="0" y="132" width="320" height="4" fill="' + m.wood + '"/>';
        for (i = 0; i < 6; i++) {
          g += '<rect x="' + num(20 + i * 56) + '" y="114" width="7" height="38" fill="' + m.bark + '"/>';
        }
        // Folded cozy quilt & rolled star chart
        g += '<path d="M62 156 L128 152 L144 178 L54 182 Z" fill="' + m.rose + '"/>';
        g += '<path d="M66 164 L132 160 M60 172 L138 168" stroke="' + m.cream + '" stroke-width="2" opacity="0.55"/>';
        g += '<rect x="74" y="148" width="24" height="7" rx="3" fill="' + m.cream + '" stroke="' + m.pathShade + '" stroke-width="0.9"/>';
        // Glowing storm lantern on deck
        g += '<rect x="242" y="138" width="16" height="22" rx="3" fill="' + m.glow + '" stroke="' + m.barkDark + '" stroke-width="1"/>';
        g += '<path d="M238 139 L250 130 L262 139 Z" fill="' + m.barkDark + '"/>';
        g += renderFirefly(p, 250, 149, 4.2, '#FFFCE0');
        // Brass tripod telescope angled upward
        g += '<line x1="186" y1="108" x2="158" y2="178" stroke="' + m.barkDark + '" stroke-width="3" stroke-linecap="round"/>';
        g += '<line x1="186" y1="108" x2="216" y2="178" stroke="' + m.barkDark + '" stroke-width="3" stroke-linecap="round"/>';
        g += '<line x1="186" y1="108" x2="186" y2="174" stroke="' + m.wood + '" stroke-width="2.6" stroke-linecap="round"/>';
        g += '<g transform="translate(186 104) rotate(-28)">' +
          '<rect x="-26" y="-6" width="58" height="12" rx="4" fill="' + m.gold + '" stroke="' + m.barkDark + '" stroke-width="1"/>' +
          '<rect x="22" y="-8" width="14" height="16" rx="3" fill="' + m.cream + '" stroke="' + m.gold + '" stroke-width="1.4"/>' +
          '<rect x="-28" y="-4" width="10" height="8" rx="2" fill="' + m.barkDark + '"/>' +
          '</g>';
        break;

      case 'cherry-picnic':
        g += renderSkyBackdrop(p, m, 240, 52, 16, rand);
        g += '<path d="M0 120 Q92 104 196 122 T320 112 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 144 Q112 132 224 146 L320 138 L320 200 L0 200 Z" fill="' + m.grassLight + '"/>';
        // Picnic blanket with gingham stripes
        g += '<polygon points="74,174 166,144 268,168 180,196" fill="' + m.cream + '" stroke="' + m.rose + '" stroke-width="1"/>';
        g += '<polygon points="96,166 188,150 218,158 126,184" fill="' + m.roseLight + '" opacity="0.55"/>';
        g += '<polygon points="122,158 214,155 244,164 152,188" fill="' + m.roseLight + '" opacity="0.35"/>';
        // Woven wicker basket + cake slice + lemonade carafe
        g += '<rect x="116" y="138" width="38" height="24" rx="4" fill="' + m.woodLight + '" stroke="' + m.bark + '" stroke-width="1"/>';
        g += '<path d="M120 138 Q135 122 150 138" fill="none" stroke="' + m.bark + '" stroke-width="2.4"/>';
        g += '<line x1="116" y1="146" x2="154" y2="146" stroke="' + m.bark + '" stroke-width="1" opacity="0.6"/>';
        g += '<ellipse cx="182" cy="166" rx="16" ry="7" fill="' + m.cream + '" stroke="' + m.stone + '" stroke-width="0.8"/>';
        g += '<polygon points="172,164 190,158 190,165 172,168" fill="' + m.roseLight + '"/>';
        g += '<circle cx="184" cy="158" r="2.6" fill="' + m.rose + '"/>';
        g += '<rect x="206" y="140" width="12" height="20" rx="5" fill="' + m.buttercup + '" opacity="0.8" stroke="' + m.cream + '" stroke-width="1"/>';
        g += '<rect x="224" y="150" width="7" height="10" rx="2" fill="' + m.buttercup + '" opacity="0.7" stroke="' + m.cream + '" stroke-width="0.8"/>';
        // Sweeping cherry blossom bough arching from top-left
        g += '<path d="M-4 32 Q74 44 146 32 Q204 22 254 48" fill="none" stroke="' + m.bark + '" stroke-width="9" stroke-linecap="round"/>';
        g += '<path d="M74 40 Q106 62 138 64" fill="none" stroke="' + m.barkDark + '" stroke-width="4" stroke-linecap="round"/>';
        // Blossom clusters
        var puffs = [
          [28, 30, 34, 22], [86, 28, 40, 24], [148, 32, 38, 22], [212, 38, 34, 20], [122, 62, 26, 16]
        ];
        for (i = 0; i < puffs.length; i++) {
          g += '<ellipse cx="' + num(puffs[i][0]) + '" cy="' + num(puffs[i][1]) + '" rx="' + num(puffs[i][2]) + '" ry="' + num(puffs[i][3]) + '" fill="' + m.cherryDark + '" opacity="0.75"/>';
          g += '<ellipse cx="' + num(puffs[i][0] - 4) + '" cy="' + num(puffs[i][1] - 4) + '" rx="' + num(puffs[i][2] * 0.85) + '" ry="' + num(puffs[i][3] * 0.78) + '" fill="' + m.cherry + '"/>';
          g += '<ellipse cx="' + num(puffs[i][0] - 8) + '" cy="' + num(puffs[i][1] - 8) + '" rx="' + num(puffs[i][2] * 0.45) + '" ry="' + num(puffs[i][3] * 0.4) + '" fill="' + m.cream + '" opacity="0.58"/>';
        }
        // Floating pink petals
        for (i = 0; i < 12; i++) {
          g += '<ellipse cx="' + num(42 + i * 22) + '" cy="' + num(76 + (i * 29) % 104) + '" rx="3.4" ry="1.8" transform="rotate(' + num(i * 34) + ' ' + num(42 + i * 22) + ' ' + num(76 + (i * 29) % 104) + ')" fill="' + m.cherry + '" opacity="0.88"/>';
        }
        break;

      case 'stepping-stone-islet':
        g += renderSkyBackdrop(p, m, 88, 46, 16, rand);
        g += '<path d="M0 108 Q84 94 176 110 T320 100 L320 132 L0 132 Z" fill="' + m.hillFar + '"/>';
        // Pond surface
        g += '<rect x="0" y="114" width="320" height="86" fill="url(#' + p + 'water)"/>';
        // Far bank willow
        g += renderFoliagePuff(30, 82, 42, 30, m, true);
        g += renderFoliagePuff(292, 86, 40, 28, m, true);
        // Ripples around islet & stones
        g += '<ellipse cx="182" cy="144" rx="86" ry="22" fill="none" stroke="' + m.ripple + '" stroke-width="1.3" opacity="0.45"/>';
        g += '<ellipse cx="182" cy="144" rx="98" ry="27" fill="none" stroke="' + m.ripple + '" stroke-width="0.9" opacity="0.28"/>';
        // Mini mossy islet + flat boulder + tiny stone garden lantern
        g += '<ellipse cx="184" cy="142" rx="68" ry="18" fill="' + m.grassShade + '"/>';
        g += '<ellipse cx="184" cy="136" rx="64" ry="17" fill="' + m.grass + '"/>';
        g += '<ellipse cx="176" cy="130" rx="22" ry="11" fill="' + m.stone + '" stroke="' + m.stoneDark + '" stroke-width="0.8"/>';
        // Stone lantern
        g += '<rect x="208" y="112" width="10" height="22" rx="2" fill="' + m.stone + '"/>';
        g += '<rect x="204" y="102" width="18" height="12" rx="2" fill="' + m.stoneLight + '"/>';
        g += '<rect x="209" y="105" width="8" height="7" rx="1" fill="' + m.glow + '"/>';
        g += '<path d="M198 103 L213 92 L228 103 Z" fill="' + m.stoneDark + '"/>';
        g += renderFirefly(p, 213, 108, 2.5, m.glow);
        // Curved stepping stones from foreground left onto islet
        var stones = [[36, 192, 22, 8], [72, 180, 19, 7], [104, 168, 17, 6.5], [134, 156, 15, 6]];
        for (i = 0; i < stones.length; i++) {
          var st = stones[i];
          g += '<ellipse cx="' + num(st[0]) + '" cy="' + num(st[1] + 2) + '" rx="' + num(st[2]) + '" ry="' + num(st[3]) + '" fill="' + m.stoneDark + '"/>';
          g += '<ellipse cx="' + num(st[0]) + '" cy="' + num(st[1]) + '" rx="' + num(st[2] * 0.92) + '" ry="' + num(st[3] * 0.85) + '" fill="' + m.stoneLight + '"/>';
        }
        // Lotus pads & pink blossom
        g += '<ellipse cx="260" cy="176" rx="14" ry="5" fill="' + m.leafMid + '"/>';
        g += '<ellipse cx="240" cy="184" rx="10" ry="3.8" fill="' + m.leafLight + '"/>';
        g += '<circle cx="258" cy="173" r="4.5" fill="' + m.roseLight + '"/>';
        g += '<circle cx="258" cy="173" r="1.8" fill="' + m.gold + '"/>';
        // Cattails foreground right
        g += '<line x1="296" y1="200" x2="292" y2="128" stroke="' + m.leafDark + '" stroke-width="2"/>';
        g += '<ellipse cx="292" cy="138" rx="3.2" ry="9" fill="' + m.bark + '"/>';
        g += '<line x1="306" y1="200" x2="310" y2="138" stroke="' + m.leafDark + '" stroke-width="1.8"/>';
        break;

      case 'rose-bower':
        g += renderSkyBackdrop(p, m, 160, 56, 18, rand);
        g += '<path d="M0 124 Q90 106 160 120 Q230 106 320 122 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 144 Q160 132 320 144 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        // Warm glowing path receding through arch
        g += '<path d="M126 200 Q144 166 150 142 Q160 132 170 142 Q178 166 196 200 Z" fill="' + m.path + '"/>';
        // Tiny garden bench visible inside bower
        g += '<rect x="142" y="138" width="36" height="5" rx="1.5" fill="' + m.stoneLight + '"/>';
        g += '<line x1="146" y1="143" x2="146" y2="152" stroke="' + m.stoneDark + '" stroke-width="2"/>';
        g += '<line x1="174" y1="143" x2="174" y2="152" stroke="' + m.stoneDark + '" stroke-width="2"/>';
        // Outer lush rose hedges flanking the arch
        g += renderFoliagePuff(58, 128, 56, 42, m, false);
        g += renderFoliagePuff(262, 128, 56, 42, m, false);
        g += renderFoliagePuff(92, 92, 42, 34, m, true);
        g += renderFoliagePuff(228, 92, 42, 34, m, true);
        g += renderFoliagePuff(160, 50, 74, 30, m, true);
        // Lattice arched bower frame
        g += '<path d="M98 176 L98 92 A62 62 0 0 1 222 92 L222 176" fill="none" stroke="' + m.wood + '" stroke-width="7"/>';
        g += '<path d="M108 176 L108 94 A52 52 0 0 1 212 94 L212 176" fill="none" stroke="' + m.woodLight + '" stroke-width="2.5"/>';
        // Clustered climbing roses (dusty rose, blush, cream)
        var roses = [
          [94, 146], [88, 120], [102, 92], [118, 68], [142, 54],
          [164, 48], [188, 56], [210, 74], [224, 98], [232, 128], [224, 152],
          [66, 136], [254, 134], [128, 50], [196, 48]
        ];
        for (i = 0; i < roses.length; i++) {
          var rc = i % 3 === 0 ? m.rose : (i % 3 === 1 ? m.roseLight : m.cream);
          var rx = roses[i][0];
          var ry = roses[i][1];
          g += '<circle cx="' + num(rx) + '" cy="' + num(ry) + '" r="6.5" fill="' + rc + '"/>';
          g += '<circle cx="' + num(rx - 1) + '" cy="' + num(ry - 1) + '" r="3" fill="' + (i % 3 === 2 ? m.roseLight : m.cream) + '" opacity="0.65"/>';
        }
        // Fallen petals along the path
        for (i = 0; i < 9; i++) {
          g += '<ellipse cx="' + num(136 + (i * 19) % 52) + '" cy="' + num(162 + i * 4) + '" rx="2.8" ry="1.4" fill="' + (i % 2 ? m.roseLight : m.rose) + '"/>';
        }
        if (m.isNight) {
          g += renderFirefly(p, 160, 108, 2.2) + renderFirefly(p, 132, 126, 1.5) + renderFirefly(p, 192, 122, 1.5);
        }
        break;

      default:
        // Safe fallback meadow
        g += renderSkyBackdrop(p, m, 224, 52, 16, rand);
        g += '<path d="M0 124 Q100 100 200 120 T320 108 L320 200 L0 200 Z" fill="' + m.hillFar + '"/>';
        g += '<path d="M0 148 Q120 132 240 150 L320 142 L320 200 L0 200 Z" fill="' + m.grass + '"/>';
        for (i = 0; i < 8; i++) {
          g += renderFlowerDot(28 + i * 36, 166 + (i % 3) * 8, i % 2 ? m.daisy : m.buttercup, m.gold, 3);
        }
        break;
    }
    return g;
  }

  function vignette(landmarkId, mood) {
    var id = LANDMARK_META[landmarkId] ? landmarkId : 'oak-swing';
    var rawId = landmarkId || 'oak-swing';
    var mKey = getMoodKey(mood);
    var m = MOODS[mKey];
    var meta = LANDMARK_META[id];
    var p = 'vig-' + safeId(rawId) + '-' + safeId(mKey) + '-';
    var rand = seededRand(hashStr(rawId + '|' + mKey));

    var defs = '<defs>' +
      '<linearGradient id="' + p + 'sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + m.skyTop + '"/>' +
      '<stop offset="56%" stop-color="' + m.skyMid + '"/>' +
      '<stop offset="100%" stop-color="' + m.skyBot + '"/>' +
      '</linearGradient>' +
      '<radialGradient id="' + p + 'sunhalo" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="' + m.orbHalo + '" stop-opacity="0.9"/>' +
      '<stop offset="55%" stop-color="' + m.orbHalo + '" stop-opacity="0.22"/>' +
      '<stop offset="100%" stop-color="' + m.orbHalo + '" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<radialGradient id="' + p + 'glow" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="' + m.glow + '" stop-opacity="0.92"/>' +
      '<stop offset="45%" stop-color="' + m.glow + '" stop-opacity="0.26"/>' +
      '<stop offset="100%" stop-color="' + m.glow + '" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="' + p + 'water" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + m.waterTop + '"/>' +
      '<stop offset="100%" stop-color="' + m.waterBot + '"/>' +
      '</linearGradient>' +
      '<clipPath id="' + p + 'frame">' +
      '<rect x="0" y="0" width="320" height="200" rx="10"/>' +
      '</clipPath>' +
      '</defs>';

    var body = '<g clip-path="url(#' + p + 'frame)">' +
      renderVignetteScene(id, p, m, rand) +
      // Soft painterly edge wash
      '<rect x="0" y="0" width="320" height="200" fill="none" stroke="' + m.vignette + '" stroke-width="14"/>' +
      '</g>' +
      '<rect x="0.75" y="0.75" width="318.5" height="198.5" rx="9.5" fill="none" stroke="rgba(255,250,240,0.48)" stroke-width="1.5"/>';

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" role="img" aria-label="' +
      esc(meta.aria) + '" class="dw-vignette dw-vignette-' + safeId(rawId) + ' dw-mood-' + safeId(mKey) + '">' +
      defs + body + '</svg>';
  }

  function crestGlyph(id, col) {
    switch (id) {
      case 'oak-swing':
        return '<path d="M16 18 Q24 12 32 18" stroke="' + col + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
          '<line x1="20" y1="16" x2="20" y2="29" stroke="' + col + '" stroke-width="1.5"/>' +
          '<line x1="28" y1="16" x2="28" y2="29" stroke="' + col + '" stroke-width="1.5"/>' +
          '<rect x="17" y="29" width="14" height="3" rx="1.2" fill="' + col + '"/>';
      case 'wildflower-bridge':
        return '<path d="M12 29 Q24 17 36 29" stroke="' + col + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
          '<path d="M14 23 Q24 12 34 23" stroke="' + col + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M14 33 Q24 30 34 33" stroke="' + col + '" stroke-width="1.3" fill="none" opacity="0.78"/>';
      case 'mossy-teahouse':
        return '<path d="M13 21 L24 13 L35 21 Z" fill="' + col + '"/>' +
          '<rect x="17" y="22" width="14" height="10" rx="2" fill="none" stroke="' + col + '" stroke-width="1.6"/>' +
          '<circle cx="24" cy="27" r="2.2" fill="' + col + '"/>';
      case 'birch-mailbox':
        return '<rect x="14" y="17" width="20" height="14" rx="2" fill="none" stroke="' + col + '" stroke-width="1.8"/>' +
          '<path d="M14 18 L24 26 L34 18" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linejoin="round"/>';
      case 'wishing-well':
        return '<path d="M14 19 L24 12 L34 19" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/>' +
          '<rect x="16" y="24" width="16" height="9" rx="2" fill="' + col + '"/>' +
          '<circle cx="24" cy="19" r="1.8" fill="' + col + '"/>';
      case 'firefly-hollow':
        return '<path d="M24 12 Q25 22 33 24 Q25 26 24 35 Q23 26 15 24 Q23 22 24 12 Z" fill="' + col + '"/>' +
          '<circle cx="16" cy="16" r="1.6" fill="' + col + '"/>' +
          '<circle cx="32" cy="31" r="1.4" fill="' + col + '"/>';
      case 'clover-burrow':
        return '<circle cx="24" cy="18" r="4.2" fill="' + col + '"/>' +
          '<circle cx="19" cy="23" r="4.2" fill="' + col + '"/>' +
          '<circle cx="29" cy="23" r="4.2" fill="' + col + '"/>' +
          '<path d="M24 25 Q24 31 27 34" stroke="' + col + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
      case 'lavender-ridge':
        return '<line x1="24" y1="34" x2="24" y2="14" stroke="' + col + '" stroke-width="1.7" stroke-linecap="round"/>' +
          '<ellipse cx="21" cy="17" rx="2.6" ry="1.8" fill="' + col + '"/>' +
          '<ellipse cx="27" cy="19" rx="2.6" ry="1.8" fill="' + col + '"/>' +
          '<ellipse cx="21" cy="22" rx="2.6" ry="1.8" fill="' + col + '"/>' +
          '<ellipse cx="27" cy="24" rx="2.6" ry="1.8" fill="' + col + '"/>' +
          '<ellipse cx="24" cy="13.5" rx="2.2" ry="2.2" fill="' + col + '"/>';
      case 'stargazer-deck':
        return '<path d="M28 14 A10 10 0 1 0 32 30 A7.5 7.5 0 1 1 28 14 Z" fill="' + col + '"/>' +
          '<circle cx="30" cy="20" r="1.8" fill="' + col + '"/>';
      case 'cherry-picnic':
        return '<circle cx="24" cy="17" r="4" fill="' + col + '"/>' +
          '<circle cx="30" cy="21" r="4" fill="' + col + '"/>' +
          '<circle cx="28" cy="28" r="4" fill="' + col + '"/>' +
          '<circle cx="20" cy="28" r="4" fill="' + col + '"/>' +
          '<circle cx="18" cy="21" r="4" fill="' + col + '"/>' +
          '<circle cx="24" cy="23.5" r="2.2" fill="rgba(255,255,255,0.45)"/>';
      case 'stepping-stone-islet':
        return '<ellipse cx="18" cy="29" rx="4.5" ry="2.6" fill="' + col + '"/>' +
          '<ellipse cx="25" cy="23" rx="4.5" ry="2.6" fill="' + col + '"/>' +
          '<ellipse cx="30" cy="17" rx="4.5" ry="2.6" fill="' + col + '"/>';
      case 'rose-bower':
        return '<circle cx="24" cy="23" r="8" fill="none" stroke="' + col + '" stroke-width="1.8"/>' +
          '<path d="M20 22 Q24 17 28 22 Q26 27 22 27 Q19 25 22 22" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linecap="round"/>' +
          '<path d="M18 33 Q24 30 30 33" stroke="' + col + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
      default:
        return '<circle cx="24" cy="24" r="6" fill="' + col + '"/>';
    }
  }

  function crestStamp(landmarkId, discovered) {
    var found = discovered !== false;
    var id = LANDMARK_META[landmarkId] ? landmarkId : 'oak-swing';
    var meta = LANDMARK_META[id];
    var label = found ? meta.title + ' crest stamp' : 'Undiscovered landmark stamp';

    // 12-lobe wax-seal rosette path
    var d = '';
    var lobes = 12;
    for (var i = 0; i < lobes * 2; i++) {
      var a = (i / (lobes * 2)) * Math.PI * 2 - Math.PI / 2;
      var r = i % 2 === 0 ? 22 : 19.6;
      var x = 24 + Math.cos(a) * r;
      var y = 24 + Math.sin(a) * r;
      d += (i === 0 ? 'M' : 'L') + num(x) + ' ' + num(y) + ' ';
    }
    d += 'Z';

    var body;
    if (found) {
      body = '<path d="' + d + '" fill="' + meta.seal + '" stroke="' + meta.sealRim + '" stroke-width="1.2"/>' +
        '<circle cx="24" cy="24" r="16.2" fill="none" stroke="rgba(255,248,234,0.68)" stroke-width="1.1" stroke-dasharray="2.2 2"/>' +
        '<circle cx="24" cy="24" r="13.8" fill="rgba(255,250,240,0.12)"/>' +
        crestGlyph(id, '#FFF9EF');
    } else {
      body = '<path d="' + d + '" fill="rgba(120,142,130,0.08)" stroke="#92A39A" stroke-width="1.2" stroke-dasharray="2.4 2.2"/>' +
        '<circle cx="24" cy="24" r="15.5" fill="none" stroke="#9EAFA6" stroke-width="0.9" opacity="0.65"/>' +
        '<g opacity="0.34">' + crestGlyph(id, '#5B7066') + '</g>';
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img" aria-label="' +
      esc(label) + '" class="dw-crest dw-crest-' + safeId(id) + (found ? ' is-found' : ' is-locked') + '">' +
      body + '</svg>';
  }

  function renderBloom(species, cx, cy, scale, rot) {
    var s = scale || 1;
    var r = rot || 0;
    var tf = 'translate(' + num(cx) + ' ' + num(cy) + ') rotate(' + num(r) + ') scale(' + num(s) + ')';
    var i;
    var out = '<g transform="' + tf + '">';
    switch (species) {
      case 'daisy':
        for (i = 0; i < 10; i++) {
          var a = i * 36;
          out += '<ellipse cx="0" cy="-9" rx="3.1" ry="6.8" fill="#FFFDF6" stroke="#E5DEC9" stroke-width="0.5" transform="rotate(' + a + ')"/>';
        }
        out += '<circle cx="0" cy="0" r="4.8" fill="#EBB43B"/>';
        out += '<circle cx="-1" cy="-1" r="2.2" fill="#F8D86A"/>';
        break;
      case 'cornflower':
        for (i = 0; i < 8; i++) {
          out += '<path d="M0 -3 L-4.2 -12.5 L-1.5 -10.5 L0 -14 L1.5 -10.5 L4.2 -12.5 Z" fill="' + (i % 2 ? '#5E84CC' : '#7A9EDE') + '" transform="rotate(' + (i * 45) + ')"/>';
        }
        out += '<circle cx="0" cy="0" r="3.6" fill="#2E4A84"/>';
        out += '<circle cx="0" cy="0" r="1.4" fill="#B5CCF2"/>';
        break;
      case 'buttercup':
        for (i = 0; i < 5; i++) {
          out += '<ellipse cx="0" cy="-6.8" rx="5.2" ry="6.2" fill="#F6C844" stroke="#DA9E22" stroke-width="0.5" transform="rotate(' + (i * 72) + ')"/>';
        }
        out += '<ellipse cx="0" cy="-5.2" rx="3" ry="3.2" fill="#FFE78A" opacity="0.65"/>';
        out += '<circle cx="0" cy="0" r="3.2" fill="#C98A1A"/>';
        break;
      case 'lavender':
        out += '<line x1="0" y1="6" x2="0" y2="-16" stroke="#5C7C62" stroke-width="1.6"/>';
        var buds = [
          [-2.8, -1, 2.8], [2.8, -1.5, 2.7], [-2.5, -5.5, 2.6], [2.6, -6, 2.5],
          [-2, -10, 2.3], [2.1, -10.4, 2.2], [0, -14.2, 2.4]
        ];
        for (i = 0; i < buds.length; i++) {
          out += '<ellipse cx="' + num(buds[i][0]) + '" cy="' + num(buds[i][1]) + '" rx="' + num(buds[i][2]) + '" ry="' + num(buds[i][2] * 1.25) + '" fill="' + (i % 2 ? '#A894D9' : '#8A73C4') + '"/>';
        }
        break;
      case 'cosmos':
        for (i = 0; i < 8; i++) {
          out += '<path d="M0 -2 C-5 -6,-5.8 -12.5,-2 -13.5 L0 -12 L2 -13.5 C5.8 -12.5,5 -6,0 -2 Z" fill="' + (i % 2 ? '#EA93AD' : '#DB7896') + '" transform="rotate(' + (i * 45) + ')"/>';
        }
        out += '<circle cx="0" cy="0" r="3.8" fill="#F2C94C"/>';
        out += '<circle cx="-0.9" cy="-0.8" r="1.4" fill="#FFF0A8"/>';
        break;
      default:
        out += '<circle cx="0" cy="0" r="6" fill="#F3C0C6"/><circle cx="0" cy="0" r="2.5" fill="#F4C84E"/>';
    }
    return out + '</g>';
  }

  var _bqSeq = 0;

  function bouquet(collectedSpeciesArray) {
    var allowed = { daisy: true, cornflower: true, buttercup: true, lavender: true, cosmos: true };
    var raw = Array.isArray(collectedSpeciesArray) ? collectedSpeciesArray : [];
    var items = [];
    for (var i = 0; i < raw.length; i++) {
      var sp = String(raw[i] || '').toLowerCase();
      if (allowed[sp]) items.push(sp);
    }

    var total = items.length;
    var sig = total + '-' + (hashStr(items.join(',')) % 9999).toString(36) + '-' + (++_bqSeq);
    var p = 'bq-' + safeId(sig) + '-';

    var defs = '<defs>' +
      '<linearGradient id="' + p + 'kraftB" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#D9BA8C"/>' +
      '<stop offset="100%" stop-color="#B99466"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + p + 'kraftF" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#E6CBA0"/>' +
      '<stop offset="55%" stop-color="#D3B080"/>' +
      '<stop offset="100%" stop-color="#BA9364"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + p + 'rib" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#EA9FA7"/>' +
      '<stop offset="100%" stop-color="#C86D7A"/>' +
      '</linearGradient>' +
      '</defs>';

    var out = '<ellipse cx="90" cy="206" rx="34" ry="7" fill="rgba(48,42,32,0.12)"/>';

    // Back kraft paper wing & ruffled ivory tissue collar
    out += '<polygon points="90,204 28,98 76,66 106,66 152,98" fill="url(#' + p + 'kraftB)" stroke="#9A764E" stroke-width="1"/>';
    out += '<path d="M38 102 Q58 70 84 82 Q100 62 122 80 Q138 76 144 104 L90 156 Z" fill="#FFF9F0" stroke="#E7DCC9" stroke-width="0.9"/>';

    if (total === 0) {
      // Delicate starter kraft bundle with eucalyptus sprigs
      out += '<path d="M90 154 Q76 112 66 78" stroke="#6F9476" stroke-width="2" fill="none"/>';
      out += '<path d="M90 154 Q104 108 114 80" stroke="#6F9476" stroke-width="2" fill="none"/>';
      out += '<path d="M90 154 Q90 108 90 70" stroke="#85A78A" stroke-width="2" fill="none"/>';
      var leaves = [[74, 108, -32], [68, 92, -38], [106, 108, 32], [112, 92, 38], [86, 86, -24], [94, 84, 24]];
      for (i = 0; i < leaves.length; i++) {
        out += '<ellipse cx="' + leaves[i][0] + '" cy="' + leaves[i][1] + '" rx="5.5" ry="9" transform="rotate(' + leaves[i][2] + ' ' + leaves[i][0] + ' ' + leaves[i][1] + ')" fill="#8CB092" opacity="0.88"/>';
      }
      // Front wrap cone
      out += '<polygon points="90,204 42,108 90,126 138,108" fill="url(#' + p + 'kraftF)" stroke="#9A764E" stroke-width="1"/>';
      out += '<line x1="90" y1="126" x2="90" y2="202" stroke="#9A764E" stroke-width="0.8" opacity="0.45"/>';
      // Ribbon bow
      out += '<path d="M88 158 C66 146,60 172,88 164 Z" fill="url(#' + p + 'rib)" stroke="#A75561" stroke-width="0.8"/>';
      out += '<path d="M92 158 C114 146,120 172,92 164 Z" fill="url(#' + p + 'rib)" stroke="#A75561" stroke-width="0.8"/>';
      out += '<path d="M86 164 Q76 184 70 198" stroke="#C86D7A" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
      out += '<path d="M94 164 Q104 184 110 198" stroke="#C86D7A" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
      out += '<ellipse cx="90" cy="161" rx="6.5" ry="5.5" fill="#DC838F" stroke="#A75561" stroke-width="0.8"/>';
      out += '<g transform="translate(118 176) rotate(8)">' +
        '<rect x="-28" y="-10" width="56" height="20" rx="3" fill="#FFF9EF" stroke="#B99466" stroke-width="0.9"/>' +
        '<text x="0" y="3" text-anchor="middle" font-family="Georgia, serif" font-size="6.4" fill="#6E5A46">pick a bloom</text>' +
        '</g>';
    } else {
      // Foliage filler sprigs behind blooms
      var fillerAngles = [-42, -24, 24, 42];
      for (i = 0; i < fillerAngles.length; i++) {
        var fa = fillerAngles[i] * Math.PI / 180;
        var fx = 90 + Math.sin(fa) * 56;
        var fy = 136 - Math.cos(fa) * 72;
        out += '<path d="M90 156 Q' + num((90 + fx) / 2) + ' 118 ' + num(fx) + ' ' + num(fy) + '" stroke="#5D8464" stroke-width="2" fill="none"/>';
        out += '<ellipse cx="' + num(fx) + '" cy="' + num(fy) + '" rx="6.5" ry="11" transform="rotate(' + num(fillerAngles[i]) + ' ' + num(fx) + ' ' + num(fy) + ')" fill="#7CA180" opacity="0.9"/>';
      }

      var maxVisible = Math.min(total, 16);
      var extra = total - maxVisible;
      var blooms = [];

      // Arrange stems into a balanced dome (outer arc + inner crown)
      for (i = 0; i < maxVisible; i++) {
        var spName = items[i];
        var bx, by, rot, sc;
        if (maxVisible === 1) {
          bx = 90; by = 78; rot = -4; sc = 1.38;
        } else if (maxVisible <= 7) {
          var t = i / (maxVisible - 1);
          var ang = (t - 0.5) * 1.15;
          var rad = 52 + (i % 2) * 10;
          bx = 90 + Math.sin(ang) * rad;
          by = 122 - Math.cos(ang) * (rad * 0.92) - (i % 2 === 0 ? 12 : 0);
          rot = ang * 28;
          sc = maxVisible <= 3 ? 1.24 : 1.05;
        } else {
          var outerCount = Math.ceil(maxVisible * 0.62);
          if (i < outerCount) {
            var to = i / Math.max(1, outerCount - 1);
            var ao = (to - 0.5) * 1.48;
            bx = 90 + Math.sin(ao) * 62;
            by = 114 - Math.cos(ao) * 58;
            rot = ao * 34;
            sc = 0.94;
          } else {
            var innerIdx = i - outerCount;
            var innerCount = Math.max(1, maxVisible - outerCount);
            var ti = innerCount === 1 ? 0.5 : innerIdx / (innerCount - 1);
            var ai = (ti - 0.5) * 0.98;
            bx = 90 + Math.sin(ai) * 34;
            by = 104 - Math.cos(ai) * 38;
            rot = ai * 22;
            sc = 0.98;
          }
        }
        // Slight deterministic organic wobble
        var wobble = ((i * 37) % 11 - 5) * 0.9;
        bx += wobble;
        by += ((i * 19) % 7 - 3) * 0.8;
        out += '<path d="M90 162 Q' + num(90 + (bx - 90) * 0.35) + ' 128 ' + num(bx) + ' ' + num(by) + '" stroke="#587D5E" stroke-width="2.3" fill="none" stroke-linecap="round"/>';
        blooms.push({ sp: spName, x: bx, y: by, sc: sc, rot: rot });
      }

      // Draw blooms sorted back-to-front (higher y slightly in front)
      blooms.sort(function (a, b) { return a.y - b.y; });
      for (i = 0; i < blooms.length; i++) {
        out += renderBloom(blooms[i].sp, blooms[i].x, blooms[i].y, blooms[i].sc, blooms[i].rot);
      }

      // Front kraft-paper folded wrap cone overlapping lower stems
      out += '<polygon points="90,204 40,114 90,130 140,114" fill="url(#' + p + 'kraftF)" stroke="#9A764E" stroke-width="1"/>';
      out += '<polygon points="90,204 46,120 88,136" fill="#C9A274" opacity="0.45"/>';
      out += '<path d="M40 114 L90 130 L140 114" fill="none" stroke="#F4E3C5" stroke-width="1.2" opacity="0.72"/>';

      // Lush rose satin bow + tails
      out += '<path d="M88 158 C62 142,56 174,88 164 Z" fill="url(#' + p + 'rib)" stroke="#A75561" stroke-width="0.9"/>';
      out += '<path d="M92 158 C118 142,124 174,92 164 Z" fill="url(#' + p + 'rib)" stroke="#A75561" stroke-width="0.9"/>';
      out += '<path d="M85 163 Q74 184 67 200" stroke="#C86D7A" stroke-width="4" fill="none" stroke-linecap="round"/>';
      out += '<path d="M95 163 Q106 184 113 200" stroke="#C86D7A" stroke-width="4" fill="none" stroke-linecap="round"/>';
      out += '<path d="M85 163 Q74 184 67 200" stroke="#F2B8C0" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.65"/>';
      out += '<ellipse cx="90" cy="161" rx="7" ry="5.8" fill="#DC838F" stroke="#A75561" stroke-width="0.9"/>';

      if (extra > 0) {
        out += '<g transform="translate(128 176) rotate(-7)">' +
          '<rect x="-22" y="-10" width="44" height="20" rx="10" fill="#FFF9EF" stroke="#A75561" stroke-width="1"/>' +
          '<text x="0" y="3.5" text-anchor="middle" font-family="Georgia, serif" font-size="9" font-weight="bold" fill="#7D3D47">+' + extra + ' more</text>' +
          '</g>';
      }
    }

    var label = total === 0
      ? 'Kraft-paper starter bouquet waiting for wildflowers'
      : 'Wildflower bouquet wrapped in kraft paper with ' + total + (total === 1 ? ' stem' : ' stems');

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 220" role="img" aria-label="' +
      esc(label) + '" class="dw-bouquet">' + defs + out + '</svg>';
  }

  function flowerIcon(speciesId) {
    var sp = String(speciesId || 'daisy').toLowerCase();
    var stem = '<path d="M12 13 Q12 18 11 22" stroke="#5A8362" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="14.5" cy="18.2" rx="3" ry="1.5" transform="rotate(-28 14.5 18.2)" fill="#7EA67E"/>';
    var head = renderBloom(sp, 12, 9.5, 0.56, 0);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" class="dw-flower-icon dw-flower-' + safeId(sp) + '">' +
      stem + head + '</svg>';
  }

  var UI_PATHS = {
    'sound-on': '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9 9 0 0 1 0 13"/>',
    'sound-off': '<path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
    'map': '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
    'journal': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="8" x2="16" y2="8"/><line x1="9" y1="12" x2="14" y2="12"/>',
    'flower': '<circle cx="12" cy="9" r="2.2"/><path d="M12 3a2.6 2.6 0 0 1 2 4.3 2.6 2.6 0 0 1 2.7 4.2 2.6 2.6 0 0 1-3.3 3.3 2.6 2.6 0 0 1-2.8 0 2.6 2.6 0 0 1-3.3-3.3A2.6 2.6 0 0 1 10 7.3 2.6 2.6 0 0 1 12 3z"/><path d="M12 15v6"/><path d="M12 18c2.2 0 3.8-1 4.5-2.5"/>',
    'sun': '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="4.9" y1="4.9" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.1" y2="19.1"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="4.9" y1="19.1" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.1" y2="4.9"/>',
    'sunset': '<path d="M17 17a5 5 0 0 0-10 0"/><line x1="12" y1="5" x2="12" y2="9"/><line x1="4.9" y1="10.9" x2="6.6" y2="12.6"/><line x1="19.1" y1="10.9" x2="17.4" y2="12.6"/><line x1="2" y1="17" x2="22" y2="17"/><line x1="6" y1="20.5" x2="18" y2="20.5"/>',
    'moon': '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11z"/>',
    'auto': '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" opacity="0.28"/><line x1="12" y1="4" x2="12" y2="20"/>',
    'help': '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 4"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/>',
    'reseed': '<path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><polyline points="21 3 21 8 16 8"/><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><polyline points="3 21 3 16 8 16"/>',
    'print': '<polyline points="6 9 6 3 18 3 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    'envelope': '<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>',
    'heart': '<path d="M20.4 4.8a5.2 5.2 0 0 0-7.4 0L12 5.8l-1-1a5.2 5.2 0 0 0-7.4 7.4l1 1L12 20.6l7.4-7.4 1-1a5.2 5.2 0 0 0 0-7.4z"/>',
    'mic': '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0"/><line x1="12" y1="17.5" x2="12" y2="21.5"/><line x1="8.5" y1="21.5" x2="15.5" y2="21.5"/>',
    'skip': '<polygon points="4 5 14 12 4 19 4 5"/><line x1="19" y1="5" x2="19" y2="19"/>',
    'replay': '<polyline points="1 4 1 10 7 10"/><path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10"/>',
    'close': '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'compass': '<circle cx="12" cy="12" r="9.5"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>',
    'sparkles': '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>',
    'reset': '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/>',
    'check': '<polyline points="20 6 9 17 4 12"/>'
  };

  function uiIcon(name) {
    var key = String(name || '').toLowerCase();
    var body = UI_PATHS[key] || '<circle cx="12" cy="12" r="4"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' +
      'class="dw-icon dw-icon-' + safeId(key || 'dot') + '">' + body + '</svg>';
  }

  DW.ArtSVG = {
    vignette: vignette,
    crestStamp: crestStamp,
    bouquet: bouquet,
    flowerIcon: flowerIcon,
    uiIcon: uiIcon
  };
})(typeof window !== 'undefined' ? window : globalThis);
