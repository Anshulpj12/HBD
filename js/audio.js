/* ==========================================================================
   Dipti's Birthday Sanctuary — Procedural Web Audio Engine (DW.Audio)
   Owner: Builder C
   Zero external audio assets. Celesta music-box "Happy Birthday" in F major,
   convolver reverb (+ ping-pong delay fallback), mood ambient meadow bed,
   and warm storybook SFX palette.
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = (root.DiptiWorld = root.DiptiWorld || {});

  /* ---------- Pitch Table (Hz, equal temperament A4 = 440) ---------- */
  var NOTE_HZ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, A6: 1760.00,
    C7: 2093.00, E7: 2637.02
  };

  var STONE_SCALE = [523.25, 587.33, 659.25, 783.99, 880.00]; /* C5, D5, E5, G5, A5 */

  /* ---------- Built-in F-Major 3/4 Waltz-Lullaby Score (96 BPM) ---------- */
  /* Pickup C5-C5 | D5 C5 F5 | E5 C5-C5 | D5 C5 G5 | F5 C5-C5 |
     C6 A5 F5 | E5 D5 ("Dip-ti!") Bb5-Bb5 | A5 F5 G5 | F5 (rolled Fadd9) */
  var FALLBACK_SCORE = [
    /* Pickup */
    { note: 'C5', beats: 0.72, vel: 0.76, rubato: 1.04 },
    { note: 'C5', beats: 0.28, vel: 0.68, rubato: 1.02 },
    /* Bar 1 — F */
    { note: 'D5', beats: 1.0, vel: 0.88, chord: ['F3', 'C4', 'A4'] },
    { note: 'C5', beats: 1.0, vel: 0.82 },
    { note: 'F5', beats: 1.0, vel: 0.92 },
    /* Bar 2 — C7 */
    { note: 'E5', beats: 2.0, vel: 0.86, chord: ['C3', 'G3', 'E4', 'Bb4'] },
    { note: 'C5', beats: 0.72, vel: 0.74 },
    { note: 'C5', beats: 0.28, vel: 0.68 },
    /* Bar 3 — C7 */
    { note: 'D5', beats: 1.0, vel: 0.88, chord: ['C3', 'G3', 'Bb4'] },
    { note: 'C5', beats: 1.0, vel: 0.82 },
    { note: 'G5', beats: 1.0, vel: 0.94 },
    /* Bar 4 — F */
    { note: 'F5', beats: 2.0, vel: 0.90, chord: ['F3', 'C4', 'A4'] },
    { note: 'C5', beats: 0.72, vel: 0.76 },
    { note: 'C5', beats: 0.28, vel: 0.70 },
    /* Bar 5 — F → Fmaj7 */
    { note: 'C6', beats: 1.0, vel: 0.98, rubato: 1.04, chord: ['F3', 'C4', 'A4'] },
    { note: 'A5', beats: 1.0, vel: 0.90, rubato: 1.04 },
    { note: 'F5', beats: 1.0, vel: 0.86, rubato: 1.06 },
    /* Bar 6 — Fmaj7 → Bb ("Dip-ti!") */
    { note: 'E5', beats: 1.02, vel: 0.92, rubato: 1.12, lyric: 'Dip-', chord: ['F3', 'C4', 'E4'] },
    { note: 'D5', beats: 1.24, vel: 0.90, rubato: 1.12, lyric: 'ti', chord: ['Bb3', 'D4', 'F4'] },
    { note: 'Bb5', beats: 0.72, vel: 0.86, rubato: 1.04, chord: ['Bb3', 'F4'] },
    { note: 'Bb5', beats: 0.28, vel: 0.76, rubato: 1.02 },
    /* Bar 7 — F/C → C7 */
    { note: 'A5', beats: 1.0, vel: 0.90, rubato: 1.12, chord: ['C3', 'F4', 'A4'] },
    { note: 'F5', beats: 1.0, vel: 0.86, rubato: 1.18 },
    { note: 'G5', beats: 1.0, vel: 0.88, rubato: 1.25, chord: ['C3', 'E4', 'Bb4'] },
    /* Bar 8 — Rolled Fadd9 Finale */
    { note: 'F5', beats: 3.1, vel: 0.96, rubato: 1.25, rollChord: ['F3', 'C4', 'F4', 'G4', 'A4', 'C5', 'F5'] }
  ];

  var MOOD_PRESETS = {
    morning:   { reverbWet: 0.28, breezeGain: 0.042, birdsActive: true,  birdGap: [2800, 6200], cricketGain: 0.0 },
    golden:    { reverbWet: 0.33, breezeGain: 0.036, birdsActive: true,  birdGap: [4200, 8600], cricketGain: 0.002 },
    peach:     { reverbWet: 0.37, breezeGain: 0.032, birdsActive: true,  birdGap: [7000, 13000], cricketGain: 0.008 },
    starlight: { reverbWet: 0.45, breezeGain: 0.026, birdsActive: false, birdGap: [9000, 14000], cricketGain: 0.026 }
  };

  /* ---------- Internal State ---------- */
  var _ctx = null;
  var _masterGain = null;
  var _compressor = null;
  var _dryBus = null;
  var _reverbSend = null;
  var _reverbWet = null;
  var _sfxBus = null;
  var _ambientBus = null;

  var _muted = false;
  var _unlocked = false;
  var _mood = 'morning';
  var _brookNorm = 0;

  /* Single-channel music anti-overlap tracking */
  var _activeMusicToken = 0;
  var _activeMusicBus = null;
  var _activeMusicTimers = [];
  var _activeMusicNodes = [];

  /* Ambient engine state */
  var _ambientRunning = false;
  var _breezeGain = null;
  var _brookGain = null;
  var _cricketGain = null;
  var _ambientSources = [];
  var _birdTimer = null;

  /* ---------- Helpers ---------- */
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function noteToHz(n) {
    if (typeof n === 'number' && isFinite(n)) return n;
    if (typeof n !== 'string') return 0;
    var key = n.replace('♯', 's').replace('#', 's').replace('♭', 'b');
    if (NOTE_HZ[key]) return NOTE_HZ[key];
    var m = /^([A-Ga-g])([sb]?)(\d)$/.exec(key);
    if (!m) return 0;
    var semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()];
    if (m[2] === 's') semis += 1;
    if (m[2] === 'b') semis -= 1;
    var oct = parseInt(m[3], 10);
    var midi = (oct + 1) * 12 + semis;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function createPanner(ctx, pan) {
    if (typeof ctx.createStereoPanner === 'function') {
      var p = ctx.createStereoPanner();
      p.pan.value = clamp(pan || 0, -1, 1);
      return p;
    }
    var g = ctx.createGain();
    g.gain.value = 1;
    return g;
  }

  function createPinkNoiseBuffer(ctx, seconds) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var out = buf.getChannelData(ch);
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
        b6 = white * 0.115926;
      }
      /* Crossfade seam over 1024 samples so loop is seamless */
      var fade = Math.min(1024, Math.floor(len * 0.05));
      for (var k = 0; k < fade; k++) {
        var t = k / fade;
        out[k] = out[k] * t + out[len - fade + k] * (1 - t);
      }
    }
    return buf;
  }

  function createWarmImpulseResponse(ctx, seconds) {
    var sr = ctx.sampleRate;
    var len = Math.floor(sr * seconds);
    var preDelay = Math.floor(sr * 0.012);
    var buf = ctx.createBuffer(2, len, sr);
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      var lp = 0;
      for (var i = 0; i < len; i++) {
        if (i < preDelay) {
          data[i] = 0;
          continue;
        }
        var norm = (i - preDelay) / (len - preDelay);
        var env = Math.pow(1 - norm, 2.85) * Math.min(1, (i - preDelay) / (sr * 0.025));
        /* Gradually darken tail via gentle one-pole low-pass */
        var alpha = 0.42 - norm * 0.30;
        var white = Math.random() * 2 - 1;
        lp += alpha * (white - lp);
        data[i] = lp * env * 0.72;
      }
    }
    return buf;
  }

  /* ---------- Graph Setup ---------- */
  function buildGraph() {
    var AudioCtx = root.AudioContext || root.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      _ctx = new AudioCtx();
    } catch (e) {
      return false;
    }

    _compressor = _ctx.createDynamicsCompressor();
    _compressor.threshold.value = -10;
    _compressor.knee.value = 18;
    _compressor.ratio.value = 4;
    _compressor.attack.value = 0.008;
    _compressor.release.value = 0.18;

    _masterGain = _ctx.createGain();
    _masterGain.gain.value = _muted ? 0.0001 : 0.85;

    _dryBus = _ctx.createGain();
    _dryBus.gain.value = 1.0;

    _reverbSend = _ctx.createGain();
    _reverbSend.gain.value = 1.0;

    _reverbWet = _ctx.createGain();
    _reverbWet.gain.value = (MOOD_PRESETS[_mood] || MOOD_PRESETS.morning).reverbWet;

    _sfxBus = _ctx.createGain();
    _sfxBus.gain.value = 0.9;

    _ambientBus = _ctx.createGain();
    _ambientBus.gain.value = 0.75;

    _dryBus.connect(_masterGain);
    _reverbWet.connect(_masterGain);
    _sfxBus.connect(_dryBus);
    _sfxBus.connect(_reverbSend);
    _ambientBus.connect(_dryBus);
    _ambientBus.connect(_reverbSend);
    _masterGain.connect(_compressor);
    _compressor.connect(_ctx.destination);

    /* Procedural Stereo Convolver Reverb with Ping-Pong Delay Fallback */
    var convolverOk = false;
    try {
      if (typeof _ctx.createConvolver === 'function') {
        var conv = _ctx.createConvolver();
        conv.buffer = createWarmImpulseResponse(_ctx, 2.2);
        _reverbSend.connect(conv);
        conv.connect(_reverbWet);
        convolverOk = true;
      }
    } catch (err) {
      convolverOk = false;
    }

    if (!convolverOk) {
      /* Transparent stereo ping-pong delay fallback (0.28s / 0.37s, fb 0.26, LP 1600Hz) */
      try {
        var lpFilter = _ctx.createBiquadFilter();
        lpFilter.type = 'lowpass';
        lpFilter.frequency.value = 1600;
        var delayL = _ctx.createDelay(1.0);
        delayL.delayTime.value = 0.28;
        var delayR = _ctx.createDelay(1.0);
        delayR.delayTime.value = 0.37;
        var fbLR = _ctx.createGain();
        fbLR.gain.value = 0.26;
        var fbRL = _ctx.createGain();
        fbRL.gain.value = 0.26;
        var panL = createPanner(_ctx, -0.58);
        var panR = createPanner(_ctx, 0.58);

        _reverbSend.connect(lpFilter);
        lpFilter.connect(delayL);
        delayL.connect(fbLR);
        fbLR.connect(delayR);
        delayR.connect(fbRL);
        fbRL.connect(delayL);
        delayL.connect(panL);
        delayR.connect(panR);
        panL.connect(_reverbWet);
        panR.connect(_reverbWet);
      } catch (e2) {
        /* Silence reverb gracefully if even delay nodes are unavailable */
      }
    }

    return true;
  }

  function ensureReady() {
    if (!_ctx) return false;
    if (_ctx.state === 'suspended') {
      try {
        var p = _ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }
    return true;
  }

  /* ---------- Public: Unlock & Mute ---------- */
  function unlock() {
    if (!_ctx) {
      if (!buildGraph()) return false;
    }
    ensureReady();
    _unlocked = true;
    return true;
  }

  function setMuted(bool) {
    _muted = !!bool;
    if (_ctx && _masterGain) {
      var now = _ctx.currentTime;
      try {
        _masterGain.gain.cancelScheduledValues(now);
        _masterGain.gain.setValueAtTime(Math.max(0.0001, _masterGain.gain.value), now);
        _masterGain.gain.exponentialRampToValueAtTime(_muted ? 0.0001 : 0.85, now + 0.15);
      } catch (e) {
        _masterGain.gain.value = _muted ? 0.0001 : 0.85;
      }
    }
    return _muted;
  }

  function isMuted() {
    return _muted;
  }

  function isUnlocked() {
    return _unlocked;
  }

  /* ---------- Public: Mood & Brook Reactivity ---------- */
  function applyMoodParams(duration) {
    var preset = MOOD_PRESETS[_mood] || MOOD_PRESETS.morning;
    if (!_ctx) return;
    var now = _ctx.currentTime;
    var ramp = duration || 0.85;
    if (_reverbWet) {
      _reverbWet.gain.cancelScheduledValues(now);
      _reverbWet.gain.setTargetAtTime(preset.reverbWet, now, ramp * 0.35);
    }
    if (_breezeGain) {
      _breezeGain.gain.cancelScheduledValues(now);
      _breezeGain.gain.setTargetAtTime(preset.breezeGain, now, ramp * 0.4);
    }
    if (_cricketGain) {
      _cricketGain.gain.cancelScheduledValues(now);
      _cricketGain.gain.setTargetAtTime(preset.cricketGain, now, ramp * 0.5);
    }
  }

  function setMood(moodKey) {
    if (MOOD_PRESETS[moodKey]) {
      _mood = moodKey;
    } else if (moodKey === 'dawn' || moodKey === 'twilight') {
      _mood = 'peach';
    } else if (moodKey === 'night') {
      _mood = 'starlight';
    } else {
      _mood = 'morning';
    }
    applyMoodParams(0.9);
  }

  function setBrookProximity(norm01) {
    _brookNorm = clamp(isFinite(norm01) ? norm01 : 0, 0, 1);
    if (_ctx && _brookGain) {
      var now = _ctx.currentTime;
      /* Smooth silky hush curve */
      var target = Math.pow(_brookNorm, 1.35) * 0.088;
      _brookGain.gain.setTargetAtTime(target, now, 0.25);
    }
  }

  /* ---------- Score Normalization (Reads DW.Data.MELODIES.HAPPY_BIRTHDAY) ---------- */
  function getHappyBirthdayScore() {
    var ext = DW.Data && DW.Data.MELODIES && DW.Data.MELODIES.HAPPY_BIRTHDAY;
    var raw = null;
    if (Array.isArray(ext) && ext.length >= 20) {
      raw = ext;
    } else if (ext && Array.isArray(ext.notes) && ext.notes.length >= 20) {
      raw = ext.notes;
    }
    if (!raw) return FALLBACK_SCORE;

    var normalized = [];
    for (var i = 0; i < raw.length; i++) {
      var item = raw[i];
      if (!item) continue;
      var noteVal = item.note || item.n || item.pitch || item.freq;
      var hz = noteToHz(noteVal);
      if (!hz) return FALLBACK_SCORE;
      var beats = item.beats || item.dur || item.d || item.duration || 1;
      /* Merge harmony/rubato hints from FALLBACK_SCORE if Builder A left melody-only */
      var fb = FALLBACK_SCORE[i] || {};
      normalized.push({
        note: hz,
        beats: typeof beats === 'number' && beats > 0 ? beats : (fb.beats || 1),
        vel: typeof item.vel === 'number' ? item.vel : (fb.vel || 0.86),
        rubato: typeof item.rubato === 'number' ? item.rubato : (fb.rubato || 1.0),
        chord: item.chord || fb.chord || null,
        rollChord: item.rollChord || fb.rollChord || null
      });
    }
    return normalized.length >= 20 ? normalized : FALLBACK_SCORE;
  }

  /* ---------- Music-Box Celesta + Warm Left-Hand Harp Voices ---------- */
  function scheduleCelestaNote(bus, hz, time, durSec, vel, tokenNodes) {
    if (!hz || !_ctx) return;
    var panPos = clamp((hz - 659) / 700, -0.25, 0.25);
    var outPan = createPanner(_ctx, panPos);
    outPan.connect(bus);

    /* 1) Sine fundamental */
    var osc1 = _ctx.createOscillator();
    var g1 = _ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(hz, time);
    var peak = 0.22 * (vel || 0.85);
    var decay = Math.max(0.55, durSec * 1.45);
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(peak, time + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    osc1.connect(g1);
    g1.connect(outPan);
    osc1.start(time);
    osc1.stop(time + decay + 0.05);

    /* 2) Triangle 2x bell overtone (0.22) */
    var osc2 = _ctx.createOscillator();
    var g2 = _ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(hz * 2, time);
    var decay2 = Math.min(decay * 0.72, 1.05);
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(peak * 0.22, time + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + decay2);
    osc2.connect(g2);
    g2.connect(outPan);
    osc2.start(time);
    osc2.stop(time + decay2 + 0.04);

    /* 3) Tiny crisp sine 4x tine spark (0.05, 90ms decay) */
    var osc4 = _ctx.createOscillator();
    var g4 = _ctx.createGain();
    osc4.type = 'sine';
    osc4.frequency.setValueAtTime(hz * 4, time);
    g4.gain.setValueAtTime(0.0001, time);
    g4.gain.linearRampToValueAtTime(peak * 0.05, time + 0.003);
    g4.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    osc4.connect(g4);
    g4.connect(outPan);
    osc4.start(time);
    osc4.stop(time + 0.11);

    tokenNodes.push(osc1, osc2, osc4);
  }

  function scheduleHarpNote(bus, hz, time, durSec, vel, tokenNodes) {
    if (!hz || !_ctx) return;
    var filter = _ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + Math.min(durSec, 1.2));

    var pan = createPanner(_ctx, -0.2);
    var osc = _ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, time);

    var g = _ctx.createGain();
    var peak = 0.095 * (vel || 0.85);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, time + durSec);

    osc.connect(filter);
    filter.connect(g);
    g.connect(pan);
    pan.connect(bus);
    osc.start(time);
    osc.stop(time + durSec + 0.05);
    tokenNodes.push(osc);
  }

  function clearMusicTimers() {
    for (var i = 0; i < _activeMusicTimers.length; i++) {
      clearTimeout(_activeMusicTimers[i]);
    }
    _activeMusicTimers = [];
  }

  function stopMusic() {
    _activeMusicToken += 1;
    clearMusicTimers();

    if (!_ctx || !_activeMusicBus) return;

    var oldBus = _activeMusicBus;
    var oldNodes = _activeMusicNodes;
    _activeMusicBus = null;
    _activeMusicNodes = [];

    var now = _ctx.currentTime;
    try {
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setValueAtTime(Math.max(0.0001, oldBus.gain.value), now);
      oldBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    } catch (e) {}

    setTimeout(function () {
      for (var i = 0; i < oldNodes.length; i++) {
        try { oldNodes[i].stop(); } catch (e) {}
      }
      try { oldBus.disconnect(); } catch (e) {}
    }, 260);
  }

  function playBirthdayMelody(opts) {
    opts = opts || {};
    var loop = !!opts.loop;
    var onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;

    if (!_unlocked && !_ctx) {
      /* Auto-skip politely until unlocked by user gesture */
      if (onEnd) setTimeout(onEnd, 0);
      return;
    }
    ensureReady();
    stopMusic();

    var token = _activeMusicToken;
    var bus = _ctx.createGain();
    bus.gain.setValueAtTime(0.0001, _ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0.92, _ctx.currentTime + 0.06);
    bus.connect(_dryBus);
    bus.connect(_reverbSend);
    _activeMusicBus = bus;
    var tokenNodes = [];
    _activeMusicNodes = tokenNodes;

    var score = getHappyBirthdayScore();
    var baseBeatSec = 60 / 96; /* 96 BPM waltz-lullaby */
    var cursor = _ctx.currentTime + 0.09;

    for (var i = 0; i < score.length; i++) {
      var ev = score[i];
      var beatScale = ev.rubato || 1.0;
      var stepDur = ev.beats * baseBeatSec * beatScale;
      var hz = noteToHz(ev.note);

      if (ev.chord && ev.chord.length) {
        for (var c = 0; c < ev.chord.length; c++) {
          var cHz = noteToHz(ev.chord[c]);
          scheduleHarpNote(bus, cHz, cursor + c * 0.062, 1.35 + c * 0.12, 0.85 - c * 0.06, tokenNodes);
        }
      }

      if (ev.rollChord && ev.rollChord.length) {
        for (var r = 0; r < ev.rollChord.length; r++) {
          var rHz = noteToHz(ev.rollChord[r]);
          var rTime = cursor + r * 0.06;
          if (r < ev.rollChord.length - 1) {
            scheduleHarpNote(bus, rHz, rTime, 2.75, 0.92, tokenNodes);
          } else {
            scheduleCelestaNote(bus, rHz, rTime, 2.9, 1.0, tokenNodes);
          }
        }
      } else {
        scheduleCelestaNote(bus, hz, cursor, Math.max(stepDur, 0.45), ev.vel || 0.85, tokenNodes);
      }

      cursor += stepDur;
    }

    var totalMs = Math.max(500, Math.round((cursor - _ctx.currentTime + 0.55) * 1000));
    var tId = setTimeout(function () {
      if (token !== _activeMusicToken) return;
      if (loop) {
        playBirthdayMelody({ loop: true, onEnd: onEnd });
      } else {
        if (onEnd) onEnd();
      }
    }, totalMs);
    _activeMusicTimers.push(tId);
  }

  /* ---------- Mood-Synced Ambient Meadow Bed ---------- */
  function spawnBirdChirp() {
    if (!_ambientRunning || !_ctx || _muted) return;
    var preset = MOOD_PRESETS[_mood] || MOOD_PRESETS.morning;
    if (!preset.birdsActive) return;

    var now = _ctx.currentTime;
    var pan = createPanner(_ctx, (Math.random() * 1.4) - 0.7);
    pan.connect(_ambientBus);

    var base = 2250 + Math.random() * 980;
    var notes = 2 + (Math.random() > 0.52 ? 1 : 0);
    for (var i = 0; i < notes; i++) {
      var t = now + i * (0.14 + Math.random() * 0.07);
      var f1 = base * (i === 1 ? 1.18 : 1.0);
      var f2 = clamp(f1 * (Math.random() > 0.4 ? 1.14 : 0.88), 2200, 3600);
      var osc = _ctx.createOscillator();
      var g = _ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.017 + Math.random() * 0.01, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(g);
      g.connect(pan);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  function scheduleNextBird() {
    if (!_ambientRunning) return;
    var preset = MOOD_PRESETS[_mood] || MOOD_PRESETS.morning;
    var gap = preset.birdGap[0] + Math.random() * (preset.birdGap[1] - preset.birdGap[0]);
    _birdTimer = setTimeout(function () {
      if (!_ambientRunning) return;
      spawnBirdChirp();
      scheduleNextBird();
    }, gap);
  }

  function startAmbient() {
    if (_ambientRunning) return;
    if (!_ctx) {
      if (!_unlocked) return;
      if (!buildGraph()) return;
    }
    ensureReady();
    _ambientRunning = true;
    var preset = MOOD_PRESETS[_mood] || MOOD_PRESETS.morning;
    var noiseBuf = createPinkNoiseBuffer(_ctx, 4.5);

    /* 1) Soft pink-noise meadow breeze (slow LFO bandpass 220–620Hz) */
    var breezeSrc = _ctx.createBufferSource();
    breezeSrc.buffer = noiseBuf;
    breezeSrc.loop = true;
    var breezeBP = _ctx.createBiquadFilter();
    breezeBP.type = 'bandpass';
    breezeBP.frequency.value = 420;
    breezeBP.Q.value = 0.85;
    var breezeLfo = _ctx.createOscillator();
    var breezeLfoAmt = _ctx.createGain();
    breezeLfo.frequency.value = 0.085;
    breezeLfoAmt.gain.value = 200; /* 420 ± 200 => 220..620Hz */
    _breezeGain = _ctx.createGain();
    _breezeGain.gain.value = preset.breezeGain;

    breezeLfo.connect(breezeLfoAmt);
    breezeLfoAmt.connect(breezeBP.frequency);
    breezeSrc.connect(breezeBP);
    breezeBP.connect(_breezeGain);
    _breezeGain.connect(_ambientBus);
    breezeSrc.start();
    breezeLfo.start();
    _ambientSources.push(breezeSrc, breezeLfo);

    /* 2) Distance-reactive brook hush (bandpass 520–1100Hz scaled by _brookNorm) */
    var brookSrc = _ctx.createBufferSource();
    brookSrc.buffer = noiseBuf;
    brookSrc.loop = true;
    var brookBP = _ctx.createBiquadFilter();
    brookBP.type = 'bandpass';
    brookBP.frequency.value = 810;
    brookBP.Q.value = 1.05;
    var brookLfo = _ctx.createOscillator();
    var brookLfoAmt = _ctx.createGain();
    brookLfo.frequency.value = 0.21;
    brookLfoAmt.gain.value = 290; /* 810 ± 290 => 520..1100Hz */
    _brookGain = _ctx.createGain();
    _brookGain.gain.value = Math.pow(_brookNorm, 1.35) * 0.088;

    brookLfo.connect(brookLfoAmt);
    brookLfoAmt.connect(brookBP.frequency);
    brookSrc.connect(brookBP);
    brookBP.connect(_brookGain);
    _brookGain.connect(_ambientBus);
    brookSrc.start();
    brookLfo.start();
    _ambientSources.push(brookSrc, brookLfo);

    /* 3) Gentle evening crickets (3920 / 4080Hz AM shimmer) */
    var c1 = _ctx.createOscillator();
    var c2 = _ctx.createOscillator();
    var cAmLfo = _ctx.createOscillator();
    var cAmScale = _ctx.createGain();
    var cAmGain = _ctx.createGain();
    var cSlowLfo = _ctx.createOscillator();
    var cSlowScale = _ctx.createGain();
    var cLP = _ctx.createBiquadFilter();
    c1.type = 'sine';
    c2.type = 'sine';
    c1.frequency.value = 3920;
    c2.frequency.value = 4080;
    cLP.type = 'lowpass';
    cLP.frequency.value = 4400;

    cAmLfo.frequency.value = 19;
    cAmScale.gain.value = 0.45;
    cAmGain.gain.value = 0.5;
    cSlowLfo.frequency.value = 0.72;
    cSlowScale.gain.value = 0.48;

    _cricketGain = _ctx.createGain();
    _cricketGain.gain.value = preset.cricketGain;

    cAmLfo.connect(cAmScale);
    cAmScale.connect(cAmGain.gain);
    cSlowLfo.connect(cSlowScale);
    cSlowScale.connect(cAmGain.gain);

    c1.connect(cLP);
    c2.connect(cLP);
    cLP.connect(cAmGain);
    cAmGain.connect(_cricketGain);
    _cricketGain.connect(_ambientBus);

    c1.start();
    c2.start();
    cAmLfo.start();
    cSlowLfo.start();
    _ambientSources.push(c1, c2, cAmLfo, cSlowLfo);

    /* 4) Sparse stereo-panned morning birdsong */
    scheduleNextBird();
  }

  function stopAmbient() {
    _ambientRunning = false;
    if (_birdTimer) {
      clearTimeout(_birdTimer);
      _birdTimer = null;
    }
    for (var i = 0; i < _ambientSources.length; i++) {
      try { _ambientSources[i].stop(); } catch (e) {}
    }
    _ambientSources = [];
    if (_breezeGain) { try { _breezeGain.disconnect(); } catch (e) {} _breezeGain = null; }
    if (_brookGain) { try { _brookGain.disconnect(); } catch (e) {} _brookGain = null; }
    if (_cricketGain) { try { _cricketGain.disconnect(); } catch (e) {} _cricketGain = null; }
  }

  /* ---------- Quick Noise Burst Helper ---------- */
  var _cachedShortNoise = null;
  function getShortNoiseBuffer() {
    if (!_cachedShortNoise && _ctx) {
      _cachedShortNoise = createPinkNoiseBuffer(_ctx, 1.2);
    }
    return _cachedShortNoise;
  }

  function playFilteredNoise(freqStart, freqEnd, dur, q, vol, panVal) {
    if (!_ctx) return;
    var buf = getShortNoiseBuffer();
    if (!buf) return;
    var now = _ctx.currentTime;
    var src = _ctx.createBufferSource();
    src.buffer = buf;
    var filter = _ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.max(80, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + dur);
    filter.Q.value = q || 1.2;
    var g = _ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.04, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    var p = createPanner(_ctx, panVal || 0);
    src.connect(filter);
    filter.connect(g);
    g.connect(p);
    p.connect(_sfxBus);
    src.start(now, Math.random() * 0.25);
    src.stop(now + dur + 0.04);
  }

  function playTone(type, fStart, fEnd, dur, vol, delay, panVal) {
    if (!_ctx) return;
    var t = _ctx.currentTime + (delay || 0);
    var osc = _ctx.createOscillator();
    var g = _ctx.createGain();
    var p = createPanner(_ctx, panVal || 0);
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(fStart, t);
    if (fEnd && fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + dur * 0.88);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.16));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(p);
    p.connect(_sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  /* ---------- Public: Stepping Stone Note (C5, D5, E5, G5, A5) ---------- */
  function playStoneNote(index) {
    if (!_ctx || _muted) return;
    ensureReady();
    var idx = ((index | 0) % STONE_SCALE.length + STONE_SCALE.length) % STONE_SCALE.length;
    var hz = STONE_SCALE[idx];
    var pan = (idx - 2) * 0.18;
    playTone('sine', hz, hz, 0.72, 0.18, 0, pan);
    playTone('triangle', hz * 3, hz * 3, 0.14, 0.055, 0, pan);
  }

  /* ---------- Public: Full SFX Palette ---------- */
  function playSfx(name, opts) {
    if (!_ctx || _muted) return;
    ensureReady();
    opts = opts || {};
    var strength = typeof opts.strength === 'number' ? clamp(opts.strength, 0.2, 1.5) : 1;

    switch (name) {
      case 'pop':
        playTone('sine', 340, 690, 0.13, 0.16 * strength, 0, 0);
        playTone('triangle', 1046.5, 1318.5, 0.18, 0.06 * strength, 0.02, 0.1);
        break;

      case 'whoosh':
        playFilteredNoise(320, 1320, 0.42, 1.15, 0.22 * strength, -0.15);
        playFilteredNoise(1180, 260, 0.48, 0.9, 0.15 * strength, 0.15);
        break;

      case 'thump':
        playTone('sine', 124, 46, 0.26, 0.28 * strength, 0, 0);
        playFilteredNoise(260, 95, 0.18, 0.9, 0.12 * strength, 0);
        break;

      case 'blow':
        playFilteredNoise(680, 270, 0.28 + 0.14 * strength, 1.35, 0.22 * strength, opts.pan || 0);
        break;

      case 'sparkle': {
        var sp = [NOTE_HZ.F6, NOTE_HZ.A6, NOTE_HZ.C7, NOTE_HZ.E7];
        for (var i = 0; i < sp.length; i++) {
          playTone('sine', sp[i], sp[i], 0.46, 0.065 * strength, i * 0.055, (i - 1.5) * 0.22);
        }
        break;
      }

      case 'step': {
        var surf = opts.surface || 'grass';
        if (surf === 'wood') {
          playTone('triangle', 165, 92, 0.065, 0.05, 0, (Math.random() - 0.5) * 0.1);
        } else if (surf === 'stone') {
          playTone('sine', 340, 210, 0.055, 0.045, 0, 0);
        } else {
          playFilteredNoise(920, 480, 0.065, 1.6, 0.042, (Math.random() - 0.5) * 0.12);
        }
        break;
      }

      case 'hop':
        playTone('sine', 260, 510, 0.14, 0.11 * strength, 0, 0);
        break;

      case 'pet':
        playTone('sine', NOTE_HZ.F5, NOTE_HZ.A5, 0.22, 0.12, 0, -0.05);
        playTone('sine', NOTE_HZ.C6, NOTE_HZ.C6, 0.34, 0.09, 0.08, 0.08);
        playTone('triangle', NOTE_HZ.F6, NOTE_HZ.F6, 0.28, 0.045, 0.14, 0.14);
        break;

      case 'discover': {
        var disc = [NOTE_HZ.F5, NOTE_HZ.A5, NOTE_HZ.C6, NOTE_HZ.E6, NOTE_HZ.F6];
        for (var d = 0; d < disc.length; d++) {
          playTone('sine', disc[d], disc[d], 0.85, 0.11, d * 0.08, (d - 2) * 0.16);
          playTone('triangle', disc[d] * 2, disc[d] * 2, 0.26, 0.024, d * 0.08, (d - 2) * 0.16);
        }
        break;
      }

      case 'coin':
        playTone('sine', 1920, 1920, 0.42, 0.09, 0, 0);
        playTone('sine', 2890, 2890, 0.28, 0.05, 0, 0.06);
        playTone('sine', 520, 920, 0.16, 0.11, 0.24, 0);
        break;

      case 'lantern':
        playTone('sine', NOTE_HZ.C5, NOTE_HZ.G5, 0.65, 0.09, 0, -0.1);
        playTone('triangle', NOTE_HZ.D6, NOTE_HZ.D6, 0.85, 0.045, 0.14, 0.12);
        playFilteredNoise(420, 920, 0.55, 1.5, 0.06, 0);
        break;

      case 'pick':
        playTone('triangle', 880, 1174.66, 0.12, 0.11, 0, 0.05);
        playTone('sine', 1760, 1760, 0.18, 0.035, 0.03, 0.05);
        break;

      case 'stone':
        playStoneNote(typeof opts.index === 'number' ? opts.index : 0);
        break;

      case 'chime': {
        var ch = [NOTE_HZ.C6, NOTE_HZ.E6, NOTE_HZ.G6];
        for (var k = 0; k < ch.length; k++) {
          playTone('sine', ch[k], ch[k], 1.1, 0.065, k * 0.09, (k - 1) * 0.28);
        }
        break;
      }

      case 'knock':
        playTone('triangle', 185, 102, 0.09, 0.19, 0, 0);
        playTone('triangle', 175, 96, 0.10, 0.16, 0.14, 0.03);
        break;

      case 'parade': {
        var pf = [NOTE_HZ.F5, NOTE_HZ.G5, NOTE_HZ.A5, NOTE_HZ.C6];
        for (var p = 0; p < pf.length; p++) {
          playTone('triangle', pf[p], pf[p], 0.34, 0.11, p * 0.09, (p - 1.5) * 0.2);
          playTone('sine', pf[p] * 2, pf[p] * 2, 0.18, 0.035, p * 0.09, 0);
        }
        break;
      }

      case 'finale': {
        var gliss = [
          NOTE_HZ.F4, NOTE_HZ.G4, NOTE_HZ.A4, NOTE_HZ.C5,
          NOTE_HZ.E5, NOTE_HZ.F5, NOTE_HZ.A5, NOTE_HZ.C6, NOTE_HZ.F6
        ];
        for (var f = 0; f < gliss.length; f++) {
          playTone('sine', gliss[f], gliss[f], 2.2, 0.09, f * 0.075, (f - 4) * 0.1);
          playTone('triangle', gliss[f] * 2, gliss[f] * 2, 0.55, 0.02, f * 0.075, (f - 4) * 0.1);
        }
        break;
      }

      default:
        break;
    }
  }

  /* ---------- Export Public API ---------- */
  DW.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    isUnlocked: isUnlocked,
    setMood: setMood,
    setBrookProximity: setBrookProximity,
    playBirthdayMelody: playBirthdayMelody,
    stopMusic: stopMusic,
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    playSfx: playSfx,
    playStoneNote: playStoneNote
  };
})(typeof window !== 'undefined' ? window : globalThis);
