(function () {
  'use strict';
  var de = document.documentElement;
  var MODES = [
    'none', 'aurora', 'mountains', 'stars', 'ridges', 'dunes', 'waves', 'grid', 'blockworld',
    'canopy', 'bloom', 'embers', 'void',
    /* texture wallpapers — all drawn from CSS gradients, one SVG or one small
       canvas, so the extension still ships no image assets */
    'felt', 'fluted', 'thermal', 'ripple', 'speckle', 'monohue', 'blueprint',
    'halftone', 'grass', 'dither', 'paper', 'contour', 'clouds',
    'custom'
  ];
  /* One theme catalog owns the swatch metadata and its default wallpaper.
     The settings page derives its controls from this list rather than copying IDs. */
  var LAUNCHER_THEMES = [
    { id: 'slate', name: 'Slate', a: '#7fd1b9', b: '#5aa9ff', bg: '#13212b', wall: 'ridges' },
    { id: 'blockworld', name: 'Overworld', a: '#8bcf62', b: '#70b9e6', bg: '#14271e', wall: 'blockworld' },
    { id: 'aurora', name: 'Aurora', a: '#7cf2c9', b: '#8a7dff', bg: '#091020', wall: 'aurora' },
    { id: 'sunset', name: 'Sunset', a: '#ff9a76', b: '#ff5d8f', bg: '#1c0f21', wall: 'dunes' },
    { id: 'ocean', name: 'Ocean', a: '#4fd1ff', b: '#3a7bff', bg: '#061620', wall: 'waves' },
    { id: 'neon', name: 'Neon', a: '#ff5cee', b: '#4df0ff', bg: '#0d0b1a', wall: 'grid' },
    { id: 'midnight', name: 'Midnight', a: '#9db4ff', b: '#be96ff', bg: '#0f1424', wall: 'stars' },
    { id: 'forest', name: 'Forest', a: '#9fdc8f', b: '#f0d66e', bg: '#0f1f17', wall: 'canopy' },
    { id: 'plum', name: 'Plum', a: '#e3a6f0', b: '#ff8cb4', bg: '#1c1423', wall: 'bloom' },
    { id: 'ember', name: 'Ember', a: '#f0b36b', b: '#ff785a', bg: '#211812', wall: 'embers' },
    { id: 'void', name: 'Void', a: '#e6edf5', b: '#93a7bd', bg: '#000000', wall: 'void' },
    { id: 'dayblue', name: 'Day Blue', a: '#2f7fe0', b: '#5aa9ff', bg: '#eaf2fb', wall: 'waves' },
    { id: 'daygold', name: 'Day Gold', a: '#c98a12', b: '#e8b23a', bg: '#fdf6e6', wall: 'dunes' },
    { id: 'dayamber', name: 'Day Amber', a: '#d2691e', b: '#f0913f', bg: '#fdf0e4', wall: 'bloom' },
    { id: 'dayviolet', name: 'Day Violet', a: '#7b5cd6', b: '#a98cf0', bg: '#f2eefb', wall: 'aurora' }
  ];
  var THEME_WALL = {};
  LAUNCHER_THEMES.forEach(function (theme) { THEME_WALL[theme.id] = theme.wall; });
  window.LAUNCHER_THEMES = LAUNCHER_THEMES;
  window.THEME_WALL = THEME_WALL;
  window.LAUNCHER_THEME_IDS = LAUNCHER_THEMES.map(function (theme) { return theme.id; });
  /* Shared catalog identifiers: settings, backups and voice intents consume
     these instead of maintaining independent allow-lists. */
  window.WALLPAPER_MODES = MODES.filter(function (mode) { return mode !== 'custom'; });
  /* 07:00–19:00 counts as day. */
  function autoTheme() {
    var pair = { day: 'dayblue', night: 'slate' };
    try { var s = localStorage.getItem('autoThemes'); if (s) pair = JSON.parse(s); } catch (e) {}
    var h = new Date().getHours();
    return (h >= 7 && h < 19) ? pair.day : pair.night;
  }
  window.autoTheme = autoTheme;
  var custom = '';
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  /* Read motion here, not later in home-look.js: this runs in <head>, so the
     stars are never built at all when motion is off. */
  var MOTION_OFF = ls('motion') === 'off';

  var t = ls('theme'); if (t) de.setAttribute('data-theme', t);

  function rgbFromHex(value) {
    var hex = String(value || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return '';
    return parseInt(hex.slice(0, 2), 16) + ',' + parseInt(hex.slice(2, 4), 16) + ',' + parseInt(hex.slice(4, 6), 16);
  }
  function applyGlobalStyle(data) {
    data = data && typeof data === 'object' ? data : {};
    var p = data.uiPreferences && typeof data.uiPreferences === 'object' ? data.uiPreferences : {};
    var a = data.accessibilityPrefs && typeof data.accessibilityPrefs === 'object' ? data.accessibilityPrefs : {};
    var palette = data.customPalette && typeof data.customPalette === 'object' ? data.customPalette : {};
    var radius = ['sharp', 'soft', 'round'].indexOf(p.radius) >= 0 ? p.radius : 'soft';
    var surface = ['solid', 'glass'].indexOf(p.surface) >= 0 ? p.surface : 'solid';
    var depth = ['flat', 'soft', 'raised'].indexOf(p.depth) >= 0 ? p.depth : 'soft';
    var font = ['system', 'rounded', 'mono'].indexOf(p.font) >= 0 ? p.font : 'system';
    de.setAttribute('data-ui-radius', radius);
    de.setAttribute('data-ui-surface', surface);
    de.setAttribute('data-ui-depth', depth);
    de.setAttribute('data-ui-font', font);
    var density = ['compact', 'comfortable', 'spacious'].indexOf(a.density || p.density) >= 0
      ? (a.density || p.density) : 'comfortable';
    de.setAttribute('data-density', density);
    de.setAttribute('data-text-size', ['small', 'normal', 'large'].indexOf(a.textSize) >= 0 ? a.textSize : 'normal');
    if (a.highContrast) de.setAttribute('data-contrast', 'high'); else de.removeAttribute('data-contrast');
    var accent = rgbFromHex(palette.accent), accent2 = rgbFromHex(palette.accent2);
    if (accent) de.style.setProperty('--accent-rgb', accent); else de.style.removeProperty('--accent-rgb');
    if (accent2) de.style.setProperty('--accent2-rgb', accent2); else de.style.removeProperty('--accent2-rgb');
    if (typeof data.theme === 'string' && window.LAUNCHER_THEME_IDS.indexOf(data.theme) >= 0) de.setAttribute('data-theme', data.theme);
    if (data.motion === 'off') de.setAttribute('data-motion', 'off'); else de.removeAttribute('data-motion');
    if (typeof data.wallMode === 'string' && window.WALLPAPER_MODES.indexOf(data.wallMode) >= 0) {
      try { localStorage.setItem('wallMode', data.wallMode); } catch (e) {}
      if (window.setWall) window.setWall(data.wallMode);
    }
  }
  if (window.chrome && chrome.storage && chrome.storage.local) {
    var GLOBAL_KEYS = ['theme', 'customPalette', 'accessibilityPrefs', 'uiPreferences', 'motion', 'wallMode'];
    chrome.storage.local.get(GLOBAL_KEYS, applyGlobalStyle);
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== 'local') return;
      var relevant = GLOBAL_KEYS.some(function (key) { return !!changes[key]; });
      if (relevant) chrome.storage.local.get(GLOBAL_KEYS, applyGlobalStyle);
    });
  }
  var m = ls('motion'); if (m === 'off') de.setAttribute('data-motion', 'off');

  /* Every scene is built from the same five palette slots, which each theme
     defines in newtab.css. Light themes point them at dark slates so the
     silhouettes stay readable against a bright sky. */
  function sky(id) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" style="stop-color:var(--w-sky)"/>' +
      '<stop offset="1" style="stop-color:var(--w-far)"/></linearGradient>';
  }
  /* Lit on the left, shadowed on the right — this is what gives the ridges and
     mountains a light source instead of a flat fill. */
  function lit(id, base, hi, lo) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" style="stop-color:var(--w-light);stop-opacity:' + hi + '"/>' +
      '<stop offset=".45" style="stop-color:var(--w-' + base + ')"/>' +
      '<stop offset="1" style="stop-color:var(--w-shadow);stop-opacity:' + lo + '"/></linearGradient>';
  }
  function glow(id, op) {
    return '<radialGradient id="' + id + '">' +
      '<stop offset="0" style="stop-color:var(--w-light);stop-opacity:' + op + '"/>' +
      '<stop offset=".55" style="stop-color:var(--w-light);stop-opacity:' + (op * 0.3).toFixed(2) + '"/>' +
      '<stop offset="1" style="stop-color:var(--w-light);stop-opacity:0"/></radialGradient>';
  }
  function svg(defs, body) {
    return '<svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' + defs + '</defs>' + body + '</svg>';
  }

  /* Overworld — original block-built hills and square-canopy trees. This is a
     voxel-inspired scene, not copied game artwork or a game texture. */
  var BLOCKWORLD = svg(
    sky('blockSky') +
    '<linearGradient id="blockGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd66d"/><stop offset="1" stop-color="#4d963f"/></linearGradient>' +
    '<linearGradient id="blockDirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a603e"/><stop offset="1" stop-color="#563b2a"/></linearGradient>',
    '<rect width="1440" height="800" fill="url(#blockSky)"/>' +
    '<rect x="1040" y="112" width="118" height="118" fill="#f6d77b"/>' +
    '<g class="block-clouds" fill="#e8f5f4" opacity=".88"><rect x="180" y="168" width="190" height="32"/><rect x="218" y="136" width="112" height="32"/><rect x="1040" y="290" width="155" height="26"/><rect x="1070" y="264" width="95" height="26"/></g>' +
    '<g fill="#6fae9c"><rect x="0" y="410" width="260" height="170"/><rect x="260" y="350" width="250" height="230"/><rect x="510" y="390" width="230" height="190"/><rect x="740" y="330" width="280" height="250"/><rect x="1020" y="382" width="230" height="198"/><rect x="1250" y="340" width="190" height="240"/></g>' +
    '<g fill="#4b8f78"><rect x="0" y="462" width="220" height="118"/><rect x="260" y="402" width="250" height="178"/><rect x="510" y="440" width="230" height="140"/><rect x="740" y="380" width="280" height="200"/><rect x="1020" y="432" width="230" height="148"/><rect x="1250" y="390" width="190" height="190"/></g>' +
    '<path d="M0 540h190v-38h190v-44h200v42h210v-68h210v38h250v-46h190v376H0Z" fill="url(#blockDirt)"/>' +
    '<path d="M0 540h190v-38h190v-44h200v42h210v-68h210v38h250v-46h190v74h-190v46h-250v-38H790v68H580v-42H380v44H190v38H0Z" fill="url(#blockGrass)"/>' +
    '<g fill="#8cbb65"><rect x="82" y="514" width="34" height="22"/><rect x="412" y="456" width="42" height="22"/><rect x="850" y="424" width="48" height="22"/><rect x="1142" y="466" width="30" height="22"/></g>' +
    '<g><rect x="310" y="260" width="56" height="140" fill="#6d4c35"/><rect x="278" y="220" width="124" height="62" fill="#357f49"/><rect x="294" y="190" width="92" height="48" fill="#4d9b58"/><rect x="292" y="278" width="32" height="32" fill="#3d8d4d"/><rect x="356" y="278" width="32" height="32" fill="#3d8d4d"/></g>' +
    '<g><rect x="910" y="248" width="48" height="132" fill="#735039"/><rect x="872" y="208" width="124" height="66" fill="#2e7545"/><rect x="892" y="174" width="86" height="52" fill="#4e9a54"/><rect x="872" y="270" width="32" height="32" fill="#367d49"/><rect x="962" y="270" width="34" height="32" fill="#367d49"/></g>' +
    '<g fill="#4d8c43"><rect x="90" y="524" width="12" height="16"/><rect x="720" y="504" width="12" height="16"/><rect x="1320" y="492" width="14" height="18"/></g>'
  );

  /* Mountains — layered, irregular peaks with distant haze and restrained snow light. */
  var MOUNTAINS = svg(
    sky('mtnSky') + glow('mtnSun', '.82') +
    lit('mtnFar', 'far', '.48', '.78') + lit('mtnMid', 'mid', '.36', '.88') +
    lit('mtnNear', 'near', '.24', '.94'),
    '<rect width="1440" height="800" fill="url(#mtnSky)"/>' +
    '<circle class="sun" cx="330" cy="300" r="250" fill="url(#mtnSun)"/>' +
    '<path class="m1" fill="url(#mtnFar)" d="M-60 800 L40 590 L145 430 L230 545 L365 330 L470 505 L590 395 L720 565 L855 345 L970 520 L1095 385 L1220 555 L1350 410 L1500 590 L1500 800Z"/>' +
    '<path fill="var(--w-light)" opacity=".20" d="M145 430 L365 330 L470 505 L365 405 L285 472 L230 545 L205 480Z M855 345 L970 520 L910 440 L855 410 L815 470Z M1095 385 L1220 555 L1140 468 L1095 445 L1055 500Z"/>' +
    '<path class="m2" fill="url(#mtnMid)" d="M-60 800 L75 665 L220 575 L340 665 L505 500 L645 680 L790 555 L930 690 L1085 535 L1235 685 L1385 565 L1500 665 L1500 800Z"/>' +
    '<path class="m3" fill="url(#mtnNear)" d="M-60 800 L110 720 L270 650 L420 745 L600 645 L760 760 L930 655 L1100 765 L1270 665 L1420 750 L1500 710 L1500 800Z"/>'
  );

  /* Ridges — sharp slate teeth, no sun, cooler and busier than the mountains. */
  var RIDGES = svg(
    sky('rdgSky') + lit('rdg1', 'far', '.5', '.8') + lit('rdg2', 'mid', '.34', '.9') + lit('rdg3', 'near', '.2', '.95'),
    '<rect width="1440" height="800" fill="url(#rdgSky)"/>' +
    '<path class="r1" fill="url(#rdg1)" d="M-60 800 L40 500 L120 590 L200 420 L280 560 L360 380 L440 540 L520 400 L610 570 L690 410 L780 550 L870 390 L960 560 L1050 420 L1140 580 L1230 440 L1320 570 L1410 470 L1500 560 L1500 800Z"/>' +
    '<path class="r2" fill="url(#rdg2)" d="M-60 800 L60 640 L150 700 L240 580 L330 690 L420 560 L510 700 L600 590 L700 710 L790 570 L880 700 L970 600 L1060 720 L1150 610 L1240 710 L1330 620 L1420 720 L1500 660 L1500 800Z"/>' +
    '<path class="r3" fill="url(#rdg3)" d="M-60 800 L100 740 L220 780 L340 720 L460 790 L580 730 L700 790 L820 740 L940 800 L1060 750 L1180 800 L1300 760 L1420 800 L1500 780 L1500 800Z"/>'
  );

  /* Dunes — substantial overlapping sand formations, fine wind-carved ridges,
     and one fixed dead acacia silhouette so the scene never rearranges itself. */
  var DUNES = svg(
    sky('dnSky') + glow('dnSun', '.78') +
    lit('dn1', 'far', '.48', '.76') + lit('dn2', 'mid', '.36', '.88') +
    lit('dn3', 'near', '.24', '.94'),
    '<rect width="1440" height="800" fill="url(#dnSky)"/>' +
    '<circle class="sun" cx="1080" cy="365" r="260" fill="url(#dnSun)"/>' +
    '<path class="d1" fill="url(#dn1)" d="M-60 800 C90 585 280 410 520 475 C760 535 880 640 1110 520 C1280 430 1390 470 1500 430 L1500 800Z"/>' +
    '<path class="d2" fill="url(#dn2)" d="M-60 800 C130 660 285 585 470 610 C700 640 760 735 1010 650 C1200 585 1350 600 1500 555 L1500 800Z"/>' +
    '<path class="d3" fill="url(#dn3)" d="M-60 800 C170 735 330 680 540 710 C760 740 875 790 1080 725 C1260 670 1390 700 1500 670 L1500 800Z"/>' +
    '<path d="M95 626 C230 520 340 490 470 510" fill="none" stroke="var(--w-light)" stroke-opacity=".22" stroke-width="3"/>' +
    '<path d="M780 658 C920 585 1050 568 1195 585" fill="none" stroke="var(--w-light)" stroke-opacity=".18" stroke-width="2"/>' +
    '<g class="dead-bush" fill="var(--w-shadow)" opacity=".78">' +
      '<path d="M286 674 l-5 -34 -19 -24 4 -4 18 21 -3 -31 5 -2 5 34 19 -23 5 3 -21 27 2 31Z"/>' +
      '<path d="M284 654 l-24 -12 -13 -18 4 -3 14 17 19 8Z M291 645 l17 -20 2 -16 5 0 -2 19 -18 22Z"/>' +
      '<path d="M282 675 l-12 -2 -9 -8 3 -4 9 7 10 1Z"/>' +
    '</g>'
  );

  /* Waves — four crests that actually roll. Each band is drawn twice as wide as
     the viewBox and slides by half its own width, so the loop is seamless. */
  function wavePath(y, amp) {
    var d = 'M0 ' + y + ' q90 -' + amp + ' 180 0';
    for (var i = 0; i < 15; i++) d += ' t180 0';
    return d + ' V800 H0 Z';
  }
  var WAVES = svg(
    sky('wvSky') + glow('wvSun', '.55') +
    lit('wv1', 'far', '.6', '.7') + lit('wv2', 'far', '.45', '.8') +
    lit('wv3', 'mid', '.3', '.9') + lit('wv4', 'near', '.18', '.95'),
    '<rect width="1440" height="800" fill="url(#wvSky)"/>' +
    '<circle class="sun" cx="1120" cy="250" r="200" fill="url(#wvSun)"/>' +
    '<g class="w1g"><path class="w1" fill="url(#wv1)" d="' + wavePath(430, 34) + '"/></g>' +
    '<g class="w2g"><path class="w2" fill="url(#wv2)" d="' + wavePath(520, 42) + '"/></g>' +
    '<g class="w3g"><path class="w3" fill="url(#wv3)" d="' + wavePath(620, 50) + '"/></g>' +
    '<g class="w4g"><path class="w4" fill="url(#wv4)" d="' + wavePath(720, 58) + '"/></g>'
  );

  /* Canopy — layered tree lines under a moon. */
  var CANOPY = svg(
    sky('cpSky') + glow('cpMoon', '.85') +
    lit('cp1', 'far', '.4', '.8') + lit('cp2', 'mid', '.28', '.9') + lit('cp3', 'near', '.16', '.95'),
    '<rect width="1440" height="800" fill="url(#cpSky)"/>' +
    '<circle class="moon" cx="1120" cy="210" r="110" fill="url(#cpMoon)"/>' +
    '<path class="c1" fill="url(#cp1)" d="M-60 800 L-60 520 L60 400 L180 520 L300 380 L420 520 L540 420 L660 540 L780 400 L900 530 L1020 410 L1140 540 L1260 430 L1380 540 L1500 450 L1500 800Z"/>' +
    '<path class="c2" fill="url(#cp2)" d="M-60 800 L-60 620 L80 520 L220 640 L360 500 L500 650 L640 530 L780 660 L920 520 L1060 650 L1200 540 L1340 660 L1500 560 L1500 800Z"/>' +
    '<path class="c3" fill="url(#cp3)" d="M-60 800 L-60 720 L100 660 L260 740 L420 660 L580 750 L740 670 L900 760 L1060 680 L1220 760 L1380 690 L1500 740 L1500 800Z"/>'
  );

  /* Monohue — a whole landscape in one hue. Every layer is the same accent
     colour at a different opacity over the theme's sky, so it reads as depth
     without ever introducing a second colour. */
  function monoLayer(d, op) {
    return '<path style="fill:var(--accent);fill-opacity:' + op + '" d="' + d + '"/>';
  }
  var MONOHUE = '<svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="1440" height="800" style="fill:var(--w-sky)"/>' +
    '<circle class="sun" cx="1030" cy="270" r="132" style="fill:var(--accent);fill-opacity:.45"/>' +
    monoLayer('M-60 800 C200 500 420 690 700 560 C980 430 1180 690 1500 520 L1500 800Z', '.10') +
    monoLayer('M-60 800 C240 620 470 750 760 640 C1050 530 1240 720 1500 610 L1500 800Z', '.18') +
    monoLayer('M-60 800 C280 710 540 790 830 720 C1120 650 1320 770 1500 710 L1500 800Z', '.32') +
    monoLayer('M-60 800 C120 760 300 800 520 780 C760 758 900 800 1500 772 L1500 800Z', '.50') +
    '</svg>';

  /* Ordered dithering needs per-pixel maths, so this one is a small canvas
     painted at 240×150 and scaled up with image-rendering:pixelated. That keeps
     the chunky look and costs one paint instead of a filter on every frame. */
  function rgbOf(v) {
    var m = /(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(String(v || ''));
    if (m) return [+m[1], +m[2], +m[3]];
    var h = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v || '').trim());
    if (!h) return null;
    var s = h[1];
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function buildDither(w) {
    var cv = document.createElement('canvas');
    var W = 240, H = 150, levels = 5;
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var cs = getComputedStyle(de);
    var A = rgbOf(cs.getPropertyValue('--accent-rgb')) || [127, 209, 185];
    var B = rgbOf(cs.getPropertyValue('--accent2-rgb')) || [90, 169, 255];
    var BASE = rgbOf(cs.getPropertyValue('--w-sky')) || [11, 22, 32];
    var img = ctx.createImageData(W, H);
    var p = img.data, i = 0;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        /* off-centre radial falloff so the dither reads as an image, not a
           flat wash: bright core, dark corners */
        var dx = x / W - 0.42, dy = y / H - 0.55;
        var v = 1 - Math.sqrt(dx * dx * 1.05 + dy * dy * 1.55);
        v = v * 1.45 + 0.06;
        if (v < 0) v = 0; if (v > 1) v = 1;
        var q = v * (levels - 1) + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47);
        var qi = Math.round(q);
        if (qi < 0) qi = 0; if (qi > levels - 1) qi = levels - 1;
        var t = qi / (levels - 1);
        var c = t <= 0.5 ? mix(BASE, A, t * 2) : mix(A, B, (t - 0.5) * 2);
        p[i++] = c[0]; p[i++] = c[1]; p[i++] = c[2]; p[i++] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    try {
      w.style.backgroundImage = 'url("' + cv.toDataURL('image/png') + '")';
      w.style.backgroundSize = 'cover';
      w.style.backgroundPosition = 'center';
      w.style.imageRendering = 'pixelated';
    } catch (e) {}
  }

  /* Cloud sky — soft puffs painted as a mask over a solid light layer. The
     palette slot for "light" is a solid colour with no alpha, so masking is how
     it gets softness. Each mask is generated twice across a 200%-wide element,
     so translating by -50% loops seamlessly. */
  function cloudMask() {
    var out = [], stops = ',#000 0,#000 40%,rgba(0,0,0,.55) 62%,transparent 78%';
    for (var i = 0; i < 14; i++) {
      var x = +(Math.random() * 50).toFixed(1);
      var y = +(12 + Math.random() * 56).toFixed(1);
      var rx = +(9 + Math.random() * 11).toFixed(1);
      var ry = +(3 + Math.random() * 4.5).toFixed(1);
      out.push('radial-gradient(ellipse ' + rx + 'vmax ' + ry + 'vmax at ' + x + '% ' + y + '%' + stops + ')');
      out.push('radial-gradient(ellipse ' + rx + 'vmax ' + ry + 'vmax at ' + (x + 50) + '% ' + y + '%' + stops + ')');
    }
    return out.join(',');
  }
  function buildClouds(w) {
    var opac = ['.10', '.15', '.21'], speed = [280, 190, 130], delay = [40, 110, 10];
    for (var i = 0; i < 3; i++) {
      var layer = document.createElement('i');
      var mask = cloudMask();
      layer.style.cssText = 'position:absolute;left:0;top:0;width:200%;height:100%;' +
        'background:var(--w-light);opacity:' + opac[i] + ';' +
        '-webkit-mask-image:' + mask + ';mask-image:' + mask + ';' +
        '-webkit-mask-size:100% 100%;mask-size:100% 100%;' +
        '-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;' +
        'animation:cloudDrift ' + speed[i] + 's linear infinite;' +
        'animation-delay:-' + delay[i] + 's;';
      w.appendChild(layer);
    }
  }

  var wallTransition = 0;
  function setWall(mode) {
    var transitionId = ++wallTransition;
    var body = document.body;
    if (!body || body.hasAttribute('data-nowall')) return;
    if (MOTION_OFF) de.setAttribute('data-motion', 'off');
    var w = document.getElementById('wall');
    if (MODES.indexOf(mode) < 0) mode = 'aurora';
    if (mode === 'custom' && !custom) mode = 'aurora';
    if (mode === 'none') {
      body.classList.remove('has-wall');
      if (w) {
        w.style.opacity = '0';
        setTimeout(function () {
          if (transitionId === wallTransition && w.parentNode) w.remove();
        }, 340);
      }
      return;
    }
    if (!w) {
      w = document.createElement('div');
      w.id = 'wall';
      body.insertBefore(w, body.firstChild);
    }
    var crossfade = !!w.className && w.className !== mode;
    if (crossfade) { w.style.opacity = '0'; void w.offsetWidth; }
    w.className = mode;
    w.removeAttribute('style');
    w.textContent = '';
    body.classList.add('has-wall');

    if (mode === 'aurora') {
      w.innerHTML = '<i></i><i></i><i></i><i></i>';
    } else if (mode === 'bloom') {
      /* Bokeh: many small soft discs rather than three huge blooms. */
      for (var b = 0; b < 14; b++) {
        var o = document.createElement('i');
        var sz = 6 + Math.random() * 16;
        o.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) +
          '%;width:' + sz.toFixed(1) + 'vmax;height:' + sz.toFixed(1) + 'vmax;' +
          'animation-delay:-' + (Math.random() * 24).toFixed(1) + 's;animation-duration:' + (18 + Math.random() * 16).toFixed(1) + 's';
        w.appendChild(o);
      }
    } else if (mode === 'mountains') {
      w.innerHTML = MOUNTAINS;
    } else if (mode === 'blockworld') {
      w.innerHTML = BLOCKWORLD;
    } else if (mode === 'ridges') {
      w.innerHTML = RIDGES;
    } else if (mode === 'dunes') {
      w.innerHTML = DUNES;
    } else if (mode === 'waves') {
      w.innerHTML = WAVES;
    } else if (mode === 'canopy') {
      w.innerHTML = CANOPY;
    } else if (mode === 'grid') {
      w.innerHTML = '<i></i><b></b>';
    } else if (mode === 'stars' || mode === 'void') {
      /* Stars live in a wrapper so the whole field can drift as one animation
         instead of one per star. Void gets fewer, sharper points and no
         shooting star, so it reads as deep space rather than a copy of stars. */
      var field = document.createElement('div');
      field.className = 'sky';
      var n = mode === 'void' ? 46 : 34;
      for (var i = 0; i < n; i++) {
        var s = document.createElement('i');
        var sz = mode === 'void' ? 1 + Math.random() * 1.4 : 1 + Math.random() * 2;
        s.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) +
          '%;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;animation-delay:-' + (Math.random() * 6).toFixed(1) +
          's;animation-duration:' + (3 + Math.random() * 4).toFixed(1) + 's';
        field.appendChild(s);
      }
      w.appendChild(field);
      if (mode === 'stars') w.appendChild(document.createElement('b'));
    } else if (mode === 'embers') {
      for (var j = 0; j < 26; j++) {
        var e = document.createElement('i');
        var es = 2 + Math.random() * 3;
        e.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + es.toFixed(1) + 'px;height:' + es.toFixed(1) +
          'px;animation-delay:-' + (Math.random() * 9).toFixed(1) + 's;animation-duration:' + (7 + Math.random() * 6).toFixed(1) + 's';
        w.appendChild(e);
      }
    } else if (mode === 'monohue') {
      w.innerHTML = MONOHUE;
    } else if (mode === 'ripple') {
      w.innerHTML = '<i></i><i></i><i></i>';
    } else if (mode === 'clouds') {
      buildClouds(w);
    } else if (mode === 'dither') {
      buildDither(w);
    } else if (mode === 'custom') {
      w.style.backgroundImage = 'linear-gradient(rgba(10,16,22,.5),rgba(10,16,22,.5)),url("' + custom + '")';
    }
    /* felt, fluted, thermal, speckle, blueprint, halftone, grass, paper and
       contour are pure CSS: the class name is all they need. */
    if (crossfade) {
      w.style.opacity = '0';
      requestAnimationFrame(function () {
        if (transitionId === wallTransition && document.getElementById('wall') === w) w.style.opacity = '1';
      });
    }
  }
  window.setWall = setWall;
  window.setCustomWall = function (url) { custom = url || ''; };

  function fallbackPhoto() {
    var fallback = THEME_WALL[ls('theme')] || 'aurora';
    try { localStorage.setItem('wallMode', fallback); } catch (e) {}
    chrome.storage.local.set({ wallpaperPhotoCurrent: '', wallMode: fallback });
    setWall(fallback);
  }
  function applyPhotoReference(reference) {
    if (typeof reference !== 'string' || reference.indexOf('photo:') !== 0) return false;
    var id = reference.slice(6);
    if (!id || id.length > 80) return false;
    try {
      var request = indexedDB.open('launcher-wallpapers', 1);
      request.onupgradeneeded = function () {
        if (!request.result.objectStoreNames.contains('photos')) request.result.createObjectStore('photos', { keyPath: 'id' });
      };
      request.onsuccess = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains('photos')) { db.close(); return; }
        var tx = db.transaction('photos', 'readonly');
        var get = tx.objectStore('photos').get(id);
        get.onsuccess = function () {
          var record = get.result;
          db.close();
          if (!record || !record.blob) { fallbackPhoto(); return; }
          if (window.__launcherWallObjectUrl) URL.revokeObjectURL(window.__launcherWallObjectUrl);
          window.__launcherWallObjectUrl = URL.createObjectURL(record.blob);
          custom = window.__launcherWallObjectUrl;
          setWall('custom');
        };
        get.onerror = function () { db.close(); fallbackPhoto(); };
      };
      request.onerror = function () { fallbackPhoto(); };
      return true;
    } catch (e) { return false; }
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* Day/night is resolved before the wallpaper is chosen so the two agree. */
    if (ls('themeMode') === 'auto') {
      var at = autoTheme();
      de.setAttribute('data-theme', at);
      try { localStorage.setItem('theme', at); } catch (e) {}
    }
    var mode = ls('wallMode');
    chrome.storage.local.get(['wallpaper', 'wallpaperCollections', 'activeWallpaperCollection', 'wallpaperRotation', 'wallpaperRotationLast', 'wallpaperPhotoCurrent'], function (d) {
      custom = d.wallpaper || '';
      if (!mode) mode = custom ? 'custom' : (THEME_WALL[ls('theme')] || 'aurora');
      var selected = d.wallpaperPhotoCurrent || '';
      if (d.wallpaperRotation && Array.isArray(d.wallpaperCollections)) {
        var active = d.wallpaperCollections.filter(function (c) { return c && c.id === d.activeWallpaperCollection; })[0];
        var seen = {};
        var entries = active && Array.isArray(active.wallpapers) ? active.wallpapers.filter(function (entry) {
          if (typeof entry !== 'string' || seen[entry]) return false;
          seen[entry] = true;
          return (MODES.indexOf(entry) >= 0 && entry !== 'custom') || /^photo:[a-z0-9-]{6,80}$/i.test(entry);
        }).slice(0, 20) : [];
        if (entries.length > 1) {
          var last = typeof d.wallpaperRotationLast === 'string' ? d.wallpaperRotationLast : '';
          var candidates = entries.filter(function (entry) { return entry !== last; });
          if (!candidates.length) candidates = entries;
          selected = candidates[Math.floor(Math.random() * candidates.length)];
          chrome.storage.local.set({ wallpaperRotationLast: selected });
        }
      }
      if (selected && /^photo:/.test(selected) && applyPhotoReference(selected)) {
        chrome.storage.local.set({ wallpaperPhotoCurrent: selected, wallMode: 'custom' });
        try { localStorage.setItem('wallMode', 'custom'); } catch (e) {}
        return;
      }
      if (selected && MODES.indexOf(selected) >= 0 && selected !== 'custom') mode = selected;
      if (mode === 'custom' && d.wallpaperPhotoCurrent && /^photo:/.test(d.wallpaperPhotoCurrent) && applyPhotoReference(d.wallpaperPhotoCurrent)) return;
      try { localStorage.setItem('wallMode', mode); } catch (e) {}
      setWall(mode);
    });
  });

  /* Pause every animation while the tab is hidden. With many new tabs open this
     is the difference between an idle tab costing nothing and every one of them
     repainting its wallpaper forever. */
  function syncHidden() {
    if (document.hidden) de.setAttribute('data-hidden', '');
    else de.removeAttribute('data-hidden');
  }
  document.addEventListener('visibilitychange', syncHidden);
  syncHidden();
})();
