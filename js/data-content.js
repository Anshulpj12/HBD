/* ==========================================================================
   Dipti's Birthday Sanctuary — Canonical Content, World Layout & Music Data
   Pure data module (zero DOM requirement; safe in Node.js vm tests).
   ========================================================================== */
(function (root) {
  'use strict';

  var DW = root.DiptiWorld || (root.DiptiWorld = {});

  // =========================================================================
  // PERSONALIZE HERE — Edit recipient name, signoff, or postmark anytime.
  // =========================================================================
  DW.Config = {
    recipientName: 'Dipti',
    senderSignature: 'Always cheering for you, your best friend',
    postmarkLabel: 'SPECIAL EDITION',
    optionalDateLine: ''
  };

  function midiToHz(midi) {
    return Math.round(440 * Math.pow(2, (midi - 69) / 12) * 100) / 100;
  }

  function noteObj(note, midi, beats, lyric, chord, extra) {
    var obj = {
      note: note,
      midi: midi,
      hz: midiToHz(midi),
      beats: beats
    };
    if (lyric !== undefined) obj.lyric = lyric;
    if (chord !== undefined) obj.chord = chord;
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) obj[k] = extra[k];
      }
    }
    return obj;
  }

  function chordNote(note, midi, offsetBeats, durBeats, roll) {
    var n = {
      note: note,
      midi: midi,
      hz: midiToHz(midi),
      offsetBeats: offsetBeats,
      durBeats: durBeats
    };
    if (roll) n.roll = true;
    return n;
  }

  var PALETTE = {
    dawnDeep: '#182B26',
    dawnMid: '#26423A',
    dawnSage: '#496B59',
    parchment: '#FBF6EC',
    parchmentWarm: '#F5ECD9',
    parchmentEdge: '#DFCFAF',
    ink: '#1E3326',
    inkSoft: '#3D5546',
    inkMuted: '#586F5F',
    berry: '#B33E57',
    berryHover: '#9E334B',
    gold: '#D49E3B',
    goldSoft: '#FCE9B6',
    goldBright: '#F3CA68',
    sage: '#5E8B6B',
    sageLight: '#A9D5BA',
    moss: '#6C8E59',
    grassBase: '#8FBF76',
    grassLight: '#A9CF8E',
    grassMid: '#82B06B',
    grassDeep: '#5C8854',
    canopyLight: '#7EB36E',
    canopyMid: '#588C54',
    canopyDeep: '#3A6640',
    cherryLight: '#F8D4DC',
    cherryMid: '#F1B2C4',
    cherryDeep: '#D6849E',
    birchBark: '#EFE8DA',
    birchMark: '#8B7D6C',
    oakBark: '#7A5B43',
    oakBarkDark: '#59402E',
    waterShallow: '#8ECAD0',
    waterMid: '#6BB0BC',
    waterDeep: '#4B8D9E',
    bankSand: '#DDD0AE',
    pathFill: '#E9DCC0',
    pathEdge: '#CFBD96',
    woodLight: '#C59A6E',
    woodMid: '#9B7452',
    woodDark: '#6E4F36',
    stoneLight: '#D8D4C9',
    stoneMid: '#B1ACA0',
    stoneDark: '#868075',
    balloonGores: ['#F4A599', '#FCE9B6', '#A9D5BA', '#B9DCE8', '#F2C1CF'],
    rainbowBands: ['#F3A2A8', '#F8C69B', '#F9E8A4', '#AEE0BA', '#A9D6EC', '#B8B8E6', '#DEC0EA'],
    creamBunny: '#FCF8F0',
    coralInner: '#F4A599',
    mintBow: '#A9D5BA'
  };

  var MOODS = {
    morning: {
      key: 'morning',
      label: 'Morning',
      skyTop: '#CDE6E9',
      skyMid: '#EFF6E8',
      skyBottom: '#FCF3DF',
      meadowTint: '#F6FBE9',
      meadowAlpha: 0.06,
      ambientTint: '#FFF6DB',
      ambientAlpha: 0.08,
      shadowColor: '#2E4C3B',
      shadowAlpha: 0.20,
      sunColor: '#FFE8A6',
      sunAlpha: 0.26,
      lanternAlpha: 0.14,
      fireflyAlpha: 0.08,
      birdActivity: 1.0,
      cricketActivity: 0.0,
      vignetteColor: '#2F4C3C',
      vignetteAlpha: 0.10,
      fogColor: '#F5FAF0',
      fogAlpha: 0.08,
      bloomTint: '#FFF5CE',
      bloomAlpha: 0.18,
      rainbowAlpha: 0.62,
      uiSurface: '#FBF6EC',
      uiInk: '#1E3326'
    },
    golden: {
      key: 'golden',
      label: 'Golden',
      skyTop: '#E9C18D',
      skyMid: '#F9DCB0',
      skyBottom: '#FBEBD0',
      meadowTint: '#F5C469',
      meadowAlpha: 0.16,
      ambientTint: '#FFB85C',
      ambientAlpha: 0.15,
      shadowColor: '#4A3A28',
      shadowAlpha: 0.24,
      sunColor: '#FFD17D',
      sunAlpha: 0.34,
      lanternAlpha: 0.44,
      fireflyAlpha: 0.35,
      birdActivity: 0.65,
      cricketActivity: 0.28,
      vignetteColor: '#5B3E26',
      vignetteAlpha: 0.16,
      fogColor: '#FFE4BA',
      fogAlpha: 0.14,
      bloomTint: '#FFD283',
      bloomAlpha: 0.28,
      rainbowAlpha: 0.72,
      uiSurface: '#FBF4E5',
      uiInk: '#252E23'
    },
    peach: {
      key: 'peach',
      label: 'Peach Dusk',
      skyTop: '#7D7AA0',
      skyMid: '#DCAA9E',
      skyBottom: '#F7D2B0',
      meadowTint: '#D88D88',
      meadowAlpha: 0.18,
      ambientTint: '#9C7899',
      ambientAlpha: 0.18,
      shadowColor: '#2D2A42',
      shadowAlpha: 0.28,
      sunColor: '#FFB795',
      sunAlpha: 0.24,
      lanternAlpha: 0.78,
      fireflyAlpha: 0.72,
      birdActivity: 0.28,
      cricketActivity: 0.68,
      vignetteColor: '#2C2640',
      vignetteAlpha: 0.24,
      fogColor: '#E9B9AD',
      fogAlpha: 0.14,
      bloomTint: '#FFCB9B',
      bloomAlpha: 0.30,
      rainbowAlpha: 0.66,
      uiSurface: '#FAF2EB',
      uiInk: '#242934'
    },
    starlight: {
      key: 'starlight',
      label: 'Starlight',
      skyTop: '#1A2B3D',
      skyMid: '#284556',
      skyBottom: '#426468',
      meadowTint: '#163144',
      meadowAlpha: 0.38,
      ambientTint: '#152A44',
      ambientAlpha: 0.36,
      shadowColor: '#0C1724',
      shadowAlpha: 0.34,
      sunColor: '#D6E8F8',
      sunAlpha: 0.10,
      lanternAlpha: 1.0,
      fireflyAlpha: 1.0,
      birdActivity: 0.05,
      cricketActivity: 1.0,
      vignetteColor: '#0C1929',
      vignetteAlpha: 0.34,
      fogColor: '#315466',
      fogAlpha: 0.16,
      bloomTint: '#FFD882',
      bloomAlpha: 0.38,
      rainbowAlpha: 0.56,
      uiSurface: '#F5EFE3',
      uiInk: '#1A2A24'
    }
  };

  var INTRO_COPY = {
    act1: {
      eyebrow: 'a small quiet question',
      question: 'What is today?',
      idleHint: 'tap anywhere or press Enter',
      soundOff: 'Sound off',
      soundOn: 'Soft music on'
    },
    act2: {
      kicker: 'special delivery · parcel #01',
      title: 'You wanna know?',
      body: 'Take a guess… or let a very dedicated bunny show you.',
      yesLabel: 'Yes, tell me',
      maybeLabel: 'Hmm… maybe?',
      steps: [
        {
          body: 'Psst… I carried something a little heavy for this.',
          btnText: 'Wait, really?'
        },
        {
          body: 'Okay fine — tiny hint: there is frosting involved.',
          btnText: 'Alright, show me!'
        },
        {
          body: 'Alright, I am dropping it gently — watch the sky!',
          btnText: 'Here we go!'
        }
      ]
    },
    act3: {
      bannerEyebrow: 'a birthday garden for you',
      bannerTitle: 'Happy Birthday, ' + DW.Config.recipientName,
      pipDelivery: 'Special delivery for ' + DW.Config.recipientName + '! Make a wish.',
      pipWishMade: "Whoa — that's a good one!",
      wishToastTitle: 'Wish tucked safely in the breeze.',
      wishToastBody: 'Now come wander the garden whenever you are ready.',
      prompt: 'Click, swipe across the flames, or press Space to blow out the candles',
      blowBtnLabel: 'Make a wish & blow',
      micBtnLabel: 'Use Mic',
      micActiveLabel: 'Listening… blow softly',
      micFallback: 'Mic is resting right now — tap, swipe, or hold Space instead.',
      melodyBtnLabel: 'Play melody',
      skipBtnLabel: 'Skip to the meadow →'
    }
  };

  // River spline matching canonical 3200x2400 world layout (halfWidth = 56px)
  var RIVER_POINTS = [
    { x: 1280, y: -80 },
    { x: 1340, y: 360 },
    { x: 1310, y: 740 },
    { x: 1320, y: 1140 },
    { x: 1380, y: 1480 },
    { x: 1660, y: 1780 },
    { x: 2080, y: 1940 },
    { x: 2180, y: 1960 },
    { x: 2160, y: 2240 },
    { x: 2120, y: 2480 }
  ];
  RIVER_POINTS.halfWidth = 56;

  var POND = {
    id: 'se-pond',
    x: 2180,
    y: 1960,
    rx: 280,
    ry: 195
  };

  var ISLET = {
    id: 'stepping-stone-islet',
    x: 2210,
    y: 1975,
    rx: 92,
    ry: 76
  };

  // 3 looping timber/wildflower bridges crossing the river perpendicularly
  var BRIDGES = [
    {
      id: 'north-timber-bridge',
      name: 'North Timber Bridge',
      x: 1335,
      y: 580,
      angle: -0.06,
      halfLen: 108,
      halfW: 48,
      style: 'timber'
    },
    {
      id: 'wildflower-bridge',
      name: 'Wildflower Bridge',
      x: 1320,
      y: 1140,
      angle: 0.04,
      halfLen: 112,
      halfW: 54,
      style: 'wildflower'
    },
    {
      id: 'south-brook-bridge',
      name: 'South Brook Bridge',
      x: 1450,
      y: 1590,
      angle: -0.74,
      halfLen: 110,
      halfW: 48,
      style: 'timber'
    }
  ];

  // 4 overlapping pond stepping stones (r=36) leading from north shore onto the islet
  var STEPPING_STONES = [
    { id: 'stone-1', x: 2182, y: 1776, r: 36, noteIndex: 0 },
    { id: 'stone-2', x: 2188, y: 1812, r: 36, noteIndex: 1 },
    { id: 'stone-3', x: 2195, y: 1848, r: 36, noteIndex: 2 },
    { id: 'stone-4', x: 2201, y: 1884, r: 36, noteIndex: 3 }
  ];

  // Soft garden paths threading between the Cake Pavilion, bridges & landmarks
  var PATHS = [
    {
      id: 'hub-to-west-bridge',
      width: 58,
      points: [
        { x: 1600, y: 1315 },
        { x: 1500, y: 1260 },
        { x: 1420, y: 1175 },
        { x: 1320, y: 1140 },
        { x: 1120, y: 1120 },
        { x: 960, y: 1100 },
        { x: 820, y: 1080 }
      ]
    },
    {
      id: 'oak-to-teahouse',
      width: 44,
      points: [
        { x: 820, y: 1080 },
        { x: 700, y: 920 },
        { x: 640, y: 740 },
        { x: 580, y: 560 }
      ]
    },
    {
      id: 'oak-to-clover',
      width: 44,
      points: [
        { x: 820, y: 1080 },
        { x: 790, y: 1320 },
        { x: 740, y: 1540 },
        { x: 680, y: 1740 }
      ]
    },
    {
      id: 'clover-to-south-bridge',
      width: 46,
      points: [
        { x: 680, y: 1740 },
        { x: 940, y: 1720 },
        { x: 1220, y: 1690 },
        { x: 1450, y: 1590 },
        { x: 1560, y: 1680 },
        { x: 1660, y: 1760 }
      ]
    },
    {
      id: 'hub-to-well',
      width: 48,
      points: [
        { x: 1600, y: 1315 },
        { x: 1620, y: 1490 },
        { x: 1645, y: 1640 },
        { x: 1660, y: 1760 }
      ]
    },
    {
      id: 'hub-to-mailbox-north',
      width: 48,
      points: [
        { x: 1600, y: 1120 },
        { x: 1640, y: 910 },
        { x: 1675, y: 700 },
        { x: 1680, y: 520 },
        { x: 1500, y: 545 },
        { x: 1335, y: 580 },
        { x: 1020, y: 600 },
        { x: 740, y: 585 },
        { x: 580, y: 560 }
      ]
    },
    {
      id: 'hub-to-picnic-rose',
      width: 52,
      points: [
        { x: 1600, y: 1315 },
        { x: 1760, y: 1255 },
        { x: 1940, y: 1200 },
        { x: 2220, y: 1235 },
        { x: 2510, y: 1270 },
        { x: 2760, y: 1280 }
      ]
    },
    {
      id: 'mailbox-to-lavender-deck',
      width: 44,
      points: [
        { x: 1680, y: 520 },
        { x: 1980, y: 600 },
        { x: 2280, y: 740 },
        { x: 2520, y: 600 },
        { x: 2700, y: 480 }
      ]
    },
    {
      id: 'picnic-to-lavender',
      width: 42,
      points: [
        { x: 1940, y: 1200 },
        { x: 2090, y: 990 },
        { x: 2280, y: 740 }
      ]
    },
    {
      id: 'well-to-stones-firefly',
      width: 46,
      points: [
        { x: 1660, y: 1760 },
        { x: 1860, y: 1700 },
        { x: 2080, y: 1690 },
        { x: 2182, y: 1776 }
      ]
    },
    {
      id: 'rose-to-firefly',
      width: 44,
      points: [
        { x: 2760, y: 1280 },
        { x: 2790, y: 1560 },
        { x: 2765, y: 1760 },
        { x: 2740, y: 1920 }
      ]
    }
  ];

  // 8 Named Sanctuary Biomes
  var BIOMES = [
    {
      id: 'cake-pavilion',
      name: 'The Celebration Clearing',
      subtitle: 'Warm meadow grass where the pastel balloon touched down',
      cx: 1600,
      cy: 1220,
      rx: 290,
      ry: 240,
      groundColor: '#9BC880',
      tintColor: '#FFF0C9',
      treeMix: ['oak', 'birch'],
      flowerMix: ['daisy', 'buttercup', 'cosmos'],
      moodHint: 'morning'
    },
    {
      id: 'whispering-oaks',
      name: 'Whispering Oak Grove',
      subtitle: 'Dappled canopy shade and a rope swing that forgets the clock',
      cx: 790,
      cy: 1080,
      rx: 340,
      ry: 280,
      groundColor: '#7FAD6A',
      tintColor: '#DDEBD4',
      treeMix: ['oak', 'pine'],
      flowerMix: ['daisy', 'cornflower'],
      moodHint: 'morning'
    },
    {
      id: 'mossy-hollow',
      name: 'Mossy Teahouse Hollow',
      subtitle: 'Quiet ferns, warm porcelain steam, and unhurried afternoons',
      cx: 580,
      cy: 560,
      rx: 320,
      ry: 270,
      groundColor: '#6FA167',
      tintColor: '#CBE0C8',
      treeMix: ['pine', 'oak'],
      flowerMix: ['cornflower', 'lavender'],
      moodHint: 'morning'
    },
    {
      id: 'clover-meadow',
      name: 'Clover Burrow Meadow',
      subtitle: 'Soft clover tufts, timber round-doors, and nosy little neighbors',
      cx: 680,
      cy: 1740,
      rx: 350,
      ry: 270,
      groundColor: '#88BA70',
      tintColor: '#E5EFD1',
      treeMix: ['oak', 'birch'],
      flowerMix: ['daisy', 'buttercup'],
      moodHint: 'golden'
    },
    {
      id: 'birch-lane',
      name: 'Birch & Mailbox Lane',
      subtitle: 'Pale papery trunks, golden leaves, and suspiciously good news',
      cx: 1720,
      cy: 520,
      rx: 340,
      ry: 250,
      groundColor: '#98BE78',
      tintColor: '#FAF0CA',
      treeMix: ['birch', 'oak'],
      flowerMix: ['buttercup', 'daisy'],
      moodHint: 'golden'
    },
    {
      id: 'lavender-heights',
      name: 'Lavender & Stargazer Ridge',
      subtitle: 'Breezy purple rows climbing toward brass telescopes and sky',
      cx: 2490,
      cy: 610,
      rx: 390,
      ry: 310,
      groundColor: '#8AB07D',
      tintColor: '#DDD3EC',
      treeMix: ['birch', 'pine'],
      flowerMix: ['lavender', 'cosmos'],
      moodHint: 'peach'
    },
    {
      id: 'rose-terrace',
      name: 'Cherry & Rose Terrace',
      subtitle: 'Falling blossom petals, gingham cloth, and a hedged rose bower',
      cx: 2380,
      cy: 1240,
      rx: 510,
      ry: 280,
      groundColor: '#93BE7C',
      tintColor: '#FBE0E6',
      treeMix: ['cherry', 'birch'],
      flowerMix: ['cosmos', 'daisy', 'lavender'],
      moodHint: 'golden'
    },
    {
      id: 'lantern-pond',
      name: 'Firefly & Lantern Pond',
      subtitle: 'Rippling lily pads, stepping stones, and softly glowing reeds',
      cx: 2410,
      cy: 1930,
      rx: 500,
      ry: 290,
      groundColor: '#76A771',
      tintColor: '#CDE4D8',
      treeMix: ['willow', 'oak'],
      flowerMix: ['cornflower', 'buttercup'],
      moodHint: 'starlight'
    }
  ];

  // All 12 Canonical Hidden Secrets — warm, observant, specific, zero clichés.
  var SECRETS = [
    {
      id: 'oak-swing',
      order: 1,
      landmarkId: 'oak-swing',
      title: 'The Gravity You Carry Lightly',
      tone: 'grounded warmth',
      zone: 'Whispering Oak Grove',
      postmark: 'POST 01 · OAK',
      x: 820,
      y: 1080,
      triggerType: 'interact',
      iconId: 'oak-swing',
      hint: 'West across the wildflower bridge, a rope swing hangs beneath the oldest oak.',
      bunnyHint: 'Pippin likes to doze where the oak shadow stretches longest.',
      revealAnim: 'leaf-swirl',
      message: 'Most people make hard days sound like earthquakes. You somehow walk into a messy Tuesday with a calm shoulder, a half-smile, and a sentence that puts everything back on its feet. You never ask for credit for being that steady, Dipti — so here it is in ink: you make the whole room feel safer just by being unhurriedly yourself.'
    },
    {
      id: 'wildflower-bridge',
      order: 2,
      landmarkId: 'wildflower-bridge',
      title: 'Safe Harbor in Loud Weather',
      tone: 'tender reassurance',
      zone: 'The Crossing Brook',
      postmark: 'POST 02 · BROOK',
      x: 1320,
      y: 1140,
      triggerType: 'boat_or_interact',
      iconId: 'wildflower-bridge',
      hint: 'Follow the central timber rail or tap the tiny folded boat drifting beneath it.',
      bunnyHint: 'Clover watches the paper boat loop right under the flower garlands.',
      revealAnim: 'petal-ripple',
      message: 'There is a rare kind of quiet you offer without even meaning to — the kind where nobody has to perform, tidy up their thoughts, or pretend a bad week was fine. Knowing I can hand you an unfiltered rant or five minutes of total silence and still leave lighter is genuinely one of the luckiest things in my life.'
    },
    {
      id: 'mossy-teahouse',
      order: 3,
      landmarkId: 'mossy-teahouse',
      title: 'Your Brand of Unrushed Magic',
      tone: 'cozy appreciation',
      zone: 'Mossy Teahouse Hollow',
      postmark: 'POST 03 · TEA',
      x: 580,
      y: 560,
      triggerType: 'interact',
      iconId: 'mossy-teahouse',
      hint: 'Follow the north-west fern path until steam curls beside a mossy doorway.',
      bunnyHint: 'Truffle keeps track of where the warm teapot rests.',
      revealAnim: 'steam-curl',
      message: 'You have this uncanny instinct for catching the small, good moments everybody else sprints right past — the exact color of evening sky between two buildings, the one song that fixes an entire drive, the comfort of sitting down with something warm and actually finishing a conversation. Spending time with you always feels like finding an extra hour nobody knew the day had.'
    },
    {
      id: 'birch-mailbox',
      order: 4,
      landmarkId: 'birch-mailbox',
      title: 'Plot-Twist Energy (In the Best Way)',
      tone: 'playful admiration',
      zone: 'Birch & Mailbox Lane',
      postmark: 'POST 04 · MAIL',
      x: 1680,
      y: 520,
      triggerType: 'interact',
      iconId: 'birch-mailbox',
      hint: 'Head north along the pale birch path where a painted flag sits waiting.',
      bunnyHint: 'Bramble checks that mailbox twice a morning even when nobody wrote.',
      revealAnim: 'paper-flutter',
      message: 'Half the best stories I have start with you casually saying, "Wait, hear me out." Whether it is a wildly specific side quest, a spontaneous detour for snacks, or an opinion delivered with courtroom precision, life gets noticeably less predictable and infinitely more fun whenever your brain gets involved.'
    },
    {
      id: 'wishing-well',
      order: 5,
      landmarkId: 'wishing-well',
      title: 'What I Quietly Hope for You This Year',
      tone: 'heartfelt blessing',
      zone: 'South Clearing Well',
      postmark: 'POST 05 · WELL',
      x: 1660,
      y: 1760,
      triggerType: 'well_coin',
      iconId: 'wishing-well',
      hint: 'Walk south of the cake table to the stone well and toss a coin inward.',
      bunnyHint: 'Biscuit loves listening for the tiny splash at the bottom of the well.',
      revealAnim: 'coin-glint',
      message: 'If I could tuck a few guarantees into your next year, I would pick easy mornings where your tea stays hot, work that actually notices how hard you try, rooms that celebrate your voice instead of talking over it, and at least a dozen small joys that catch you completely off guard. You deserve softness that matches the kind you hand out so freely.'
    },
    {
      id: 'firefly-hollow',
      order: 6,
      landmarkId: 'firefly-hollow',
      title: 'You Make Ordinary Hours Worth Remembering',
      tone: 'golden nostalgia',
      zone: 'Firefly & Lantern Pond',
      postmark: 'POST 06 · GLOW',
      x: 2740,
      y: 1920,
      triggerType: 'interact',
      iconId: 'firefly-hollow',
      hint: 'Circle past the south-east pond where low branches hold jars of light.',
      bunnyHint: 'Luna dances near the south-east reeds once the meadow softens.',
      revealAnim: 'firefly-burst',
      message: 'You could drop us in a waiting room, a grocery aisle, or the longest traffic jam on earth and somehow turn it into a memory worth retelling two years later. Not by making things huge or theatrical — just by paying attention, noticing the absurd little details, and making every ordinary afternoon feel quietly illuminated.'
    },
    {
      id: 'clover-burrow',
      order: 7,
      landmarkId: 'clover-burrow',
      title: 'The Quiet Kindness Nobody Claps For',
      tone: 'deep gratitude',
      zone: 'Clover Burrow Meadow',
      postmark: 'POST 07 · DOOR',
      x: 680,
      y: 1740,
      triggerType: 'knock_or_pet',
      iconId: 'clover-burrow',
      hint: 'In the south-west clover, knock on the glowing round door — or pet Mochi twice.',
      bunnyHint: 'Mochi guards that timber door and secretly adores ear scratches.',
      revealAnim: 'door-glow',
      message: 'The loudest proof of who you are happens when nobody is taking notes: remembering the tiny deadline someone mentioned once, checking back after the party dust settles, slipping people the better slice without announcing it. You do real good at low volume, Dipti, and even if the world misses half of it, I see it — every single time.'
    },
    {
      id: 'lavender-ridge',
      order: 8,
      landmarkId: 'lavender-ridge',
      title: 'Your Unapologetic Laughter',
      tone: 'bright joy',
      zone: 'Lavender & Stargazer Ridge',
      postmark: 'POST 08 · BLOOM',
      x: 2280,
      y: 740,
      triggerType: 'interact',
      iconId: 'lavender-ridge',
      hint: 'Follow the purple rows climbing north-east from the cherry blanket.',
      bunnyHint: 'Thistle twitches both ears whenever the wind crosses the lavender.',
      revealAnim: 'pollen-drift',
      message: 'When you genuinely laugh — not the polite chuckle, the real one where you forget to edit yourself — the air literally changes temperature. It is ridiculously contagious, deeply honest, and easily one of my favorite sounds on the planet. Please never shrink it for anyone who prefers quieter rooms.'
    },
    {
      id: 'stargazer-deck',
      order: 9,
      landmarkId: 'stargazer-deck',
      title: 'Braver Than You Give Yourself Credit For',
      tone: 'steady encouragement',
      zone: 'Lavender & Stargazer Ridge',
      postmark: 'POST 09 · STARS',
      x: 2700,
      y: 480,
      triggerType: 'interact',
      iconId: 'stargazer-deck',
      hint: 'Climb all the way to the far north-east wooden deck with the brass telescope.',
      bunnyHint: 'Keep walking past the lavender until the sky opens wide above the trees.',
      revealAnim: 'star-shimmer',
      message: 'You have a habit of quietly stepping straight into things that scared you, sorting them out with twice the grace you think you have, and then acting like it was no big deal. I know the doubts you carry sometimes — and I also know the track record you keep forgetting to read. You keep choosing courage even on tired days. I am fiercely proud of you.'
    },
    {
      id: 'cherry-picnic',
      order: 10,
      landmarkId: 'cherry-picnic',
      title: 'Certified Best-Friend Credentials',
      tone: 'wry warmth',
      zone: 'Cherry & Rose Terrace',
      postmark: 'POST 10 · PICNIC',
      x: 1940,
      y: 1200,
      triggerType: 'interact',
      iconId: 'cherry-picnic',
      hint: 'Just east of the birthday cake, pink petals settle on a gingham blanket.',
      bunnyHint: 'Sakura refuses to leave the corner near the strawberries.',
      revealAnim: 'blossom-shower',
      message: 'Official review after countless conversations, mild chaos, honest advice, and mutual survival of questionable plans: ten out of ten loyalty, impeccable meme timing, alarmingly accurate intuition about people, and a fiercely good heart hidden under cool composure. Renewal period: forever, no paperwork required.'
    },
    {
      id: 'stepping-stone-islet',
      order: 11,
      landmarkId: 'stepping-stone-islet',
      title: 'Never Change Your Weirdly Perfect Brain',
      tone: 'affectionate humor',
      zone: 'Firefly & Lantern Pond',
      postmark: 'POST 11 · ISLET',
      x: 2210,
      y: 1975,
      triggerType: 'interact',
      iconId: 'stepping-stone-islet',
      hint: 'Hop the four musical stepping stones on the north side of the pond.',
      bunnyHint: 'Every stone hums a note on the way to that tiny sunlit island.',
      revealAnim: 'note-ring',
      message: 'The sudden rabbit-hole questions, the delightfully specific standards, the way you can connect three unrelated thoughts and somehow land directly on the truest sentence anyone said all day — please keep all of it intact. The world already has enough sanded-down copies. The exact way your mind is wired is the entire point.'
    },
    {
      id: 'rose-bower',
      order: 12,
      landmarkId: 'rose-bower',
      title: 'Why the World Is Luckier Today',
      tone: 'luminous finale',
      zone: 'Cherry & Rose Terrace',
      postmark: 'POST 12 · ROSE',
      x: 2760,
      y: 1280,
      triggerType: 'interact',
      iconId: 'rose-bower',
      hint: 'Follow the cherry path far east and slip through the west arch in the rose hedge.',
      bunnyHint: 'Look for the open rose archway facing west — petals mark the doorway.',
      revealAnim: 'rose-bloom',
      message: 'Out of all the timelines and loud crowded years we could have landed in, today marks the day the world quietly gained you. You leave places warmer than you found them, people braver than they arrived, and ordinary days worth keeping in a drawer. Happy Birthday, Dipti. Thank you for existing — and for letting me walk alongside it.'
    }
  ];

  // All 10 Canonical Bunnies (4 starring Parade triggers + 6 charming companions)
  var BUNNIES = [
    {
      id: 'pip',
      name: 'Pip',
      isLead: true,
      role: 'Cake Courier',
      coat: '#FCF8F0',
      coatShade: '#E8DDCC',
      earInner: '#F4A599',
      accessory: 'bowtie',
      accessoryColor: '#A9D5BA',
      homeX: 1516,
      homeY: 1236,
      roamRadius: 56,
      personality: 'Earnest, proud of the three-tier cake, slightly out of breath.',
      emoteIcon: 'heart',
      petLines: [
        'Still thinking about that candle wish!',
        'Mint bow tie adjusted to maximum dapper.',
        'Happy Birthday again, Dipti!'
      ]
    },
    {
      id: 'mochi',
      name: 'Mochi',
      isLead: true,
      role: 'Door Keeper',
      coat: '#F7EFE5',
      coatShade: '#DFD2C3',
      earInner: '#F2B8B0',
      accessory: 'flower',
      accessoryColor: '#F3CA68',
      homeX: 724,
      homeY: 1768,
      roamRadius: 50,
      personality: 'Round, sleepy, fiercely loyal to the clover round-door.',
      emoteIcon: 'sparkles',
      petLines: [
        'Mochi thumps twice — the round door heard you!',
        'Softest ears west of the river.',
        'Knock-knock… someone left kindness inside.'
      ]
    },
    {
      id: 'bramble',
      name: 'Bramble',
      isLead: true,
      role: 'Postmaster',
      coat: '#C9A889',
      coatShade: '#A98667',
      earInner: '#E7B0A4',
      accessory: 'satchel',
      accessoryColor: '#B33E57',
      homeX: 1628,
      homeY: 566,
      roamRadius: 54,
      personality: 'Brisk, curious, convinced every letter is urgent good news.',
      emoteIcon: 'envelope',
      petLines: [
        'Special postmark stamped just for today!',
        'The birch flag popped up three seconds ago.',
        'Any mail for Dipti gets priority hops.'
      ]
    },
    {
      id: 'clover',
      name: 'Clover',
      isLead: true,
      role: 'Bridge Watcher',
      coat: '#DCD6CE',
      coatShade: '#B8B0A5',
      earInner: '#E8B6B4',
      accessory: 'scarf',
      accessoryColor: '#B9DCE8',
      homeX: 1248,
      homeY: 1096,
      roamRadius: 52,
      personality: 'Gentle daydreamer who tracks every drifting leaf and paper boat.',
      emoteIcon: 'heart',
      petLines: [
        'Did you see the folded boat wave hello?',
        'Four-leaf luck tucked under this bridge.',
        'Breezes feel extra kind today.'
      ]
    },
    {
      id: 'pippin',
      name: 'Pippin',
      isLead: false,
      role: 'Oak Napper',
      coat: '#EBD9C4',
      coatShade: '#CCB59B',
      earInner: '#F1B0A2',
      accessory: 'leaf',
      accessoryColor: '#7EB36E',
      homeX: 762,
      homeY: 1126,
      roamRadius: 54,
      personality: 'Unbothered connoisseur of dappled oak shade.',
      emoteIcon: 'sparkles',
      petLines: [
        'Best swing in the county, zero arguments.',
        'One more push when you are ready.'
      ]
    },
    {
      id: 'sakura',
      name: 'Sakura',
      isLead: false,
      role: 'Picnic Host',
      coat: '#FDF2F4',
      coatShade: '#E8CFD6',
      earInner: '#F4A9BC',
      accessory: 'ribbon',
      accessoryColor: '#F2A7BD',
      homeX: 1998,
      homeY: 1258,
      roamRadius: 52,
      personality: 'Enthusiastic about berries, gingham, and dramatic petal falls.',
      emoteIcon: 'heart',
      petLines: [
        'We saved the sunny corner of the blanket!',
        'Cherry petals count as edible confetti, right?'
      ]
    },
    {
      id: 'thistle',
      name: 'Thistle',
      isLead: false,
      role: 'Ridge Poet',
      coat: '#CFC5DC',
      coatShade: '#AC9FBE',
      earInner: '#EAC0CB',
      accessory: 'flower',
      accessoryColor: '#B6A3D6',
      homeX: 2334,
      homeY: 720,
      roamRadius: 56,
      personality: 'Quietly dramatic, smells faintly of dried lavender.',
      emoteIcon: 'sparkles',
      petLines: [
        'Up here the wind carries laughter for miles.',
        'Telescope points right toward the good stuff.'
      ]
    },
    {
      id: 'truffle',
      name: 'Truffle',
      isLead: false,
      role: 'Tea Apprentice',
      coat: '#B4927A',
      coatShade: '#906F5A',
      earInner: '#DFAAA0',
      accessory: 'scarf',
      accessoryColor: '#FCE9B6',
      homeX: 628,
      homeY: 622,
      roamRadius: 48,
      personality: 'Takes steeping times very seriously; secretly wants biscuit crumbs.',
      emoteIcon: 'heart',
      petLines: [
        'Kettle is singing softly just for you.',
        'Two biscuits minimum for birthday visitors.'
      ]
    },
    {
      id: 'biscuit',
      name: 'Biscuit',
      isLead: false,
      role: 'Well Keeper',
      coat: '#F3DFBE',
      coatShade: '#D7BF98',
      earInner: '#F4B8A4',
      accessory: 'bowtie',
      accessoryColor: '#D49E3B',
      homeX: 1724,
      homeY: 1806,
      roamRadius: 52,
      personality: 'Optimist who believes every coin splash means double luck.',
      emoteIcon: 'sparkles',
      petLines: [
        'Plink! That sounded like a great year ahead.',
        'Biscuit says make another wish anytime.'
      ]
    },
    {
      id: 'luna',
      name: 'Luna',
      isLead: false,
      role: 'Lantern Guide',
      coat: '#E9EEF3',
      coatShade: '#C7D2DF',
      earInner: '#E7B9C8',
      accessory: 'flower',
      accessoryColor: '#FCE9B6',
      homeX: 2684,
      homeY: 1948,
      roamRadius: 58,
      personality: 'Soft-stepped firefly counter who comes alive at dusk.',
      emoteIcon: 'sparkles',
      petLines: [
        'Try Starlight mode when you want the lanterns bright.',
        'Twelve secrets light twelve sky lanterns!'
      ]
    }
  ];

  // 5 Canonical Wildflower Species (collectible into the kraft-paper bouquet)
  var FLOWERS = [
    {
      id: 'daisy',
      name: 'Meadow Daisy',
      petalColor: '#FFFDF7',
      centerColor: '#F2C14E',
      stemColor: '#5E8E58',
      pickToast: 'Tucked a fresh Meadow Daisy into your bouquet.',
      meaning: 'unhurried joy'
    },
    {
      id: 'cornflower',
      name: 'Sky Cornflower',
      petalColor: '#6D9FD8',
      centerColor: '#365884',
      stemColor: '#548056',
      pickToast: 'Added a bright Sky Cornflower to your ribbon wrap.',
      meaning: 'steady calm'
    },
    {
      id: 'buttercup',
      name: 'Warm Buttercup',
      petalColor: '#F7D05C',
      centerColor: '#C98A1F',
      stemColor: '#5E8E4F',
      pickToast: 'Gathered a sunny Buttercup for your bouquet.',
      meaning: 'easy laughter'
    },
    {
      id: 'lavender',
      name: 'Ridge Lavender',
      petalColor: '#A98CD6',
      centerColor: '#6F549B',
      stemColor: '#5B7C59',
      pickToast: 'Bound a fragrant sprig of Lavender inside the paper.',
      meaning: 'gentle rest'
    },
    {
      id: 'cosmos',
      name: 'Blush Cosmos',
      petalColor: '#F29BB5',
      centerColor: '#F2C65A',
      stemColor: '#5A8957',
      pickToast: 'Placed a Blush Cosmos right at the center of your bouquet.',
      meaning: 'bright grace'
    }
  ];

  // 8 Wishing-Well Coin Toss Wishes
  var RANDOM_WISHES = [
    'May your favorite songs always come on during the green lights.',
    'May every cup of tea or coffee stay the exact right temperature.',
    'May this year bring one wildly pleasant surprise you never saw coming.',
    'May you find small pockets of silence on every loud week.',
    'May the people around you always reflect half the kindness you carry.',
    'May every bold idea you keep in your notes get its moment to shine.',
    'May laughter sneak up on you at the most inconveniently good times.',
    'May you always feel proud of the person greeting you in the mirror.'
  ];

  // Exact F-Major Music-Box / Celesta "Happy Birthday"
  // 2-syllable "Dip-ti" lands cleanly on E5 -> D5 over Fmaj7 -> Bb.
  // Left-hand broken arpeggios follow: F -> C7 -> C7 -> F -> F -> Fmaj7/Bb -> F/C7 -> rolled Fadd9.
  var MELODIES = {
    HAPPY_BIRTHDAY: {
      key: 'F',
      bpm: 102,
      timeSig: '3/4',
      lyricsLine: 'Happy birthday to you, happy birthday to you, happy birthday dear Dip-ti, happy birthday to you!',
      melody: [
        // Phrase 1: "Hap-py birth-day to you,"
        noteObj('C5', 72, 0.75, 'Hap-'),
        noteObj('C5', 72, 0.25, '-py'),
        noteObj('D5', 74, 1.0, 'birth-', 'F'),
        noteObj('C5', 72, 1.0, '-day'),
        noteObj('F5', 77, 1.0, 'to'),
        noteObj('E5', 76, 2.0, 'you,', 'C7'),
        // Phrase 2: "Hap-py birth-day to you,"
        noteObj('C5', 72, 0.75, 'Hap-'),
        noteObj('C5', 72, 0.25, '-py'),
        noteObj('D5', 74, 1.0, 'birth-', 'C7'),
        noteObj('C5', 72, 1.0, '-day'),
        noteObj('G5', 79, 1.0, 'to'),
        noteObj('F5', 77, 2.0, 'you,', 'F'),
        // Phrase 3: "Hap-py birth-day dear Dip-ti," (2-syllable "Dip-ti" on E5 -> D5)
        noteObj('C5', 72, 0.75, 'Hap-'),
        noteObj('C5', 72, 0.25, '-py'),
        noteObj('C6', 84, 1.0, 'birth-', 'F'),
        noteObj('A5', 81, 1.0, '-day'),
        noteObj('F5', 77, 1.0, 'dear'),
        noteObj('E5', 76, 1.0, 'Dip-', 'Fmaj7'),
        noteObj('D5', 74, 1.25, '-ti,', 'Bb', { fermata: true }),
        // Phrase 4: "Hap-py birth-day to you!"
        noteObj('Bb5', 82, 0.75, 'Hap-'),
        noteObj('Bb5', 82, 0.25, '-py'),
        noteObj('A5', 81, 1.0, 'birth-', 'F'),
        noteObj('F5', 77, 1.0, '-day'),
        noteObj('G5', 79, 1.0, 'to', 'C7'),
        noteObj('F5', 77, 3.0, 'you!', 'Fadd9', { roll: true })
      ],
      arpeggios: [
        {
          chord: 'F',
          startBeat: 1.0,
          notes: [
            chordNote('F3', 53, 0.0, 2.6),
            chordNote('A3', 57, 1.0, 1.6),
            chordNote('C4', 60, 2.0, 1.0)
          ]
        },
        {
          chord: 'C7',
          startBeat: 4.0,
          notes: [
            chordNote('E3', 52, 0.0, 2.6),
            chordNote('Bb3', 58, 1.0, 1.6),
            chordNote('C4', 60, 2.0, 1.0)
          ]
        },
        {
          chord: 'C7',
          startBeat: 7.0,
          notes: [
            chordNote('C3', 48, 0.0, 2.6),
            chordNote('G3', 55, 1.0, 1.6),
            chordNote('Bb3', 58, 2.0, 1.0)
          ]
        },
        {
          chord: 'F',
          startBeat: 10.0,
          notes: [
            chordNote('F3', 53, 0.0, 2.6),
            chordNote('A3', 57, 1.0, 1.6),
            chordNote('C4', 60, 2.0, 1.0)
          ]
        },
        {
          chord: 'F',
          startBeat: 13.0,
          notes: [
            chordNote('F3', 53, 0.0, 2.6),
            chordNote('C4', 60, 1.0, 1.6),
            chordNote('A3', 57, 2.0, 1.0)
          ]
        },
        {
          chord: 'Fmaj7',
          startBeat: 16.0,
          notes: [
            chordNote('F3', 53, 0.0, 1.1),
            chordNote('C4', 60, 0.33, 0.9),
            chordNote('E4', 64, 0.66, 0.7)
          ]
        },
        {
          chord: 'Bb',
          startBeat: 17.0,
          notes: [
            chordNote('Bb2', 46, 0.0, 1.8),
            chordNote('F3', 53, 0.4, 1.4),
            chordNote('D4', 62, 0.8, 1.0)
          ]
        },
        {
          chord: 'F',
          startBeat: 19.25,
          notes: [
            chordNote('C3', 48, 0.0, 1.8),
            chordNote('F3', 53, 0.5, 1.4),
            chordNote('A3', 57, 1.0, 1.0)
          ]
        },
        {
          chord: 'C7',
          startBeat: 21.25,
          notes: [
            chordNote('C3', 48, 0.0, 1.1),
            chordNote('G3', 55, 0.3, 0.8),
            chordNote('Bb3', 58, 0.6, 0.6)
          ]
        },
        {
          chord: 'Fadd9',
          startBeat: 22.25,
          notes: [
            chordNote('F3', 53, 0.0, 3.2, true),
            chordNote('C4', 60, 0.14, 3.06, true),
            chordNote('G4', 67, 0.28, 2.92, true),
            chordNote('A4', 69, 0.42, 2.78, true),
            chordNote('C5', 72, 0.56, 2.64, true)
          ]
        }
      ]
    },
    PENTATONIC: [
      noteObj('F5', 77, 0.5),
      noteObj('G5', 79, 0.5),
      noteObj('A5', 81, 0.5),
      noteObj('C6', 84, 0.5),
      noteObj('D6', 86, 0.5)
    ],
    STEPPING_STONES: [
      noteObj('C5', 72, 0.5),
      noteObj('D5', 74, 0.5),
      noteObj('E5', 76, 0.5),
      noteObj('G5', 79, 0.5),
      noteObj('A5', 81, 0.5)
    ]
  };

  var FINALE_LETTER = {
    postmark: DW.Config.postmarkLabel,
    eyebrow: 'all twelve meadow notes found',
    heading: 'Happy Birthday, ' + DW.Config.recipientName,
    cardTitle: 'Dipti’s Birthday Sanctuary',
    cardSubtitle: 'Twelve small true things, one meadow, and ten very proud bunnies.',
    salutation: 'Dear ' + DW.Config.recipientName + ',',
    paragraphs: [
      'You walked all the way across the brook, shook the rose petals loose, bothered ten bunnies, and gathered every note hidden in this garden — which feels pretty on-brand for someone who never misses the small good details in real life either.',
      'I wanted to give you something that did not rush past in a single notification: a quiet green place with a little breeze, soft lights, and twelve reminders of how genuinely lucky we are to know you. Not the polished postcard version of you — the real one, with the steady heart, the wicked timing, the quiet generosity, and the laugh that fixes entire rooms.',
      'Here is to a year that feels light on your shoulders and generous with its mornings. May the right doors swing open cleanly, may the tea stay warm, may good news find your mailbox often, and may you keep surprising yourself with how bright your own life can get.',
      'Whenever a day feels loud or heavy, know this meadow — and the person who built it for you — is cheering loudly in your corner.'
    ],
    closing: 'With all the warmth in the garden,',
    signoff: DW.Config.senderSignature,
    psLine: 'P.S. Try switching to Starlight mode — the lanterns look absurdly pretty over the bridge.'
  };

  DW.Data = {
    PALETTE: PALETTE,
    MOODS: MOODS,
    INTRO_COPY: INTRO_COPY,
    RIVER_POINTS: RIVER_POINTS,
    POND: POND,
    ISLET: ISLET,
    BRIDGES: BRIDGES,
    STEPPING_STONES: STEPPING_STONES,
    PATHS: PATHS,
    BIOMES: BIOMES,
    SECRETS: SECRETS,
    BUNNIES: BUNNIES,
    FLOWERS: FLOWERS,
    RANDOM_WISHES: RANDOM_WISHES,
    MELODIES: MELODIES,
    FINALE_LETTER: FINALE_LETTER
  };
})(typeof window !== 'undefined' ? window : globalThis);
