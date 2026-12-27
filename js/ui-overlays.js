/* ==========================================================================
   Dipti's Birthday Sanctuary — UI Overlays, Accessible Modals, Print & PNG Card
   Module: DW.UI (Builder E)
   Zero external libraries; file://-safe; full keyboard & screen-reader A11y.
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld = root.DiptiWorld || {};
  var C = DW.Constants || {
    TOTAL_SECRETS: 12,
    CAKE_POS: { x: 1600, y: 1220 },
    DEFAULT_SEED: 'DIPTI-BIRTHDAY-GARDEN'
  };

  var MAX_JOYSTICK_R = 46;
  var MOOD_LABELS = {
    auto: 'Auto',
    morning: 'Morning',
    golden: 'Golden',
    peach: 'Peach',
    starlight: 'Starlight'
  };
  var MOOD_ICONS = {
    auto: 'auto',
    morning: 'sun',
    golden: 'sunset',
    peach: 'sunset',
    starlight: 'moon'
  };

  var FALLBACK_ICONS = {
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22z"/><path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H19"/><path d="M9.5 7h6M9.5 10.5h4.5"/></svg>',
    flower: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.6"/><path d="M12 4.5c2 0 3 2.1 2 4.2 2.1-.9 4.2.1 4.2 2.1 0 1.8-1.9 2.9-3.9 2.2 1.2 1.9.3 4.1-1.6 4.7-1.7.5-3.4-.9-3.7-2.8-.9 1.9-3.2 2.5-4.7 1.2-1.4-1.2-1.1-3.4.5-4.8-2-.1-3.5-1.6-3.2-3.5.3-1.8 2.2-2.7 4.2-1.9-.6-2 .8-3.8 2.7-3.8 1.1 0 2.1.6 2.6 1.5z" transform="scale(.78) translate(3.3 2.6)"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/></svg>',
    sunset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17h16M7 20h10M12 4v3M5.5 9l2 2M18.5 9l-2 2"/><path d="M7.5 17a4.5 4.5 0 0 1 9 0"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/></svg>',
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.3L19.5 10l-5.6 1.7L12 17l-1.9-5.3L4.5 10l5.6-1.7z"/><path d="M18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2.5L15 6l6-2.5v14.5L15 20.5 9 18l-6 2.5z"/><path d="M9 3.5V18M15 6v14.5"/></svg>',
    'sound-on': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    'sound-off': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.1 1c0 1.8-2.5 2.3-2.5 3.8"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.6 4.8L18.5 9.5l-4.9 1.6L12 16l-1.6-4.9-4.9-1.6 4.9-1.7z"/><path d="M18.5 16l.7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7z"/></svg>',
    reseed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-13.7-5.6L4 7.7M4 3v4.7h4.7"/><path d="M4 13a8 8 0 0 0 13.7 5.6L20 16.3M20 21v-4.7h-4.7"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V4h10v5M6 17H4.5A1.5 1.5 0 0 1 3 15.5v-5A1.5 1.5 0 0 1 4.5 9h15A1.5 1.5 0 0 1 21 10.5v5a1.5 1.5 0 0 1-1.5 1.5H18"/><rect x="7" y="14" width="10" height="6" rx="1"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6M4 4v4.6h4.6"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M15.8 8.2l-2.1 5.5-5.5 2.1 2.1-5.5z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M9.5 7V5h5v2M7 7l1 12.5A1.5 1.5 0 0 0 9.5 21h5a1.5 1.5 0 0 0 1.5-1.5L17 7"/></svg>'
  };

  var _cb = {};
  var _inited = false;
  var _modalOpen = false;
  var _modalType = null;
  var _modalOnClose = null;
  var _prevFocus = null;
  var _worldHudBuilt = false;
  var _worldHudVisible = false;
  var _isTouch = false;
  var _journalTab = 'secrets';
  var _interactClick = null;
  var _lastCandleCount = 0;
  var _joyPointerId = null;
  var _joyCenter = { x: 0, y: 0 };
  var _announceTimer = null;
  var _els = {};

  function qs(sel, parent) {
    return (parent || document).querySelector(sel);
  }

  function el(tag, attrs, htmlOrText) {
    var node = document.createElement(tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = attrs[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'className') node.className = v;
        else if (k === 'text') node.textContent = String(v);
        else if (k === 'html') node.innerHTML = String(v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (v === true) {
          node.setAttribute(k, '');
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (typeof htmlOrText === 'string') node.textContent = htmlOrText;
    return node;
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function ensureContainer(id, attrs) {
    var existing = document.getElementById(id);
    if (existing) return existing;
    var node = el('div', Object.assign({ id: id }, attrs || {}));
    document.body.appendChild(node);
    return node;
  }

  function iconSvg(name) {
    if (DW.ArtSVG && typeof DW.ArtSVG.uiIcon === 'function') {
      try {
        var out = DW.ArtSVG.uiIcon(name);
        if (out && out.indexOf('<svg') !== -1) return out;
      } catch (e) { /* fall through to crisp fallback */ }
    }
    return FALLBACK_ICONS[name] || FALLBACK_ICONS.sparkles;
  }

  function getFlowerIcon(speciesId) {
    if (DW.ArtSVG && typeof DW.ArtSVG.flowerIcon === 'function') {
      try {
        var out = DW.ArtSVG.flowerIcon(speciesId);
        if (out && out.indexOf('<svg') !== -1) return out;
      } catch (e) { /* fallback below */ }
    }
    var palette = {
      daisy: '#fffaf0',
      cornflower: '#6f96d1',
      buttercup: '#f2cb57',
      lavender: '#a991d4',
      cosmos: '#e595af'
    };
    var fill = palette[speciesId] || '#f2c1cf';
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="' + fill + '" opacity="0.88"/><circle cx="12" cy="12" r="2.6" fill="#d9a441"/></svg>';
  }

  function getCrestSvg(landmarkId, discovered) {
    if (DW.ArtSVG && typeof DW.ArtSVG.crestStamp === 'function') {
      try {
        var out = DW.ArtSVG.crestStamp(landmarkId, !!discovered);
        if (out && out.indexOf('<svg') !== -1) return out;
      } catch (e) { /* fallback below */ }
    }
    var bg = discovered ? '#f4e3c3' : '#e6dfd1';
    var stroke = discovered ? '#a87c3c' : '#8b8375';
    var inner = discovered
      ? '<circle cx="24" cy="24" r="10" fill="#c45f71" opacity="0.22"/><path d="M24 15l2.5 6h6l-4.8 3.6 1.8 6-5.5-3.8-5.5 3.8 1.8-6-4.8-3.6h6z" fill="#b88a3e"/>'
      : '<path d="M24 16c-4 3.5-5.5 7.5-3.5 11.5 2 3.5 5 3.5 7 0 2-4 .5-8-3.5-11.5z" fill="#9a9386" opacity="0.55"/>';
    return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="' + bg + '" stroke="' + stroke + '" stroke-width="1.8" stroke-dasharray="' + (discovered ? '' : '3 2.5') + '"/>' + inner + '</svg>';
  }

  function getVignetteSvg(landmarkId, mood) {
    if (DW.ArtSVG && typeof DW.ArtSVG.vignette === 'function') {
      try {
        var out = DW.ArtSVG.vignette(landmarkId, mood || 'morning');
        if (out && out.indexOf('<svg') !== -1) return out;
      } catch (e) { /* fallback below */ }
    }
    var bg1 = mood === 'starlight' ? '#1c2a44' : mood === 'golden' ? '#f5dca8' : '#d6eadb';
    var bg2 = mood === 'starlight' ? '#2e3e59' : mood === 'golden' ? '#e7b887' : '#a9d0b4';
    return '<svg viewBox="0 0 320 200" aria-hidden="true"><defs><linearGradient id="fb-' + escHtml(landmarkId) + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + bg1 + '"/><stop offset="1" stop-color="' + bg2 + '"/></linearGradient></defs><rect width="320" height="200" fill="url(#fb-' + escHtml(landmarkId) + ')"/><path d="M0 148 Q90 112 180 142 T320 128 V200 H0Z" fill="#4f7c5e" opacity="0.65"/><circle cx="250" cy="54" r="22" fill="#fff3c9" opacity="0.72"/></svg>';
  }

  function getBouquetSvg(speciesList) {
    if (DW.ArtSVG && typeof DW.ArtSVG.bouquet === 'function') {
      try {
        var out = DW.ArtSVG.bouquet(speciesList || []);
        if (out && out.indexOf('<svg') !== -1) return out;
      } catch (e) { /* fallback below */ }
    }
    return '<svg viewBox="0 0 180 220" aria-hidden="true"><path d="M52 104 L90 202 L128 104 Q90 120 52 104Z" fill="#d9b98c" stroke="#9d7b4f" stroke-width="2"/><path d="M62 152 Q90 166 118 152" fill="none" stroke="#c45f71" stroke-width="4" stroke-linecap="round"/><circle cx="90" cy="76" r="14" fill="#fffaf0"/><circle cx="90" cy="76" r="5" fill="#d9a441"/></svg>';
  }

  function getDiscoveredSet(state) {
    var set = {};
    var src = (state && (state.discovered || state.discoveredSecrets)) || [];
    if (src instanceof Set) {
      src.forEach(function (id) { set[id] = true; });
    } else if (Array.isArray(src)) {
      for (var i = 0; i < src.length; i++) set[src[i]] = true;
    } else if (src && typeof src === 'object') {
      var ks = Object.keys(src);
      for (var j = 0; j < ks.length; j++) if (src[ks[j]]) set[ks[j]] = true;
    }
    return set;
  }

  function countDiscovered(state) {
    return Object.keys(getDiscoveredSet(state)).length;
  }

  function normalizeBouquet(state) {
    var list = [];
    var counts = { daisy: 0, cornflower: 0, buttercup: 0, lavender: 0, cosmos: 0 };
    if (state && Array.isArray(state.flowerOrder) && state.flowerOrder.length) {
      for (var fi = 0; fi < state.flowerOrder.length; fi++) {
        var fsp = state.flowerOrder[fi];
        if (!fsp) continue;
        list.push(fsp);
        counts[fsp] = (counts[fsp] || 0) + 1;
      }
      if (state.flowers && typeof state.flowers === 'object') {
        var fkeys = Object.keys(state.flowers);
        for (var fk = 0; fk < fkeys.length; fk++) {
          var species = fkeys[fk];
          var targetN = Number(state.flowers[species]) || 0;
          if (targetN > (counts[species] || 0)) {
            var diff = targetN - (counts[species] || 0);
            counts[species] = targetN;
            for (var fd = 0; fd < diff; fd++) list.push(species);
          }
        }
      }
      return { list: list, counts: counts, total: list.length };
    }
    var raw = (state && (state.flowers || state.bouquet || state.flowersCollected || state.pickedFlowers)) || [];
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) {
        var sp = typeof raw[i] === 'string' ? raw[i] : (raw[i] && (raw[i].species || raw[i].id));
        if (!sp) continue;
        list.push(sp);
        counts[sp] = (counts[sp] || 0) + 1;
      }
    } else if (raw && typeof raw === 'object') {
      var keys = Object.keys(raw);
      for (var j = 0; j < keys.length; j++) {
        var key = keys[j];
        var n = Number(raw[key]) || 0;
        counts[key] = n;
        for (var k = 0; k < n; k++) list.push(key);
      }
    }
    return { list: list, counts: counts, total: list.length };
  }

  function getAllSecrets() {
    return (DW.Data && Array.isArray(DW.Data.SECRETS)) ? DW.Data.SECRETS : [];
  }

  function getSecretText(secret) {
    if (!secret) return '';
    return secret.message || secret.body || secret.note || secret.text || '';
  }

  function getSecretTitle(secret) {
    if (!secret) return 'Hidden Note';
    return secret.title || secret.heading || secret.name || secret.id || 'Hidden Note';
  }

  function getBiomeLabel(biomeIdOrName) {
    if (!biomeIdOrName) return 'Sunlit Meadow';
    var biomes = (DW.Data && Array.isArray(DW.Data.BIOMES)) ? DW.Data.BIOMES : [];
    for (var i = 0; i < biomes.length; i++) {
      if (biomes[i].id === biomeIdOrName) return biomes[i].name || biomes[i].label || biomeIdOrName;
    }
    return String(biomeIdOrName)
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function getCompassDir(secret) {
    if (!secret || typeof secret.x !== 'number' || typeof secret.y !== 'number') {
      return getBiomeLabel(secret && secret.biome);
    }
    var hub = C.CAKE_POS || { x: 1600, y: 1220 };
    var dx = secret.x - hub.x;
    var dy = secret.y - hub.y;
    if (Math.hypot(dx, dy) < 180) return 'Near the Cake';
    var angle = Math.atan2(dy, dx) * 180 / Math.PI;
    if (angle >= -22.5 && angle < 22.5) return 'East';
    if (angle >= 22.5 && angle < 67.5) return 'South-East';
    if (angle >= 67.5 && angle < 112.5) return 'South';
    if (angle >= 112.5 && angle < 157.5) return 'South-West';
    if (angle >= -67.5 && angle < -22.5) return 'North-East';
    if (angle >= -112.5 && angle < -67.5) return 'North';
    if (angle >= -157.5 && angle < -112.5) return 'North-West';
    return 'West';
  }

  function getFinaleLetterObj() {
    var letter = (DW.Data && DW.Data.FINALE_LETTER) || null;
    if (letter && typeof letter === 'object' && !Array.isArray(letter)) {
      return {
        eyebrow: letter.eyebrow || 'all twelve meadow notes found',
        heading: letter.heading || ('For ' + getRecipientName() + ' — On Your Birthday'),
        salutation: letter.salutation || '',
        paragraphs: Array.isArray(letter.paragraphs) ? letter.paragraphs.filter(Boolean) : [],
        closing: letter.closing || '',
        signoff: letter.signoff || getSenderSignature(),
        psLine: letter.psLine || ''
      };
    }
    var arr = Array.isArray(letter)
      ? letter.filter(Boolean)
      : String(letter || '').split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean);
    return {
      eyebrow: 'all twelve meadow notes found',
      heading: 'For ' + getRecipientName() + ' — On Your Birthday',
      salutation: '',
      paragraphs: arr,
      closing: '',
      signoff: getSenderSignature(),
      psLine: ''
    };
  }

  function getLetterParagraphs() {
    var obj = getFinaleLetterObj();
    var out = [];
    if (obj.salutation) out.push(obj.salutation);
    for (var i = 0; i < obj.paragraphs.length; i++) out.push(obj.paragraphs[i]);
    if (obj.closing) out.push(obj.closing);
    return out;
  }

  function getSenderSignature() {
    var cfg = DW.Config || DW.config || {};
    return cfg.senderSignature || 'Always cheering for you, your best friend';
  }

  function getRecipientName() {
    var cfg = DW.Config || DW.config || {};
    return cfg.recipientName || 'Dipti';
  }

  function getPostmarkLabel() {
    var cfg = DW.Config || DW.config || {};
    return cfg.postmarkLabel || 'SPECIAL EDITION';
  }

  /* ---- Focus Trap & Modal Stack Helpers ---- */
  function getFocusable(container) {
    if (!container) return [];
    var raw = container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var n = raw[i];
      if (n.offsetParent !== null || n === document.activeElement) out.push(n);
    }
    return out;
  }

  function onGlobalKeyDown(e) {
    if (!_modalOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAllModals(true);
      return;
    }
    if (e.key === 'Tab') {
      var dialog = qs('[role="dialog"]', _els.modalRoot);
      if (!dialog) return;
      var items = getFocusable(dialog);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }

  function openModalShell(kind, surfaceNode, onClose, opts) {
    opts = opts || {};
    var rootNode = _els.modalRoot;
    var wasOpen = _modalOpen;
    if (!wasOpen) {
      _prevFocus = document.activeElement && typeof document.activeElement.focus === 'function'
        ? document.activeElement
        : null;
    }
    _modalOpen = true;
    _modalType = kind;
    _modalOnClose = typeof onClose === 'function' ? onClose : null;

    rootNode.innerHTML = '';
    rootNode.classList.toggle('is-drawer', !!opts.drawer);
    var backdrop = el('div', {
      className: 'modal-backdrop',
      'aria-hidden': 'true',
      onClick: function () { closeAllModals(true); }
    });
    rootNode.appendChild(backdrop);
    rootNode.appendChild(surfaceNode);
    rootNode.setAttribute('aria-hidden', 'false');

    // Trigger CSS entrance transition cleanly
    rootNode.classList.remove('is-open');
    void rootNode.offsetWidth;
    rootNode.classList.add('is-open');

    syncJoystickDisplay();

    // Move focus gently into the dialog
    var focusTarget = opts.initialFocus || getFocusable(surfaceNode)[0] || surfaceNode;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      root.setTimeout(function () {
        if (_modalOpen && _els.modalRoot.contains(focusTarget)) {
          try { focusTarget.focus({ preventScroll: true }); } catch (err) { focusTarget.focus(); }
        }
      }, 24);
    }
  }

  function closeAllModals(notifyClose) {
    if (notifyClose === undefined) notifyClose = true;
    if (!_modalOpen && (!_els.modalRoot || !_els.modalRoot.classList.contains('is-open'))) {
      return;
    }
    var cb = _modalOnClose;
    var focusBack = _prevFocus;
    _modalOpen = false;
    _modalType = null;
    _modalOnClose = null;
    _prevFocus = null;

    if (_els.modalRoot) {
      _els.modalRoot.classList.remove('is-open', 'is-drawer');
      _els.modalRoot.innerHTML = '';
      _els.modalRoot.setAttribute('aria-hidden', 'true');
    }

    syncJoystickDisplay();

    if (notifyClose && typeof cb === 'function') {
      cb();
    }
    if (focusBack && typeof focusBack.focus === 'function' && document.body.contains(focusBack)) {
      try { focusBack.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  /* ---- Virtual Joystick ---- */
  function syncJoystickDisplay() {
    if (!_els.joystickZone) return;
    var show = _isTouch && _worldHudVisible && !_modalOpen;
    _els.joystickZone.hidden = !show;
    _els.joystickZone.classList.toggle('is-visible', show);
    _els.joystickZone.setAttribute('aria-hidden', show ? 'false' : 'true');
    if (!show) resetJoystick();
  }

  function resetJoystick() {
    _joyPointerId = null;
    if (_els.joystickZone) _els.joystickZone.classList.remove('is-dragging');
    if (_els.joystickKnob) _els.joystickKnob.style.transform = 'translate3d(0, 0, 0)';
    if (typeof _cb.onJoystick === 'function') _cb.onJoystick(0, 0);
  }

  function buildJoystick() {
    var zone = _els.joystickZone;
    if (!zone) return;
    if (!qs('.joystick-base', zone)) {
      zone.innerHTML = '';
      var base = el('div', { className: 'joystick-base', 'aria-hidden': 'true' });
      var knob = el('div', { className: 'joystick-knob' });
      base.appendChild(knob);
      zone.appendChild(base);
    }
    _els.joystickKnob = qs('.joystick-knob', zone);
    zone.setAttribute('role', 'application');
    zone.setAttribute('aria-label', 'Touch movement joystick');

    zone.addEventListener('pointerdown', function (e) {
      if (!_worldHudVisible || _modalOpen) return;
      e.preventDefault();
      e.stopPropagation();
      _joyPointerId = e.pointerId;
      if (zone.setPointerCapture) {
        try { zone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      var rect = zone.getBoundingClientRect();
      _joyCenter.x = rect.left + rect.width * 0.5;
      _joyCenter.y = rect.top + rect.height * 0.5;
      zone.classList.add('is-dragging');
      updateJoystickFromEvent(e);
    });

    zone.addEventListener('pointermove', function (e) {
      if (_joyPointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateJoystickFromEvent(e);
    });

    function onEnd(e) {
      if (_joyPointerId !== e.pointerId) return;
      e.preventDefault();
      resetJoystick();
    }
    zone.addEventListener('pointerup', onEnd);
    zone.addEventListener('pointercancel', onEnd);
    zone.addEventListener('lostpointercapture', resetJoystick);
  }

  function updateJoystickFromEvent(e) {
    var dx = e.clientX - _joyCenter.x;
    var dy = e.clientY - _joyCenter.y;
    var mag = Math.hypot(dx, dy);
    var clamped = Math.min(mag, MAX_JOYSTICK_R);
    var nx = mag > 0.001 ? dx / mag : 0;
    var ny = mag > 0.001 ? dy / mag : 0;
    var tx = nx * clamped;
    var ty = ny * clamped;
    if (_els.joystickKnob) {
      _els.joystickKnob.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0)';
    }
    var dead = 0.08;
    var norm = clamped / MAX_JOYSTICK_R;
    var out = norm < dead ? 0 : (norm - dead) / (1 - dead);
    if (typeof _cb.onJoystick === 'function') {
      _cb.onJoystick(nx * out, ny * out);
    }
  }

  /* ---- World HUD Construction & Incremental Updates ---- */
  function buildWorldHud() {
    var hud = _els.worldHud;
    if (!hud) return;
    hud.innerHTML = '';

    var bar = el('div', { className: 'hud-top-bar' });

    // Left: Brand + Biome tag
    var left = el('div', { className: 'hud-left' });
    var brand = el('div', { className: 'hud-brand-pill' });
    brand.appendChild(el('span', { className: 'hud-brand-dot', 'aria-hidden': 'true' }));
    brand.appendChild(el('span', { className: 'hud-brand-title', text: getRecipientName() + "'s Meadow" }));
    brand.appendChild(el('span', { className: 'hud-brand-sep', 'aria-hidden': 'true' }));
    var biomeTag = el('span', { className: 'hud-biome-tag', id: 'hud-biome-tag', text: 'Cake Pavilion' });
    brand.appendChild(biomeTag);
    left.appendChild(brand);

    // Right: Compact pills + Finale Ribbon
    var right = el('div', { className: 'hud-right' });

    var finaleBtn = el('button', {
      type: 'button',
      id: 'hud-finale-btn',
      className: 'hud-btn hud-btn--finale is-hidden',
      'aria-label': 'Open Rainbow Finale keepsake letter',
      html: iconSvg('sparkles') + '<span class="hud-btn-label">Rainbow Finale</span>',
      onClick: function () { if (_cb.onOpenFinale) _cb.onOpenFinale(); }
    });

    var journalBtn = el('button', {
      type: 'button',
      id: 'hud-journal-btn',
      className: 'hud-btn hud-btn--compact-mobile',
      'aria-label': 'Open Botanical Journal (J)',
      title: 'Journal (J)',
      html: iconSvg('journal') +
        '<span class="hud-btn-label">Journal</span>' +
        '<span class="hud-count" id="hud-secret-count">0/' + (C.TOTAL_SECRETS || 12) + '</span>',
      onClick: function () { if (_cb.onOpenJournal) _cb.onOpenJournal('secrets'); }
    });

    var bouquetBtn = el('button', {
      type: 'button',
      id: 'hud-bouquet-btn',
      className: 'hud-btn hud-btn--compact-mobile',
      'aria-label': 'Open Bouquet inside Journal',
      title: 'Bouquet',
      html: iconSvg('flower') +
        '<span class="hud-btn-label hud-btn-label--optional">Bouquet</span>' +
        '<span class="hud-count hud-count--bouquet" id="hud-bouquet-count">0</span>',
      onClick: function () { if (_cb.onOpenJournal) _cb.onOpenJournal('bouquet'); }
    });

    var moodBtn = el('button', {
      type: 'button',
      id: 'hud-mood-btn',
      className: 'hud-btn hud-btn--compact-mobile',
      'aria-label': 'Cycle meadow lighting mood',
      title: 'Switch lighting mood',
      html: '<span id="hud-mood-icon">' + iconSvg('auto') + '</span>' +
        '<span class="hud-btn-label" id="hud-mood-label">Auto</span>',
      onClick: function () { if (_cb.onCycleMood) _cb.onCycleMood(); }
    });

    var mapBtn = el('button', {
      type: 'button',
      id: 'hud-map-btn',
      className: 'hud-btn hud-btn--collapsible',
      'aria-label': 'Open meadow map (M)',
      title: 'Map (M)',
      html: iconSvg('map') + '<span class="hud-btn-label hud-btn-label--optional">Map</span>',
      onClick: function () { if (_cb.onOpenMap) _cb.onOpenMap(); }
    });

    var soundBtn = el('button', {
      type: 'button',
      id: 'hud-sound-btn',
      className: 'hud-btn hud-btn--icon',
      'aria-label': 'Toggle sound (V)',
      'aria-pressed': 'false',
      title: 'Sound (V)',
      html: iconSvg('sound-on'),
      onClick: function () { if (_cb.onToggleMute) _cb.onToggleMute(); }
    });

    var helpBtn = el('button', {
      type: 'button',
      id: 'hud-help-btn',
      className: 'hud-btn hud-btn--icon',
      'aria-label': 'Open controls & help',
      title: 'Controls & Help',
      html: iconSvg('help'),
      onClick: function () { if (_cb.onOpenHelp) _cb.onOpenHelp(); }
    });

    right.appendChild(finaleBtn);
    right.appendChild(journalBtn);
    right.appendChild(bouquetBtn);
    right.appendChild(moodBtn);
    right.appendChild(mapBtn);
    right.appendChild(soundBtn);
    right.appendChild(helpBtn);

    bar.appendChild(left);
    bar.appendChild(right);
    hud.appendChild(bar);

    _els.biomeTag = biomeTag;
    _els.finaleBtn = finaleBtn;
    _els.secretCount = qs('#hud-secret-count', hud);
    _els.bouquetCount = qs('#hud-bouquet-count', hud);
    _els.moodIcon = qs('#hud-mood-icon', hud);
    _els.moodLabel = qs('#hud-mood-label', hud);
    _els.soundBtn = soundBtn;
    _worldHudBuilt = true;
  }

  /* ---- Act I–III Binding ---- */
  function bindStaticControls() {
    var yesBtn = document.getElementById('act2-yes-btn') || qs('[data-action="popup-yes"]');
    if (yesBtn) {
      yesBtn.addEventListener('click', function () {
        if (_cb.onPopupYes) _cb.onPopupYes();
      });
    }

    var maybeBtn = document.getElementById('act2-maybe-btn') || qs('[data-action="popup-maybe"]');
    if (maybeBtn) {
      maybeBtn.addEventListener('click', function () {
        if (_cb.onPopupMaybe) _cb.onPopupMaybe();
      });
    }

    var introLayer = document.getElementById('intro-layer');
    if (introLayer) {
      introLayer.addEventListener('click', function (e) {
        if (e.target.closest('button, a')) return;
        if (_cb.onIntroAdvance) _cb.onIntroAdvance();
      });
    }

    var introAudioBtn = document.getElementById('intro-audio-btn') || qs('[data-action="toggle-audio"]');
    if (introAudioBtn) {
      introAudioBtn.addEventListener('click', function () {
        if (_cb.onToggleMute) _cb.onToggleMute();
      });
    }

    var blowBtn = document.getElementById('cake-blow-btn') || qs('[data-action="cake-blow"]');
    if (blowBtn) {
      blowBtn.addEventListener('click', function () {
        if (_cb.onBlowWish) _cb.onBlowWish();
      });
    }

    var micBtn = document.getElementById('cake-mic-btn') || qs('[data-action="cake-mic"]');
    if (micBtn) {
      micBtn.addEventListener('click', function () {
        if (_cb.onToggleMic) _cb.onToggleMic();
      });
    }

    var skipBtn = document.getElementById('cake-skip-btn') || qs('[data-action="cake-skip"]');
    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        if (_cb.onSkipToMeadow) _cb.onSkipToMeadow();
      });
    }

    var melodyBtn = document.getElementById('cake-melody-btn') || qs('[data-action="cake-melody"]');
    if (melodyBtn) {
      melodyBtn.addEventListener('click', function () {
        if (_cb.onReplayMelody) _cb.onReplayMelody();
      });
    }
  }

  function ensureCakeControls() {
    var host = document.getElementById('cake-controls');
    if (!host || host.children.length > 0) return;
    var act3Copy = (DW.Data && DW.Data.INTRO_COPY && DW.Data.INTRO_COPY.act3) || {};
    var blowBtn = el('button', {
      type: 'button',
      id: 'cake-blow-btn',
      text: act3Copy.blowBtnLabel || 'Make a wish & blow',
      onClick: function () { if (_cb.onBlowWish) _cb.onBlowWish(); }
    });
    var micBtn = el('button', {
      type: 'button',
      id: 'cake-mic-btn',
      'aria-pressed': 'false',
      html: iconSvg('mic') + '<span>' + escHtml(act3Copy.micBtnLabel || 'Use Mic') + '</span>',
      onClick: function () { if (_cb.onToggleMic) _cb.onToggleMic(); }
    });
    var audioBtn = el('button', {
      type: 'button',
      id: 'cake-audio-btn',
      'aria-pressed': 'false',
      html: iconSvg('sound-on') + '<span>' + escHtml(act3Copy.melodyBtnLabel || 'Play melody') + '</span>',
      onClick: function () { if (_cb.onReplayMelody) _cb.onReplayMelody(); }
    });
    host.appendChild(blowBtn);
    host.appendChild(micBtn);
    host.appendChild(audioBtn);
  }

  /* ---- Public API ---- */
  var UI = {
    init: function (callbacks) {
      _cb = callbacks || {};
      _isTouch = !!(DW.env && DW.env.touchDevice);

      _els.introLayer = document.getElementById('intro-layer');
      _els.act1 = document.getElementById('act1-panel') || document.getElementById('act1-question') || qs('.act1-panel');
      _els.act1Hint = document.getElementById('act1-idle-hint') || document.getElementById('intro-idle-hint') || qs('.intro-idle-hint');
      _els.act2 = document.getElementById('act2-card') || document.getElementById('act2-popup') || qs('.act2-card');
      _els.act2Sub = document.getElementById('act2-body') || document.getElementById('act2-subcopy') || qs('.act2-body');
      _els.act2Maybe = document.getElementById('act2-maybe-btn') || qs('[data-action="popup-maybe"]');
      _els.act2Pip = document.getElementById('pip-peek') || document.getElementById('act2-peeking-pip') || qs('.pip-peek');
      _els.cakeHud = document.getElementById('cake-hud');
      _els.candleButtons = ensureContainer('candle-buttons', { 'aria-hidden': 'true' });
      _els.worldHud = ensureContainer('world-hud', { 'aria-label': 'Meadow controls', 'aria-hidden': 'true' });
      _els.interactPrompt = ensureContainer('interact-prompt', { 'aria-hidden': 'true' });
      _els.joystickZone = ensureContainer('joystick-zone', { 'aria-hidden': 'true' });
      _els.toastContainer = ensureContainer('toast-container', { 'aria-live': 'polite', 'aria-atomic': 'false' });
      _els.modalRoot = ensureContainer('modal-root', { 'aria-hidden': 'true' });
      _els.printKeepsake = ensureContainer('print-keepsake', { 'aria-hidden': 'true' });
      _els.srAnnouncer = ensureContainer('sr-announcer', {
        className: 'sr-only',
        'aria-live': 'polite',
        'aria-atomic': 'true',
        role: 'status'
      });

      if (!_inited) {
        bindStaticControls();
        ensureCakeControls();
        buildJoystick();
        document.addEventListener('keydown', onGlobalKeyDown);
        _inited = true;
      }

      if (!_worldHudBuilt) buildWorldHud();
      syncJoystickDisplay();
    },

    /* ---- Acts I–II ---- */
    showIntroQuestion: function () {
      if (_els.introLayer) {
        _els.introLayer.hidden = false;
        _els.introLayer.classList.remove('is-hidden', 'is-fading');
        _els.introLayer.classList.add('is-active');
        _els.introLayer.setAttribute('data-act', '1');
        _els.introLayer.setAttribute('aria-hidden', 'false');
      }
      if (_els.act1) {
        _els.act1.hidden = false;
        _els.act1.classList.remove('is-hidden');
        _els.act1.classList.add('is-visible');
      }
      if (_els.act2) {
        _els.act2.hidden = true;
        _els.act2.classList.remove('is-visible');
        _els.act2.setAttribute('data-peek', '0');
      }
      if (_els.act2Pip) _els.act2Pip.setAttribute('data-peek', '0');
      if (_els.act1Hint) _els.act1Hint.classList.remove('is-visible');
      UI.hideCakeHud();
    },

    showIntroIdleHint: function () {
      if (_els.act1Hint) {
        _els.act1Hint.hidden = false;
        _els.act1Hint.classList.remove('is-hidden');
        _els.act1Hint.classList.add('is-visible');
      }
    },

    showPopupPrompt: function () {
      if (_els.introLayer) {
        _els.introLayer.hidden = false;
        _els.introLayer.classList.remove('is-hidden', 'is-fading');
        _els.introLayer.classList.add('is-active');
        _els.introLayer.setAttribute('data-act', '2');
        _els.introLayer.setAttribute('aria-hidden', 'false');
      }
      if (_els.act1) {
        _els.act1.classList.remove('is-visible');
      }
      if (_els.act1Hint) _els.act1Hint.classList.remove('is-visible');
      if (_els.act2) {
        _els.act2.hidden = false;
        _els.act2.classList.remove('is-hidden');
        _els.act2.classList.add('is-visible');
        _els.act2.setAttribute('data-peek', '0');
      }
      if (_els.act2Pip) _els.act2Pip.setAttribute('data-peek', '0');
      var yesBtn = document.getElementById('act2-yes-btn');
      if (yesBtn && typeof yesBtn.focus === 'function') {
        root.setTimeout(function () {
          try { yesBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }, 120);
      }
    },

    updatePopupStep: function (step, text, btnText) {
      var s = String(step);
      if (_els.act2) {
        _els.act2.setAttribute('data-peek', s);
        _els.act2.setAttribute('data-step', s);
        _els.act2.classList.remove('is-nudged');
        void _els.act2.offsetWidth;
        _els.act2.classList.add('is-nudged');
      }
      if (_els.act2Pip) {
        _els.act2Pip.setAttribute('data-peek', s);
        _els.act2Pip.setAttribute('data-step', s);
        _els.act2Pip.classList.toggle('is-peeking', step >= 1);
        _els.act2Pip.classList.toggle('step-1', step === 1);
        _els.act2Pip.classList.toggle('step-2', step === 2);
        _els.act2Pip.classList.toggle('step-3', step >= 3);
        _els.act2Pip.classList.toggle('is-waving', step >= 3);
      }
      if (_els.act2Sub && text) _els.act2Sub.textContent = text;
      if (_els.act2Maybe && btnText) _els.act2Maybe.textContent = btnText;
      if (text) UI.announce(text);
    },

    hideIntro: function () {
      if (_els.introLayer) {
        _els.introLayer.classList.remove('is-active');
        _els.introLayer.classList.add('is-fading');
        _els.introLayer.setAttribute('aria-hidden', 'true');
        root.setTimeout(function () {
          if (_els.introLayer && _els.introLayer.classList.contains('is-fading')) {
            _els.introLayer.hidden = true;
            _els.introLayer.classList.add('is-hidden');
          }
        }, 420);
      }
      if (_els.act2) {
        _els.act2.classList.remove('is-visible');
      }
    },

    /* ---- Act III: Cake Presentation HUD + Accessible Candle Buttons ---- */
    showCakeHud: function (status) {
      if (_els.cakeHud) {
        _els.cakeHud.hidden = false;
        _els.cakeHud.classList.remove('is-hidden');
        _els.cakeHud.classList.add('is-visible');
        _els.cakeHud.setAttribute('aria-hidden', 'false');
      }
      if (_els.candleButtons) {
        _els.candleButtons.setAttribute('aria-hidden', 'false');
      }
      _lastCandleCount = 0;
      UI.updateCakeHud(status || {});
    },

    updateCakeHud: function (status) {
      status = status || {};
      var litArr = Array.isArray(status.candlesLit) ? status.candlesLit : [];
      var litCount = 0;
      for (var i = 0; i < litArr.length; i++) if (litArr[i]) litCount++;

      var banner = document.getElementById('cake-banner') || qs('.cake-banner');
      if (banner && typeof status.bannerVisible === 'boolean') {
        banner.hidden = !status.bannerVisible;
        banner.classList.toggle('is-visible', status.bannerVisible);
      }

      var bubble = document.getElementById('pip-bubble');
      if (bubble) {
        if (status.pipBubble) {
          bubble.hidden = false;
          bubble.classList.add('is-visible');
          if (bubble.textContent !== status.pipBubble) bubble.textContent = status.pipBubble;
          if (status.pipScreenPos && typeof status.pipScreenPos.headX === 'number' && typeof status.pipScreenPos.headY === 'number') {
            var vw = root.innerWidth || 1280;
            var vh = root.innerHeight || 720;
            var halfW = (bubble.offsetWidth > 0 ? bubble.offsetWidth * 0.5 : Math.min(105, vw * 0.23));
            var minX = halfW + 12;
            var maxX = Math.max(minX, vw - halfW - 12);
            var anchorX = Math.max(minX, Math.min(maxX, status.pipScreenPos.headX - (vw < 520 ? 18 : 34)));
            var anchorY = Math.max(126, Math.min(vh - 170, status.pipScreenPos.headY - 14));
            bubble.style.left = anchorX.toFixed(1) + 'px';
            bubble.style.top = anchorY.toFixed(1) + 'px';
          }
        } else {
          bubble.hidden = true;
          bubble.classList.remove('is-visible');
        }
      }

      var statusEl = document.getElementById('cake-prompt') || document.getElementById('cake-status-text') || qs('.cake-prompt');
      if (statusEl) {
        if (status.phase === 'celebrate' || (litArr.length && litCount === 0)) {
          statusEl.textContent = 'Every wish tucked safely in the breeze…';
        } else if (status.phase === 'dropping' || status.phase === 'drop') {
          statusEl.textContent = 'A special delivery is floating down…';
        } else if (litArr.length) {
          statusEl.textContent = litCount + (litCount === 1 ? ' candle glowing — click, swipe, or press Space!' : ' candles glowing — click, swipe, or press Space!');
        }
      }

      var micBtn = document.getElementById('cake-mic-btn');
      if (micBtn) {
        micBtn.setAttribute('aria-pressed', status.micActive ? 'true' : 'false');
        micBtn.classList.toggle('is-active', !!status.micActive);
        var act3Copy = (DW.Data && DW.Data.INTRO_COPY && DW.Data.INTRO_COPY.act3) || {};
        var micSpan = qs('span', micBtn);
        if (micSpan) micSpan.textContent = status.micActive ? (act3Copy.micActiveLabel || 'Listening…') : (act3Copy.micBtnLabel || 'Use Mic');
      }

      var blowBtn = document.getElementById('cake-blow-btn');
      if (blowBtn) {
        var ready = status.dropDone !== false && litCount > 0;
        blowBtn.disabled = !ready;
        blowBtn.classList.toggle('is-hidden', litArr.length > 0 && litCount === 0);
      }

      var skipBtn = document.getElementById('cake-skip-btn');
      if (skipBtn && typeof status.showSkip === 'boolean') {
        skipBtn.hidden = !status.showSkip;
        skipBtn.classList.toggle('is-hidden', !status.showSkip);
      }

      // Sync accessible invisible candle hit buttons
      var rects = status.candleScreenRects || [];
      var host = _els.candleButtons;
      if (!host) return;
      if (!rects.length || !status.dropDone) {
        if (host.childNodes.length) host.innerHTML = '';
        _lastCandleCount = 0;
        return;
      }

      if (_lastCandleCount !== rects.length) {
        host.innerHTML = '';
        for (var idx = 0; idx < rects.length; idx++) {
          (function (ci) {
            var b = el('button', {
              type: 'button',
              className: 'candle-hit-btn',
              'data-candle-index': String(ci),
              'aria-label': 'Blow out candle ' + (ci + 1),
              onClick: function (e) {
                e.stopPropagation();
                if (_cb.onCandleClick) _cb.onCandleClick(ci);
              }
            });
            host.appendChild(b);
          })(idx);
        }
        _lastCandleCount = rects.length;
      }

      var maxPitch = Infinity;
      if (rects.length > 1) {
        for (var pi = 0; pi < rects.length - 1; pi++) {
          var ra = rects[pi];
          var rb = rects[pi + 1];
          var acx = ra.cx != null ? ra.cx : ((ra.left != null ? ra.left : (ra.x || 0)) + (ra.width || ra.w || 16) * 0.5);
          var bcx = rb.cx != null ? rb.cx : ((rb.left != null ? rb.left : (rb.x || 0)) + (rb.width || rb.w || 16) * 0.5);
          var pGap = Math.abs(bcx - acx);
          if (pGap > 1 && pGap < maxPitch) maxPitch = pGap;
        }
      }

      var btns = host.children;
      for (var j = 0; j < rects.length && j < btns.length; j++) {
        var r = rects[j];
        var rw = r.width != null ? r.width : (r.w != null ? r.w : Math.max(16, (r.r || 12) * 2));
        var rh = r.height != null ? r.height : (r.h != null ? r.h : Math.max(48, (r.r || 22) * 2.2));
        var hasBoxSize = r.width != null || r.w != null;
        var hasBoxHeight = r.height != null || r.h != null;
        var left = r.left != null
          ? r.left
          : (r.x != null ? (hasBoxSize ? r.x - (r.centered ? rw / 2 : 0) : r.x - (r.r || 12)) : 0);
        var top = r.top != null
          ? r.top
          : (r.y != null ? (hasBoxHeight ? r.y - (r.centered ? rh / 2 : 0) : r.y - (r.r || 24)) : 0);
        var centerX = r.cx != null ? r.cx : (left + rw * 0.5);
        var btnW = isFinite(maxPitch)
          ? Math.min(Math.max(rw, 8), Math.max(8, maxPitch - 0.5))
          : Math.max(12, rw);
        var isLit = litArr[j] !== false;
        var btn = btns[j];
        btn.style.boxSizing = 'border-box';
        btn.style.left = (centerX - btnW * 0.5).toFixed(1) + 'px';
        btn.style.top = (top - 8).toFixed(1) + 'px';
        btn.style.width = btnW.toFixed(1) + 'px';
        btn.style.height = Math.max(44, rh + 16).toFixed(1) + 'px';
        btn.disabled = !isLit;
        btn.classList.toggle('is-blown', !isLit);
        btn.setAttribute('aria-label', isLit ? ('Blow out candle ' + (j + 1)) : ('Candle ' + (j + 1) + ' blown out'));
      }
    },

    hideCakeHud: function () {
      if (_els.cakeHud) {
        _els.cakeHud.classList.remove('is-visible');
        _els.cakeHud.setAttribute('aria-hidden', 'true');
        _els.cakeHud.hidden = true;
      }
      if (_els.candleButtons) {
        _els.candleButtons.innerHTML = '';
        _els.candleButtons.setAttribute('aria-hidden', 'true');
      }
      _lastCandleCount = 0;
    },

    /* ---- Act IV: World HUD ---- */
    showWorldHud: function (state) {
      if (!_worldHudBuilt) buildWorldHud();
      _worldHudVisible = true;
      if (_els.worldHud) {
        _els.worldHud.hidden = false;
        _els.worldHud.classList.remove('is-hidden');
        _els.worldHud.setAttribute('aria-hidden', 'false');
        void _els.worldHud.offsetWidth;
        _els.worldHud.classList.add('is-visible');
      }
      UI.updateWorldHud(state);
      syncJoystickDisplay();
    },

    updateWorldHud: function (state) {
      if (!_worldHudBuilt) buildWorldHud();
      state = state || {};
      var total = C.TOTAL_SECRETS || 12;
      var found = countDiscovered(state);
      var bouquet = normalizeBouquet(state);
      var moodMode = state.moodMode || 'auto';
      var activeMood = state.activeMood || (moodMode === 'auto' ? 'morning' : moodMode);
      var isMuted = !!state.muted;

      if (_els.secretCount) _els.secretCount.textContent = found + '/' + total;
      if (_els.bouquetCount) _els.bouquetCount.textContent = String(bouquet.total);
      if (_els.biomeTag) _els.biomeTag.textContent = getBiomeLabel(state.biomeName || state.activeBiome || 'Cake Pavilion');

      if (_els.moodLabel) _els.moodLabel.textContent = MOOD_LABELS[moodMode] || 'Auto';
      if (_els.moodIcon) {
        var iconKey = MOOD_ICONS[moodMode] || MOOD_ICONS[activeMood] || 'auto';
        if (_els.moodIcon.getAttribute('data-icon') !== iconKey) {
          _els.moodIcon.innerHTML = iconSvg(iconKey);
          _els.moodIcon.setAttribute('data-icon', iconKey);
        }
      }

      if (_els.soundBtn) {
        _els.soundBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
        _els.soundBtn.setAttribute('aria-label', isMuted ? 'Unmute meadow audio (V)' : 'Mute meadow audio (V)');
        var sKey = isMuted ? 'sound-off' : 'sound-on';
        if (_els.soundBtn.getAttribute('data-icon') !== sKey) {
          _els.soundBtn.innerHTML = iconSvg(sKey);
          _els.soundBtn.setAttribute('data-icon', sKey);
        }
      }

      if (_els.finaleBtn) {
        _els.finaleBtn.classList.toggle('is-hidden', found < total);
      }

      var introAudioBtn = document.getElementById('intro-audio-btn');
      if (introAudioBtn) {
        introAudioBtn.setAttribute('aria-pressed', isMuted ? 'false' : 'true');
        var labelSpan = qs('.intro-audio-label', introAudioBtn);
        if (labelSpan) labelSpan.textContent = isMuted ? 'Sound off' : 'Sound on';
        else introAudioBtn.textContent = isMuted ? 'Sound off' : 'Sound on';
      }
    },

    /* ---- Toasts ---- */
    showToast: function (title, subtitle, duration) {
      var host = _els.toastContainer;
      if (!host || !title) return;
      duration = duration == null ? 3600 : duration;

      // Limit stack to 3 ribbons
      while (host.children.length >= 3) {
        host.removeChild(host.firstChild);
      }

      var toast = el('div', { className: 'dw-toast', role: 'status' });
      toast.appendChild(el('div', { className: 'dw-toast-title', text: title }));
      if (subtitle) toast.appendChild(el('div', { className: 'dw-toast-sub', text: subtitle }));
      host.appendChild(toast);

      root.requestAnimationFrame(function () {
        toast.classList.add('is-shown');
      });

      root.setTimeout(function () {
        toast.classList.remove('is-shown');
        toast.classList.add('is-leaving');
        root.setTimeout(function () {
          if (toast.parentNode === host) host.removeChild(toast);
        }, 320);
      }, duration);
    },

    /* ---- Floating Interact Prompt ---- */
    showInteractPrompt: function (label, screenPos, onClick) {
      var host = _els.interactPrompt;
      if (!host || !label || !screenPos || _modalOpen) {
        UI.hideInteractPrompt();
        return;
      }
      _interactClick = typeof onClick === 'function' ? onClick : null;
      var btn = qs('.interact-pill', host);
      if (!btn) {
        btn = el('button', {
          type: 'button',
          className: 'interact-pill',
          onClick: function (e) {
            e.stopPropagation();
            if (_interactClick) _interactClick();
          }
        });
        btn.appendChild(el('span', { className: 'interact-key', text: _isTouch ? 'Tap' : 'E' }));
        btn.appendChild(el('span', { className: 'interact-label', text: label }));
        host.innerHTML = '';
        host.appendChild(btn);
      } else {
        var lbl = qs('.interact-label', btn);
        if (lbl && lbl.textContent !== label) lbl.textContent = label;
        var key = qs('.interact-key', btn);
        var keyText = _isTouch ? 'Tap' : 'E';
        if (key && key.textContent !== keyText) key.textContent = keyText;
      }

      var vw = root.innerWidth || 1280;
      var vh = root.innerHeight || 720;
      var padX = Math.min(115, vw * 0.28);
      var x = Math.max(padX, Math.min(vw - padX, screenPos.x));
      var y = Math.max(108, Math.min(vh - 28, screenPos.y - 18));
      host.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0) translate(-50%, -100%)';
      host.hidden = false;
      host.classList.add('is-visible');
      host.setAttribute('aria-hidden', 'false');
    },

    hideInteractPrompt: function () {
      _interactClick = null;
      if (_els.interactPrompt) {
        _els.interactPrompt.classList.remove('is-visible');
        _els.interactPrompt.setAttribute('aria-hidden', 'true');
        _els.interactPrompt.hidden = true;
      }
    },

    /* ---- 1. Secret Postcard Modal ---- */
    openSecretModal: function (secret, progress, mood, onClose, navHandlers) {
      if (!secret) return;
      progress = progress || {};
      navHandlers = navHandlers || {};
      var total = progress.total || C.TOTAL_SECRETS || 12;
      var found = progress.found != null ? progress.found : 1;
      var num = secret.order || secret.number || secret.index || (getAllSecrets().indexOf(secret) + 1) || 1;
      var numPad = (num < 10 ? '0' : '') + num;
      var biome = String(secret.zone || getBiomeLabel(secret.biome || secret.biomeName || 'Meadow')).toUpperCase();
      var stampText = secret.postmark || ('SECRET ' + numPad + ' · ' + biome);
      var tone = (secret.tone || 'warm').toLowerCase();
      var closeLabel = navHandlers.returnLabel || progress.returnLabel || 'Keep wandering';

      var card = el('div', {
        className: 'modal-surface postcard-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'postcard-title'
      });

      var inner = el('div', { className: 'postcard-inner' });
      var closeBtn = el('button', {
        type: 'button',
        className: 'dw-icon-btn postcard-close',
        'aria-label': 'Close postcard',
        html: iconSvg('close'),
        onClick: function () { closeAllModals(true); }
      });

      var vignette = el('div', {
        className: 'postcard-vignette',
        html: getVignetteSvg(secret.id, mood || 'morning')
      });

      var metaRow = el('div', { className: 'postcard-meta-row' });
      metaRow.appendChild(el('span', {
        className: 'postmark-badge',
        html: escHtml(stampText) +
          ' <span class="postmark-waves">&approx; ' + escHtml(getPostmarkLabel()) + '</span>'
      }));
      metaRow.appendChild(el('span', {
        className: 'tone-pill',
        'data-tone': tone,
        text: tone
      }));

      var title = el('h2', {
        className: 'postcard-title',
        id: 'postcard-title',
        text: getSecretTitle(secret)
      });

      var body = el('p', {
        className: 'postcard-body',
        text: getSecretText(secret)
      });

      var footer = el('div', { className: 'postcard-footer' });
      var navWrap = el('div', { className: 'postcard-nav' });
      if (navHandlers.onPrev || navHandlers.onNext) {
        var prevBtn = el('button', {
          type: 'button',
          className: 'dw-btn dw-btn--ghost dw-btn--sm',
          text: '← Previous',
          disabled: !!navHandlers.prevDisabled,
          onClick: function () { if (navHandlers.onPrev) navHandlers.onPrev(); }
        });
        var nextBtn = el('button', {
          type: 'button',
          className: 'dw-btn dw-btn--ghost dw-btn--sm',
          text: 'Next →',
          disabled: !!navHandlers.nextDisabled,
          onClick: function () { if (navHandlers.onNext) navHandlers.onNext(); }
        });
        navWrap.appendChild(prevBtn);
        navWrap.appendChild(nextBtn);
      } else {
        navWrap.appendChild(el('span', {
          className: 'stamp-num',
          text: found + ' of ' + total + ' secrets gathered'
        }));
      }

      var primaryBtn = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--primary',
        text: closeLabel,
        onClick: function () { closeAllModals(true); }
      });

      footer.appendChild(navWrap);
      footer.appendChild(primaryBtn);

      inner.appendChild(closeBtn);
      inner.appendChild(vignette);
      inner.appendChild(metaRow);
      inner.appendChild(title);
      inner.appendChild(body);
      inner.appendChild(footer);
      card.appendChild(inner);

      UI.hideInteractPrompt();
      UI.announce('Secret ' + num + ' discovered: ' + getSecretTitle(secret));
      openModalShell('secret', card, onClose, { initialFocus: primaryBtn });
    },

    /* ---- 2. Botanical Journal Drawer ---- */
    openJournalDrawer: function (state, world, handlers, onClose) {
      handlers = handlers || {};
      if (handlers.initialTab) _journalTab = handlers.initialTab;
      var secrets = getAllSecrets();
      var discovered = getDiscoveredSet(state);
      var foundCount = Object.keys(discovered).length;
      var total = secrets.length || C.TOTAL_SECRETS || 12;
      var bouquet = normalizeBouquet(state);
      var pct = Math.round((foundCount / total) * 100);

      var drawer = el('aside', {
        className: 'modal-surface journal-drawer',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'journal-title'
      });

      var header = el('div', { className: 'journal-header' });
      var hLeft = el('div', { style: 'flex:1; min-width:0;' });
      hLeft.appendChild(el('div', { className: 'journal-eyebrow', text: getRecipientName() + "'s Sanctuary" }));
      hLeft.appendChild(el('h2', { className: 'journal-title', id: 'journal-title', text: 'Field Journal' }));
      var pBar = el('div', { className: 'journal-progress-bar', 'aria-label': foundCount + ' of ' + total + ' secrets found' });
      var pFill = el('div', { className: 'journal-progress-fill' });
      pFill.style.width = pct + '%';
      pBar.appendChild(pFill);
      hLeft.appendChild(pBar);

      var closeBtn = el('button', {
        type: 'button',
        className: 'dw-icon-btn',
        'aria-label': 'Close field journal',
        html: iconSvg('close'),
        onClick: function () { closeAllModals(true); }
      });
      header.appendChild(hLeft);
      header.appendChild(closeBtn);

      var tabs = el('div', { className: 'journal-tabs', role: 'tablist' });
      var secretsTabBtn = el('button', {
        type: 'button',
        className: 'journal-tab',
        role: 'tab',
        id: 'tab-secrets',
        'aria-selected': _journalTab === 'secrets' ? 'true' : 'false',
        text: 'Secrets (' + foundCount + '/' + total + ')',
        onClick: function () { switchTab('secrets'); }
      });
      var bouquetTabBtn = el('button', {
        type: 'button',
        className: 'journal-tab',
        role: 'tab',
        id: 'tab-bouquet',
        'aria-selected': _journalTab === 'bouquet' ? 'true' : 'false',
        text: 'Bouquet (' + bouquet.total + ')',
        onClick: function () { switchTab('bouquet'); }
      });
      tabs.appendChild(secretsTabBtn);
      tabs.appendChild(bouquetTabBtn);

      var body = el('div', { className: 'journal-body', role: 'tabpanel' });

      function renderSecretsTab() {
        body.innerHTML = '';
        body.setAttribute('aria-labelledby', 'tab-secrets');
        var grid = el('div', { className: 'secrets-grid' });
        for (var i = 0; i < secrets.length; i++) {
          (function (s, idx) {
            var isFound = !!discovered[s.id];
            var numStr = ((idx + 1) < 10 ? '0' : '') + (idx + 1);
            var card = el('button', {
              type: 'button',
              className: 'stamp-card' + (isFound ? '' : ' stamp-card--locked'),
              disabled: !isFound,
              'aria-label': isFound
                ? ('Read secret ' + (idx + 1) + ': ' + getSecretTitle(s))
                : ('Undiscovered secret ' + (idx + 1) + '. Hint: ' + (s.hint || getCompassDir(s))),
              onClick: function () {
                if (isFound && handlers.onSelectSecret) handlers.onSelectSecret(s);
              }
            });
            var top = el('div', { className: 'stamp-card-top' });
            top.appendChild(el('span', { className: 'stamp-svg-wrap', html: getCrestSvg(s.id, isFound) }));
            top.appendChild(el('span', { className: 'stamp-num', text: 'NO. ' + numStr }));
            card.appendChild(top);
            if (isFound) {
              card.appendChild(el('div', { className: 'stamp-title', text: getSecretTitle(s) }));
              card.appendChild(el('div', { className: 'stamp-sub', text: s.zone || getBiomeLabel(s.biome) }));
            } else {
              card.appendChild(el('div', { className: 'stamp-title', text: 'Pressed leaf waiting…' }));
              card.appendChild(el('div', { className: 'stamp-sub', text: s.hint || ('Follow the path ' + getCompassDir(s) + '.') }));
              card.appendChild(el('div', {
                className: 'stamp-compass',
                html: '&#x2726; ' + escHtml(getCompassDir(s))
              }));
            }
            grid.appendChild(card);
          })(secrets[i], i);
        }
        body.appendChild(grid);
      }

      function renderBouquetTab() {
        body.innerHTML = '';
        body.setAttribute('aria-labelledby', 'tab-bouquet');
        var wrap = el('div', { className: 'bouquet-panel' });
        wrap.appendChild(el('div', { className: 'bouquet-stage', html: getBouquetSvg(bouquet.list) }));
        var cap = bouquet.total === 0
          ? 'Your kraft paper is ready — wander the meadow to gather wildflowers.'
          : bouquet.total < 5
            ? 'A sweet beginning wrapped in twine. Keep wandering for more stems!'
            : 'Look at that bundle — wrapped bright and fresh just for ' + getRecipientName() + '.';
        wrap.appendChild(el('p', { className: 'bouquet-caption', text: cap }));

        var speciesMeta = (DW.Data && Array.isArray(DW.Data.FLOWERS) && DW.Data.FLOWERS.length)
          ? DW.Data.FLOWERS
          : [
              { id: 'daisy', name: 'Daisy' },
              { id: 'cornflower', name: 'Cornflower' },
              { id: 'buttercup', name: 'Buttercup' },
              { id: 'lavender', name: 'Lavender' },
              { id: 'cosmos', name: 'Cosmos' }
            ];
        var chips = el('div', { className: 'species-chips' });
        for (var i = 0; i < speciesMeta.length; i++) {
          var sp = speciesMeta[i];
          var spId = sp.id || sp;
          var spName = sp.name || sp.label || spId;
          var cnt = bouquet.counts[spId] || 0;
          var chip = el('div', { className: 'species-chip' });
          chip.appendChild(el('span', { className: 'species-chip-icon', html: getFlowerIcon(spId) }));
          chip.appendChild(el('span', { className: 'species-chip-name', text: spName }));
          chip.appendChild(el('span', { className: 'species-chip-count', text: '×' + cnt }));
          chips.appendChild(chip);
        }
        wrap.appendChild(chips);
        body.appendChild(wrap);
      }

      function switchTab(tab) {
        _journalTab = tab;
        secretsTabBtn.setAttribute('aria-selected', tab === 'secrets' ? 'true' : 'false');
        bouquetTabBtn.setAttribute('aria-selected', tab === 'bouquet' ? 'true' : 'false');
        if (tab === 'bouquet') renderBouquetTab();
        else renderSecretsTab();
      }

      var footer = el('div', { className: 'journal-footer' });
      footer.appendChild(el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--ghost dw-btn--sm',
        html: iconSvg('replay') + '<span>Replay Balloon Drop</span>',
        onClick: function () {
          closeAllModals(false);
          if (handlers.onReplayDrop) handlers.onReplayDrop();
          else if (_cb.onReplayDrop) _cb.onReplayDrop();
        }
      }));
      footer.appendChild(el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--sage dw-btn--sm',
        html: iconSvg('download') + '<span>Save Greeting PNG</span>',
        onClick: function () { UI.downloadGreetingPng(state); }
      }));
      if (foundCount >= total) {
        footer.appendChild(el('button', {
          type: 'button',
          className: 'dw-btn dw-btn--gold dw-btn--sm',
          html: iconSvg('sparkles') + '<span>Visit Finale</span>',
          onClick: function () {
            closeAllModals(false);
            if (handlers.onOpenFinale) handlers.onOpenFinale();
            else if (_cb.onOpenFinale) _cb.onOpenFinale();
          }
        }));
      }

      drawer.appendChild(header);
      drawer.appendChild(tabs);
      drawer.appendChild(body);
      drawer.appendChild(footer);
      switchTab(_journalTab);

      UI.hideInteractPrompt();
      openModalShell('journal', drawer, onClose, { drawer: true, initialFocus: closeBtn });
    },

    /* ---- 3. Map Modal ---- */
    openMapModal: function (drawFn, handlersOrOnClose, maybeOnClose) {
      var handlers = {};
      var onClose = null;
      if (typeof handlersOrOnClose === 'function') {
        onClose = handlersOrOnClose;
      } else {
        handlers = handlersOrOnClose || {};
        onClose = typeof maybeOnClose === 'function' ? maybeOnClose : null;
      }

      var modal = el('div', {
        className: 'modal-surface map-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'map-modal-title'
      });

      var header = el('div', { className: 'modal-header' });
      var hText = el('div');
      hText.appendChild(el('h2', { className: 'modal-title', id: 'map-modal-title', text: 'Meadow Cartography' }));
      hText.appendChild(el('p', { className: 'modal-subtitle', text: 'Every bridge, grove, and secret tucked around the Cake Pavilion.' }));
      var closeBtn = el('button', {
        type: 'button',
        className: 'dw-icon-btn',
        'aria-label': 'Close map',
        html: iconSvg('close'),
        onClick: function () { closeAllModals(true); }
      });
      header.appendChild(hText);
      header.appendChild(closeBtn);

      var frame = el('div', { className: 'map-frame' });
      var canvas = el('canvas', {
        id: 'minimap-canvas',
        width: '640',
        height: '480',
        'aria-label': 'Illustrated overview map of Dipti\'s birthday meadow'
      });
      frame.appendChild(canvas);

      var legend = el('div', { className: 'map-legend' });
      var legItems = [
        ['#dc586c', 'You (Dipti)'],
        ['#e88b98', 'Cake Pavilion'],
        ['#f2c14c', 'Discovered Secret'],
        ['#fff8e8', 'Undiscovered Whisper (?)'],
        ['#6aaab0', 'Stream & Pond'],
        ['#fffdf5', 'Bunnies']
      ];
      for (var i = 0; i < legItems.length; i++) {
        var li = el('span', { className: 'legend-item' });
        var dot = el('span', { className: 'legend-dot' });
        dot.style.background = legItems[i][0];
        dot.style.border = '1px solid rgba(40,52,44,0.28)';
        li.appendChild(dot);
        li.appendChild(el('span', { text: legItems[i][1] }));
        legend.appendChild(li);
      }

      var footer = el('div', { className: 'map-footer' });
      var seedBadge = el('span', {
        className: 'seed-badge',
        text: 'Seed: ' + (handlers.seed || C.DEFAULT_SEED || 'DIPTI-BIRTHDAY-GARDEN')
      });
      var reseedBtn = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--sage dw-btn--sm',
        html: iconSvg('reseed') + '<span>Reseed Meadow</span>',
        title: 'Fresh trees & flowers — your secrets stay safely discovered!',
        onClick: function () {
          var newSeed = handlers.onReseed ? handlers.onReseed() : (_cb.onReseed ? _cb.onReseed() : null);
          if (typeof newSeed === 'string') seedBadge.textContent = 'Seed: ' + newSeed;
          if (typeof drawFn === 'function') drawFn(canvas);
        }
      });
      footer.appendChild(seedBadge);
      footer.appendChild(reseedBtn);

      modal.appendChild(header);
      modal.appendChild(frame);
      modal.appendChild(legend);
      modal.appendChild(footer);

      UI.hideInteractPrompt();
      openModalShell('map', modal, onClose, { initialFocus: closeBtn });

      if (typeof drawFn === 'function') {
        root.requestAnimationFrame(function () {
          try { drawFn(canvas); } catch (err) { /* ignore */ }
        });
      }
    },

    /* ---- 4. Help Modal ---- */
    openHelpModal: function (handlersOrOnClose, maybeOnClose) {
      var handlers = {};
      var onClose = null;
      if (typeof handlersOrOnClose === 'function') {
        onClose = handlersOrOnClose;
      } else {
        handlers = handlersOrOnClose || {};
        onClose = typeof maybeOnClose === 'function' ? maybeOnClose : null;
      }

      var modal = el('div', {
        className: 'modal-surface help-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'help-modal-title'
      });

      var header = el('div', { className: 'modal-header' });
      var hText = el('div');
      hText.appendChild(el('h2', { className: 'modal-title', id: 'help-modal-title', text: 'Field Guide & Controls' }));
      hText.appendChild(el('p', { className: 'modal-subtitle', text: 'Wander gently — there is no timer and nothing to miss.' }));
      var closeBtn = el('button', {
        type: 'button',
        className: 'dw-icon-btn',
        'aria-label': 'Close controls guide',
        html: iconSvg('close'),
        onClick: function () { closeAllModals(true); }
      });
      header.appendChild(hText);
      header.appendChild(closeBtn);

      var rows = [
        ['WASD / Arrows', 'Walk around'],
        ['Shift', 'Light jog'],
        ['Click / Tap', 'Wander or interact'],
        ['E / Space', 'Interact nearby'],
        ['M', 'Meadow map'],
        ['J', 'Field journal'],
        ['V', 'Mute / unmute'],
        ['Esc', 'Close overlay']
      ];
      var grid = el('div', { className: 'controls-grid' });
      for (var i = 0; i < rows.length; i++) {
        var row = el('div', { className: 'control-row' });
        row.appendChild(el('kbd', { text: rows[i][0] }));
        row.appendChild(el('span', { text: rows[i][1] }));
        grid.appendChild(row);
      }

      var actions = el('div', { className: 'help-actions' });
      var btnRow = el('div', { className: 'help-action-row' });
      var replayBtn = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--ghost dw-btn--sm',
        html: iconSvg('replay') + '<span>Replay Balloon Drop</span>',
        onClick: function () {
          closeAllModals(false);
          if (handlers.onReplayDrop) handlers.onReplayDrop();
          else if (_cb.onReplayDrop) _cb.onReplayDrop();
        }
      });

      var resetTrigger = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--danger-outline dw-btn--sm',
        html: iconSvg('reset') + '<span>Reset Garden</span>'
      });

      var confirmBox = el('div', { className: 'reset-confirm-box is-hidden' });
      confirmBox.appendChild(el('p', {
        className: 'reset-confirm-text',
        text: 'Start completely fresh? This clears your discovered secrets, bouquet, and saved meadow progress.'
      }));
      var cBtns = el('div', { className: 'reset-confirm-btns' });
      var cancelReset = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--ghost dw-btn--sm',
        text: 'Keep progress',
        onClick: function () {
          confirmBox.classList.add('is-hidden');
          resetTrigger.classList.remove('is-hidden');
          resetTrigger.focus();
        }
      });
      var confirmReset = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--danger dw-btn--sm',
        text: 'Yes, reset',
        onClick: function () {
          closeAllModals(false);
          if (handlers.onResetProgress) handlers.onResetProgress();
          else if (_cb.onResetProgress) _cb.onResetProgress();
        }
      });
      cBtns.appendChild(cancelReset);
      cBtns.appendChild(confirmReset);
      confirmBox.appendChild(cBtns);

      resetTrigger.addEventListener('click', function () {
        resetTrigger.classList.add('is-hidden');
        confirmBox.classList.remove('is-hidden');
        cancelReset.focus();
      });

      btnRow.appendChild(replayBtn);
      btnRow.appendChild(resetTrigger);
      actions.appendChild(btnRow);
      actions.appendChild(confirmBox);

      modal.appendChild(header);
      modal.appendChild(grid);
      modal.appendChild(actions);

      UI.hideInteractPrompt();
      openModalShell('help', modal, onClose, { initialFocus: closeBtn });
    },

    /* ---- 5. Grand Finale Modal ---- */
    openFinaleModal: function (data, actions) {
      data = data || {};
      actions = actions || {};
      var state = data.state || data;
      var secrets = getAllSecrets();
      var discovered = getDiscoveredSet(state);
      var foundCount = Object.keys(discovered).length;
      var total = secrets.length || C.TOTAL_SECRETS || 12;
      var bouquet = normalizeBouquet(state);
      var letterObj = getFinaleLetterObj();
      var paragraphs = getLetterParagraphs();
      if (!paragraphs.length) {
        paragraphs = [
          'Happy birthday, ' + getRecipientName() + '. I wanted to leave you a quiet green place that does not rush, beep, or ask anything of you — only to remind you how deeply appreciated you are.',
          'May this year bring gentle mornings, absurd laughs, warm light through the trees, and more good days than you can fit in one postcard.'
        ];
      }

      var modal = el('div', {
        className: 'modal-surface finale-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'finale-title'
      });

      var paper = el('div', { className: 'finale-paper' });
      var closeBtn = el('button', {
        type: 'button',
        className: 'dw-icon-btn finale-close',
        'aria-label': 'Close finale letter',
        html: iconSvg('close'),
        onClick: function () {
          closeAllModals(true);
        }
      });

      var header = el('div', { className: 'finale-header' });
      header.appendChild(el('span', { className: 'finale-eyebrow', text: letterObj.eyebrow + ' · ' + getPostmarkLabel() }));
      header.appendChild(el('h2', { className: 'finale-title', id: 'finale-title', text: 'For ' + getRecipientName() + ' — On Your Birthday' }));
      header.appendChild(el('div', { className: 'finale-rainbow-rule', 'aria-hidden': 'true' }));

      var cols = el('div', { className: 'finale-columns' });
      var letterCol = el('div', { className: 'finale-letter' });
      for (var i = 0; i < paragraphs.length; i++) {
        letterCol.appendChild(el('p', { text: paragraphs[i] }));
      }
      letterCol.appendChild(el('div', { className: 'finale-signature', text: '— ' + (letterObj.signoff || getSenderSignature()) }));
      if (letterObj.psLine) {
        letterCol.appendChild(el('p', { className: 'stamp-sub', style: 'margin-top:10px;font-style:italic;', text: letterObj.psLine }));
      }

      var side = el('div', { className: 'finale-keepsake-side' });
      side.appendChild(el('div', { className: 'finale-bouquet-wrap', html: getBouquetSvg(bouquet.list) }));
      var seals = el('div', { className: 'finale-seal-row' });
      seals.appendChild(el('span', { className: 'finale-seal', text: foundCount + '/' + total + ' Secrets' }));
      seals.appendChild(el('span', { className: 'finale-seal', text: bouquet.total + ' Blooms' }));
      side.appendChild(seals);

      cols.appendChild(letterCol);
      cols.appendChild(side);

      var stampsSection = el('div', { className: 'finale-stamps-section' });
      stampsSection.appendChild(el('div', {
        className: 'finale-stamps-label',
        text: '12 Crest Stamps — click any discovered stamp to re-read its postcard'
      }));
      var strip = el('div', { className: 'finale-stamps-strip' });
      for (var sIdx = 0; sIdx < secrets.length; sIdx++) {
        (function (sec, idx) {
          var isFound = !!discovered[sec.id];
          var numPad = ((idx + 1) < 10 ? '0' : '') + (idx + 1);
          var btn = el('button', {
            type: 'button',
            className: 'finale-stamp-btn',
            disabled: !isFound,
            title: isFound ? getSecretTitle(sec) : 'Undiscovered secret',
            'aria-label': isFound ? ('Re-read secret ' + (idx + 1) + ': ' + getSecretTitle(sec)) : ('Locked secret ' + (idx + 1)),
            html: getCrestSvg(sec.id, isFound) + '<span>' + numPad + '</span>',
            onClick: function () {
              if (isFound && actions.onSelectSecret) actions.onSelectSecret(sec);
            }
          });
          strip.appendChild(btn);
        })(secrets[sIdx], sIdx);
      }
      stampsSection.appendChild(strip);

      var actionRow = el('div', { className: 'finale-actions' });
      actionRow.appendChild(el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--gold',
        html: iconSvg('print') + '<span>Print Keepsake Card</span>',
        onClick: function () {
          UI.preparePrintCard(state);
          if (actions.onPrint) actions.onPrint();
          else root.setTimeout(function () { root.print(); }, 60);
        }
      }));
      actionRow.appendChild(el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--sage',
        html: iconSvg('download') + '<span>Save Greeting PNG</span>',
        onClick: function () {
          if (actions.onDownloadPng) actions.onDownloadPng();
          else UI.downloadGreetingPng(state);
        }
      }));
      actionRow.appendChild(el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--ghost',
        html: iconSvg('replay') + '<span>Replay Balloon Drop</span>',
        onClick: function () {
          closeAllModals(false);
          if (actions.onReplayDrop) actions.onReplayDrop();
          else if (_cb.onReplayDrop) _cb.onReplayDrop();
        }
      }));
      var exploreBtn = el('button', {
        type: 'button',
        className: 'dw-btn dw-btn--primary',
        text: 'Keep Exploring',
        onClick: function () {
          closeAllModals(false);
          if (actions.onExplore) actions.onExplore();
        }
      });
      actionRow.appendChild(exploreBtn);

      paper.appendChild(closeBtn);
      paper.appendChild(header);
      paper.appendChild(cols);
      paper.appendChild(stampsSection);
      paper.appendChild(actionRow);
      modal.appendChild(paper);

      UI.hideInteractPrompt();
      UI.announce('For ' + getRecipientName() + ' — On Your Birthday keepsake letter opened.');
      openModalShell('finale', modal, actions.onClose || actions.onExplore, { initialFocus: exploreBtn });
    },

    closeAllModals: function (restoreFocus) {
      closeAllModals(restoreFocus !== false);
    },

    /* ---- Printable A4 Keepsake Card Builder ---- */
    preparePrintCard: function (state) {
      var host = _els.printKeepsake || ensureContainer('print-keepsake', { 'aria-hidden': 'true' });
      state = state || {};
      var cfg = DW.Config || DW.config || {};
      var secrets = getAllSecrets();
      var discovered = getDiscoveredSet(state);
      var foundCount = Object.keys(discovered).length;
      var total = secrets.length || C.TOTAL_SECRETS || 12;
      var bouquet = normalizeBouquet(state);
      var letterObj = getFinaleLetterObj();
      var paragraphs = getLetterParagraphs();
      var dateLine = cfg.optionalDateLine || '';

      var p1 = '<section class="print-page">' +
        '<header class="print-header">' +
          '<p class="print-eyebrow">' + escHtml(getPostmarkLabel()) + ' &middot; BIRTHDAY SANCTUARY</p>' +
          '<h1 class="print-title">Happy Birthday, ' + escHtml(getRecipientName()) + '</h1>' +
          (dateLine ? '<p class="print-date">' + escHtml(dateLine) + '</p>' : '') +
        '</header>' +
        '<div class="print-hero-vignette">' + getVignetteSvg('wildflower-bridge', 'golden') + '</div>' +
        '<div class="print-letter-grid">' +
          '<div class="print-letter">' +
            paragraphs.map(function (p) { return '<p>' + escHtml(p) + '</p>'; }).join('') +
            '<p class="print-signature">&mdash; ' + escHtml(letterObj.signoff || getSenderSignature()) + '</p>' +
          '</div>' +
          '<aside class="print-bouquet-box">' +
            getBouquetSvg(bouquet.list) +
            '<p class="print-stat-line">Secrets Found: ' + foundCount + ' / ' + total + '</p>' +
            '<p class="print-stat-line">Wildflowers Gathered: ' + bouquet.total + '</p>' +
          '</aside>' +
        '</div>' +
        '<footer class="print-footer-note">Made quietly with warmth, pastel skies, and ten very dedicated bunnies.</footer>' +
      '</section>';

      var cardsHtml = '';
      for (var i = 0; i < secrets.length; i++) {
        var s = secrets[i];
        var isFound = !!discovered[s.id];
        var num = ((i + 1) < 10 ? '0' : '') + (i + 1);
        var compact = isFound
          ? getSecretText(s)
          : (s.hint || 'Still tucked somewhere in the meadow.');
        if (compact.length > 165) compact = compact.slice(0, 162).trim() + '…';
        cardsHtml += '<article class="print-stamp-card' + (isFound ? '' : ' is-locked') + '">' +
          '<div class="print-stamp-icon">' + getCrestSvg(s.id, isFound) + '</div>' +
          '<div class="print-stamp-meta">' +
            '<p class="print-stamp-kicker">' + escHtml(s.postmark || ('SECRET ' + num + ' · ' + (s.zone || getBiomeLabel(s.biome)))) + '</p>' +
            '<h3 class="print-stamp-title">' + escHtml(isFound ? getSecretTitle(s) : 'Undiscovered Note') + '</h3>' +
            '<p class="print-stamp-note">' + escHtml(compact) + '</p>' +
          '</div>' +
        '</article>';
      }

      var p2 = '<section class="print-page print-page--stamps">' +
        '<header class="print-header">' +
          '<p class="print-eyebrow">FIELD JOURNAL COLLECTOR SHEET</p>' +
          '<h2 class="print-title" style="font-size:19pt;">Twelve Meadow Secrets</h2>' +
        '</header>' +
        '<div class="print-stamps-grid">' + cardsHtml + '</div>' +
      '</section>';

      host.innerHTML = p1 + p2;
    },

    /* ---- Pure Canvas 1200×1600 Greeting Card PNG Export (file://-safe!) ---- */
    downloadGreetingPng: function (state) {
      state = state || {};
      var W = 1200;
      var H = 1600;
      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;

      var rng = (DW.RNG && DW.RNG.createRNG) ? DW.RNG.createRNG(20261227) : { next: Math.random };
      var discoveredCount = countDiscovered(state);
      var total = C.TOTAL_SECRETS || 12;
      var bouquet = normalizeBouquet(state);
      var name = getRecipientName();

      // Archival cream paper base
      var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#FCF8F0');
      bgGrad.addColorStop(0.55, '#FBF6EC');
      bgGrad.addColorStop(1, '#F3E9D6');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle seeded paper grain speckles
      for (var i = 0; i < 950; i++) {
        var gx = rng.next() * W;
        var gy = rng.next() * H;
        var gr = 0.6 + rng.next() * 1.4;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(116,96,68,0.045)' : 'rgba(72,98,78,0.032)';
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Double botanical border
      ctx.strokeStyle = '#7D6744';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.strokeStyle = '#C9AB73';
      ctx.lineWidth = 2;
      ctx.strokeRect(66, 66, W - 132, H - 132);

      // Delicate corner leaf sprigs
      function drawCornerSprig(cx, cy, sx, sy) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sx, sy);
        ctx.strokeStyle = '#5B8066';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(38, 12, 74, 52);
        ctx.stroke();
        var leaves = [[22, 10, -0.5], [40, 22, 0.7], [58, 36, -0.4], [18, 22, 1.1]];
        for (var l = 0; l < leaves.length; l++) {
          ctx.save();
          ctx.translate(leaves[l][0], leaves[l][1]);
          ctx.rotate(leaves[l][2]);
          ctx.fillStyle = l % 2 === 0 ? '#79A587' : '#A8CBB1';
          ctx.beginPath();
          ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#D98594';
        ctx.beginPath();
        ctx.arc(76, 54, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawCornerSprig(76, 76, 1, 1);
      drawCornerSprig(W - 76, 76, -1, 1);
      drawCornerSprig(76, H - 76, 1, -1);
      drawCornerSprig(W - 76, H - 76, -1, -1);

      // Eyebrow postmark
      ctx.fillStyle = '#7E6440';
      ctx.font = '600 22px "SFMono-Regular", Consolas, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(getPostmarkLabel() + '  ·  MEADOW KEEPSAKE', W / 2, 148);

      // Soft illustrated vignette oval
      ctx.save();
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(170, 188, W - 340, 500, 34) : ctx.rect(170, 188, W - 340, 500);
      ctx.clip();

      var sky = ctx.createLinearGradient(0, 188, 0, 688);
      sky.addColorStop(0, '#CBE4E7');
      sky.addColorStop(0.58, '#EFF5E7');
      sky.addColorStop(1, '#FCEFD7');
      ctx.fillStyle = sky;
      ctx.fillRect(170, 188, W - 340, 500);

      // Distant pastel sun glow
      var sunG = ctx.createRadialGradient(840, 290, 12, 840, 290, 170);
      sunG.addColorStop(0, 'rgba(255,244,200,0.92)');
      sunG.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(620, 188, 420, 300);

      // Soft hills
      ctx.fillStyle = '#9BC29E';
      ctx.beginPath();
      ctx.moveTo(170, 580);
      ctx.quadraticCurveTo(470, 490, 760, 565);
      ctx.quadraticCurveTo(930, 608, 1030, 540);
      ctx.lineTo(1030, 690);
      ctx.lineTo(170, 690);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#75A57E';
      ctx.beginPath();
      ctx.moveTo(170, 610);
      ctx.quadraticCurveTo(600, 545, 1030, 615);
      ctx.lineTo(1030, 690);
      ctx.lineTo(170, 690);
      ctx.closePath();
      ctx.fill();

      // Miniature 5-gore pastel balloon floating top-left
      var bx = 370;
      var by = 328;
      ctx.strokeStyle = 'rgba(138,110,67,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 16, by + 64); ctx.lineTo(bx - 9, by + 106);
      ctx.moveTo(bx + 16, by + 64); ctx.lineTo(bx + 9, by + 106);
      ctx.stroke();

      var goreColors = ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF'];
      for (var g = 0; g < 5; g++) {
        ctx.fillStyle = goreColors[g];
        ctx.beginPath();
        ctx.ellipse(bx + (g - 2) * 14, by, 30, 72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(92,70,48,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bx, by, 56, 72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#C99A4E';
      ctx.fillRect(bx - 12, by + 104, 24, 16);

      // Cute 3-tier birthday cake centered
      var cx = W / 2 + 25;
      var cy = 602;
      // Stand
      ctx.fillStyle = '#D5B06B';
      ctx.fillRect(cx - 88, cy - 10, 176, 12);
      ctx.fillRect(cx - 18, cy, 36, 22);
      ctx.beginPath();
      ctx.ellipse(cx, cy + 22, 54, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bottom tier
      ctx.fillStyle = '#FFF7EA';
      ctx.fillRect(cx - 78, cy - 68, 156, 58);
      ctx.fillStyle = '#F2B8C6';
      ctx.fillRect(cx - 78, cy - 68, 156, 18);
      // Mid tier
      ctx.fillStyle = '#FCEBC4';
      ctx.fillRect(cx - 58, cy - 118, 116, 50);
      ctx.fillStyle = '#E895A8';
      ctx.fillRect(cx - 58, cy - 118, 116, 14);
      // Top tier
      ctx.fillStyle = '#FFFBF2';
      ctx.fillRect(cx - 38, cy - 156, 76, 38);
      // 5 pastel candles + warm flames
      var candleCols = ['#F4A599', '#A9D5BA', '#B9DCE8', '#FCE9B6', '#E5B4CE'];
      for (var c = 0; c < 5; c++) {
        var ccx = cx + (c - 2) * 14;
        ctx.fillStyle = candleCols[c];
        ctx.fillRect(ccx - 3, cy - 186, 6, 30);
        ctx.fillStyle = '#FFE285';
        ctx.beginPath();
        ctx.ellipse(ccx, cy - 196, 4.5, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Vignette frame outline
      ctx.strokeStyle = 'rgba(124,96,58,0.34)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(170, 188, W - 340, 500, 34) : ctx.rect(170, 188, W - 340, 500);
      ctx.stroke();

      // Tiny meadow petals drifting in foreground
      var petals = [[230, 620], [310, 650], [880, 610], [950, 650], [500, 260], [720, 240]];
      for (var p = 0; p < petals.length; p++) {
        ctx.fillStyle = p % 2 === 0 ? '#F4B8C4' : '#FCE9B6';
        ctx.beginPath();
        ctx.ellipse(petals[p][0], petals[p][1], 8, 4.5, p * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main Title
      ctx.fillStyle = '#1D3127';
      ctx.font = '600 78px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Happy Birthday, ' + name, W / 2, 818);

      // Pastel rainbow divider bar
      var rb = ctx.createLinearGradient(400, 0, 800, 0);
      rb.addColorStop(0, '#F4A599');
      rb.addColorStop(0.25, '#FCE39F');
      rb.addColorStop(0.5, '#A9D5BA');
      rb.addColorStop(0.75, '#A9D2E6');
      rb.addColorStop(1, '#E6B8CF');
      ctx.fillStyle = rb;
      ctx.fillRect(420, 850, 360, 6);

      // Warm 4-line tribute
      var lines = [
        'For the laughter that fills quiet rooms,',
        'for the kindness you carry so lightly,',
        'for every ordinary hour you make bright —',
        'may this new year bloom gently around you.'
      ];
      ctx.fillStyle = '#33463C';
      ctx.font = 'italic 36px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
      for (var ln = 0; ln < lines.length; ln++) {
        ctx.fillText(lines[ln], W / 2, 944 + ln * 56);
      }

      // Decorative kraft bouquet seal pills
      ctx.fillStyle = 'rgba(71,113,92,0.12)';
      ctx.strokeStyle = 'rgba(71,113,92,0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(230, 1218, 340, 84, 42) : ctx.rect(230, 1218, 340, 84);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(630, 1218, 340, 84, 42) : ctx.rect(630, 1218, 340, 84);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#264637';
      ctx.font = '600 28px "SFMono-Regular", Consolas, Menlo, monospace';
      ctx.fillText(discoveredCount + ' / ' + total + ' Secrets', 400, 1270);
      ctx.fillText(bouquet.total + (bouquet.total === 1 ? ' Bloom' : ' Blooms'), 800, 1270);

      // Sender signature
      ctx.fillStyle = '#4B5E52';
      ctx.font = 'italic 34px "Iowan Old Style", "Palatino Linotype", Georgia, serif';
      ctx.fillText('— ' + getSenderSignature(), W / 2, 1396);

      ctx.fillStyle = '#85704E';
      ctx.font = '600 18px "SFMono-Regular", Consolas, Menlo, monospace';
      ctx.fillText("DIPTI'S BIRTHDAY SANCTUARY", W / 2, 1468);

      var fileName = 'Happy-Birthday-' + name.replace(/[^a-z0-9]/gi, '') + '.png';
      function triggerUrl(url, revoke) {
        var a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (revoke && root.URL && root.URL.revokeObjectURL) {
          root.setTimeout(function () { root.URL.revokeObjectURL(url); }, 1500);
        }
      }

      if (canvas.toBlob) {
        try {
          canvas.toBlob(function (blob) {
            if (blob && root.URL && root.URL.createObjectURL) {
              triggerUrl(root.URL.createObjectURL(blob), true);
            } else {
              triggerUrl(canvas.toDataURL('image/png'), false);
            }
          }, 'image/png');
        } catch (err) {
          triggerUrl(canvas.toDataURL('image/png'), false);
        }
      } else {
        triggerUrl(canvas.toDataURL('image/png'), false);
      }

      UI.showToast('Keepsake card saved', fileName + ' is ready in your downloads.');
    },

    /* ---- Screen Reader Announcer ---- */
    announce: function (text) {
      if (!_els.srAnnouncer || !text) return;
      if (_announceTimer) root.clearTimeout(_announceTimer);
      _els.srAnnouncer.textContent = '';
      _announceTimer = root.setTimeout(function () {
        if (_els.srAnnouncer) _els.srAnnouncer.textContent = String(text);
      }, 30);
    },

    updateJoystickVisibility: function (isTouch) {
      _isTouch = !!isTouch;
      syncJoystickDisplay();
    }
  };

  DW.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
