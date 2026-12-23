/* kidodo — Soft Low-Poly engine. See art/README.md.
   World: x → right, y → away from the viewer, z → up. Orthographic camera tilted down by `a`.
   Usage: LP.useTheme('day'); const cam = LP.camera({ox, oy}); svg += LP.draw(LP.make.tree({x, y, seed}), cam) */
(function (root) {
  'use strict';

  // ---------- random (stable per seed) ----------
  function rng(seed) {
    let a = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- vectors ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // ---------- color ----------
  const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgb2hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function rampAt(stops, t) {
    const n = stops.length - 1, x = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(x));
    return mix(stops[i], stops[i + 1], x - i);
  }

  // ---------- materials & themes ----------
  // a material is a ramp dark → light; v = how much each facet wanders along it
  function material(stops, v) { return { stops: stops.map(hex2rgb), v: v == null ? 0.08 : v }; }
  const M = (s, v) => material(s, v);
  // a theme recolors every material + the sky. Objects never pick colors themselves.
  const themes = {
    day: {
      sky: ['#7fcad6', '#bfe8ec', '#e6f6f6'], fog: '#cfeef1', sun: '#fffdf2', glow: '#fff6d6', shadow: '#1f3d0c',
      mat: {
        grass: M(['#4f7d27', '#7fae33', '#a9cf47', '#d3ea7c'], .12), grassSide: M(['#3b6322', '#55852b', '#78a835'], .06),
        earth: M(['#4b3324', '#6b4a30', '#8e6440', '#b08257'], .10), stone: M(['#3b3631', '#5c544d', '#867d74', '#b0a79c', '#d4cdc3'], .09),
        leaf: M(['#46731f', '#76a62a', '#a2c93b', '#cfe56d'], .09), leafTeal: M(['#1f5a45', '#2f8064', '#4fa682', '#8fcfa6'], .09),
        leafYellow: M(['#6b7a1a', '#9aa82a', '#c8cf3e', '#ecea7a'], .09), autumn: M(['#7a2e1a', '#b4492a', '#de7a3a', '#f2b45e'], .1),
        pine: M(['#2f5a1c', '#4f8226', '#7aaa34', '#a9cc58'], .07), trunk: M(['#563823', '#7a5034', '#9f6c46'], .05),
        cloud: M(['#b9d0da', '#dcebf1', '#f7fbfd', '#ffffff'], .03), snow: M(['#a9bccb', '#d6e2eb', '#f1f6f9', '#ffffff'], .04),
        mountain: M(['#5b6f86', '#7d91a6', '#a3b5c6', '#c9d6e0'], .06),
      },
    },
    sunset: {
      sky: ['#5a3a6b', '#c45a6e', '#f6a96b'], fog: '#e98a74', sun: '#ffe2a0', glow: '#ffc27a', shadow: '#2a0f2a',
      mat: {
        grass: M(['#4a1f45', '#7a2f5a', '#b44a6c', '#e8806f'], .1), grassSide: M(['#38163a', '#5a2348', '#843359'], .06),
        earth: M(['#251230', '#3f1b42', '#622a55', '#8a3b64'], .1), stone: M(['#2e1838', '#4f2b55', '#7d4670', '#b36887', '#e0939a'], .08),
        leaf: M(['#3d1c44', '#68305c', '#a14a6e', '#dc7a72'], .09), leafTeal: M(['#2c1c48', '#4b2f68', '#76508a', '#a87aa6'], .09),
        leafYellow: M(['#5e2a3e', '#93404c', '#cf6a5a', '#f6a073'], .09), autumn: M(['#6b1f2c', '#a8333a', '#e0604a', '#ffa066'], .1),
        pine: M(['#26123a', '#41204f', '#683463', '#975075'], .07), trunk: M(['#2a1226', '#46203a', '#663048'], .05),
        cloud: M(['#b9586c', '#e47f78', '#f7ad84', '#ffd5a0'], .04), snow: M(['#a7637f', '#de8f99', '#ffc0a3', '#ffe0c0'], .04),
        mountain: M(['#3e2050', '#64356a', '#934f7c', '#c46f87'], .05),
      },
    },
    ice: {
      sky: ['#bcdcee', '#e3f0f8', '#f6fafc'], fog: '#e7f2f8', sun: '#ffffff', glow: '#ffffff', shadow: '#1d4566',
      mat: {
        grass: M(['#8db1ca', '#b7d2e5', '#dbeaf4', '#f7fbff'], .08), grassSide: M(['#5f8fb3', '#7eaacb', '#a3c6de'], .05),
        earth: M(['#1d4870', '#2c6593', '#4a89b6', '#7db0d4'], .09), stone: M(['#1f4d78', '#33709e', '#5c9bc3', '#a2cde4', '#d7eef7'], .08),
        leaf: M(['#25646f', '#388994', '#66b4b8', '#a9dcd8'], .09), leafTeal: M(['#1e5470', '#2f7896', '#57a2bd', '#9ccde0'], .09),
        leafYellow: M(['#3a6f80', '#5a96a3', '#8cc2c4', '#c6e6e2'], .09), autumn: M(['#2a5d86', '#4583ad', '#74afd0', '#b4dbee'], .1),
        pine: M(['#1a5263', '#2a7383', '#4f9ca4', '#8fcac8'], .07), trunk: M(['#28465f', '#3b617e', '#57809c'], .05),
        cloud: M(['#c3d9e7', '#e2eef6', '#f7fbfd', '#ffffff'], .03), snow: M(['#b4cfe2', '#dbeaf4', '#f3f8fc', '#ffffff'], .04),
        mountain: M(['#5d8fb4', '#82aecb', '#a9cbe0', '#d0e5f1'], .05),
      },
    },
  };
  themes.day.mat.cactus = M(['#1d4f34', '#2c7446', '#46a05a', '#86cc72'], .06);
  themes.sunset.mat.cactus = M(['#2a1640', '#4a2556', '#7a3a66', '#b05a74'], .06);
  themes.ice.mat.cactus = M(['#1d5468', '#2c7790', '#4f9fb6', '#94cfe0'], .06);
  themes.day.mat.water = M(['#1b6497', '#2b86bd', '#55acd9', '#a3d8ef'], .05);
  themes.sunset.mat.water = M(['#3a1f55', '#6a2f6e', '#b04a7a', '#f08a7a'], .05);
  themes.ice.mat.water = M(['#4f8fb8', '#7fb4d6', '#b2d6ea', '#e2f1f8'], .04);
  // desert: sand instead of grass, warm red earth, purple shadows (ref 20)
  themes.desert = {
    sky: ['#2a8f9a', '#9fd6c6', '#f6e6b0'], fog: '#f1dcaa', sun: '#fff6d8', glow: '#ffe7a8', shadow: '#5a2450',
    mat: Object.assign({}, themes.day.mat, {
      grass: M(['#b56f34', '#d9944c', '#efb86c', '#fbdb9a'], .1), grassSide: M(['#93522a', '#b46a34', '#d18a48'], .06),
      earth: M(['#5e261c', '#8c3f28', '#b85d36', '#d98652'], .1), stone: M(['#5e3c4a', '#8a5d62', '#b78676', '#dcb196', '#f3d6bb'], .08),
      leaf: M(['#475518', '#6c7f26', '#94a63a', '#c2cd68'], .09), pine: M(['#344516', '#566b22', '#7c9132', '#a8b95a'], .07),
      cloud: M(['#e6cfa6', '#f6e6c8', '#fff7e8', '#ffffff'], .03), snow: M(['#e0c08e', '#f2dcb4', '#fbefd8', '#ffffff'], .04),
      water: M(['#1d7f8a', '#2fa0a8', '#5ac4c4', '#a6e6dc'], .05),
      mountain: M(['#9a4630', '#c46a3c', '#e29356', '#f5be86'], .06), cactus: M(['#1d4f34', '#2c7446', '#46a05a', '#86cc72'], .06),
    }),
  };
  // noir: a detective-film night — indigo sky, a pale moon, cool dark hills; warm windows and the flashlight are the light
  // (the elevator game, approved 24.11.2026)
  themes.noir = {
    sky: ['#161a34', '#2c3260', '#5b5a8c'], fog: '#3f4478', sun: '#f6f0d6', glow: '#c9c4e6', shadow: '#0b0d20',
    mat: Object.assign({}, themes.day.mat, {
      grass: M(['#1f3550', '#2f4d68', '#466a80', '#6d93a0'], .1), grassSide: M(['#1a2c48', '#27415e', '#385a74'], .06),
      earth: M(['#1c1d38', '#2c2d52', '#44446e', '#66648c'], .08), stone: M(['#23264a', '#363a66', '#545a88', '#8085ac', '#b0b4d0'], .07),
      leaf: M(['#17394a', '#235463', '#37777d', '#62a29c'], .09), leafTeal: M(['#152f52', '#22486e', '#386a8c', '#669ab0'], .09),
      pine: M(['#152c46', '#21435e', '#365f78', '#5d8a9a'], .07), trunk: M(['#1e1a34', '#332a4c', '#4c4066'], .05),
      cloud: M(['#3a3f70', '#4f5488', '#6d70a2', '#9492bd'], .03), snow: M(['#5a6096', '#8086b6', '#a9aed2', '#d6d9ee'], .04),
      mountain: M(['#232750', '#353b6c', '#4c5288', '#6c72a4'], .05), water: M(['#152a58', '#234a80', '#3f74a8', '#7fb0d0'], .05),
    }),
  };
  // spider world (twins game, portrait phones — approved 28.11.2026): dusk between purple and orange. Plum moss on dark
  // violet earth, purple hills in a warm fog, an orange sun; glowing orange toadstools and violet crystals are its own things
  themes.spider = {
    sky: ['#2a1640', '#7c3a78', '#f2914c'], fog: '#9c4f78', sun: '#ffcf80', glow: '#ff9a4a', shadow: '#16081f',
    mat: Object.assign({}, themes.day.mat, {
      grass: M(['#4a2050', '#7a3366', '#b4507a', '#e98576'], .1), grassSide: M(['#341540', '#55245c', '#7a3a70'], .06),
      earth: M(['#1c0f2c', '#2f1a44', '#48285e', '#6a3c7a'], .08), stone: M(['#2a1a40', '#46295c', '#6c4078', '#a0608e', '#dc9294'], .08),
      leaf: M(['#33184a', '#552a64', '#843f76', '#bd5f84'], .09), leafTeal: M(['#2c1a50', '#46296c', '#6c408a', '#9e62a6'], .09),
      leafYellow: M(['#5a2440', '#8c3a52', '#c45e5c', '#f08c66'], .09), autumn: M(['#6a2a2a', '#a8452e', '#e0703a', '#ffa65a'], .1),
      pine: M(['#26123a', '#3e1f52', '#5f326c', '#8d4c86'], .07), trunk: M(['#1a0f24', '#2e1c3a', '#4a2e52'], .05),
      cloud: M(['#7a3a6c', '#b55a78', '#ec8a7c', '#ffbf98'], .04), snow: M(['#9a5482', '#cd7a92', '#f4a89e', '#ffd6be'], .04),
      mountain: M(['#36184c', '#582a66', '#87437a', '#bd6688'], .05), water: M(['#2a1440', '#5c2c6c', '#a24c7a', '#f08c6c'], .05),
      cactus: M(['#2a1640', '#4a2556', '#7a3a66', '#b05a74'], .06),
      glowcap: M(['#8a2e12', '#d45a1e', '#f78e30', '#ffc970'], .05), crystal: M(['#3a1c5e', '#6a36a0', '#a066d6', '#e0b8ff'], .05),
    }),
  };
  // characters keep their colors in every theme (identity), so they live outside the themes
  const charMat = {
    skin: M(['#b9774f', '#dc9b70', '#f2bb92', '#ffd8b4'], .03), hair: M(['#24170f', '#3e2a1d', '#5e4130', '#7f5a42'], .05),
    shirt: M(['#8f1c22', '#cf3535', '#ef5c55', '#ff8d80'], .04), pants: M(['#1c3768', '#2b5398', '#4776c0', '#78a2dd'], .04),
    shoe: M(['#25282d', '#3f444c', '#666c75'], .03),
    // game objects are recognizable things (gold is gold), so they stay fixed too
    wood: M(['#5a3a1f', '#86582f', '#ad7a45', '#d3a26a'], .06), woodInner: M(['#2e1c0f', '#462c18', '#5f3d22'], .04),
    metal: M(['#43484f', '#6d757f', '#9fa8b2', '#d3d9df'], .04), gold: M(['#8a5a0a', '#cf981b', '#f1c43e', '#fff0a0'], .03),
    starOff: M(['#7d858c', '#a6adb3', '#cdd2d6', '#eceff1'], .03),
    gemBlue: M(['#123c7a', '#2a6fd1', '#5aa2f0', '#bfe3ff'], .04), gemRed: M(['#6e0f24', '#c2223f', '#f0566d', '#ffc2cb'], .04),
    gemGreen: M(['#0e5a3a', '#1f9a5f', '#4fd08c', '#c4f5d9'], .04),
    woodEnd: M(['#a8733f', '#cf9c62', '#ebc48a', '#f8dfb0'], .05), petal: M(['#c2410c', '#ea6a1a', '#f79a2e', '#ffd166'], .07),
    // buildings (toy village)
    plaster: M(['#b39b7c', '#d8c4a6', '#efe0c8', '#fff6e4'], .08), masonry: M(['#5e5a57', '#87817a', '#b1a99f', '#d6cfc4'], .08),
    roofRed: M(['#6e2419', '#a63a28', '#d45a3a', '#ef8a5c'], .06), roofBlue: M(['#1d3a66', '#2c5694', '#4a7cc2', '#83abe0'], .06),
    roofGreen: M(['#24502a', '#357a3b', '#55a454', '#94cf82'], .06), glass: M(['#16304f', '#24507e', '#3f78ad', '#86b6de'], .03),
    flag: M(['#8f1c22', '#cf3535', '#ef5c55', '#ff8d80'], .03),
    // city + materials
    towerBlue: M(['#1f3a5c', '#2e557f', '#4a7aa8', '#86b0d6'], .04), coral: M(['#9c3f38', '#d8635a', '#f08c80', '#ffbcae'], .04),
    teal: M(['#0e4c4c', '#16706c', '#2aa39a', '#7fd6c8'], .04), violet: M(['#3c2a5c', '#5e4488', '#8a6ab8', '#c2a6e6'], .04),
    windowDark: M(['#121a2b', '#1c2840', '#2b3c5e'], .02), windowLight: M(['#b8a776', '#e2d29e', '#f8eec8'], .02),
    marble: M(['#8e949c', '#c4c9cf', '#e6e9ec', '#ffffff'], .04), ice: M(['#6ea6c8', '#9ccbe4', '#cbe6f4', '#f2faff'], .05),
    sandstone: M(['#86663f', '#b38d58', '#d6b47b', '#efd5a0'], .06),
    marbleWarm: M(['#9c8f80', '#cdbfae', '#e7dccd', '#fbf4ea'], .03), marbleShade: M(['#8a8f96', '#a9aeb5', '#c3c7cc', '#d8dbdf'], .02),
    sandstoneLight: M(['#9e8256', '#c9a873', '#e4c995', '#f6e3b8'], .04), sandstoneShade: M(['#7a5d3a', '#9c7a50', '#b8956a', '#cfae82'], .03),
    stoneDark: M(['#241a12', '#3a2c21', '#524032'], .02),
    officeWhite: M(['#b9c0c8', '#e3e7ec', '#f6f8fa', '#ffffff'], .02),
    plasterShade: M(['#a38e70', '#c4af8f', '#dcc9a9', '#eee2ca'], .02), mushroom: M(['#7e1c1c', '#c43a2e', '#e8604a', '#ff9078'], .05),
    ballWhite: M(['#b9bec4', '#dfe2e6', '#f4f6f8', '#ffffff'], .02), basket: M(['#9a3f0e', '#d4621c', '#f08a3c', '#ffb878'], .03),
    // animals and creatures (identity colors)
    dark: M(['#1c1d21', '#2f3137', '#474a52'], .03), white: M(['#b9bec4', '#dcdfe3', '#f2f4f6', '#ffffff'], .03),
    pink: M(['#c77c86', '#e8a0aa', '#f7c4ca'], .03), beak: M(['#9a5a0e', '#d48a1e', '#f2b544'], .03),
    bearFur: M(['#3b2416', '#5e3a22', '#87573a', '#b07b55'], .06), bearLight: M(['#9a7a5a', '#c8a47c', '#e6c9a0', '#f6e2c2'], .05),
    foxFur: M(['#8a3412', '#c9531c', '#ee7a32', '#ffad66'], .06), rabbitFur: M(['#6b5442', '#94765e', '#b89a80', '#d9bfa5'], .06),
    birdBlue: M(['#173c78', '#2563b0', '#3f86d6', '#86c4f2'], .07), birdBelly: M(['#c06a1c', '#e8902e', '#f6b356', '#ffd690'], .05),
    monster: M(['#2f1846', '#52287a', '#7a42a8', '#a874d1'], .07), monsterBelly: M(['#5b7a12', '#86a822', '#b2cf3a', '#dcef7a'], .05),
    horn: M(['#8a7a5c', '#bfae88', '#e6d9b8', '#fbf3dc'], .04),
    // detective and his tower
    trench: M(['#5f4a33', '#937452', '#bf9d72', '#e6cb9e'], .04),
    // the lady detective (test, 28.11.2026): a teal coat that stands out on sand, copper hair
    trenchLady: M(['#0f4a52', '#17707a', '#2a9aa2', '#7fd0cc'], .04), ladyHair: M(['#4a1a0e', '#7a2e16', '#ad4a24', '#d9753e'], .05), felt: M(['#1b1d26', '#31343f', '#4c505e', '#727786'], .04),
    brick: M(['#5a2a3a', '#8c4450', '#b86a66', '#dd9a88'], .03), iron: M(['#1d2230', '#333b4c', '#525d72', '#8490a6'], .03),
    cork: M(['#26231f', '#3a342e', '#50483f', '#6b6156'], .03), lampLight: M(['#b8923a', '#eac55a', '#fbe391', '#fff6cf'], .02),
    robe: M(['#2c1a52', '#46297e', '#6a44b0', '#9a78dc'], .05),
    buddy: M(['#9c1d24', '#d63a3a', '#f05a50', '#ff8c7e'], .05), buddyFace: M(['#e58a74', '#f8b49c', '#ffd3c0', '#ffeae0'], .03),
    // the hedgehog (test, 4.12.2026 — after Yiftach's plush): pale lavender body, purple spines, dark grey feet and nose
    hedgeBody: M(['#8f7cae', '#b9a6d4', '#dccdee', '#f4ecfc'], .04), hedgeFace: M(['#b3a1c9', '#d8cbe8', '#eee5f7', '#fdf9ff'], .03),
    hedgeSpine: M(['#341656', '#552586', '#7c40b8', '#a874de'], .07), hedgeFeet: M(['#2c2b31', '#46454d', '#65646d'], .03),
    alien: M(['#17603a', '#249050', '#43bb6c', '#8fe39f'], .06), alienBelly: M(['#5aa86a', '#8fd09a', '#bfe9c4', '#e6f8e8'], .04),
  };
  const mat = {};
  let theme = themes.day;
  function useTheme(name) { theme = themes[name] || themes.day; Object.assign(mat, charMat, theme.mat); LP.theme = theme; return theme; }

  // ---------- mesh ----------
  function Mesh(m, seed) { this.v = []; this.f = []; this.mat = m; this.seed = seed || 1; this.center = null; this.snow = null; }
  Mesh.prototype.add = function (p) { this.v.push(p); return this.v.length - 1; };
  Mesh.prototype.tri = function (a, b, c, m) { this.f.push([a, b, c, m]); return this; };
  Mesh.prototype.map = function (fn) { this.v = this.v.map(fn); if (this.center) this.center = fn(this.center); if (this.sortAt) this.sortAt = fn(this.sortAt); return this; };   // sortAt: where 'depth' sorts it, when that is not its centre
  Mesh.prototype.scale = function (x, y, z) { if (y == null) y = z = x; return this.map(p => [p[0] * x, p[1] * y, p[2] * z]); };
  Mesh.prototype.move = function (x, y, z) {
    if (this.snow) this.snow.z += (z || 0);
    if (this.bands) this.bands.forEach(b => { b.z += (z || 0); });
    return this.map(p => [p[0] + x, p[1] + y, p[2] + (z || 0)]);
  };
  Mesh.prototype.rotZ = function (t) {
    const c = Math.cos(t), s = Math.sin(t), R = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
    if (this.patch) this.patch.dir = R(this.patch.dir);
    return this.map(R);
  };
  Mesh.prototype.rotY = function (t) { const c = Math.cos(t), s = Math.sin(t); return this.map(p => [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]); };
  Mesh.prototype.jitter = function (amt, rand) { return this.map(p => [p[0] + (rand() - .5) * 2 * amt, p[1] + (rand() - .5) * 2 * amt, p[2] + (rand() - .5) * 2 * amt]); };
  Mesh.prototype.floor = function (z) { return this.map(p => [p[0], p[1], Math.max(z, p[2])]); }; // flat bottom
  Mesh.prototype.minZ = function () { return Math.min.apply(null, this.v.map(p => p[2])); };

  // unit icosphere, detail 0 → 20 faces, 1 → 80, 2 → 320
  const ICO_V = (() => { const t = (1 + Math.sqrt(5)) / 2; return [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm); })();
  const ICO_F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  function icosphere(detail, m, seed) {
    const mesh = new Mesh(m, seed);
    ICO_V.forEach(p => mesh.add(p.slice()));
    let faces = ICO_F;
    for (let d = 0; d < detail; d++) {
      const cache = {}, nf = [];
      const mid = (a, b) => {
        const k = a < b ? a + '_' + b : b + '_' + a;
        if (cache[k] == null) { const p = mesh.v[a], q = mesh.v[b]; cache[k] = mesh.add(norm([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2])); }
        return cache[k];
      };
      faces.forEach(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); });
      faces = nf;
    }
    faces.forEach(f => mesh.tri(f[0], f[1], f[2]));
    return mesh;
  }

  // ring of vertices (ellipse), returns ids + unwrapped angles for stitching
  function ring(mesh, n, o, rand) {
    const ids = [], ang = [], r = () => (rand ? rand() - .5 : 0);
    for (let i = 0; i < n; i++) {
      const a = (i + (o.off || 0)) / n * Math.PI * 2 + r() * (o.ja || 0) * Math.PI * 2 / n;
      const R = o.r * (1 + r() * 2 * (o.jr || 0));
      ids.push(mesh.add([Math.cos(a) * R * (o.rx || 1) + (o.x || 0), Math.sin(a) * R * (o.ry || 1) + (o.y || 0), o.z + r() * 2 * (o.jz || 0)]));
      ang.push(a);
    }
    return { ids, ang };
  }
  // triangulate the band between two rings (any vertex counts)
  function stitch(mesh, A, B, m) {
    const nA = A.ids.length, nB = B.ids.length, T = Math.PI * 2;
    const aA = A.ang.concat([A.ang[0] + T]), aB = B.ang.concat([B.ang[0] + T]);
    let i = 0, j = 0;
    while (i < nA || j < nB) {
      if (j >= nB || (i < nA && aA[i + 1] <= aB[j + 1])) { mesh.tri(A.ids[i % nA], A.ids[(i + 1) % nA], B.ids[j % nB], m); i++; }
      else { mesh.tri(A.ids[i % nA], B.ids[(j + 1) % nB], B.ids[j % nB], m); j++; }
    }
  }
  function fan(mesh, c, A, m) { const n = A.ids.length; for (let i = 0; i < n; i++) mesh.tri(c, A.ids[i], A.ids[(i + 1) % n], m); }

  // unit cone: base r=1 at z=0, apex at z=1 (a mid ring gives it more facets)
  function cone(n, m, seed, rand, midR) {
    const mesh = new Mesh(m, seed);
    const base = ring(mesh, n, { r: 1, z: 0, jr: .08, ja: .3 }, rand);
    const mid = ring(mesh, n, { r: midR || .58, z: .42, off: .5, jr: .1, ja: .3 }, rand);
    const apex = mesh.add([(rand() - .5) * .08, (rand() - .5) * .08, 1]);
    const bc = mesh.add([0, 0, 0]);
    stitch(mesh, base, mid); fan(mesh, apex, mid); fan(mesh, bc, base);
    return mesh;
  }
  // unit cylinder z 0 → 1, radius 1 at bottom, `top` at the top
  function cylinder(n, top, m, seed, capMat) {
    const mesh = new Mesh(m, seed);
    const A = ring(mesh, n, { r: 1, z: 0 }), B = ring(mesh, n, { r: top, z: 1, off: .5 });
    stitch(mesh, A, B); fan(mesh, mesh.add([0, 0, 1]), B, capMat); fan(mesh, mesh.add([0, 0, 0]), A, capMat);
    return mesh;
  }
  // a tapered branch from p0 to p1 (n sides; capMat colors the two ends, e.g. a cut log)
  function limb(p0, p1, r0, r1, m, seed, n, capMat) {
    const d = sub(p1, p0), L = len(d), dir = norm(d);
    const up = Math.abs(dir[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
    const u = norm(cross(dir, up)), v = cross(dir, u);
    return cylinder(n || 5, r1 / r0, m, seed, capMat).map(p => [
      p0[0] + dir[0] * L * p[2] + (u[0] * p[0] + v[0] * p[1]) * r0,
      p0[1] + dir[1] * L * p[2] + (u[1] * p[0] + v[1] * p[1]) * r0,
      p0[2] + dir[2] * L * p[2] + (u[2] * p[0] + v[2] * p[1]) * r0]);
  }

  // ---------- camera & light ----------
  function camera(o) {
    o = o || {};
    const az = (o.lightAz == null ? 204 : o.lightAz) * Math.PI / 180, el = (o.lightEl == null ? 38 : o.lightEl) * Math.PI / 180;
    return {
      a: o.a == null ? 0.42 : o.a, s: o.s || 1, ox: o.ox || 0, oy: o.oy || 0,
      L: norm([Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)]),
      vary: o.vary == null ? 1 : o.vary, ambient: o.ambient == null ? 0.12 : o.ambient,
      contrast: o.contrast == null ? 1.3 : o.contrast,
      fogColor: hex2rgb(o.fogColor || theme.fog),
    };
  }
  function project(p, cam) {
    const sa = Math.sin(cam.a), ca = Math.cos(cam.a);
    return [cam.ox + p[0] * cam.s, cam.oy - (p[1] * sa + p[2] * ca) * cam.s, -p[1] * ca + p[2] * sa];
  }

  // ---------- render ----------
  // obj = { meshes, fog?, ordered? }  →  list of {pts, depth, fill}
  // ordered: draw mesh after mesh (for parts that sit on each other, like pine tiers); otherwise one depth sort
  function facets(obj, cam) {
    const out = [], toCam = [0, -Math.cos(cam.a), Math.sin(cam.a)];
    const centerOf = mesh => {
      if (mesh.center) return mesh.center;
      const c = [0, 0, 0]; mesh.v.forEach(p => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; });
      return c.map(x => x / mesh.v.length);
    };
    let meshes = obj.meshes;
    // 'depth': whole parts sorted by their center (characters: arm behind / in front of the body); bias nudges a part
    // group: a limb chain (upper, lower, foot, joint covers) sorts as one unit (by its nearest part) and draws
    // in its own order, so a joint cover always sits on top of the connection, whichever way the limb points
    if (obj.ordered === 'depth') {
      const items = meshes.map(m => ({ m, d: project(m.sortAt || centerOf(m), cam)[2] + (m.bias || 0) })), gk = {};
      items.forEach(x => { const g = x.m.group; if (g != null) gk[g] = Math.max(gk[g] == null ? -Infinity : gk[g], x.d); });
      // a held object (and its arm) goes in front of the head, hat and every item, when that arm is on the near side
      if (obj.front && gk[obj.front.group] != null && gk[obj.front.group] >= project(centerOf(obj.front.ref), cam)[2] - (obj.front.margin || 0)) gk[obj.front.group] = Infinity;
      items.forEach(x => { x.k = x.m.group != null ? gk[x.m.group] : x.d; });
      meshes = items.sort((a, b) => a.k - b.k || (a.m.order || 0) - (b.m.order || 0)).map(x => x.m);
    }
    meshes.forEach(mesh => {
      const m = mesh.mat, rand = rng(mesh.seed * 7919 + 17), part = [];
      const c = centerOf(mesh);
      mesh.f.forEach(f => {
        const jit = rand(); // drawn for every face so variation stays stable when culling changes
        const p0 = mesh.v[f[0]], p1 = mesh.v[f[1]], p2 = mesh.v[f[2]];
        let n = cross(sub(p1, p0), sub(p2, p0));
        if (len(n) < 1e-9) return;
        n = norm(n);
        const cen = [(p0[0] + p1[0] + p2[0]) / 3, (p0[1] + p1[1] + p2[1]) / 3, (p0[2] + p1[2] + p2[2]) / 3];
        if (dot(n, sub(cen, c)) < 0) n = [-n[0], -n[1], -n[2]];
        if (dot(n, toCam) <= 0.002) return; // back face
        let fm = f[3] || m;
        if (mesh.snow && cen[2] > mesh.snow.z && n[2] > .15) fm = mat.snow; // snow sits on upward faces above the line
        if (mesh.patch && dot(n, mesh.patch.dir) > mesh.patch.th) fm = mesh.patch.mat; // color patch by region (belly, chest, tail tip)
        if (mesh.bands) for (const b of mesh.bands) if (cen[2] < b.z) { fm = b.mat; break; } // clothes as height bands (lowest first)
        const lam = dot(n, cam.L);
        let t = cam.ambient + (1 - cam.ambient) * Math.max(0, Math.min(1, 0.5 + 0.5 * cam.contrast * lam));
        t += (jit - .5) * 2 * fm.v * cam.vary;
        let col = rampAt(fm.stops, t);
        if (obj.fog) col = mix(col, cam.fogColor, obj.fog);
        const q = [project(p0, cam), project(p1, cam), project(p2, cam)];
        part.push({ pts: q, depth: project(cen, cam)[2], fill: rgb2hex(col), over: !!mesh.overFace });
      });
      if (obj.ordered) part.sort((a, b) => a.depth - b.depth);
      out.push.apply(out, part);
    });
    if (!obj.ordered) out.sort((a, b) => a.depth - b.depth);
    return out;
  }
  function polys(list) {
    return list.map(p => {
      const pts = p.pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
      return `<polygon points="${pts}" fill="${p.fill}" stroke="${p.fill}" stroke-width=".7" stroke-linejoin="round"/>`;
    }).join('');
  }
  function draw(obj, cam) { return polys(facets(obj, cam)); }
  // meshes marked .overFace (pirate hats) go over the flat face layer: polygons, then the face, then those
  function drawLayered(obj, cam) { const l = facets(obj, cam); return polys(l.filter(f => !f.over)) + face(obj, cam) + polys(l.filter(f => f.over)); }
  function bounds(list) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    list.forEach(p => p.pts.forEach(q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function hull(pts) { // monotone chain, 2D
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (pts.length < 3) return pts;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  // cast shadow: every mesh is flattened onto the ground along the light. Returns polygons (draw them in one
  // group with opacity so overlaps don't get darker).
  function castShadow(obj, cam) {
    const g = obj.z || 0, L = cam.L, k = Math.max(.35, L[2]);
    return obj.meshes.map(mesh => {
      const pts = mesh.v.filter(p => p[2] >= g - 1).map(p => {
        const h = (p[2] - g) / k;
        const q = project([p[0] - L[0] * h, p[1] - L[1] * h, g], cam);
        return [q[0], q[1]];
      });
      const hp = hull(pts);
      return hp.length > 2 ? `<polygon points="${hp.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}"/>` : '';
    }).join('');
  }
  // outline of a set of 3D points on screen (used to clip shadows to the island top)
  function outline(points, cam) { return points.map(p => { const q = project(p, cam); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); }

  // ---------- objects (the library starts here) ----------
  const clampD = d => Math.max(0, Math.min(2, d | 0));
  function place(meshes, o, r, extra) {
    meshes.forEach(m => { m.rotZ(o.rot || 0).move(o.x || 0, o.y || 0, o.z || 0); });
    return Object.assign({ meshes, x: o.x || 0, y: o.y || 0, z: o.z || 0, r, fog: o.fog || 0 }, extra);
  }
  const LEAVES = ['leaf', 'leaf', 'leafTeal', 'leafYellow', 'leaf'];
  const make = {
    // boulder with a flat bottom; o.h = height ratio
    rock(o) {
      const S = o.size || 100, rand = rng(o.seed || 1);
      const m = icosphere(clampD(o.detail == null ? 0 : o.detail), o.mat || mat.stone, (o.seed || 1) * 3 + 1).jitter(.26, rand);
      m.scale(1, .85 + rand() * .2, o.h || .8).floor(-.25 * (o.h || .8));
      m.move(0, 0, -m.minZ()).scale(S / 2);
      return place([m], Object.assign({ rot: rand() * 6.28 }, o), S * .5);
    },
    // broadleaf tree. kind: round | tall | umbrella | branches (random by seed if not given)
    tree(o) {
      const S = o.size || 200, seed = o.seed || 1, rand = rng(seed), d = clampD(o.detail == null ? 1 : o.detail);
      const kind = o.kind || ['round', 'tall', 'umbrella', 'branches'][Math.floor(rand() * 4)];
      const leaf = o.mat || mat[LEAVES[Math.floor(rand() * LEAVES.length)]];
      const blob = (k, sx, sy, sz, x, y, z, j) => icosphere(d, leaf, seed * 5 + k).jitter(j || .14, rand).scale(sx, sy, sz).move(x, y, z);
      const meshes = [];
      if (kind === 'bare') { // branches only, forking 3 times (ref 26)
        const grow = (p, dir, L, r, depth) => {
          const q = [p[0] + dir[0] * L, p[1] + dir[1] * L, p[2] + dir[2] * L];
          meshes.push(limb(p, q, r, r * .68, mat.trunk, seed * 5 + meshes.length));
          if (!depth) return;
          const n = 2 + (rand() < .35 ? 1 : 0), a0 = rand() * 6.28;
          for (let i = 0; i < n; i++) {
            const a = a0 + i / n * 6.28, spread = .55 + rand() * .3;
            grow(q, norm([dir[0] + Math.cos(a) * spread, dir[1] + Math.sin(a) * spread * .7, dir[2] + .25]), L * (.62 + rand() * .12), r * .66, depth - 1);
          }
        };
        grow([0, 0, 0], [0, 0, 1], S * .38, S * .055, 3);
        return place(meshes, Object.assign({ rot: rand() * 6.28 }, o), S * .12, { ordered: true, kind });
      }
      if (kind === 'tall') {
        meshes.push(limb([0, 0, 0], [0, 0, S * .4], S * .045, S * .03, mat.trunk, seed * 5));
        meshes.push(blob(2, S * .17, S * .17, S * .4, 0, 0, S * .6, .12));
      } else if (kind === 'umbrella') {
        const fx = (rand() < .5 ? -1 : 1) * S * .16;
        meshes.push(limb([0, 0, 0], [0, 0, S * .4], S * .045, S * .035, mat.trunk, seed * 5));
        meshes.push(limb([0, 0, S * .38], [fx, -S * .02, S * .62], S * .03, S * .018, mat.trunk, seed * 5 + 1));
        meshes.push(limb([0, 0, S * .38], [-fx * .7, S * .02, S * .6], S * .03, S * .018, mat.trunk, seed * 5 + 7));
        meshes.push(blob(2, S * .42, S * .32, S * .15, 0, 0, S * .68, .12));
      } else if (kind === 'branches') {
        meshes.push(limb([0, 0, 0], [0, 0, S * .5], S * .045, S * .025, mat.trunk, seed * 5));
        const n = 3 + Math.floor(rand() * 2), tips = [];
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.28 + rand(), r = S * (.14 + rand() * .08), z = S * (.45 + rand() * .2);
          const tip = [Math.cos(a) * r, Math.sin(a) * r * .7, z];
          meshes.push(limb([0, 0, S * (.25 + i * .07)], tip, S * .022, S * .012, mat.trunk, seed * 5 + 10 + i));
          tips.push(tip);
        }
        tips.forEach((t, i) => meshes.push(blob(20 + i, S * .15, S * .14, S * .12, t[0], t[1], t[2] + S * .04)));
        meshes.push(blob(30, S * .17, S * .16, S * .15, 0, 0, S * .72));
      } else { // round
        meshes.push(limb([0, 0, 0], [0, 0, S * .5], S * .05, S * .03, mat.trunk, seed * 5));
        meshes.push(blob(2, S * .3, S * .27, S * .27, 0, 0, S * .66));
        if (rand() < .7) meshes.push(blob(3, S * .19, S * .19, S * .19, (rand() < .5 ? -1 : 1) * S * .2, -S * .04, S * .52, .16));
      }
      return place(meshes, Object.assign({ rot: rand() * 6.28 }, o), S * .3, { ordered: true, kind });
    },
    // conifer made of stacked tiers
    pine(o) {
      const S = o.size || 220, seed = o.seed || 1, rand = rng(seed), tiers = o.tiers || 3, n = 6 + (o.detail || 0) * 2;
      const meshes = [limb([0, 0, 0], [0, 0, S * .16], S * .035, S * .03, mat.trunk, seed * 7)];
      for (let i = 0; i < tiers; i++) {
        const k = i / tiers, r = S * .2 * (1 - k * .62), h = S * (.42 - k * .12), z = S * (.1 + k * .62);
        meshes.push(cone(n, o.mat || mat.pine, seed * 7 + 1 + i, rand, .45).scale(r, r, h).rotZ(rand() * 6.28).move(0, 0, z));
      }
      return place(meshes, Object.assign({ rot: rand() * 6.28 }, o), S * .16, { ordered: true });
    },
    bush(o) {
      const S = o.size || 50, rand = rng(o.seed || 1);
      const m = icosphere(clampD(o.detail || 0), o.mat || mat[LEAVES[Math.floor(rand() * LEAVES.length)]], (o.seed || 1) * 11).jitter(.18, rand).scale(1, .9, .7).floor(-.3);
      m.move(0, 0, -m.minZ()).scale(S / 2);
      return place([m], Object.assign({ rot: rand() * 6.28 }, o), S * .45);
    },
    // flat-bottomed puffy cloud
    // o.kind: 'round' (one big puff with two small ones, round underneath), 'long' (a low row of small puffs),
    // 'tall' (a puff stacked on a puff). No kind = the original flat-bottomed cloud.
    cloud(o) {
      const S = o.size || 160, rand = rng(o.seed || 1), meshes = [], d = clampD(o.detail || 0), sd = (o.seed || 1) * 13;
      const puff = (i, r, x, y, z, fl) => { const m = icosphere(d, mat.cloud, sd + i).jitter(.1, rand).floor(fl).scale(r).move(x, y, z); meshes.push(m); };
      if (o.kind === 'round') { puff(0, S * .3, 0, 0, S * .05, -.75); puff(1, S * .19, -S * .3, S * .03, -S * .02, -.7); puff(2, S * .17, S * .29, -S * .02, -S * .03, -.7); return place(meshes, o, 0); }
      if (o.kind === 'long') { const k = 5 + Math.floor(rand() * 2); for (let i = 0; i < k; i++) { const t = i / (k - 1) - .5; puff(i, S * (.11 + (1 - Math.abs(t) * 2) * .07 + rand() * .03), t * S * 1.1, (rand() - .5) * S * .08, (rand() - .5) * S * .03, -.65); } meshes.forEach(m => m.scale(1, 1, .8)); return place(meshes, o, 0); }
      if (o.kind === 'tall') { puff(0, S * .24, 0, 0, 0, -.75); puff(1, S * .18, S * .08, S * .02, S * .26, -.6); puff(2, S * .14, -S * .22, -S * .02, -S * .05, -.7); return place(meshes, o, 0); }
      const n = 3 + Math.floor(rand() * 2);
      for (let i = 0; i < n; i++) {
        const k = 1 - Math.abs(i - (n - 1) / 2) / n;
        const m = icosphere(clampD(o.detail || 0), mat.cloud, (o.seed || 1) * 13 + i).jitter(.12, rand).floor(-.35);
        m.scale(S * .22 * (.7 + k * .6)).move((i - (n - 1) / 2) * S * .22, (rand() - .5) * S * .1, 0);
        meshes.push(m);
      }
      return place(meshes, o, 0);
    },
    // a row of mountain peaks (background). o.width, o.h, o.count, o.snow (0..1 of height, false = none), o.skirt (extend down)
    ridge(o) {
      const W = o.width || 1400, H = o.h || 260, n = o.count || 6, rand = rng(o.seed || 1), meshes = [];
      for (let i = 0; i < n; i++) {
        const w = W / n * (.75 + rand() * .6), h = H * (.55 + rand() * .45);
        const m = cone(5, o.mat || mat.mountain, (o.seed || 1) * 19 + i, rand, .55).scale(w * .95, w * .4, h);
        // o.skirt: the base ring goes further down along the same slope (the mountain continues below the frame)
        if (o.skirt) { const k = 1 + o.skirt / h; m.map(p => (p[2] < 1e-6 ? [p[0] * k, p[1] * k, -o.skirt] : p)); }
        m.rotZ(rand() * 6.28);
        if (o.snow !== false) m.snow = { z: h * (o.snow || .62) };
        m.move(-W / 2 + (i + .5) * W / n + (rand() - .5) * W / n * .4, (rand() - .5) * 60, 0);
        meshes.push(m);
      }
      meshes.sort((a, b) => b.v[0][1] - a.v[0][1]);
      return place(meshes, o, 0, { ordered: true });
    },
    // floating island: grass top, grass lip, earth cone below. obj.top = rim points (to clip shadows)
    island(o) {
      const rx = o.rx || 360, ry = o.ry || 210, H = o.depth || 320, rand = rng(o.seed || 1);
      const m = new Mesh(mat.earth, (o.seed || 1) * 17);
      m.center = [0, 0, -H * .3];
      const top = ring(m, 7, { r: .5, rx, ry, z: 0, jr: .15, ja: .5, jz: 5 }, rand);
      const rim = ring(m, 20, { r: 1, rx, ry, z: 0, jr: .045, ja: .4, jz: 3 }, rand);
      const lip = ring(m, 20, { r: .985, rx, ry, z: -H * .055, off: .5, jr: .04, ja: .3, jz: 3 }, rand);
      const r1 = ring(m, 15, { r: .86, rx, ry, z: -H * .27, jr: .06, ja: .5, jz: 10 }, rand);
      const r2 = ring(m, 10, { r: .58, rx, ry, z: -H * .55, off: .3, jr: .1, ja: .5, jz: 14 }, rand);
      const r3 = ring(m, 6, { r: .28, rx, ry, x: rx * .05, z: -H * .82, jr: .15, ja: .4, jz: 12 }, rand);
      const apex = m.add([rx * (.06 + (rand() - .5) * .08), ry * (rand() - .5) * .1, -H]);
      fan(m, m.add([0, 0, 2]), top, mat.grass);
      stitch(m, top, rim, mat.grass);
      stitch(m, rim, lip, mat.grassSide);
      stitch(m, lip, r1); stitch(m, r1, r2); stitch(m, r2, r3); fan(m, apex, r3);
      const obj = place([m], o, 0);
      obj.top = rim.ids.map(i => m.v[i]);
      return obj;
    },
  };

  // ---------- game objects ----------
  // "pillow" box: every side gets a center point pushed out a little → 4 soft facets per side instead of a flat square
  // facet: true → each side gets two jittered inner points at different depths → 6 triangles in varied shades
  // (the triangle-faceted facades of the city references), instead of 4 even facets
  function box(w, d, h, m, seed, bulge, facet) {
    const mesh = new Mesh(m, seed), b = (bulge == null ? .06 : bulge) * Math.min(w, d, h), rand = rng((seed || 1) * 131 + 7);
    const X = [-w / 2, w / 2], Y = [-d / 2, d / 2], Z = [0, h], c = {};
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) c[i + '' + j + k] = mesh.add([X[i], Y[j], Z[k]]);
    const side = (a, b2, c2, d2, n) => {
      const ps = [a, b2, c2, d2].map(i => mesh.v[i]);
      if (facet) {
        let q = [a, b2, c2, d2];
        if (rand() < .5) q = [b2, c2, d2, a]; // random diagonal
        const P = q.map(i => mesh.v[i]);
        const pt = (t, dep) => {
          const jx = (rand() - .5) * .22, jy = (rand() - .5) * .22;
          const x = P[0][0] + (P[2][0] - P[0][0]) * t, y = P[0][1] + (P[2][1] - P[0][1]) * t, z = P[0][2] + (P[2][2] - P[0][2]) * t;
          const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]];
          return mesh.add([x + u[0] * jx + v[0] * jy + n[0] * b * dep, y + u[1] * jx + v[1] * jy + n[1] * b * dep, z + u[2] * jx + v[2] * jy + n[2] * b * dep]);
        };
        const p1 = pt(.33 + (rand() - .5) * .1, .4 + rand() * 1.2), p2 = pt(.67 + (rand() - .5) * .1, .4 + rand() * 1.2);
        mesh.tri(q[0], q[1], p1).tri(q[1], p2, p1).tri(q[1], q[2], p2).tri(q[2], q[3], p2).tri(q[3], p1, p2).tri(q[3], q[0], p1);
        return;
      }
      const cc = mesh.add([(ps[0][0] + ps[2][0]) / 2 + n[0] * b, (ps[0][1] + ps[2][1]) / 2 + n[1] * b, (ps[0][2] + ps[2][2]) / 2 + n[2] * b]);
      [a, b2, c2, d2].forEach((v, i, arr) => mesh.tri(cc, v, arr[(i + 1) % 4]));
    };
    side(c['000'], c['100'], c['110'], c['010'], [0, 0, -1]); side(c['001'], c['101'], c['111'], c['011'], [0, 0, 1]);
    side(c['000'], c['100'], c['101'], c['001'], [0, -1, 0]); side(c['010'], c['110'], c['111'], c['011'], [0, 1, 0]);
    side(c['000'], c['010'], c['011'], c['001'], [-1, 0, 0]); side(c['100'], c['110'], c['111'], c['101'], [1, 0, 0]);
    mesh.center = [0, 0, h / 2];
    return mesh;
  }
  // chest lid: a half-round prism along x, sitting on z = 0 between y = ±d/2, height lh
  function lidPrism(w, d, lh, n, m, seed, under) {
    const mesh = new Mesh(m, seed), L = [], R = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n * Math.PI, y = d / 2 * Math.cos(t), z = lh * Math.sin(t);
      L.push(mesh.add([-w / 2, y, z])); R.push(mesh.add([w / 2, y, z]));
    }
    for (let k = 0; k < n; k++) { mesh.tri(L[k], R[k], R[k + 1]); mesh.tri(L[k], R[k + 1], L[k + 1]); }
    const cl = mesh.add([-w / 2, 0, 0]), cr = mesh.add([w / 2, 0, 0]);
    for (let k = 0; k < n; k++) { mesh.tri(cl, L[k], L[k + 1]); mesh.tri(cr, R[k + 1], R[k]); }
    mesh.tri(L[0], R[0], R[n], under); mesh.tri(L[0], R[n], L[n], under); // underside (seen when open)
    mesh.center = [0, 0, lh * .4];
    return mesh;
  }
  // a band that wraps a box drawn on top of it: drop its side faces (±x), which would sit inside the box and show as grey panels
  const noEnds = mesh => { mesh.f = mesh.f.filter(f => { const a = mesh.v[f[0]], n = norm(cross(sub(mesh.v[f[1]], a), sub(mesh.v[f[2]], a))); return Math.abs(n[0]) < .7; }); return mesh; };
  // a band around the body: only its front and back strips (its top would show through the lid, its sides through the body)
  const frontBack = mesh => { mesh.f = mesh.f.filter(f => { const a = mesh.v[f[0]], n = norm(cross(sub(mesh.v[f[1]], a), sub(mesh.v[f[2]], a))); return Math.abs(n[1]) > .7; }); return mesh; };
  // an open tube: drop the two caps (a band around a coat or a hat)
  const noCaps = mesh => { mesh.f = mesh.f.filter(f => { const a = mesh.v[f[0]], n = norm(cross(sub(mesh.v[f[1]], a), sub(mesh.v[f[2]], a))); return Math.abs(n[2]) < .8; }); return mesh; };
  const hingeX = (mesh, yh, zh, phi) => mesh.map(p => {
    const dy = p[1] - yh, dz = p[2] - zh, c = Math.cos(phi), s = Math.sin(phi);
    return [p[0], yh + dy * c + dz * s, zh - dy * s + dz * c];
  });
  // standing disc facing the viewer (−y), axis along y; bottom at z = 0
  function disc(r, t, n, m, seed, emboss) {
    const mesh = new Mesh(m, seed);
    const mk = (rr, y) => { const ids = [], ang = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ids.push(mesh.add([Math.cos(a) * rr, y, Math.sin(a) * rr + r])); ang.push(a); } return { ids, ang }; };
    const back = mk(r, t / 2), front = mk(r, -t / 2), inner = mk(r * .72, -t / 2 - r * .03);
    stitch(mesh, back, front); stitch(mesh, front, inner);
    fan(mesh, mesh.add([0, -t / 2 - r * (emboss || .12), r]), inner);
    fan(mesh, mesh.add([0, t / 2 + r * .06, r]), back);
    mesh.center = [0, 0, r];
    return mesh;
  }
  // a whole material from one color: dark → base → light, so a color item is just one hex value
  const toHsl = h => {
    const [r, g, b] = hex2rgb(h).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
    return [d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  };
  const fromHsl = (h, s, l) => '#' + [0, 8, 4].map(n => {
    const k = (n + h / 30 + 12) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, '0');
  }).join('');
  const dyes = {};
  function dye(c) {
    if (dyes[c]) return dyes[c];
    const [h, s, l] = toHsl(c);
    return dyes[c] = material([fromHsl(h - 4, s, l * .58), fromHsl(h, s, l * .88), c, fromHsl(h + 4, s, l + (1 - l) * .42)], .04);
  }
  // the same color, darker (k < 1)
  function shade(c, k) { const [h, sa, l] = toHsl(c); return fromHsl(h, sa, l * k); }

  Object.assign(make, {
    // treasure chest. o.open = lid angle in radians (0 closed, ~2 wide open)
    chest(o) {
      const S = o.size || 120, seed = o.seed || 1, w = S, d = S * .62, h = S * .5, lh = S * .26, phi = o.open || 0;
      const meshes = [box(w, d, h, mat.wood, seed * 41, .08)];
      [-1, 1].forEach((s, i) => { const b = frontBack(box(w * .09, d * 1.04, h * 1.02, mat.metal, seed * 41 + 1 + i, .04)).move(s * w * .32, 0, 0); b.bias = S; meshes.push(b); });
      const lid = hingeX(lidPrism(w * 1.02, d * 1.02, lh, 4, mat.wood, seed * 41 + 3, mat.woodInner).move(0, 0, h), d * .51, h, phi);
      meshes.push(lid);
      [-1, 1].forEach((s, i) => {
        const band = hingeX(noEnds(lidPrism(w * .09, d * 1.06, lh * 1.05, 4, mat.metal, seed * 41 + 4 + i)).move(s * w * .32, 0, h), d * .53, h, phi);
        band.bias = S * 2; meshes.push(band);
      });
      if (phi > .3) { // gold heap inside
        const heap = icosphere(1, mat.gold, seed * 41 + 6).jitter(.08, rng(seed)).scale(w * .42, d * .38, h * .3).floor(-.1 * h);
        heap.move(0, 0, h * .9); meshes.push(heap);
      } else {
        const lock = box(w * .12, d * .08, h * .22, mat.gold, seed * 41 + 7, .1).move(0, -d * .52, h * .72); lock.bias = S * 2; meshes.push(lock);
      }
      return place(meshes, o, S * .45, { ordered: 'depth' });
    },
    // gift chest: the treasure chest in gift wrap. o.color (hex) or o.mat = the paper, o.ribbon = the ribbon's material,
    // o.open like the chest (same body, same lid, same hinge, so every chest animation works on it)
    giftChest(o) {
      const S = o.size || 120, seed = o.seed || 1, w = S, d = S * .62, h = S * .5, lh = S * .26, phi = o.open || 0;
      const m = o.mat || dye(o.color || '#ef5c55'), rb = o.ribbon || mat.white, dark = k => { const c = shade(o.color || '#ef5c55', k); return material([c, c], .02); }, inner = o.inner || dye(shade(o.color || '#ef5c55', .5));
      const body = box(w, d, h, m, seed * 41, .08), meshes = [body];
      const strip = frontBack(box(w * .15, d * 1.04, h * 1.02, rb, seed * 41 + 1, .04)); strip.bias = S; meshes.push(strip);
      // (colors of the inside come from the paper, so every box is dark in its own color)
      const onLid = (mesh, bias) => { const q = hingeX(mesh, d * .51, h, phi); q.bias = bias; meshes.push(q); };
      onLid(lidPrism(w * 1.06, d * 1.06, lh, 4, m, seed * 41 + 3, inner).move(0, 0, h), phi > .05 && phi < .9 ? S * 1.5 : 0);
      onLid(noEnds(lidPrism(w * .15, d * 1.1, lh * 1.05, 4, rb, seed * 41 + 4)).move(0, 0, h), phi > .9 ? S * .3 : S * 2);
      // the bow: two loops, two short tails and a knot, on the top of the lid (it swings with the lid)
      const top = h + lh, part = (x, z, rx, rz, tilt, k) => onLid(icosphere(0, rb, seed * 41 + 10 + k).scale(S * rx, S * .075, S * rz).rotY(tilt)
        .move(S * x, -d * .04, top + S * z), (phi > .9 ? -S * 4 : S * 3) + k); // the open lid hides the bow
      part(-.15, .1, .15, .085, .5, 0); part(.15, .1, .15, .085, -.5, 1); part(0, .04, .062, .062, 0, 2);
      if (phi > .05) { // the dark inside, seen between the rims: deeper (darker) toward the back wall
        const iw = w * .47, zi = h + S * .045, strips = [[-.46, -.2, .4], [-.2, .12, .3], [.12, .47, .22]];
        strips.forEach(([y0, y1, k], n) => {
          const q = new Mesh(dark(k), seed * 41 + 20 + n);
          const a = q.add([-iw, d * y0, zi]), b = q.add([iw, d * y0, zi]), e = q.add([iw, d * y1, zi]), f = q.add([-iw, d * y1, zi]);
          q.tri(a, b, e); q.tri(a, e, f); q.center = [0, 0, 0]; q.bias = S * .6 + n; meshes.push(q);
        });
      }
      return place(meshes, o, S * .45, { ordered: 'depth' });
    },
    // gold coin standing up; o.rot spins it around the vertical axis
    coin(o) {
      const S = o.size || 40;
      return place([disc(S / 2, S * .14, 10, o.mat || mat.gold, (o.seed || 1) * 43)], o, S * .3);
    },
    // five-point star, faceted from a front and back apex. o.on = false → grey (rating not earned)
    star(o) {
      const S = o.size || 60, R = S / 2, D = S * .17, m = o.mat || (o.on === false ? mat.starOff : mat.gold);
      const mesh = new Mesh(m, (o.seed || 1) * 47), ring = [];
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .47 : R; ring.push(mesh.add([Math.cos(a) * r, 0, Math.sin(a) * r + R])); }
      const f = mesh.add([0, -D, R]), b = mesh.add([0, D, R]);
      for (let i = 0; i < 10; i++) { mesh.tri(f, ring[i], ring[(i + 1) % 10]); mesh.tri(b, ring[(i + 1) % 10], ring[i]); }
      mesh.center = [0, 0, R];
      return place([mesh], o, S * .3);
    },
    // cut gem (crown + pointed pavilion). o.color: blue | red | green
    gem(o) {
      const S = o.size || 50, m = o.mat || mat['gem' + ({ red: 'Red', green: 'Green' }[o.color] || 'Blue')];
      const mesh = new Mesh(m, (o.seed || 1) * 53), n = 6;
      const table = ring(mesh, n, { r: .55, z: .3, off: .5 }), girdle = ring(mesh, n, { r: 1, z: 0 });
      fan(mesh, mesh.add([0, 0, .3]), table); stitch(mesh, table, girdle); fan(mesh, mesh.add([0, 0, -1.1]), girdle);
      mesh.scale(S / 2).move(0, 0, S * .55); mesh.center = [0, 0, S * .5];
      return place([mesh], Object.assign({ rot: .3 }, o), S * .3);
    },
    // wooden plank of n units, unit seams visible (a number you can count). o.unit = size of one unit
    plank(o) {
      const n = o.n || 3, u = o.unit || 40, meshes = [];
      for (let i = 0; i < n; i++) {
        const b = box(u * .96, u * .62, u * .3, o.mat || mat.wood, (o.seed || 1) * 59 + i, .1).move((i - (n - 1) / 2) * u, 0, 0);
        meshes.push(b);
      }
      return place(meshes, o, 0, { ordered: 'depth', n, unit: u });
    },
  });

  // ---------- more world objects (round 3) ----------
  Object.assign(make, {
    // saguaro cactus: ribbed trunk + arms that bend up (ref 20). o.arms = 0..3
    cactus(o) {
      const S = o.size || 160, seed = o.seed || 1, rand = rng(seed), arms = o.arms == null ? 1 + Math.floor(rand() * 3) : o.arms;
      const m = mat.cactus, r = S * .085, meshes = [];
      const tip = (x, y, z, rr, k) => cone(7, m, seed * 61 + k, rand, .75).scale(rr, rr, rr * 1.3).move(x, y, z);
      meshes.push(limb([0, 0, 0], [0, 0, S * .8], r, r * .92, m, seed * 61, 7), tip(0, 0, S * .8, r * .92, 1));
      for (let i = 0; i < arms; i++) {
        const a = (i % 2 ? Math.PI : 0) + (rand() - .5) * .6, h = S * (i > 1 ? .5 + rand() * .1 : .26 + rand() * .2);
        const out = S * (.15 + rand() * .06), up = S * (.16 + rand() * .16), ar = r * .62;
        const x = Math.cos(a) * out, y = Math.sin(a) * out * .6;
        meshes.push(limb([0, 0, h], [x, y, h + S * .03], ar, ar, m, seed * 61 + 10 + i, 7));
        meshes.push(limb([x, y, h - ar * .4], [x, y, h + up], ar, ar * .92, m, seed * 61 + 20 + i, 7), tip(x, y, h + up, ar * .92, 30 + i));
      }
      return place(meshes, Object.assign({ rot: (rand() - .5) * .8 }, o), r * 1.4, { ordered: 'depth' }); // small turn only: arms stay to the sides
    },
    // log lying on the ground, light cut ends (ref 23)
    log(o) {
      const L = o.size || 140, r = L * .16, seed = o.seed || 1, rand = rng(seed);
      const meshes = [limb([-L / 2, 0, r], [L / 2, 0, r * .96], r, r * .92, mat.trunk, seed * 67, 6, mat.woodEnd)];
      if (rand() < .7) meshes.push(limb([L * .1, 0, r * 1.7], [L * .18, -r * .3, r * 2.5], r * .3, r * .2, mat.trunk, seed * 67 + 1, 5, mat.woodEnd));
      return place(meshes, Object.assign({ rot: rand() * .6 - .3 }, o), r * 1.2, { ordered: 'depth' });
    },
    // tree stump with a cut top
    stump(o) {
      const S = o.size || 60, seed = o.seed || 1, rand = rng(seed);
      const m = limb([0, 0, 0], [0, 0, S * .5], S * .3, S * .26, mat.trunk, seed * 71, 7, mat.woodEnd);
      return place([m], Object.assign({ rot: rand() * 6.28 }, o), S * .3);
    },
    // flower: stem + two rings of pointed petals around a gold center (ref 19)
    flower(o) {
      const S = o.size || 70, seed = o.seed || 1, rand = rng(seed), pm = o.mat || mat.petal, meshes = [];
      const c = [0, 0, S * .6];
      meshes.push(limb([0, 0, 0], c, S * .025, S * .02, mat.leaf, seed * 73, 5));
      [[6, .3, .45, 0], [5, .2, .62, .5]].forEach(([n, out, up, off], k) => {
        for (let i = 0; i < n; i++) {
          const a = (i + off) / n * 6.28 + rand() * .2;
          meshes.push(limb(c, [c[0] + Math.cos(a) * S * out, c[1] + Math.sin(a) * S * out, c[2] + S * up * .5], S * .07, S * .012, pm, seed * 73 + 10 * k + i, 4));
        }
      });
      meshes.push(icosphere(0, mat.gold, seed * 73 + 40).scale(S * .07).move(c[0], c[1], c[2] + S * .04));
      return place(meshes, o, S * .15, { ordered: 'depth' });
    },
  });

  // ---------- creatures (ref 17–27) ----------
  // one body plan for four-legged animals and monsters: body, legs, head, snout, ears, tail, extras.
  // sizes are × S (body length). forward = −y, like the kid.
  // Game style (approved): big head with a front face (eyes + big brows), small body, NO mouth — the snout is the mouth,
  // and it is big and exaggerated. Signature parts stay big. The monster keeps its toothed jaw on the snout (its roar).
  const BIG = { face: 'buddy', noMouth: true, eyeK: 1.25 };
  const SPECIES = {
    fox:     Object.assign({}, BIG, { body: [.26, .4, .26], leg: [.17, .048], head: [.4, .36, .36], headAt: [.22, .36], snout: [.36, .13], snoutAt: [.62, .3],
               ears: 'pointed', earK: 1.9, tail: 'bushy', tailK: 1.25, tailUp: true, fur: 'foxFur', light: 'white', legMat: 'dark',
               eye: [.9, .36, .2], headPatch: { dir: [0, -.5, -.86], th: .5 }, browColor: '#3a1a0c' }),
    bear:    Object.assign({}, BIG, { body: [.36, .44, .34], leg: [.15, .075], head: [.43, .39, .39], headAt: [.2, .34], snout: [.24, .17], snoutAt: [.6, .32],
               ears: 'round', earK: 1.7, tail: 'stub', fur: 'bearFur', light: 'bearLight', eye: [.9, .38, .24], browColor: '#1f1108' }),
    rabbit:  Object.assign({}, BIG, { body: [.3, .36, .3], leg: [.1, .065], head: [.4, .37, .37], headAt: [.16, .34], snout: [.16, .13], snoutAt: [.62, .34],
               ears: 'long', earK: 1.45, tail: 'puff', fur: 'rabbitFur', light: 'white', nose: 'pink', eye: [.9, .38, .2],
               headPatch: { dir: [0, -.5, -.86], th: .55 }, browColor: '#4a3626' }),
    monster: { body: [.4, .5, .38], leg: [.2, .1], head: [.46, .42, .4], headAt: [.24, .32], snout: [.32, .19], snoutAt: [.6, .32],
               ears: 'horns', earK: 1.35, tail: 'long', fur: 'monster', light: 'monsterBelly', plates: true, face: 'monster', eye: [.86, .42, .28] },
    // classic proportions (approved sample 4) — for large illustrations
    bearClassic:    { body: [.52, .8, .5], leg: [.3, .085], head: [.3, .27, .26], headAt: [.45, .3], snout: [.15, .09], ears: 'round', tail: 'stub', fur: 'bearFur', light: 'bearLight', face: 'animal' },
    foxClassic:     { body: [.3, .78, .3], leg: [.34, .042], head: [.2, .22, .18], headAt: [.46, .26], snout: [.22, .065], ears: 'pointed', tail: 'bushy', fur: 'foxFur', light: 'white', legMat: 'dark', face: 'animal' },
    rabbitClassic:  { body: [.44, .6, .44], leg: [.12, .07], head: [.25, .24, .23], headAt: [.33, .3], snout: [.07, .075], ears: 'long', tail: 'puff', fur: 'rabbitFur', light: 'white', face: 'animal' },
    monsterClassic: { body: [.62, .9, .55], leg: [.32, .11], head: [.36, .34, .3], headAt: [.5, .28], snout: [.12, .15], ears: 'horns', tail: 'long', fur: 'monster', light: 'monsterBelly', plates: true, face: 'monster' },
  };
  SPECIES.foxBig = SPECIES.fox; // name used by the first test page
  make.critter = function (o) {
    const sp = Object.assign({}, SPECIES[o.kind] || SPECIES.bear, o.species), S = o.size || 160, seed = o.seed || 1, t = o.t || 0;
    const rand = rng(seed * 79), d = clampD(o.detail == null ? 1 : o.detail), fur = mat[sp.fur], light = mat[sp.light];
    const walk = o.pose === 'walk', ph = t * Math.PI * 2 * 1.3, meshes = [];
    const [bw, bl, bh] = sp.body, legL = sp.leg[0] * S, legR = sp.leg[1] * S;
    const bob = walk ? Math.abs(Math.sin(ph)) * .015 * S : Math.sin(t * 2.4) * .005 * S;
    const zc = legL + bh * S * .42 + bob;
    const body = icosphere(d, fur, seed * 79 + 1).jitter(.05, rand).scale(bw * S / 2, bl * S / 2, bh * S / 2).move(0, 0, zc);
    body.patch = { mat: light, dir: [0, -.35, -1], th: .55 };
    meshes.push(body);
    // legs (diagonal pairs move together)
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => {
      const hip = [sx * bw * S * .28, sy * bl * S * .3, zc - bh * S * .2];
      const p = ph + ((sx < 0) !== (sy < 0) ? Math.PI : 0), a = walk ? .45 * Math.sin(p) : 0, lift = walk ? Math.max(0, Math.cos(p)) * .04 * S : 0;
      const foot = [hip[0], hip[1] - Math.sin(a) * legL, Math.max(legR * .5, hip[2] - Math.cos(a) * (hip[2] - legR * .5)) + lift];
      // leg, foot, then the hip cover (in fur) on top of the connection
      const lm = mat[sp.legMat] || fur;
      [limb(hip, foot, legR, legR * .8, lm, seed * 79 + 10 + i),
        icosphere(0, lm, seed * 79 + 20 + i).scale(legR * 1.15, legR * 1.5, legR * .7).move(foot[0], foot[1] - legR * .3, foot[2] - legR * .2),
        icosphere(0, fur, seed * 79 + 24 + i).scale(legR * 1.35).move(hip[0], hip[1], hip[2])]
        .forEach((m, j) => { m.group = 'leg' + i; m.order = j; meshes.push(m); });
    });
    // head
    const [hw, hl, hh] = sp.head, hc = [0, -sp.headAt[0] * S, zc + sp.headAt[1] * S + (walk ? 0 : Math.sin(t * 1.7) * .008 * S)];
    const head = icosphere(d, fur, seed * 79 + 30).jitter(.05, rand).scale(hw * S, hl * S, hh * S).move(hc[0], hc[1], hc[2]);
    if (sp.headPatch) head.patch = { mat: light, dir: sp.headPatch.dir.slice(), th: sp.headPatch.th }; // light cheeks / muzzle
    meshes.push(head, limb([0, -bl * S * .3, zc + bh * S * .1], hc, hw * S * .55, hw * S * .5, fur, seed * 79 + 31));
    // snout + nose
    const sa = sp.snoutAt || [.55, .3];
    const s0 = [hc[0], hc[1] - hl * S * sa[0], hc[2] - hh * S * sa[1]], s1 = [s0[0], s0[1] - sp.snout[0] * S, s0[2] - sp.snout[0] * S * .15];
    const snout = limb(s0, s1, sp.snout[1] * S, sp.snout[1] * S * .55, light, seed * 79 + 32, 6); snout.bias = S * .05; meshes.push(snout);
    const nose = icosphere(0, mat[sp.nose] || mat.dark, seed * 79 + 33).scale(sp.snout[1] * S * (sp.noMouth ? .7 : .55)).move(s1[0], s1[1] - sp.snout[1] * S * .1, s1[2] + sp.snout[1] * S * .15); nose.bias = S * .1; meshes.push(nose);
    // ears / horns
    [-1, 1].forEach((sx, i) => {
      const eK = sp.earK || 1;
      if (sp.ears === 'round') meshes.push(icosphere(0, fur, seed * 79 + 40 + i).scale(.07 * S * eK, .035 * S * eK, .07 * S * eK).move(sx * hw * S * .62, hc[1] + hl * S * .1, hc[2] + hh * S * .78));
      if (sp.ears === 'pointed') meshes.push(cone(4, fur, seed * 79 + 40 + i, rand, .5).scale(.06 * S * eK, .03 * S * eK, .14 * S * eK).move(sx * hw * S * .5, hc[1] + hl * S * .05, hc[2] + hh * S * .55));
      if (sp.ears === 'long') {
        const b = [sx * hw * S * .35, hc[1] + .02 * S, hc[2] + hh * S * .7], tp = [b[0] + sx * .07 * S * eK, b[1] + .06 * S * eK, b[2] + .4 * S * eK];
        meshes.push(limb(b, tp, .045 * S * eK, .02 * S * eK, fur, seed * 79 + 40 + i, 5));
        const inner = limb([b[0], b[1] - .016 * S * eK, b[2] + .03 * S], [tp[0], tp[1] - .016 * S * eK, tp[2] - .03 * S * eK], .028 * S * eK, .01 * S * eK, mat.pink, seed * 79 + 42 + i, 4);
        inner.bias = S * .05; meshes.push(inner);
      }
      if (sp.ears === 'horns') meshes.push(limb([sx * hw * S * .45, hc[1], hc[2] + hh * S * .6], [sx * hw * S * (1 + .3 * (eK - 1)), hc[1] + .02 * S, hc[2] + hh * S * (.6 + 1.1 * eK)], .05 * S * eK, .006 * S, mat.horn, seed * 79 + 40 + i, 5));
    });
    // tail
    const tb = [0, bl * S * .48, zc + bh * S * .15], wag = Math.sin(t * (walk ? 8 : 4)) * .04 * S;
    if (sp.tail === 'stub') meshes.push(icosphere(0, fur, seed * 79 + 50).scale(.07 * S).move(tb[0] + wag * .3, tb[1], tb[2]));
    if (sp.tail === 'puff') meshes.push(icosphere(0, mat.white, seed * 79 + 50).scale(.085 * S).move(tb[0] + wag * .3, tb[1], tb[2]));
    if (sp.tail === 'bushy') {
      const tK = sp.tailK || 1;
      const tail = sp.tailUp // standing up behind the head, so it shows from the front too
        ? icosphere(1, fur, seed * 79 + 50).jitter(.06, rand).scale(.11 * S * tK, .12 * S * tK, .22 * S * tK).map(p => [p[0] + p[2] * .45, p[1], p[2]]).move(wag + .2 * S * tK, tb[1] + .02 * S, tb[2] + .22 * S * tK)
        : icosphere(1, fur, seed * 79 + 50).jitter(.06, rand).scale(.09 * S * tK, .25 * S * tK, .09 * S * tK).move(wag, tb[1] + .2 * S * tK, tb[2] + .05 * S * tK);
      tail.patch = { mat: light, dir: sp.tailUp ? [0, .25, 1] : [0, 1, 0], th: .6 }; meshes.push(tail);
    }
    if (sp.tail === 'long') {
      const mid = [wag, tb[1] + .28 * S, tb[2] - .12 * S], tip = [wag * 2, tb[1] + .5 * S, tb[2] + .02 * S];
      meshes.push(limb(tb, mid, .08 * S, .05 * S, fur, seed * 79 + 50), limb(mid, tip, .05 * S, .008 * S, fur, seed * 79 + 51));
    }
    // back plates
    if (sp.plates) for (let i = 0; i < 5; i++) {
      const y = (-.28 + i * .15) * bl * S, k = 1 - Math.abs(i - 1.5) / 4;
      const pl = cone(4, light, seed * 79 + 60 + i, rand, .45).scale(.06 * S * k, .025 * S, .15 * S * k).move(0, y, zc + bh * S * .42);
      pl.bias = S * .05; meshes.push(pl);
    }
    const obj = place(meshes, Object.assign({ rot: 0 }, o), bw * S * .6, { ordered: 'depth' });
    const r = o.rot || 0, C = Math.cos(r), Sn = Math.sin(r);
    const W = p => [obj.x + p[0] * C - p[1] * Sn, obj.y + p[0] * Sn + p[1] * C, obj.z + p[2]];
    const sr = sp.snout[1] * S;
    obj.face = { c: W(hc), r: hw * S, k: [hl / hw, 1, hh / hw], f: [Sn, -C, 0], u: [C, Sn, 0], style: sp.face, roar: o.roar || 0,
      eye: sp.eye, eyeK: sp.eyeK, mouthUp: sp.mouthUp, browColor: sp.browColor, expr: o.expression || 'happy', noMouth: !!sp.noMouth, noCheeks: !!sp.noMouth,
      // mouth line in 3D along the lower half of the snout: corners where the snout leaves the head, tip just behind the nose
      mouth: { L: W([-sr * .9, s0[1] - sr * .15, s0[2] - sr * .3]), tip: W([0, s1[1] + sr * .1, s1[2] - sr * .3]), R: W([sr * .9, s0[1] - sr * .15, s0[2] - sr * .3]), drop: sr * (.25 + 1.1 * (o.roar || 0)) } };
    return obj;
  };
  // small bird: egg body, head, beak, wings, fan tail, thin legs; hops and pecks
  // o.fly: in the air, wings open (o.flap = the phase of the wings, default by t), legs hanging down to hold something under it
  make.bird = function (o) {
    const S = o.size || 80, seed = o.seed || 1, t = o.t || 0, rand = rng(seed * 83), d = clampD(o.detail == null ? 1 : o.detail);
    const fur = o.mat || mat.birdBlue, hop = Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 1.3) > .3 ? .12 * S : 0), meshes = [];
    // o.big: big-head test — small body, huge head with a front face; beak, wings, fan tail and thin legs stay
    const big = o.big !== false;
    const B = big
      ? { zc: .3, body: [.17, .2, .17], hc: [-.06, .33], hr: [.3, .28, .28], peck: .05, beak: [.2, .6, .14], wing: [.05, .17, .11, .17], hipZ: .13, tail: [.14, .34, .3, .09] }
      : { zc: .42, body: [.22, .3, .23], hc: [-.22, .22], hr: [.15, .15, .14], peck: .12, beak: [.11, .27, .05], wing: [.05, .24, .13, .2], hipZ: .18, tail: [.24, .5, .14, .07] };
    const fly = !!o.fly, flap = Math.sin(o.flap == null ? t * 9 : o.flap);
    const zc = fly ? S * .5 : S * B.zc + hop, peck = fly ? 0 : Math.max(0, Math.sin(t * 1.3 + 2)) * .5;
    const body = icosphere(d, fur, seed * 83 + 1).jitter(.05, rand).scale(S * B.body[0], S * B.body[1], S * B.body[2]).move(0, 0, zc);
    body.patch = { mat: o.belly || mat.birdBelly, dir: [0, -.6, -.8], th: .35 };
    const hc = [0, S * B.hc[0], zc + S * B.hc[1] - peck * S * B.peck];
    const head = icosphere(d, fur, seed * 83 + 2).jitter(.04, rand).scale(S * B.hr[0], S * B.hr[1], S * B.hr[2]).move(hc[0], hc[1], hc[2]);
    if (big) head.patch = { mat: o.belly || mat.birdBelly, dir: [0, -.45, -.9], th: .55 };
    const beak = limb([0, hc[1] - S * B.beak[0], hc[2] - S * .03], [0, hc[1] - S * B.beak[1], hc[2] - S * .06 - peck * S * .05], S * B.beak[2], S * .005, mat.beak, seed * 83 + 3, 4);
    beak.bias = S * .1;
    meshes.push(body, head, beak);
    if (fly) [-1, 1].forEach((sx, i) => {
      // an open wing: two flat pieces from the shoulder, the outer one follows a little later
      const sh = [sx * S * .13, S * .05, zc + S * .05], a = .12 + flap * .5, L = S * .27, el = [sh[0] + sx * Math.cos(a) * L, sh[1] + S * .02, sh[2] + Math.sin(a) * L];
      const wing = (at, ang, rx, ry, k) => { const w = icosphere(1, fur, seed * 83 + k + i).scale(rx, ry, S * .05).move(rx * .8, 0, 0).rotY(ang); if (sx < 0) { w.v = w.v.map(q => [-q[0], q[1], q[2]]); w.f.forEach(f => { const x = f[1]; f[1] = f[2]; f[2] = x; }); } return w.move(at[0], at[1], at[2]); };
      // both wings grow from behind the body (at the same depth one of them was drawn over the chest)
      [wing(sh, a, S * .18, S * .13, 4), wing(el, a * .5 - .15 + flap * .15, S * .13, S * .09, 14)].forEach((w, j) => { w.bias = -S * (.3 + j * .02); meshes.push(w); });
      const hip = [sx * S * .09, 0, zc - S * .15], ft = [sx * S * .12, -S * .03, zc - S * .37];
      meshes.push(limb(hip, ft, S * .022, S * .018, mat.beak, seed * 83 + 6 + i, 4));
      [-1, 0, 1].forEach((k, j) => meshes.push(limb(ft, [ft[0] + k * S * .045, ft[1] - S * .06, ft[2] - S * .055], S * .017, S * .01, mat.beak, seed * 83 + 20 + i * 3 + j, 4)));
    });
    else [-1, 1].forEach((sx, i) => {
      const w = icosphere(0, fur, seed * 83 + 4 + i).scale(S * B.wing[0], S * B.wing[1], S * B.wing[2]).move(sx * S * B.wing[3], S * .04, zc + S * .03);
      w.bias = S * .02; meshes.push(w);
      const hip = [sx * S * .07, S * .02, zc - S * B.hipZ], ft = [sx * S * .07, -S * .02, Math.max(0, hop - S * .0) + S * .015];
      meshes.push(limb(hip, ft, S * .016, S * .012, mat.beak, seed * 83 + 6 + i, 4));
      meshes.push(limb(ft, [ft[0], ft[1] - S * .07, S * .008], S * .012, S * .006, mat.beak, seed * 83 + 8 + i, 4));
    });
    [-1, 0, 1].forEach((k, i) => meshes.push(limb([0, S * B.tail[0], zc + S * .02], [k * S * B.tail[3], S * B.tail[1], zc + S * B.tail[2]], S * .04, S * .012, fur, seed * 83 + 10 + i, 4)));
    if (o.pirate && o.pirate.hat) pirateHat(o.pirate.hat, o.pirate.hatMat || mat.dark, o.pirate.trim || mat.gold, { rx: S * B.hr[0], ry: S * B.hr[1], rz: S * B.hr[2], zc: hc[2], y: hc[1] }, seed).forEach(m => { m.bias = S * .3; meshes.push(m); });
    const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .2, { ordered: 'depth' });
    const r = o.rot || 0, C = Math.cos(r), Sn = Math.sin(r);
    obj.face = big
      ? { c: [obj.x + hc[0] * C - hc[1] * Sn, obj.y + hc[0] * Sn + hc[1] * C, obj.z + hc[2]], r: S * B.hr[0], k: [B.hr[1] / B.hr[0], 1, B.hr[2] / B.hr[0]], f: [Sn, -C, 0], u: [C, Sn, 0],
          style: 'buddy', eye: [.88, .42, .24], eyeK: 1.2, noMouth: true, noCheeks: true, browColor: o.browColor || '#0f2a52', expr: o.expression || 'happy', patch: o.pirate && o.pirate.patch,
          gaze: o.gaze, blink: o.blink, brows: o.brows } // the beak is the mouth
      : { c: [obj.x + hc[0] * C - hc[1] * Sn, obj.y + hc[0] * Sn + hc[1] * C, obj.z + hc[2]], r: S * .15, k: [1, 1, .93], f: [Sn, -C, 0], u: [C, Sn, 0], style: 'animal' };
    return obj;
  };
  // little alien: egg body, big head with one eye, antennae; floats
  make.alien = function (o) {
    const S = o.size || 120, seed = o.seed || 1, t = o.t || 0, rand = rng(seed * 89), d = clampD(o.detail == null ? 1 : o.detail);
    const g = o.mat || mat.alien, float = (Math.sin(t * 2.2) * .5 + .5) * .06 * S, meshes = [];
    const zc = S * .3 + float;
    const body = icosphere(d, g, seed * 89 + 1).jitter(.04, rand).scale(S * .2, S * .17, S * .24).move(0, 0, zc);
    body.patch = { mat: mat.alienBelly, dir: [0, -1, -.2], th: .7 };
    const hc = [0, 0, zc + S * .38], hr = S * .23;
    meshes.push(body, icosphere(d, g, seed * 89 + 2).jitter(.04, rand).scale(hr, hr * .92, hr * .95).move(hc[0], hc[1], hc[2]));
    [-1, 1].forEach((sx, i) => {
      const wig = Math.sin(t * 3 + i) * .03 * S, tip = [sx * S * .17 + wig, S * .02, hc[2] + S * .36];
      meshes.push(limb([sx * S * .08, 0, hc[2] + hr * .7], tip, S * .016, S * .01, g, seed * 89 + 3 + i, 4));
      const ball = icosphere(0, mat.gold, seed * 89 + 5 + i).scale(S * .04).move(tip[0], tip[1], tip[2]); ball.bias = S * .02; meshes.push(ball);
      const sh = [sx * S * .17, -S * .02, zc + S * .08], hand = [sx * S * .27, -S * .08, zc - S * .04 + Math.sin(t * 2.2 + i) * .02 * S];
      meshes.push(limb(sh, hand, S * .03, S * .022, g, seed * 89 + 7 + i, 5));
      if (o.pirate && o.pirate.peg === (sx < 0 ? 'L' : 'R')) { meshes.push(limb([sx * S * .08, 0, zc - S * .18], [sx * S * .09, -S * .02, 0], S * .026, S * .014, mat.wood, seed * 89 + 9 + i, 6)); return; }
      meshes.push(limb([sx * S * .08, 0, zc - S * .18], [sx * S * .09, -S * .02, float], S * .035, S * .03, g, seed * 89 + 9 + i, 5));
      meshes.push(icosphere(0, g, seed * 89 + 11 + i).scale(S * .045, S * .06, S * .025).move(sx * S * .09, -S * .04, float + S * .01));
    });
    if (o.pirate && o.pirate.hat) pirateHat(o.pirate.hat, o.pirate.hatMat || mat.dark, o.pirate.trim || mat.gold, { rx: hr, ry: hr * .92, rz: hr * .95, zc: hc[2], y: 0 }, seed).forEach(m => { m.bias = S * .3; meshes.push(m); });
    const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .18, { ordered: 'depth' });
    const r = o.rot || 0, C = Math.cos(r), Sn = Math.sin(r);
    obj.face = { c: [obj.x, obj.y, obj.z + hc[2]], r: hr, k: [.92, 1, .95], f: [Sn, -C, 0], u: [C, Sn, 0], style: 'cyclops', patch: o.pirate && o.pirate.patch, gaze: o.gaze, blink: o.blink, talk: o.talk, brows: o.brows, expr: o.expression };
    return obj;
  };

  // spider monster (twins game, portrait phones — approved 28.11.2026): the monster's colors (purple fur, green-yellow belly
  // and plates, horn fangs). A big front head with three yellow eyes and angry brows; the abdomen above and behind it, where
  // the thread is tied (it comes down head first). Eight legs bent up at the knee, wriggling (t). roar 0..1 spreads the fangs
  // and opens the mouth. obj.top = the point where the thread is tied (for the game's line).
  make.spider = function (o) {
    const S = o.size || 100, seed = o.seed || 1, t = o.t || 0, rand = rng(seed * 97), d = clampD(o.detail == null ? 1 : o.detail);
    const fur = mat.monster, light = mat.monsterBelly, roar = o.roar || 0, meshes = [], sway = Math.sin(t * 1.6) * .02 * S;
    const hr = S * .25, hc = [sway * .5, 0, S * .34];
    const head = icosphere(d, fur, seed * 97 + 1).jitter(.05, rand).scale(hr * 1.06, hr * .95, hr).move(hc[0], hc[1], hc[2]);
    head.patch = { mat: light, dir: [0, -.25, -1], th: .74 };
    const ac = [sway, S * .2, S * .7], ar = S * .28;
    const abd = icosphere(d, fur, seed * 97 + 2).jitter(.06, rand).scale(ar, ar * .95, ar * 1.08).move(ac[0], ac[1], ac[2]);
    abd.patch = { mat: light, dir: [0, -1, .1], th: .9 };
    meshes.push(abd, limb([hc[0], hc[1] + hr * .3, hc[2] + hr * .4], [ac[0], ac[1] - ar * .3, ac[2] - ar * .4], hr * .4, ar * .35, fur, seed * 97 + 3), head);
    // back plates along the top of the abdomen (the monster's signature)
    for (let i = 0; i < 4; i++) {
      const a = -.5 + i * .42, k = 1 - Math.abs(i - 1.5) / 4;
      const pl = cone(4, light, seed * 97 + 10 + i, rand, .45).scale(.05 * S * k, .022 * S, .12 * S * k).move(ac[0], ac[1] + Math.sin(a) * ar * .9, ac[2] + Math.cos(a) * ar * 1.02);
      pl.bias = S * .05; meshes.push(pl);
    }
    // legs: hip on the head's side, knee up and out, foot down and out; each pair wriggles a little out of step
    [-1, 1].forEach(sx => {
      for (let i = 0; i < 4; i++) {
        const w1 = Math.sin(t * 7 + i * 1.3 + (sx > 0 ? 1.7 : 0)) * .03 * S, w2 = Math.cos(t * 6 + i * 1.1 + (sx > 0 ? .6 : 0)) * .035 * S;
        // fanned out so all four show from the front: the first pair high, the last low
        const fi = [.85, .35, -.1, -.55][i], hip = [hc[0] + sx * hr * .8, hc[1] + (-.06 + i * .06) * S, hc[2] + (.06 - i * .04) * S];
        const knee = [hip[0] + sx * Math.cos(fi) * .28 * S, hip[1] + (i - 1.5) * .07 * S, hip[2] + Math.sin(fi) * .28 * S + .07 * S + w1 + roar * .05 * S];
        const foot = [knee[0] + sx * (.13 + i * .015) * S, knee[1] + (i - 1.5) * .05 * S, knee[2] - (.3 - i * .03) * S + w2];
        [limb(hip, knee, .042 * S, .034 * S, fur, seed * 97 + 20 + i * 2 + (sx > 0 ? 9 : 0), 5),
          limb(knee, foot, .032 * S, .01 * S, fur, seed * 97 + 21 + i * 2 + (sx > 0 ? 9 : 0), 5),
          icosphere(0, fur, seed * 97 + 40 + i + (sx > 0 ? 9 : 0)).scale(.046 * S).move(knee[0], knee[1], knee[2])]
          .forEach((m, j) => { m.group = 'leg' + sx + i; m.order = j; meshes.push(m); });
      }
    });
    // fangs below the face
    [-1, 1].forEach((sx, i) => {
      const f = limb([hc[0] + sx * .07 * S, hc[1] - hr * .78, hc[2] - .1 * S], [hc[0] + sx * (.05 + roar * .06) * S, hc[1] - hr * .95, hc[2] - .27 * S], .038 * S, .006 * S, mat.horn, seed * 97 + 60 + i, 5);
      f.bias = S * .08; meshes.push(f);
    });
    const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .3, { ordered: 'depth' });
    const r = o.rot || 0, C = Math.cos(r), Sn = Math.sin(r), W = p => [obj.x + p[0] * C - p[1] * Sn, obj.y + p[0] * Sn + p[1] * C, obj.z + p[2]];
    obj.top = W([ac[0], ac[1], ac[2] + ar * 1.08]);
    obj.face = { c: W(hc), r: hr * 1.06, k: [.95 / 1.06, 1, 1 / 1.06], f: [Sn, -C, 0], u: [C, Sn, 0], style: 'spider', roar,
      gaze: o.gaze, blink: o.blink, brows: o.brows };
    return obj;
  };
  Object.assign(make, {
    // glowing toadstools (the spider world — approved 28.11.2026): two or three pale stalks with round orange caps
    toadstool(o) {
      const S = o.size || 50, seed = o.seed || 1, rand = rng(seed * 101), cap = o.mat || mat.glowcap || mat.mushroom, meshes = [];
      const n = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < n; i++) {
        const k = i ? .5 + rand() * .3 : 1, x = i ? (rand() < .5 ? -1 : 1) * S * (.25 + rand() * .15) : 0, y = i ? (rand() - .3) * S * .25 : 0, h = S * .55 * k;
        meshes.push(limb([x, y, 0], [x, y, h], S * .07 * k, S * .055 * k, mat.white, seed * 101 + i * 3, 5));
        meshes.push(icosphere(0, cap, seed * 101 + i * 3 + 1).jitter(.08, rand).floor(-.15).scale(S * .24 * k, S * .24 * k, S * .17 * k).move(x, y, h - S * .02 * k));
      }
      return place(meshes, Object.assign({ rot: rand() * 6.28 }, o), S * .3, { ordered: 'depth' });
    },
  });

  // ---------- characters ----------
  // a pose = joint angles (radians). leg/arm: swing forward; knee/elbow: bend forward; elbowSide: forearm turns further up/in (for raised arms);
  // side: raise outward (π ≈ straight up); bob: body lift (× height)
  const poses = {
    stand: t => ({ bob: .004 * Math.sin(t * 2.2), armL: .05, armR: .05, elbowL: .25, elbowR: .25 }),
    walk: t => {
      const p = t * Math.PI * 2 * 1.5, s = Math.sin(p), c = Math.cos(p);
      return { legL: .5 * s, legR: -.5 * s, kneeL: .65 * Math.max(0, c), kneeR: .65 * Math.max(0, -c),
        armL: -.5 * s, armR: .5 * s, elbowL: .45, elbowR: .45, bob: .014 * Math.abs(Math.sin(p * 2)) };
    },
    jump: t => {
      const p = (t % 1), up = Math.max(0, Math.sin(p * Math.PI * 2)), crouch = Math.max(0, -Math.sin(p * Math.PI * 2));
      return { bob: .2 * up, kneeL: .25 + .9 * crouch + .3 * up, kneeR: .25 + .9 * crouch + .3 * up, legL: .2 * up + .4 * crouch, legR: .1 * up + .4 * crouch,
        sideL: 2.5 * up + .3, sideR: 2.5 * up + .3, armL: .2, armR: .2, elbowL: .2 * (1 - up), elbowR: .2 * (1 - up), elbowSideL: .25 * up, elbowSideR: .25 * up };
    },
    cheer: t => {
      const w = Math.sin(t * 9);
      return { sideL: 2.55 + .15 * w, sideR: 2.55 - .15 * w, armL: .15, armR: .15, elbowL: .05, elbowR: .05, elbowSideL: .3, elbowSideR: .3, bob: .03 * Math.abs(Math.sin(t * 4.5)) };
    },
    scared: t => {
      const tr = Math.sin(t * 45) * .015;
      return { armL: 1.25, armR: 1.25, sideL: .55 + tr, sideR: .55 - tr, elbowL: 1.9, elbowR: 1.9, kneeL: .35, kneeR: .35, legL: .18, legR: .18, bob: -.02 };
    },
    // a hand scratches the head (confused)
    think: t => ({ sideR: 2.0, armR: .35, elbowR: .25, elbowSideR: 1.15 + .16 * Math.sin(t * 11), armL: .05, sideL: .25, elbowL: .25, bob: .004 * Math.sin(t * 2.2) }),
    // the right arm points a flashlight: o.aim = the angle on the screen (0 → right, π/2 → up)
    aim: (t, o) => ({ sideR: (o && o.aim != null ? o.aim : .6) + Math.PI / 2 - .35, armR: .12, elbowR: .12, armL: .3, sideL: .45, elbowL: 1.25, bob: .004 * Math.sin(t * 2.2) }),
    // the right hand holds something up beside the head (a number card); the elbow bends toward the head
    hold: t => ({ sideR: 2.2, armR: .15, elbowR: .2, elbowSideR: .55, armL: .05, sideL: .3, elbowL: .25, bob: .006 * Math.sin(t * 2.2) }),
    holdBoth: t => ({ sideR: 2.2, armR: .15, elbowR: .2, elbowSideR: .55, sideL: 2.2, armL: .15, elbowL: .2, elbowSideL: .55, bob: .006 * Math.sin(t * 2.2) }),
    // sliding down a chute: sitting, the legs raised forward and a little apart, the arms out for balance (legSide: legs outward)
    slide: t => {
      const w = Math.sin(t * 7) * .05;
      return { legL: 2.15 + w, legR: 2.15 - w, kneeL: .2, kneeR: .2, legSideL: .4, legSideR: .4, hipF: .24, legLen: 1.35, sideL: 1.25 + w, sideR: 1.25 - w, armL: .35, armR: .35,
        elbowL: .5, elbowR: .5, bob: -.13 };
    },
    wave: t => ({ sideR: 2.1, armR: .2, elbowR: .1, elbowSideR: .75 + .4 * Math.sin(t * 8), armL: .05, elbowL: .25, bob: .004 * Math.sin(t * 2.2) }),
    // ---- the penalty test (8.12.2026 — new, waiting for approval) ----
    // running: a walk with longer strides, faster, the arms swing high
    run: t => {
      const p = t * Math.PI * 2 * 2.4, s = Math.sin(p), c = Math.cos(p);
      return { legL: .85 * s, legR: -.85 * s, kneeL: 1.05 * Math.max(0, c), kneeR: 1.05 * Math.max(0, -c),
        armL: -.85 * s, armR: .85 * s, elbowL: .9, elbowR: .9, bob: .03 * Math.abs(Math.sin(p)) };
    },
    // a kick with the right foot, t from 0: wind up (the leg back, the knee bent) → strike (the leg swings far forward) → follow through.
    // The contact is at t ≈ .3 s (LP.KICK_AT)
    kick: t => {
      const e = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), sm = q => q * q * (3 - 2 * q);
      const back = sm(e(0, .2)), hit = sm(e(.2, .34)), rest = sm(e(.6, .9));
      const legR = (-.95 * back + 2.45 * hit) * (1 - rest), kneeR = (1.45 * back - 1.35 * hit) * (1 - rest);
      const lean = back - hit * .4;
      return { legR, kneeR: Math.max(0, kneeR), legL: .12 * hit, kneeL: .25 + .2 * back, legSideR: .1,
        sideL: .55 + 1.0 * hit * (1 - rest), armL: .7 * hit * (1 - rest), elbowL: .4, sideR: .35 + .4 * back, armR: -.6 * hit * (1 - rest) - .2 * back, elbowR: .5,
        bob: -.02 * lean + .01 * hit };
    },
    // the same kick with the left foot (the body mirrored: every L joint takes the R value and back)
    kickL: (t, o) => { const k = poses.kick(t, o), m = {}; Object.keys(k).forEach(n => { m[/L$/.test(n) ? n.slice(0, -1) + 'R' : /R$/.test(n) ? n.slice(0, -1) + 'L' : n] = k[n]; }); return m; },
    // a goalkeeper waiting: knees bent, feet apart, the arms out and forward, a small bounce
    ready: t => {
      const b = Math.abs(Math.sin(t * 5.5));
      return { legL: .3, legR: .3, kneeL: .62, kneeR: .62, legSideL: .32, legSideR: .32, armL: .75, armR: .75, sideL: .95, sideR: .95,
        elbowL: .55, elbowR: .55, elbowSideL: .2, elbowSideR: .2, bob: -.05 + .012 * b };
    },
    // diving (the game turns the whole body on its side): the arms stretched over the head, the legs straight behind
    dive: t => ({ sideL: 2.95, sideR: 2.95, armL: .05, armR: .05, elbowL: 0, elbowR: 0, legL: -.15, legR: .2, kneeL: .35, kneeR: .15,
      legSideL: .12, legSideR: .2, bob: .01 * Math.sin(t * 9) }),
  };
  const poseExpression = { run: 'happy', kick: 'happy', kickL: 'happy', ready: 'happy', dive: 'surprised', slide: 'joy', stand: 'happy', walk: 'happy', jump: 'joy', cheer: 'joy', scared: 'scared', wave: 'happy', think: 'puzzled' };

  // direction of a limb: down, swung forward by `fwd`, raised outward by `side` (sign = which side)
  function limbEnd(j, fwd, side, sign, L) {
    const vy = -Math.sin(fwd), vz = -Math.cos(fwd);
    return [j[0] + sign * (-vz) * Math.sin(side) * L, j[1] + vy * L, j[2] + vz * Math.cos(side) * L];
  }

  make.kid = function (o) {
    const H = o.size || 200, seed = o.seed || 1, d = clampD(o.detail == null ? 1 : o.detail);
    const P = Object.assign({ legL: 0, legR: 0, kneeL: 0, kneeR: 0, armL: 0, armR: 0, elbowL: .2, elbowR: .2, sideL: .12, sideR: .12, bob: 0 },
      (poses[o.pose || 'stand'] || poses.stand)(o.t || 0));
    // outfit options (test): o.robe = material (long robe, sleeves too), o.hat = 'wizard', o.beard = material, o.staff = true
    const robe = o.robe, skin = o.skin || mat.skin, shirt = robe || o.shirt || mat.shirt, pants = o.pants || mat.pants, hair = o.hair || mat.hair;
    const meshes = [], hipZ = .44 * H + P.bob * H;
    const chain = (g, parts) => parts.forEach((m, i) => { m.group = g; m.order = i; meshes.push(m); });
    const ball = (p, r, m, sd) => icosphere(0, m, sd).scale(r).move(p[0], p[1], p[2]); // joint cover
    // legs + shoes: upper, lower, shoe, then knee and hip covers on top
    [[-1, 'L'], [1, 'R']].forEach(([s, k]) => {
      const hip = [s * .065 * H, 0, hipZ];
      const knee = limbEnd(hip, P['leg' + k], .04, s, .2 * H);
      const ankle = limbEnd(knee, P['leg' + k] - P['knee' + k], .04, s, .2 * H);
      const shoe = icosphere(0, mat.shoe, seed * 31 + 4 + s).scale(.05 * H, .08 * H, .036 * H);
      shoe.move(ankle[0], ankle[1] - .028 * H, ankle[2] - .006 * H);
      if (robe) { meshes.push(shoe); return; } // under a robe only the shoes show
      chain('leg' + k, [limb(hip, knee, .05 * H, .042 * H, pants, seed * 31 + s), limb(knee, ankle, .042 * H, .034 * H, pants, seed * 31 + 2 + s), shoe,
        ball(knee, .045 * H, pants, seed * 31 + 90 + s), ball(hip, .056 * H, pants, seed * 31 + 92 + s)]);
    });
    // body: hips (pants) + shirt + neck — or one long robe from the ground to the shoulders
    if (robe) {
      const rb = cylinder(8, .52, robe, seed * 31 + 7).scale(.2 * H, .16 * H, hipZ + .3 * H - .03 * H).move(0, 0, .03 * H);
      rb.center = [0, 0, hipZ * .9]; meshes.push(rb);
    } else {
      meshes.push(cylinder(6, 1, pants, seed * 31 + 7).scale(.1 * H, .07 * H, .1 * H).move(0, 0, hipZ - .04 * H));
      meshes.push(cylinder(6, .88, shirt, seed * 31 + 8).scale(.112 * H, .075 * H, .27 * H).move(0, 0, hipZ + .04 * H));
    }
    meshes.push(limb([0, 0, hipZ + .29 * H], [0, 0, hipZ + .37 * H], .034 * H, .03 * H, skin, seed * 31 + 9));
    // arms: sleeve + forearm + hand
    [[-1, 'L'], [1, 'R']].forEach(([s, k]) => {
      const sh = [s * .125 * H, 0, hipZ + .28 * H];
      const el = limbEnd(sh, P['arm' + k], P['side' + k], s, .15 * H);
      // elbow bends forward (elbow) and/or toward the head (elbowSide) — a raised arm bends up/in, never back
      const wr = limbEnd(el, P['arm' + k] + P['elbow' + k], P['side' + k] + (P['elbowSide' + k] || 0), s, .14 * H);
      const hand = icosphere(0, skin, seed * 31 + 14 + s).scale(.036 * H);
      const hd = norm(sub(wr, el)); hand.move(wr[0] + hd[0] * .02 * H, wr[1] + hd[1] * .02 * H, wr[2] + hd[2] * .02 * H);
      // sleeve, forearm, elbow and shoulder covers; then a held object (in front of the elbow, since the elbow folds
      // forward); the hand last, so it grips the object
      const parts = [limb(sh, el, .04 * H, .033 * H, shirt, seed * 31 + 10 + s), limb(el, wr, .029 * H, .025 * H, skin, seed * 31 + 12 + s),
        ball(el, .036 * H, shirt, seed * 31 + 94 + s), ball(sh, .05 * H, shirt, seed * 31 + 96 + s)];
      if (o.staff && k === 'R') { // staff held in the right hand, gem on top; the hand is drawn over it
        const top = [wr[0], wr[1] - .03 * H, Math.max(wr[2] + .45 * H, .95 * H)];
        parts.push(limb([wr[0], wr[1] - .03 * H, 0], top, .02 * H, .016 * H, mat.wood, seed * 31 + 98, 5));
        parts.push(icosphere(0, mat.gemBlue, seed * 31 + 99).scale(.045 * H, .045 * H, .06 * H).move(top[0], top[1], top[2] + .04 * H));
      }
      parts.push(hand);
      chain('arm' + k, parts);
    });
    // head + hair cap (cut higher at the front so the face stays clear)
    const hz = hipZ + .5 * H, hr = .145 * H;
    const head = icosphere(d, skin, seed * 31 + 16).scale(hr, hr * .93, hr * 1.02).move(0, 0, hz);
    const hairM = icosphere(d, hair, seed * 31 + 17).jitter(.05, rng(seed * 31 + 18));
    const cut = new Set(); // vertices pushed up to the hairline; faces made only of them (the underside) are dropped
    hairM.v = hairM.v.map((p, i) => { const z0 = -.28 - .5 * p[1]; if (p[2] < z0) { cut.add(i); return [p[0], p[1], z0]; } return p; });
    hairM.f = hairM.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
    hairM.center = [0, 0, 0];
    hairM.scale(hr * 1.06, hr * 1.02, hr * 1.05).move(0, hr * .05, hz + hr * .03);
    hairM.bias = hr * .7; // drawn after the head, but hands in front of the face still win
    meshes.push(head, hairM);
    if (o.hat === 'wizard') { // tall pointed hat that bends back, on a wide brim
      const hb = hz + hr * .5;
      const brim = cylinder(10, .95, robe || mat.shirt, seed * 31 + 20).scale(.25 * H, .23 * H, .025 * H).move(0, hr * .05, hb);
      const cone0 = cone(7, robe || mat.shirt, seed * 31 + 21, rng(seed * 31 + 22), .55);
      const hat = cone0.scale(.16 * H, .15 * H, .42 * H).map(p => [p[0], p[1] + Math.pow(p[2] / (.42 * H), 2) * .12 * H, p[2]]).move(0, hr * .05, hb);
      brim.bias = hr * 1.2; hat.bias = hr * 1.3;
      meshes.push(brim, hat);
    }
    if (o.beard) { // pointed beard under the chin (it hides the mouth)
      const bd = limb([0, -hr * .55, hz - hr * .3], [0, -hr * .78, hz - hr * 1.6], .1 * H, .008 * H, o.beard, seed * 31 + 23, 6);
      bd.bias = hr * .9; meshes.push(bd);
    }
    const obj = place(meshes, Object.assign({ rot: 0 }, o), .14 * H, { ordered: 'depth' });
    if (o.staff) obj.front = { group: 'armR', ref: head, margin: hr * .4 };
    const r = o.rot || 0;
    obj.face = { c: [obj.x, obj.y, obj.z + hz], r: hr, browColor: '#3a271b', f: [Math.sin(r), -Math.cos(r), 0], u: [Math.cos(r), Math.sin(r), 0],
      expr: o.expression || poseExpression[o.pose || 'stand'] || 'happy', noMouth: !!o.beard };
    return obj;
  };

  // a fedora: a wide brim (dips at the front), a band, a crown with a crease. k = width scale (1 = the detective's head), hb = the brim's height
  function fedora(H, k, ry, hb, felt, band, sd) {
    const dip = p => [p[0], p[1], p[2] + Math.pow(Math.abs(p[0]) / (.46 * H * k), 2) * .02 * H + p[1] * .2];
    const crown = drum(9, [[.262 * H * k, 0], [.25 * H * k, .13 * H], [.18 * H * k, .2 * H]], felt, sd + 2, rng(sd + 3), null, null, { ry: .95, jr: .03 });
    crown.v = crown.v.map(p => (p[2] > .15 * H ? [p[0], p[1], p[2] - Math.max(0, .06 * H - Math.abs(p[0]) * .5 / k)] : p));
    return [cylinder(12, .97, felt, sd).scale(.5 * H * k, .46 * H * k, .05 * H).map(dip).move(0, ry * .04, hb),
      noCaps(drum(9, [[.275 * H * k, 0], [.265 * H * k, .09 * H]], band, sd + 1, rng(sd), null, null, { ry: .92, clean: true })).move(0, ry * .08, hb + .02 * H),
      crown.move(0, ry * .08, hb + .1 * H)];
  }

  // hats for the head-body character, mat = the hat's material. kind: cap | party | crown;
  // shop items from the games' characters (14.12.2026): fedora (the detective's), wizard (the wizard's), animal ears bear | fox | rabbit
  function hatMeshes(hat, H, rx, ry, rz, zc, seed) {
    const m = hat.mat || mat.shirt, sd = seed * 37 + 120, rand = rng(sd), top = zc + rz;
    const ball = (x, y, z, r, mm, k) => icosphere(0, mm, sd + k).scale(r * H).move(x, y, z);
    if (HATS[hat.kind]) return HATS[hat.kind](m, H, rx, ry, rz, zc, sd);
    if (hat.kind === 'fedora') return fedora(H, rx / (.335 * H), ry, zc + rz * .62, m, mat.felt, sd);
    if (hat.kind === 'wizard') { // a tall pointed hat that bends back, on a wide brim (as the wizard's)
      const hb = zc + rz * .74;
      return [cylinder(10, .95, m, sd).scale(.46 * H, .42 * H, .035 * H).move(0, ry * .05, hb),
        cone(7, m, sd + 1, rand, .55).scale(.27 * H, .25 * H, .62 * H).map(p => [p[0], p[1] + Math.pow(p[2] / (.62 * H), 2) * .2 * H, p[2]]).move(0, ry * .05, hb)];
    }
    if (hat.kind === 'bear' || hat.kind === 'fox' || hat.kind === 'rabbit') { // ears on the head, as the animals' (make.critter)
      const out = [];
      [-1, 1].forEach((sx, i) => {
        if (hat.kind === 'bear') {
          out.push(icosphere(1, m, sd + i).scale(.15 * H, .08 * H, .15 * H).move(sx * rx * .7, ry * .1, zc + rz * .88));
          out.push(icosphere(0, mat.pink, sd + 4 + i).scale(.08 * H, .03 * H, .08 * H).move(sx * rx * .7, ry * .1 - .07 * H, zc + rz * .88));
        } else if (hat.kind === 'fox') {
          out.push(cone(4, m, sd + i, rand, .5).scale(.1 * H, .05 * H, .22 * H).map(p => [p[0] + sx * p[2] * .3, p[1], p[2]]).move(sx * rx * .55, ry * .05, zc + rz * .7));
        } else {
          const b = [sx * rx * .32, ry * .05, zc + rz * .85], tp = [b[0] + sx * .08 * H, b[1] + .05 * H, b[2] + .42 * H];
          out.push(limb(b, tp, .065 * H, .03 * H, m, sd + i, 5));
          const inner = limb([b[0], b[1] - .03 * H, b[2] + .04 * H], [tp[0], tp[1] - .03 * H, tp[2] - .04 * H], .038 * H, .014 * H, mat.pink, sd + 4 + i, 4);
          inner.bias = H * .05; out.push(inner);
        }
      });
      return out;
    }
    if (hat.kind === 'cap') {
      const dome = icosphere(1, m, sd), cut = new Set();
      dome.v = dome.v.map((p, i) => { const z0 = .5 - .16 * p[1]; if (p[2] < z0) { cut.add(i); return [p[0], p[1], z0]; } return p; });
      dome.f = dome.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
      dome.center = [0, 0, 0];
      dome.scale(rx * 1.16, ry * 1.17, rz * 1.12).move(0, ry * .03, zc);
      const visor = icosphere(0, m, sd + 1).scale(rx * .72, ry * .55, .03 * H).map(p => [p[0], p[1] - ry * .95, p[2] + zc + rz * .72 + p[1] * .12]);
      return [dome, visor, ball(0, ry * .03, zc + rz * 1.13, .04, m, 2)];
    }
    if (hat.kind === 'party') {
      const c = cone(7, m, sd, rand, .55).scale(rx * .62, ry * .62, .46 * H).move(0, 0, top - .07 * H);
      return [c, ball(0, 0, top + .4 * H, .075, mat.white, 3)];
    }
    // crown
    const n = 6, R = rx * .66, band = cylinder(n * 2, 1.06, m, sd, m).scale(R, R * .95, .13 * H).move(0, 0, top - .08 * H), out = [band];
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * R, y = Math.sin(a) * R * .95;
      out.push(limb([x * .95, y * .95, top + .02 * H], [x * 1.12, y * 1.12, top + .17 * H], .075 * H, .012 * H, m, sd + 10 + i, 4));
    }
    return out;
  }

  // pirate hats (the pirates game, 4.12.2026). head = { rx, ry, rz, zc, y } (the head's ellipsoid; the face looks to -y)
  //   'tricorn' — a three-cornered cocked hat: an up-turned brim with one corner to the front, a trim along its top, a crown
  //   'bandana' — a cloth cap over the head, low at the back, a knot and two tails
  function pirateHat(kind, m, trim, head, seed) {
    const { rx, ry, rz, zc } = head, y0 = head.y || 0, sd = seed * 53 + 300;
    if (kind === 'bandana') {
      const dome = icosphere(1, m, sd), cut = new Set();
      dome.v = dome.v.map((p, i) => { const z0 = .36 - .34 * p[1]; if (p[2] < z0) { cut.add(i); return [p[0], p[1], z0]; } return p; });
      dome.f = dome.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
      dome.center = [0, 0, 0]; dome.scale(rx * 1.07, ry * 1.08, rz * 1.06).move(0, y0 + ry * .02, zc);
      const kz = zc + rz * .2, ky = y0 + ry * 1.02, knot = icosphere(0, m, sd + 1).scale(rx * .17).move(0, ky, kz);
      const tails = [-1, 1].map((sx, i) => limb([0, ky, kz], [sx * rx * .42, ky + ry * .15, kz - rz * .5], rx * .12, rx * .05, m, sd + 2 + i, 4));
      dome.overFace = true; // only the cap goes over the face layer: the knot and tails stay behind the head
      return [dome, knot].concat(tails);
    }
    const z0 = zc + rz * .5, h = rz * .36, mesh = new Mesh(trim, sd);
    const rg = (f, z) => { const ids = [], ang = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2, r = (i % 2 ? 1 : 1.5) * f;
      ids.push(mesh.add([Math.cos(a) * r * rx, y0 + Math.sin(a) * r * ry, z])); ang.push(a); } return { ids, ang }; };
    const A = rg(.92, z0), B = rg(1.04, z0 + h * .72), C = rg(1.1, z0 + h);
    stitch(mesh, A, B); stitch(mesh, B, C);
    const top = mesh.add([0, y0, z0 + h]); for (let i = 0; i < 6; i++) mesh.tri(top, C.ids[i], C.ids[(i + 1) % 6], m);
    fan(mesh, mesh.add([0, y0, z0]), A, m);
    mesh.bands = [{ z: z0 + h * .7, mat: m }]; // the brim in the hat's colour, its top edge the trim
    mesh.center = [0, y0, z0 + h * .5];
    const crown = icosphere(1, m, sd + 5).floor(0).scale(rx * .72, ry * .72, rz * .5).move(0, y0 + ry * .05, z0 + h * .3);
    return [mesh, crown].map(m => { m.overFace = true; return m; }); // over the face layer: the patch's strap goes under the hat
  }

  // ---------- boats (the pirates game, 4.12.2026): they sail toward the camera, the bow at -y ----------
  // Meshes marked .front (the dinghy's bow tube) are in front of the pirate who stands inside: draw them as a layer over him.
  // o.size = the length. Colors are the game's (random each boat): o.hull, o.dark (below the stripe), o.trim, o.deck,
  // o.sail, o.tube. o.t = time (the oars row, the sails breathe). obj.deck = where the pirate stands (on the bow),
  // obj.flag = the top of the flag pole (the game hangs the exercise's flag there)
  function hullMesh(L, w, h, m, deck, bands, seed) {
    const mesh = drum(8, [[w * .3, 0], [w * .45, h * .45], [w * .48, h * .58], [w * .5, h]], m, seed, rng(seed), deck, m, { ry: L / w, clean: true, offAll: 0 });
    mesh.map(p => { const k = p[1] < 0 ? -p[1] / (L / 2) : 0, ks = p[1] > 0 ? p[1] / (L / 2) : 0;
      return [p[0] * (1 - .72 * k * k) * (1 - .12 * ks), p[1] > 0 ? Math.min(p[1], L * .44) : p[1], p[2] + (p[2] > h * .9 ? h * (.45 * k * k + .2 * ks * ks) : 0)]; });
    mesh.bands = bands; mesh.center = [0, 0, h * .3];
    return mesh;
  }
  function sailMesh(wd, ht, bulge, m, seed) { // a square sail bellied toward the camera (the wind blows from behind)
    return box(wd, wd * .02, ht, m, seed, 0).map(p => [p[0], p[1] - bulge * (1 - Math.pow(2 * p[0] / wd, 2)) * (.6 + .4 * Math.sin(Math.PI * p[2] / ht)), p[2]]);
  }
  Object.assign(make, {
    // a galleon: a dark hull with a stripe, a stern castle, two masts with square sails, a bowsprit
    ship(o) {
      const S = o.size || 200, seed = o.seed || 1, t = o.t || 0, L = S, w = S * .4, h = S * .2, sd = seed * 61, meshes = [];
      const hm = o.hull || mat.wood, sail = o.sail || mat.white, br = 1 + Math.sin(t * 1.6) * .08;
      meshes.push(hullMesh(L, w, h, hm, o.deck || mat.woodEnd, [{ z: h * .4, mat: o.dark || mat.woodInner }, { z: h * .62, mat: o.trim || mat.gold }], sd));
      const cas = box(w * .8, L * .2, h * .5, hm, sd + 1, .05).move(0, L * .32, h * 1.05); cas.bias = -S * .05; meshes.push(cas);
      meshes.push(box(w * .86, L * .23, h * .08, o.trim || mat.gold, sd + 2, 0).move(0, L * .32, h * 1.55));
      [[L * .12, S * .95, w * 1.2, .26, .62, .9], [-L * .16, S * .74, w * 1.0, .22, .5, .7]].forEach(([y, mh, sw, z0, z1, z2], i) => {
        const mast = limb([0, y, h * .8], [0, y, h + mh], S * .022, S * .014, mat.wood, sd + 10 + i, 5); meshes.push(mast);
        const s1 = sailMesh(sw, (z1 - z0) * S, S * .07 * br, sail, sd + 12 + i).move(0, y - S * .03, h + z0 * S);
        const s2 = sailMesh(sw * .72, (z2 - z1 - .04) * S, S * .05 * br, sail, sd + 14 + i).move(0, y - S * .03, h + (z1 + .04) * S);
        [s1, s2].forEach(m => { m.bias = S * .02; meshes.push(m); });
        [z1, z2].forEach((z, j) => meshes.push(limb([-sw * (j ? .4 : .55), y - S * .025, h + z * S], [sw * (j ? .4 : .55), y - S * .025, h + z * S], S * .012, S * .012, mat.wood, sd + 16 + i * 2 + j, 4)));
      });
      meshes.push(limb([0, -L * .42, h * 1.3], [0, -L * .66, h * 2.1], S * .018, S * .01, mat.wood, sd + 20, 4));
      const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .4, { ordered: 'depth' });
      obj.deck = [obj.x, obj.y - L * .32, obj.z + h * 1.2]; obj.flag = [obj.x, obj.y + L * .12, obj.z + h + S * .95];
      return obj;
    },
    // a rowboat: a wooden hull with a stripe, two seats, oars that row (t), a flag pole at the stern
    rowboat(o) {
      const S = o.size || 200, seed = o.seed || 1, t = o.t || 0, L = S, w = S * .46, h = S * .17, sd = seed * 67, meshes = [];
      const hm = o.hull || mat.wood;
      meshes.push(hullMesh(L, w, h, hm, o.deck || mat.woodInner, [{ z: h * .4, mat: o.dark || mat.woodInner }, { z: h * .62, mat: o.trim || mat.white }], sd));
      [-.08, .18].forEach((y, i) => meshes.push(box(w * .8, L * .07, h * .1, mat.woodEnd, sd + 2 + i, 0).move(0, y * L, h * .85)));
      const sw = Math.sin(t * 3.2);
      [-1, 1].forEach((sx, i) => {
        const lock = [sx * w * .47, L * .04, h * 1.02], end = [sx * w * 1.35, L * (.04 + .3 * sw), -h * .1 + h * .5 * Math.max(0, Math.cos(t * 3.2))];
        meshes.push(limb(lock, end, S * .014, S * .012, mat.woodEnd, sd + 6 + i, 4));
        const d = sub(end, lock), blade = box(S * .1, S * .05, S * .012, mat.woodEnd, sd + 8 + i, 0).move(end[0] + d[0] * .05, end[1] + d[1] * .05, end[2] - S * .006);
        meshes.push(blade);
      });
      meshes.push(limb([0, L * .34, h * .8], [0, L * .34, h + S * .78], S * .016, S * .011, mat.wood, sd + 12, 5));
      const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .35, { ordered: 'depth' });
      obj.deck = [obj.x, obj.y - L * .26, obj.z + h * 1.05]; obj.flag = [obj.x, obj.y + L * .34, obj.z + h + S * .78];
      return obj;
    },
    // a rubber dinghy: a fat tube all round (pointed at the bow), a dark floor, an outboard motor, a flag pole by it
    dinghy(o) {
      const S = o.size || 200, seed = o.seed || 1, t = o.t || 0, L = S, w = S * .52, r = S * .085, sd = seed * 71, meshes = [];
      const tm = o.tube || mat.coral, N = 14, pts = [];
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), y = sn * (L / 2 - r);
        const k = y < 0 ? -y / (L / 2) : 0; pts.push([Math.sign(c) * Math.pow(Math.abs(c), .75) * (w / 2 - r) * (1 - .45 * k * k), Math.max(-L / 2 + r, Math.min(L * .42, y)), r * (1 + .35 * k * k)]); }
      const floor = drum(8, [[w * .42, 0], [w * .42, r * .5]], o.dark || mat.dark, sd, rng(sd), o.dark || mat.dark, null, { ry: (L * .86) / w, clean: true }); floor.bias = -S; meshes.push(floor);
      for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N];
        const seg = limb(a, b, r, r, tm, sd + 2 + i, 6); const jn = icosphere(0, tm, sd + 30 + i).scale(r * 1.02).move(a[0], a[1], a[2]);
        if ((a[1] + b[1]) / 2 < -L * .12) seg.front = jn.front = true; // the bow's tube: drawn in front of whoever stands inside
        meshes.push(seg, jn); }
      const motor = box(w * .2, L * .12, r * 2.4, o.motor || mat.dark, sd + 50, .1).move(0, L * .48, r * .6); meshes.push(motor);
      meshes.push(limb([0, L * .5, r * .6], [0, L * .5, -r * 1.2], S * .015, S * .012, mat.metal, sd + 51, 4));
      const px = w * .3; meshes.push(limb([px, L * .38, r], [px, L * .38, r + S * .7], S * .014, S * .01, mat.metal, sd + 52, 5));
      const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .35, { ordered: 'depth' });
      obj.deck = [obj.x, obj.y - L * .2, obj.z + r * .5]; obj.flag = [obj.x + px, obj.y + L * .38, obj.z + r + S * .7];
      return obj;
    },
  });

  // ---------- what the hero can wear beyond a plain colour (the shop, approved 22.12.2026) ----------
  // The characters at the bottom (LP.cast) are made only of these pieces, so every piece of theirs is an item in the shop.
  // K = the body: { H, rx, ry, rz, zc, sd, put(mesh, bias, group, order), bigHat, hatKind }. The face looks to -y, the left hand is at -x.
  // A piece that goes around the body is cut into sectors, each sorted by its own depth: its back is behind the body, its front before it.
  const lighter = (m, k) => material([1, 2, 3, 3].map(i => { const a = m.stops[Math.min(i, m.stops.length - 1)]; return rgb2hex(mix(a, [255, 255, 255], k)); }), .03);
  const darker = (m, k) => material(m.stops.map(a => rgb2hex(mix(a, [20, 16, 30], k))), .03);
  const turned = (m, deg) => material(m.stops.map(a => { const [h, s, l] = toHsl(rgb2hex(a)); return fromHsl((h + deg + 360) % 360, s, l); }), .04);
  const tube = (pts, r, m, sd, n) => pts.slice(1).map((p, i) => limb(pts[i], p, r[i], r[i + 1], Array.isArray(m) ? m[i % m.length] : m, sd + i, n || 5));
  const smooth = (P, k) => { const out = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))]; // a soft curve through the points, k steps between two
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      out.push(b.map((_, n) => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); }
    return out.concat([P[P.length - 1]]); };
  const blob = (x, y, z, a, b, c, m, sd, d) => icosphere(d || 0, m, sd).scale(a, b, c).move(x, y, z);
  // rows = [[z, half width, half depth], ...] from the top down; hem = the zigzag of the last row; m = a material or one per column
  function around(K, rows, m, n, cuts, bias, o) {
    o = o || {};
    const P = rows.map((q, j) => Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2, z = j === rows.length - 1 && i % 2 ? (o.hem || 0) : 0, k = 1 + (z ? (o.flare || 0) : 0);
      return [Math.sin(a) * q[1] * k, -Math.cos(a) * q[2] * k, q[0] + z];
    }));
    const per = n / cuts;
    for (let c = 0; c < cuts; c++) {
      const mesh = new Mesh(Array.isArray(m) ? m[c % m.length] : m, K.sd + 400 + c + (o.sd || 0)), s = [0, 0, 0]; let cnt = 0;
      const ids = P.map(row => Array.from({ length: per + 1 }, (_, i) => { const p = row[(Math.round((c - .5) * per) + i + n) % n]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; cnt++; return mesh.add(p.slice()); }));
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < per; i++) {
        const fm = o.face ? o.face(j, i + c * per) : undefined;
        mesh.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i], fm).tri(ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i], fm);
      }
      mesh.center = [s[0] / cnt * .72, s[1] / cnt * .72, s[2] / cnt - .06 * K.H];
      K.put(mesh, bias);
    }
  }
  // a sheet behind the body (a cape, long hair): the outside and a lining that shows past the body from the front
  function sheet(K, rows, arc, n, m, lining, o) {
    o = o || {};
    [0, 1].forEach(inner => {
      const mesh = new Mesh(inner ? lining : m, K.sd + 440 + inner + (o.sd || 0)), mats = inner ? o.linings : o.mats;
      const ids = rows.map((q, j) => Array.from({ length: n + 1 }, (_, i) => {
        const a = -arc + i / n * arc * 2, jag = j === rows.length - 1 && i % 2 ? (o.hem || 0) : 0, w = j && i % 2 ? (o.fold || 1) : 1;
        return mesh.add([Math.sin(a) * q[1] * w, Math.cos(a) * q[2] * w, q[0] + jag]);
      }));
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
        const fm = mats ? mats[i % mats.length] : undefined;
        mesh.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i], fm).tri(ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i], fm);
      }
      const zm = (rows[0][0] + rows[rows.length - 1][0]) / 2;
      mesh.center = inner ? [0, 4 * K.H, zm] : [0, .16 * K.H, zm]; mesh.sortAt = [0, .5 * K.H, zm];
      K.put(mesh);
    });
  }
  // flat prints on the front of the body: polygons of [x, z] in parts of H, laid on the egg (a number, an emblem, laces)
  function stamp(K, polys, m, order) {
    const mesh = new Mesh(m, K.sd + 470 + order), H = K.H;
    polys.forEach(poly => {
      const ids = poly.map(([x, z]) => { x *= H; z = K.zc + z * H; const q = 1 - (x / K.rx) ** 2 - ((z - K.zc) / K.rz) ** 2; return mesh.add([x, -K.ry * Math.sqrt(Math.max(.02, q)) * 1.01, z]); });
      for (let i = 1; i < ids.length - 1; i++) mesh.tri(ids[0], ids[i], ids[i + 1]);
    });
    mesh.center = [0, 0, K.zc];
    K.put(mesh, .02 * H, 'print', order);
  }
  const quad = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const starPts = (cx, cz, R, r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cz + Math.sin(a) * q]; });
  const starFan = (cx, cz, R, r) => { const p = starPts(cx, cz, R, r); return p.map((q, i) => [[cx, cz], q, p[(i + 1) % 10]]); };
  function bowTie(K, p, w, m, sd, bias, group) { // a ribbon bow facing front: two loops, a knot, two tails
    const H = K.H;
    [-1, 1].forEach((s, i) => {
      K.put(limb([p[0], p[1], p[2]], [p[0] + s * w, p[1], p[2] + w * .22], .02 * H, w * .52, m, sd + i, 5), bias, group, 1);
      K.put(limb([p[0], p[1], p[2]], [p[0] + s * w * .55, p[1] - .01 * H, p[2] - w * .95], .018 * H, w * .2, darker(m, .18), sd + 2 + i, 4), bias, group, 0);
    });
    K.put(blob(p[0], p[1] - w * .2, p[2], w * .24, w * .24, w * .28, lighter(m, .25), sd + 4), bias, group, 2);
  }

  const WEAR = {
    // ----- long hair, in several shapes. The cap: high over the face, low at the back
    hair(K, kind, m) {
      const { H, rx, ry, rz, zc, sd } = K, tied = kind === 'bun' || kind === 'pony';
      const cap = icosphere(1, m, sd + 500).jitter(.04, rng(sd + 501)), cut = new Set();
      cap.v = cap.v.map((p, i) => { const z0 = p[1] < 0 ? (tied ? .02 : -.5) - (tied ? .6 : 1.12) * p[1] : (tied ? .02 : -.5) - (tied ? .5 : .35) * p[1]; if (p[2] < z0) { cut.add(i); return [p[0], p[1], z0]; } return p; });
      cap.f = cap.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
      cap.center = [0, 0, 0]; cap.scale(rx * 1.08, ry * 1.08, rz * 1.04).move(0, ry * .04, zc); K.put(cap, rz * .6);
      const dk = darker(m, .22), lt = lighter(m, .22);
      const locks = (z1, r, mm) => [-1, 1].forEach((s, i) => tube([[s * rx * .72, -ry * .62, zc + rz * .52], [s * rx * 1.02, -ry * .56, zc], [s * rx * 1.08, -ry * .5, z1]], [r, r * .95, r * .25], mm || m, sd + 510 + i * 3)
        .forEach((q, j) => K.put(q, rz * .5, 'lock' + s, j)));
      if (kind === 'long') { sheet(K, [[zc + rz * .5, rx * 1.05, ry * 1.12], [zc - rz * .2, rx * 1.24, ry * 1.25], [.16 * H, rx * 1.36, ry * 1.3]], 1.75, 10, m, dk, { hem: -.05 * H, fold: 1.05 }); locks(.3 * H, .085 * H); }
      if (kind === 'mane') {
        const cs = [m, turned(m, 45), lighter(m, .35), turned(m, -45), turned(m, 100)];
        cap.f.forEach((f, i) => { f[3] = cs[(i * 7) % 5 === 0 ? 1 : (i * 7) % 5 === 2 ? 2 : 0]; });
        sheet(K, [[zc + rz * .5, rx * 1.08, ry * 1.12], [zc - rz * .15, rx * 1.36, ry * 1.25], [.12 * H, rx * 1.52, ry * 1.35]], 1.75, 10, m, dk, { hem: -.07 * H, fold: 1.1, mats: cs, linings: cs.map(c => darker(c, .12)) });
        locks(.24 * H, .1 * H, [cs[1], cs[3]]);
      }
      if (kind === 'wild') {
        sheet(K, [[zc + rz * .5, rx * 1.1, ry * 1.12], [zc - rz * .2, rx * 1.4, ry * 1.25], [.2 * H, rx * 1.5, ry * 1.35]], 1.8, 12, m, dk, { hem: -.12 * H, fold: 1.14 });
        for (let i = 0; i < 15; i++) { // tufts that stick out all around
          const a = -2.3 + i / 14 * 4.6, up = i % 2 ? .55 : .8, x = Math.sin(a) * Math.sqrt(1 - up * up), y = Math.cos(a) * Math.sqrt(1 - up * up), b = [x * rx, y * ry, zc + up * rz];
          K.put(limb(b, [b[0] + x * .22 * H, b[1] + y * .2 * H, b[2] + (i % 2 ? .02 : .13) * H], .085 * H, .008 * H, i % 3 ? m : dk, sd + 520 + i, 4), y < 0 ? rz * .6 : 0);
        }
        locks(.34 * H, .1 * H);
      }
      if (kind === 'braids') [-1, 1].forEach((s, i) => {
        for (let k = 0; k < 5; k++) K.put(blob(s * (rx * 1.04 + k * .012 * H), -ry * .52, zc - rz * .02 - k * .088 * H, (.082 - k * .007) * H, .07 * H, .062 * H, k % 2 ? dk : m, sd + 540 + k + i * 8), rz * .5, 'braid' + s, k);
        bowTie(K, [s * (rx * 1.04 + .06 * H), -ry * .72, zc - rz * .02 - .43 * H], .085 * H, mat.gemRed, sd + 556 + i * 6, rz * .5, 'braidbow' + s);
      });
      if (kind === 'pony') { // gathered high at the back, falling to the side so it shows from the front
        const top = K.bigHat ? .62 : .95;
        K.put(limb([0, ry * .7, zc + rz * top * .85], [.07 * H, ry * 1.0, zc + rz * top], .085 * H, .085 * H, mat.gemRed, sd + 560, 7), 0, 'pony', 3);
        const q = smooth([[.05 * H, ry * .95, zc + rz * top], [.3 * H, ry * 1.25, zc + rz * (top + .12)], [.5 * H, ry * 1.2, zc + rz * .35], [.56 * H, ry * 1.05, zc - rz * .3], [.5 * H, ry * .95, zc - rz * .8]], 2), rr = [.075, .115, .14, .145, .135, .115, .09, .055, .008];
        tube(q, rr.map(v => v * H), m, sd + 562, 7).forEach((g, j) => K.put(g, 0, 'pony', 2 - j * .1));
      }
      if (kind === 'bun' && !K.bigHat) {
        K.put(blob(0, ry * .2, zc + rz * 1.2, .17 * H, .16 * H, .15 * H, m, sd + 570, 1), rz * .75, 'bun', 1);
        K.put(noCaps(drum(9, [[.135 * H, zc + rz * .94], [.13 * H, zc + rz * 1.03]], mat.gemRed, sd + 571, rng(sd), null, null, { clean: true })).move(0, ry * .2, 0), rz * .75, 'bun', 2);
      }
      if (kind === 'curly') {
        const N = 58, ga = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < N; i++) {
          const z = 1 - (i + .5) / N * 1.75, r = Math.sqrt(1 - z * z), a = i * ga, x = Math.cos(a) * r, y = Math.sin(a) * r;
          if (z < (y < 0 ? -.45 - 1.25 * y : -.75) + .1 || (K.bigHat && z > .4)) continue;
          K.put(blob(x * rx * 1.14, y * ry * 1.14, zc + z * rz * 1.06, .125 * H, .12 * H, .115 * H, i % 3 ? m : i % 2 ? dk : lt, sd + 580 + i), z > .25 && y < .3 ? rz * .62 : 0);
        }
      }
    },

    // ----- big things around the hips and the legs
    pants(K, kind, m) {
      const { H, rx, ry, rz, zc, sd } = K, f = z => Math.sqrt(Math.max(.05, 1 - ((z - zc) / rz) ** 2)), at = (z, k) => [z, rx * f(z) * k, ry * f(z) * k];
      const zw = zc - rz * (kind === 'belt' ? .66 : .52), dk = darker(m, .2), lt = lighter(m, .35);
      if (kind === 'tutu') [[.5, -.12, dk], [.62, -.07, m], [.56, -.015, lt]].forEach(([r, dz, mm], i) =>
        around(K, [at(zw + dz * .3 * H, 1.02), [zw + (dz - .02) * H, rx * f(zw) + (r * H - rx * f(zw)) * .55, ry * f(zw) + (r * H - rx * f(zw)) * .55], [zw + (dz - .075) * H, r * H, r * H]], mm, 32, 8, i * .012 * H, { hem: .045 * H, flare: .05, sd: i * 20 }));
      if (kind === 'gown') {
        around(K, [at(zw, 1.03), [zw - .12 * H, rx * 1.12, ry * 1.12], [.11 * H, rx * 1.5, ry * 1.5]], m, 24, 8, 0, { face: (j, i) => (i % 3 === 0 ? dk : undefined) });
        around(K, [[.125 * H, rx * 1.49, ry * 1.49], [.055 * H, rx * 1.6, ry * 1.6]], lt, 24, 8, .02 * H, { sd: 30, hem: .02 * H });
      }
      if (kind === 'fur') around(K, [at(zw + .02 * H, 1.04), [zw - .1 * H, rx * 1.08, ry * 1.08], [.13 * H, rx * 1.24, ry * 1.24]], m, 20, 10, 0, { hem: .085 * H, face: (j, i) => ((i * 5 + j * 3) % 7 === 0 ? dk : undefined) });
      if (kind === 'gown' || kind === 'tutu' || kind === 'puffy' || kind === 'belt') { // the sash / the belt
        const thick = kind === 'belt' ? .05 : .028, z = zw + .01 * H;
        around(K, [at(z + thick * H, 1.05), at(z - thick * H, 1.07)], kind === 'belt' ? m : dk, 16, 8, .03 * H, { sd: 60 });
      }
      if (kind === 'belt') { // a hero's belt: a gold buckle with a star, pouches at the sides
        [-1, 1].forEach((s, i) => K.put(box(.1 * H, .07 * H, .1 * H, dk, sd + 620 + i, .1).move(s * rx * .52, -ry * .66, zw - .055 * H), .12 * H, 'buckle', 0));
        K.put(disc(.075 * H, .05 * H, 10, mat.gold, sd + 622).move(0, -ry * .86, zw - .065 * H), .12 * H, 'buckle', 1);
        const st = decal(starPts(0, zw + .01 * H, .05 * H, .023 * H), -ry * 1.03, m, sd + 623); st.sortAt = [0, -ry, zw]; K.put(st, .12 * H, 'buckle', 2);
      }
      if (kind === 'gown') bowTie(K, [0, -ry * f(zw) * 1.12, zw + .01 * H], .1 * H, lt, sd + 630, .1 * H, 'gownbow');
    },
    // the leg parts of the pants: they move with the leg
    leg(K, kind, m, hip, knee, ankle, sd) {
      const H = K.H, mid = [(hip[0] + ankle[0]) / 2, (hip[1] + ankle[1]) / 2, (hip[2] + ankle[2]) / 2], out = Math.sign(hip[0]) || 1;
      if (kind === 'puffy') return [blob(mid[0] + out * .035 * H, mid[1], mid[2] + .02 * H, .175 * H, .17 * H, .115 * H, m, sd, 1), limb([ankle[0], ankle[1], ankle[2] + .055 * H], [ankle[0], ankle[1], ankle[2] + .02 * H], .085 * H, .08 * H, mat.gold, sd + 1, 8)];
      if (kind === 'shorts') { const lo = [knee[0] + out * .025 * H, knee[1], knee[2] + .005 * H], hi = [hip[0], hip[1], hip[2] + .02 * H];
        const e = [lo[0] + (lo[0] - hi[0]) * .16, lo[1] + (lo[1] - hi[1]) * .16, lo[2] + (lo[2] - hi[2]) * .16]; return [limb(hi, lo, .125 * H, .155 * H, m, sd, 8), limb(lo, e, .158 * H, .162 * H, mat.white, sd + 1, 8)]; }
      return [];
    },

    // ----- special, big shoes. A = the ankle, N = the knee, s = the side; the sole stays where the plain shoe's was
    shoes(K, kind, m, A, N, s, sd) {
      const H = K.H, b = A[2] - .06 * H, x = A[0] + s * .012 * H, y = A[1] - .055 * H, dk = darker(m, .25), lt = lighter(m, .4);
      const foot = (w, l, h, z, mm, dy) => icosphere(1, mm || m, sd).floor(-.45).scale(w * H, l * H, h * H).move(x, y - (dy || 0) * H, b + (z || 0) * H + .45 * h * H);
      const sole = (w, l, h, mm) => drum(10, [[w * H, b], [w * 1.03 * H, b + h * H]], mm, sd + 1, rng(sd), null, null, { ry: l / w, clean: true }).move(x, y, 0);
      const up = k => [A[0] + (N[0] - A[0]) * k, A[1] + (N[1] - A[1]) * k, A[2] + (N[2] - A[2]) * k];
      const shaft = (k0, k1, r0, r1, mm, i) => limb(up(k0), up(k1), r0 * H, r1 * H, mm, sd + 10 + i, 8);
      if (kind === 'sneakers') return [shaft(-.1, .55, .085, .095, dk, 0), foot(.125, .175, .115, .03), sole(.13, .18, .045, mat.white), blob(x, y - .125 * H, b + .06 * H, .085 * H, .06 * H, .05 * H, mat.white, sd + 2),
        box(.11 * H, .03 * H, .02 * H, mat.white, sd + 3).move(x, y - .055 * H, b + .125 * H), box(.1 * H, .03 * H, .02 * H, mat.white, sd + 4).move(x, y - .015 * H, b + .145 * H)];
      if (kind === 'cleats') return [shaft(-.1, 1.15, .06, .085, mat.white, 0), shaft(.8, 1.1, .09, .092, m, 1), [-.09, -.02, .06].map((q, i) => blob(x, y + q * H, b - .004 * H, .07 * H, .018 * H, .02 * H, mat.dark, sd + 20 + i)),
        foot(.105, .175, .095, .012), [-.05, .01].map((q, i) => limb([x + s * .09 * H, y + q * H, b + .03 * H], [x + s * .045 * H, y + (q + .02) * H, b + .105 * H], .014 * H, .014 * H, mat.white, sd + 30 + i, 4))].flat();
      if (kind === 'boots') return [shaft(-.2, 1.25, .085, .11, m, 0), foot(.11, .17, .11, .02), sole(.112, .172, .03, mat.dark), shaft(.95, 1.45, .128, .138, lt, 1), shaft(.05, .3, .098, .1, dk, 2), box(.055 * H, .03 * H, .055 * H, mat.gold, sd + 5).move(x, A[1] - .11 * H, A[2] + .0 * H)];
      if (kind === 'winged') return [shaft(-.2, 1.2, .08, .1, m, 0), foot(.108, .175, .105, .012), shaft(.95, 1.3, .112, .118, mat.gold, 1)]
        .concat([[.17, .15], [.2, .09], [.17, .035]].map(([l, z], i) => limb([A[0] + s * .07 * H, A[1] + .03 * H, A[2] + .02 * H], [A[0] + s * (.07 + l) * H, A[1] + .1 * H, A[2] + z * H], .045 * H, .008 * H, mat.white, sd + 40 + i, 4)));
      if (kind === 'curl') return [shaft(-.2, .75, .08, .095, m, 0), foot(.105, .15, .1, .008)].concat(
        tube([[x, y - .1 * H, b + .045 * H], [x, y - .2 * H, b + .045 * H], [x, y - .27 * H, b + .1 * H], [x, y - .25 * H, b + .175 * H], [x, y - .19 * H, b + .19 * H]], [.075 * H, .058 * H, .045 * H, .032 * H, .018 * H], m, sd + 50, 6),
        [blob(x, y - .175 * H, b + .185 * H, .036 * H, .036 * H, .036 * H, mat.gold, sd + 56), shaft(.6, .95, .112, .12, mat.gold, 1)]);
      if (kind === 'ballet') return [shaft(.1, .35, .062, .062, m, 0), shaft(.65, .9, .064, .066, m, 1), foot(.09, .155, .085, 0), blob(x, y - .12 * H, b + .035 * H, .055 * H, .04 * H, .035 * H, lt, sd + 2)]
        .concat([-1, 1].map((q, i) => limb([x, A[1] - .09 * H, A[2] + .035 * H], [x + q * .095 * H, A[1] - .1 * H, A[2] + .065 * H], .014 * H, .05 * H, lt, sd + 60 + i, 5)), [blob(x, A[1] - .11 * H, A[2] + .038 * H, .025 * H, .025 * H, .028 * H, dk, sd + 63)]);
      if (kind === 'fluffy') return [sole(.125, .165, .055, lt), foot(.115, .155, .1, .045), shaft(0, .7, .09, .1, m, 0)]
        .concat(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + .3, q = up(.85); return { a, m: blob(q[0] + Math.sin(a) * .095 * H, q[1] + Math.cos(a) * .095 * H, q[2], .058 * H, .058 * H, .055 * H, mat.white, sd + 70 + i) }; }).sort((p, q) => Math.cos(q.a) - Math.cos(p.a)).map(p => p.m));
      if (kind === 'paws') return [shaft(-.2, 1.2, .1, .125, m, 0), foot(.145, .185, .135, 0)]
        .concat([-1, 0, 1].map((q, i) => blob(x + q * .085 * H, y - (.15 - Math.abs(q) * .025) * H, b + .045 * H, .058 * H, .06 * H, .05 * H, m, sd + 80 + i)),
          [-1, 0, 1].map((q, i) => limb([x + q * .088 * H, y - (.19 - Math.abs(q) * .025) * H, b + .045 * H], [x + q * .095 * H, y - (.26 - Math.abs(q) * .03) * H, b + .012 * H], .03 * H, .003 * H, mat.horn, sd + 84 + i, 5)));
      return [];
    },

    // ----- shirts: the colour itself is the band of the egg, here only what is on it
    shirt(K, kind, m) {
      const { H, rx, ry, rz, zc, sd } = K, f = z => Math.sqrt(Math.max(.05, 1 - ((z - zc) / rz) ** 2)), dk = mat.dark, lt = lighter(m, .4);
      const collar = (mm, k, z0, z1) => around(K, [[zc + z1 * rz, rx * f(zc + z1 * rz) * k, ry * f(zc + z1 * rz) * k], [zc + z0 * rz, rx * f(zc + z0 * rz) * 1.02, ry * f(zc + z0 * rz) * 1.02]], mm, 16, 8, .02 * H, { sd: 80 });
      if (kind === 'jersey') { collar(mat.white, 1.03, -.3, -.23); stamp(K, [quad(-.105, -.25, -.065, -.13), [[-.14, -.158], [-.105, -.158], [-.105, -.13]], quad(-.015, -.25, .02, -.13), quad(.07, -.25, .105, -.13), quad(.02, -.158, .07, -.13), quad(.02, -.25, .07, -.222)], mat.white, 1); }
      if (kind === 'emblem') { stamp(K, [[[-.13, -.105], [.13, -.105], [.145, -.145], [0, -.245], [-.145, -.145]]], mat.gold, 1); stamp(K, starFan(0, -.155, .05, .022), m, 2); }
      if (kind === 'hunter') { stamp(K, [quad(-.33, -.3, -.075, -.1), quad(.075, -.3, .33, -.1)], mat.wood, 1);
        stamp(K, [0, 1, 2].flatMap(i => { const z = -.135 - i * .05; return [[[-.08, z], [.08, z - .04], [.08, z - .052], [-.08, z - .012]], [[.08, z], [-.08, z - .04], [-.08, z - .052], [.08, z - .012]]]; }), mat.horn, 2); }
      if (kind === 'ruffle') { // a ruffled neck and a bow
        around(K, [[zc - .2 * rz, rx * 1.0, ry * 1.0], [zc - .38 * rz, rx * 1.2, ry * 1.2]], lt, 24, 8, .03 * H, { hem: .045 * H, flare: .06, sd: 90 });
        bowTie(K, [0, -ry * 1.16, zc - .3 * rz], .085 * H, m, sd + 640, .16 * H, 'neckbow'); }
      if (kind === 'fluff') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; K.put(blob(Math.sin(a) * rx * 1.02, -Math.cos(a) * ry * 1.02, zc - (.27 + (i % 2) * .05) * rz, .085 * H, .08 * H, .075 * H, i % 3 ? m : lt, sd + 650 + i), .04 * H); }
      if (kind === 'robe') { // to the ground, open over a dark front, a tall pointed collar behind the head
        around(K, [[zc - rz * .24, rx * .99, ry * .99], [zc - rz * .62, rx * 1.02, ry * 1.02], [.07 * H, rx * 1.26, ry * 1.26]], m, 24, 8, .06 * H, { hem: -.03 * H, face: (j, i) => (i === 0 || i === 1 || i === 2 ? dk : undefined) });
        around(K, [[zc - rz * .6, rx * 1.04, ry * 1.04], [zc - rz * .74, rx * 1.09, ry * 1.09]], dk, 16, 8, .08 * H, { sd: 95 });
        K.put(blob(0, -ry * 1.1, zc - rz * .67, .055 * H, .03 * H, .055 * H, mat.gold, sd + 660), .2 * H, 'robeclasp', 0);
        sheet(K, [[zc + rz * .62, rx * 1.55, ry * 1.5], [zc - rz * .3, rx * 1.02, ry * 1.04]], 1.95, 10, dk, m, { sd: 8 });
      }
    },
    // the sleeve's end: a wide cuff on the forearm
    sleeve(K, kind, m, el, wr, sh, sd) {
      const H = K.H, q = k => [el[0] + (wr[0] - el[0]) * k, el[1] + (wr[1] - el[1]) * k, el[2] + (wr[2] - el[2]) * k];
      if (kind === 'robe') return [limb(el, q(.8), .05 * H, .085 * H, m, sd, 7), limb(q(.72), q(.95), .088 * H, .096 * H, mat.dark, sd + 1, 7)];
      if (kind === 'ruffle') return [blob(sh[0], sh[1], sh[2], .105 * H, .1 * H, .095 * H, m, sd, 1)];
      if (kind === 'jersey') return [limb(q(-.15), q(.1), .056 * H, .058 * H, mat.white, sd, 6)];
      if (kind === 'emblem') return [limb(q(.3), q(.95), .05 * H, .064 * H, mat.gold, sd, 7)];
      if (kind === 'hunter') return [limb(q(.25), q(.9), .05 * H, .055 * H, mat.wood, sd, 6)];
      return [];
    },

    // ----- beards and moustaches
    beard(K, kind, m) {
      const { H, rx, ry, rz, zc, sd } = K, dk = darker(m, .15);
      const wings = (x, z, dz, r, y) => [-1, 1].forEach((s, i) => K.put(limb([s * .01 * H, -ry * 1.04, z], [s * x * H, -ry * (y || .9), z + dz * H], r * H, .012 * H, m, sd + 700 + i, 5), rz * .9, 'stache', 1));
      const mz = zc + .005 * H;
      if (kind === 'long') { const b = limb([0, -ry * .8, zc - rz * .1], [0, -ry * 1.02, zc - rz * 1.12], .2 * H, .01 * H, m, sd + 705, 7); K.put(b, rz * .55, 'beard', 0); wings(.21, mz - .02 * H, -.07, .06); }
      if (kind === 'mustache') { wings(.17, mz, -.035, .062); [-1, 1].forEach((s, i) => K.put(limb([s * .16 * H, -ry * .92, mz - .033 * H], [s * .235 * H, -ry * .84, mz + .035 * H], .022 * H, .006 * H, m, sd + 710 + i, 4), rz * .9, 'stache', 0)); }
      if (kind === 'goatee') { wings(.15, mz, .02, .035); K.put(limb([0, -ry * .93, zc - rz * .34], [.0, -ry * 1.18, zc - rz * .82], .085 * H, .006 * H, m, sd + 715, 5), rz * .7, 'beard', 0); }
      if (kind === 'full') for (let i = 0; i < 13; i++) { const a = -1.35 + i / 12 * 2.7, low = i % 2; K.put(blob(Math.sin(a) * rx * .98, -Math.cos(a) * ry * .98, zc - (.3 + .14 * Math.cos(a) + low * .17 * Math.cos(a)) * rz, .1 * H, .075 * H, .095 * H, low ? dk : m, sd + 720 + i), rz * .35); }
    },

    // ----- on the back
    back(K, kind, m) {
      const { H, rx, ry, rz, zc, sd } = K, dk = darker(m, .3), lt = lighter(m, .4);
      if (kind === 'cape') {
        sheet(K, [[zc - rz * .12, rx * 1.03, ry * 1.1], [zc - rz * .6, rx * 1.36, ry * 1.4], [.05 * H, rx * 1.72, ry * 1.75]], 1.6, 10, m, dk, { fold: 1.07, hem: .03 * H, sd: 20 });
        [-1, 1].forEach((s, i) => K.put(blob(s * rx * .8, -ry * .62, zc - rz * .24, .05 * H, .035 * H, .05 * H, mat.gold, sd + 740 + i), .1 * H));
      }
      if (kind === 'quiver') {
        const a = [.05 * H, ry * 1.2, zc - rz * .6], b = [.4 * H, ry * 1.22, zc + rz * .42], d = norm(sub(b, a));
        K.put(limb(a, b, .1 * H, .12 * H, m, sd + 750, 8, mat.dark), 0, 'quiver', 1); K.put(limb([b[0] - d[0] * .05 * H, b[1], b[2] - d[2] * .05 * H], b, .13 * H, .132 * H, mat.gold, sd + 751, 8, mat.dark), 0, 'quiver', 2);
        [[-.05, 0], [.03, .04], [.07, -.03]].forEach(([q, e], i) => { const p = [b[0] + q * H, b[1] + e * H, b[2] - q * .5 * H], t = [p[0] + d[0] * .17 * H, p[1], p[2] + d[2] * .17 * H], u = [t[0] + d[0] * .11 * H, t[1], t[2] + d[2] * .11 * H];
          K.put(limb(p, t, .012 * H, .012 * H, mat.wood, sd + 752 + i, 4), 0, 'quiver', 0); K.put(limb(t, u, .045 * H, .02 * H, i % 2 ? mat.white : lt, sd + 756 + i, 4), 0, 'quiver', .5); });
      }
      if (kind === 'tail') { // four locks side by side, each in its own colour, rising from the back and falling to the side
        [m, turned(m, 45), lighter(m, .35), turned(m, -45)].forEach((c, i) => {
          const q = smooth([[0, ry * .85, .3 * H], [.28 * H, ry * 1.3, (.36 + i * .045) * H], [(.46 + i * .035) * H, ry * 1.4, (.36 + i * .05) * H], [(.55 + i * .055) * H, ry * 1.35, .17 * H], [(.56 + i * .075) * H, ry * 1.25, (.0 + i * .035) * H]], 3), n = q.length - 1;
          tube(q, q.map((_, j) => (.012 + .068 * Math.sin(Math.PI * Math.min(1, j / n * .92 + .08))) * H), c, sd + 770 + i * 14, 6).forEach((g, j) => K.put(g, 0, 'tail', i + j * .01));
        });
      }
      if (kind === 'wings') [-1, 1].forEach((s, i) => [[.62, .52, .1], [.66, .3, .1], [.58, .1, .095], [.44, -.08, .085]].forEach(([w, u, r], j) => {
        const a = [s * .12 * H, ry * 1.05, zc - rz * .15], e = [s * w * H, ry * 1.5, a[2] + u * H], c = [a[0] + (e[0] - a[0]) * .6, a[1] + (e[1] - a[1]) * .6, a[2] + (e[2] - a[2]) * .6];
        K.put(limb(a, c, .03 * H, r * H, j % 2 ? lt : m, sd + 780 + i * 10 + j, 5), 0, 'wing' + s, -j); K.put(limb(c, e, r * H, .012 * H, j % 2 ? lt : m, sd + 784 + i * 10 + j, 5), 0, 'wing' + s, -j + .1);
      }));
    },

    // ----- held in the left hand (the right one waves, scratches the head and holds the games' cards). h = the hand, s = its side
    held(K, kind, m, h, s, sd) {
      const H = K.H, p = (x, y, z) => [h[0] + s * x * H, h[1] + y * H, h[2] + z * H], dk = darker(m, .25), lt = lighter(m, .4);
      if (kind === 'staff') { const t = p(.07, -.02, .56); return [limb(p(-.02, -.02, -.3), t, .028 * H, .022 * H, mat.wood, sd, 5), limb(t, p(.075, -.02, .62), .03 * H, .06 * H, mat.gold, sd + 1, 6), blob(t[0], t[1], t[2] + .12 * H, .07 * H, .07 * H, .095 * H, m, sd + 2)]; }
      if (kind === 'orb') { const t = p(.07, -.02, .52); return [limb(p(-.02, -.02, -.3), t, .03 * H, .024 * H, mat.dark, sd, 5), limb(p(.0, -.02, -.02), p(.01, -.02, .05), .036 * H, .036 * H, mat.gold, sd + 1, 6)]
        .concat([-1, 1].flatMap((q, i) => tube([t, [t[0] + q * .11 * H, t[1], t[2] + .07 * H], [t[0] + q * .12 * H, t[1], t[2] + .18 * H], [t[0] + q * .05 * H, t[1], t[2] + .27 * H]], [.03 * H, .032 * H, .026 * H, .004 * H], mat.dark, sd + 3 + i * 4)), [blob(t[0], t[1] - .01 * H, t[2] + .12 * H, .075 * H, .075 * H, .075 * H, m, sd + 12, 1)]); }
      if (kind === 'wand') { const t = p(.1, -.03, .3), cx = t[0], cz = t[2] + .07 * H; return [limb(p(-.03, 0, -.1), t, .018 * H, .016 * H, mat.white, sd, 5), limb([cx, t[1] + .03 * H, cz], [cx, t[1] - .01 * H, cz], .05 * H, .05 * H, dk, sd + 1, 6), ...starFan(cx, cz, .15 * H, .068 * H).map((tri, i) => { const e = new Mesh(i % 2 ? lt : m, sd + 2 + i), y = t[1] - .05 * H; e.tri(e.add([tri[0][0], y - .04 * H, tri[0][1]]), e.add([tri[1][0], y, tri[1][1]]), e.add([tri[2][0], y, tri[2][1]])); e.tri(e.add([tri[0][0], y + .05 * H, tri[0][1]]), 1, 2); e.center = [cx, y, cz]; return e; })]; }
      if (kind === 'ribbon') { const t = p(.16, -.06, .24), pts = Array.from({ length: 17 }, (_, i) => { const a = i * .95, r = .035 + i * .007; return [t[0] + s * (.03 + i * .008 + Math.sin(a) * r) * H, t[1] - Math.cos(a) * .05 * H, t[2] + (.05 - i * .036 + Math.cos(a) * .02) * H]; });
        return [limb(p(-.02, 0, -.05), t, .014 * H, .012 * H, mat.white, sd, 5)].concat(tube([t].concat(pts), Array(18).fill(.03 * H), [m, m, lt], sd + 1, 4)); }
      if (kind === 'bow') { // the wood curves away from the body, to the side the character faces (K.turn = its rot); the string is on the body's side
        const e = (K.turn || 0) < -.35 ? -1 : 1, q = [[-.03, -.42], [.1, -.33], [.15, -.16], [.1, 0], [.15, .16], [.1, .33], [-.03, .42]].map(([a, b]) => [h[0] + e * (a - .1) * .75 * H, h[1] - ((a - .1) * .66 + .02) * H, h[2] + (b + .02) * H]);
        return [limb(q[0], q[6], .007 * H, .007 * H, mat.white, sd, 4)].concat(tube(q, [.012, .026, .032, .034, .032, .026, .012].map(v => v * H), [m, m, dk, dk, m, m], sd + 1, 5), [blob(q[0][0], q[0][1], q[0][2], .024 * H, .024 * H, .024 * H, mat.gold, sd + 8), blob(q[6][0], q[6][1], q[6][2], .024 * H, .024 * H, .024 * H, mat.gold, sd + 9)]); }
      if (kind === 'ball') { const b = icosphere(2, mat.ballWhite, sd); b.f.forEach(f => { if (f[0] < 12 || f[1] < 12 || f[2] < 12) f[3] = m; }); b.center = [0, 0, 0]; return [b.rotZ(.35).rotY(.2).scale(.155 * H).move(h[0] + s * .1 * H, h[1] - .06 * H, h[2] - .06 * H)]; }
      if (kind === 'club') { const t = p(.16, -.03, .5), a = p(-.02, 0, -.12); return [limb(a, t, .035 * H, .125 * H, m, sd, 7), blob(t[0], t[1], t[2], .125 * H, .12 * H, .07 * H, m, sd + 1)]
        .concat([[.55, -.05], [.72, .05], [.88, -.04], [.98, .06]].map(([k, dx], i) => { const c = [a[0] + (t[0] - a[0]) * k + dx * H, a[1] + (t[1] - a[1]) * k - (.03 + .085 * k) * H, a[2] + (t[2] - a[2]) * k]; return limb(c, [c[0] + dx * .5 * H, c[1] - .06 * H, c[2] + .01 * H], .03 * H, .003 * H, mat.horn, sd + 4 + i, 5); })); }
      if (kind === 'shield') { const c = p(.07, -.09, .0), y = c[1] - .045 * H, st = new Mesh(mat.gold, sd + 3); starFan(c[0], c[2], .115 * H, .05 * H).forEach(tri => st.tri(...tri.map((q, i) => st.add([q[0], y - (i ? 0 : .02) * H, q[1]])))); st.center = [c[0], y + .1 * H, c[2]];
        return [disc(.205 * H, .05 * H, 14, m, sd, .05).move(c[0], c[1], c[2] - .205 * H), disc(.155 * H, .03 * H, 14, mat.white, sd + 1, .04).move(c[0], c[1] - .022 * H, c[2] - .155 * H), st]; }
      return [];
    },
  };
  // the holding hand is empty when the pose needs it (two number cards, sitting, a goalkeeper's dive)
  const handBusy = pose => /holdBoth|^sit|dive/.test(pose || '');

  // more hats (hatMeshes): horns, a unicorn's horn and ears, the hunter's pointed hat, a tiara, a big ribbon bow
  const HATS = {
    horns(m, H, rx, ry, rz, zc, sd) {
      const lt = lighter(m, .3); return [-1, 1].flatMap((s, i) => tube([[s * rx * .5, -ry * .1, zc + rz * .82], [s * rx * .95, -ry * .12, zc + rz * 1.08], [s * rx * 1.12, -ry * .16, zc + rz * 1.4], [s * rx * .92, -ry * .22, zc + rz * 1.72]], [.095 * H, .08 * H, .055 * H, .005 * H], [m, lt, m], sd + i * 5, 6));
    },
    unicorn(m, H, rx, ry, rz, zc, sd) {
      const a = [0, -ry * .42, zc + rz * .84], b = [0, -ry * .85, zc + rz * 1.95], at = k => [0, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], r = k => (.085 * (1 - k) + .004) * H, lt = lighter(m, .5);
      return [-1, 1].flatMap((s, i) => { const e = [s * rx * .6, ry * .05, zc + rz * .72], t = [s * rx * .86, ry * .02, zc + rz * 1.28]; const inner = limb([e[0], e[1] - .05 * H, e[2] + .05 * H], [t[0], t[1] - .03 * H, t[2] - .04 * H], .05 * H, .008 * H, mat.pink, sd + 12 + i, 4); return [limb(e, t, .095 * H, .012 * H, mat.white, sd + 10 + i, 5), inner]; })
        .concat(Array.from({ length: 6 }, (_, i) => limb(at(i / 6), at((i + 1) / 6), r(i / 6) * 1.08, r((i + 1) / 6), i % 2 ? lt : m, sd + i, 7)));
    },
    robin(m, H, rx, ry, rz, zc, sd) {
      const hb = zc + rz * .56, k = rx / (.37 * H), crown = cone(8, m, sd + 1, rng(sd + 2), .72).scale(.37 * H * k, .4 * H * k, .36 * H).map(p => [p[0], p[1] - Math.pow(p[2] / (.36 * H), 2) * .16 * H, p[2]]).move(0, ry * .02, hb + .03 * H);
      const brim = drum(12, [[.4 * H * k, 0], [.47 * H * k, .075 * H]], darker(m, .25), sd, rng(sd), null, null, { ry: 1.0, clean: true }).map(p => [p[0], p[1] * (p[1] < 0 ? 1.2 : 1), p[2] - (p[1] < 0 ? -p[1] * .16 : -p[1] * .1)]).move(0, 0, hb);
      return [brim, crown].concat(tube([[rx * .8, -ry * .1, hb + .07 * H], [rx * 1.12, ry * .15, hb + .3 * H], [rx * 1.08, ry * .5, hb + .52 * H]], [.03 * H, .06 * H, .006 * H], [mat.gemRed, lighter(mat.gemRed, .15)], sd + 5, 4));
    },
    tiara(m, H, rx, ry, rz, zc, sd) {
      const zb = zc + rz * .74, R = .78, out = [];
      for (let i = 0; i < 7; i++) { const a = (i - 3) * .36, x = Math.sin(a) * rx * R, y = -Math.cos(a) * ry * R, h = (.26 - Math.abs(i - 3) * .05) * H;
        out.push({ d: Math.abs(i - 3), l: [limb([x, y, zb - .02 * H], [x * 1.08, y * 1.08, zb + h], .07 * H, .012 * H, m, sd + i, 4), blob(x * 1.09, y * 1.12, zb + h, .03 * H, .03 * H, .034 * H, mat.white, sd + 10 + i), blob(x * 1.05, y * 1.05 - .05 * H, zb + .05 * H, .03 * H, .02 * H, .034 * H, i % 2 ? mat.gemBlue : mat.gemRed, sd + 20 + i)] }); }
      return out.sort((a, b) => b.d - a.d).flatMap(q => q.l);
    },
    bow(m, H, rx, ry, rz, zc, sd) {
      const out = []; bowTie({ H, put: (q, b, g, o) => out.push({ q, o }) }, [rx * .3, -ry * .35, zc + rz * 1.08], .24 * H, m, sd); return out.sort((a, b) => a.o - b.o).map(q => q.q);
    },
  };
  const OPEN_HATS = { horns: 1, unicorn: 1, tiara: 1, bow: 1, bear: 1, fox: 1, rabbit: 1, crown: 1, party: 1 };   // the hair shows around these

  // head-body character: one big egg from the legs to the top of the head, so the face is as big as possible
  // (readable small in a game). Same skeleton and poses as the kid. o.outfit:
  //   none     - red player: light face oval + tuft
  //   'kid'    - skin head, hair cap, shirt and pants as color bands on the egg, sleeves, pants legs
  //   'wizard' - robe-colored egg, skin face, big white beard, pointed hat, white brows, staff
  //   'detective' - taller; trench coat (skirt, belt, collar), fedora, thick moustache, narrowed eyes, flashlight in the right
  //              hand (pose 'aim', o.aim). obj.tip = the flashlight's tip in the world, for the beam.
  //   'hedgehog' - (test) a pale lavender egg with a lighter face, a purple spiny cap over the top and the back, a short snout
  //              with a grey nose, little ears, grey feet; no mouth (the snout is the mouth). Same poses as everyone.
  make.buddy = function (o) {
    const H = o.size || 160, seed = o.seed || 1, d = clampD(o.detail == null ? 1 : o.detail), outfit = o.outfit;
    const P = Object.assign({ legL: 0, legR: 0, kneeL: 0, kneeR: 0, armL: 0, armR: 0, elbowL: .2, elbowR: .2, sideL: .25, sideR: .25, bob: 0 },
      (poses[o.pose || 'stand'] || poses.stand)(o.t || 0, o));
    const det = outfit === 'detective', trench = det || !!o.trench, lady = det && !!o.lady, coat = o.coat || (lady ? mat.trenchLady : mat.trench), felt = o.felt || mat.felt;
    // o.pirate (the pirates game): { hat: 'tricorn' | 'bandana', hatMat, trim, patch: 'L' | 'R', peg: 'L' | 'R', stripes: mat }
    // — a pirate hat instead of the fedora / hair tuft, a flat eye patch, a wooden leg, a striped shirt (kid); no flashlight
    const pir = o.pirate || null;
    const shoeM = o.shoe || (outfit === 'hedgehog' ? mat.hedgeFeet : mat.shoe), hat = o.hat && o.hat.kind ? o.hat : null;
    const skin = o.skin || mat.skin, shirt = o.shirt || mat.shirt, pants = o.pants || mat.pants, robe = o.robe || mat.robe;
    const hog = outfit === 'hedgehog';
    const base = outfit === 'kid' ? skin : outfit === 'wizard' ? robe : det ? skin : hog ? (o.mat || mat.hedgeBody) : (o.mat || mat.buddy);
    const legM = outfit === 'kid' ? pants : det ? felt : base, sleeveM = outfit === 'kid' ? shirt : det ? coat : base, handM = o.gloves ? mat.white : outfit && !hog ? skin : base;   // gloves: a goalkeeper's white gloves (8.12.2026 — new, waiting for approval)
    const meshes = [], handAt = {};
    const chain = (g, parts) => parts.forEach((m, i) => { m.group = g; m.order = i; meshes.push(m); });
    // o.wear (the shop): { hair | pants | shoes | shirt | beard | back | held: { kind, mat } } — see WEAR. Its meshes are tagged .item (LP.item shows one alone)
    const W = o.wear || {}, tag = (slot, l) => { l.forEach(m => { m.item = slot; }); return l; };
    const ball = (p, r, m, sd) => icosphere(0, m, sd).scale(r).move(p[0], p[1], p[2]);
    const rx = (det ? .335 : .37) * H, ry = rx * .9, rz = (det ? .5 : .42) * H, legL = .1 * H, zc = .16 * H + rz + P.bob * H;
    const pieces = slot => ({ H, rx, ry, rz, zc, sd: seed * 37 + 1000, bigHat: !!(pir && pir.hat) || !!(hat && !OPEN_HATS[hat.kind]),
      put: (m, bias, group, order) => { m.bias = bias || 0; if (group != null) { m.group = group; m.order = order || 0; } m.item = slot; meshes.push(m); } });
    const body = pieces('body');
    // legs: two short segments + shoe; a cover hides the hip
    [[-1, 'L'], [1, 'R']].forEach(([s, k]) => {
      // hipF: the hips move forward (× height) so raised legs come out in front of the body (sitting); legLen: longer legs
      const hip = [s * .14 * H, -(P.hipF || 0) * H, zc - rz * .82];
      const ls = P['legSide' + k] == null ? .05 : P['legSide' + k], lL = legL * (P.legLen || 1);
      const knee = limbEnd(hip, P['leg' + k], ls, s, lL), ankle = limbEnd(knee, P['leg' + k] - P['knee' + k], ls, s, lL);
      if (pir && pir.peg === k) { // a wooden leg from the knee to the ground, a cuff at the knee
        chain('leg' + k, [limb(hip, knee, .055 * H, .05 * H, legM, seed * 37 + s), limb(knee, [ankle[0], ankle[1] - .02 * H, Math.max(0, ankle[2] - .06 * H)], .04 * H, .022 * H, mat.wood, seed * 37 + 2 + s, 6),
          ball(knee, .052 * H, mat.woodEnd, seed * 37 + 90 + s), ball(hip, .075 * H, legM, seed * 37 + 92 + s)]);
        return;
      }
      const shoe = icosphere(0, shoeM, seed * 37 + 4 + s).scale(.075 * H, .11 * H, .05 * H).move(ankle[0], ankle[1] - .035 * H, ankle[2] - .01 * H);
      const big = kd => p => { // the special shoes: a quarter bigger around the sole's middle, the toes turned out (so they show from the front)
        const a = s * (kd === 'curl' ? .75 : .3), k = 1.25, x = ankle[0], y = ankle[1], b = ankle[2] - .06 * H, dx = (p[0] - x) * k, dy = (p[1] - y) * k;
        return [x + s * .035 * H + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a), b + (p[2] - b) * k]; };
      let own = W.shoes ? tag('shoes', WEAR.shoes(body, W.shoes.kind, W.shoes.mat, ankle, knee, s, seed * 37 + 1100 + s * 100)).map(m => m.map(big(W.shoes.kind))) : null;
      const cloth = W.pants ? tag('pants', WEAR.leg(body, W.pants.kind, W.pants.mat, hip, knee, ankle, seed * 37 + 1300 + s * 5)) : [];
      // under a robe or a gown only the foot peeks out: the shaft of a boot stays with the leg, behind the cloth
      const hidden = own && ((W.shirt && W.shirt.kind === 'robe') || (W.pants && W.pants.kind === 'gown')), low = m => { const c = [0, 1, 2].map(i => m.v.reduce((a, p) => a + p[i], 0) / m.v.length); return c[2] < ankle[2] + .03 * H || Math.hypot(c[0] - ankle[0], c[1] - ankle[1]) > .12 * H; };
      if (hidden) chain('foot' + k, own.filter(low));
      if (hidden) own = own.filter(m => !low(m));
      chain('leg' + k, [limb(hip, knee, .055 * H, .05 * H, legM, seed * 37 + s), limb(knee, ankle, .05 * H, .045 * H, legM, seed * 37 + 2 + s)].concat(own ? [] : [shoe],
        [ball(knee, .052 * H, legM, seed * 37 + 90 + s), ball(hip, .075 * H, legM, seed * 37 + 92 + s)], W.pants && W.pants.kind === 'shorts' ? (own || []).concat(cloth) : cloth.concat(own || [])));
    });
    // the head-body
    const egg = icosphere(Math.max(d, outfit === 'kid' && pir && pir.rows ? 2 : 1), base, seed * 37 + 10).jitter(.03, rng(seed * 37 + 11)).scale(rx, ry, rz).move(0, 0, zc);
    if (!outfit) egg.patch = { mat: o.faceMat || mat.buddyFace, dir: [0, -1, .15], th: .66 }; // light face oval
    if (outfit === 'wizard') egg.patch = { mat: skin, dir: [0, -1, .3], th: .62 };
    if (hog) egg.patch = { mat: o.faceMat || mat.hedgeFace, dir: [0, -1, -.1], th: .6 };
    if (outfit === 'kid') egg.bands = [{ z: zc - rz * .66, mat: pants }, { z: zc - rz * .24, mat: shirt }]; // clothes as bands below the face
    if (outfit === 'kid' && pir && pir.stripes) egg.bands = pir.rows // the shop's striped shirt (pir.rows): two stripes on a finer egg
      ? [{ z: zc - rz * .66, mat: pants }, { z: zc - rz * .57, mat: pir.stripes }, { z: zc - rz * .47, mat: shirt }, { z: zc - rz * .37, mat: pir.stripes }, { z: zc - rz * .24, mat: shirt }]
      : [{ z: zc - rz * .66, mat: pants }, { z: zc - rz * .53, mat: shirt }, { z: zc - rz * .4, mat: pir.stripes }, { z: zc - rz * .24, mat: shirt }];
    if (det) egg.bands = [{ z: zc - rz * .22, mat: coat }];
    meshes.push(egg);
    let tip = null;
    if (trench) { // the coat (the detective's, or the kid's shop coat — o.trench): a skirt that widens down, a belt with a buckle, collar wings, buttons
      const z1 = zc - rz * .3, z0 = .13 * H + P.bob * H, rB = rx * .99, sd = seed * 37 + 200;
      const put = (m, k) => { m.group = 'coat'; m.order = k; m.bias = rz * .3; meshes.push(m); };
      const zb = z1 - (z1 - z0) * .3, rb = rB + (rx * 1.14 - rB) * .3;
      put(drum(9, [[rx * 1.14, z0], [rB, z1]], coat, sd, rng(sd), null, null, { ry: .9, clean: true, offAll: .25 }), 0);
      put(noCaps(drum(9, [[rb * 1.04, zb - .04 * H], [rb * 1.02, zb + .04 * H]], felt, sd + 1, rng(sd), null, null, { ry: .9, clean: true, offAll: .25 })), 1);
      put(box(.1 * H, .03 * H, .1 * H, mat.gold, sd + 2, .1).move(0, -rb * .95, zb - .05 * H), 2);
      [-1, 1].forEach((sx, i) => put(icosphere(0, felt, sd + 4 + i).scale(.024 * H).move(sx * .1 * H, -rx * 1.02, zb - .12 * H), 3));
      if (det && !lady) put(limb([0, -ry * .97, zc - rz * .18], [0, -rb * .95, zb + .05 * H], .05 * H, .035 * H, mat.flag, sd + 8, 5), 3); // tie
      // lapels: two wings from the chin outward, standing up at the cheeks
      [-1, 1].forEach((sx, i) => {
        const L = new Mesh(coat, sd + 10 + i), v = [[.06, -1.04, -.5], [.46, -.93, -.06], [1.0, -.5, .1], [1.0, -.62, -.3], [.2, -1.02, -.16]].map(q => L.add([sx * q[0] * rx, q[1] * ry * 1.02, zc + q[2] * rz]));
        L.tri(v[0], v[4], v[3]).tri(v[4], v[1], v[3]).tri(v[1], v[2], v[3]); L.center = [0, 0, zc]; put(L, 4);
      });
    }
    // arms: short, from the sides at mid height; sleeve + forearm + hand
    [[-1, 'L'], [1, 'R']].forEach(([s, k]) => {
      const sh = [s * rx * .9, 0, zc - rz * .2];
      const el = limbEnd(sh, P['arm' + k], P['side' + k] + .35, s, .1 * H * (P.armLen || 1)); // armLen: arms stretched to cast a spell (magicduel)
      const wr = limbEnd(el, P['arm' + k] + P['elbow' + k], P['side' + k] + .35 + (P['elbowSide' + k] || 0), s, .09 * H * (P.armLen || 1));
      const hd = norm(sub(wr, el)), hand = icosphere(0, handM, seed * 37 + 14 + s).scale((o.gloves ? .074 : .055) * H).move(wr[0] + hd[0] * .02 * H, wr[1] + hd[1] * .02 * H, wr[2] + hd[2] * .02 * H);
      handAt[k] = [wr[0] + hd[0] * .02 * H, wr[1] + hd[1] * .02 * H, wr[2] + hd[2] * .02 * H];
      // sleeve, forearm, covers; then a held object over the elbow (it folds forward); the hand last, gripping it
      const parts = [limb(sh, el, .05 * H, .045 * H, sleeveM, seed * 37 + 20 + s), limb(el, wr, .04 * H, .036 * H, outfit === 'kid' ? skin : sleeveM, seed * 37 + 22 + s),
        ball(el, .047 * H, sleeveM, seed * 37 + 94 + s), ball(sh, .065 * H, sleeveM, seed * 37 + 96 + s)];
      if (o.only === 'shirt') tag('shirt', [parts[0], parts[2], parts[3]]);
      if (W.shirt) parts.push.apply(parts, tag('shirt', WEAR.sleeve(body, W.shirt.kind, W.shirt.mat, el, wr, sh, seed * 37 + 1320 + s * 5)));
      if (W.held && k === 'L' && !handBusy(o.pose)) body.turn = o.rot, parts.push.apply(parts, tag('held', WEAR.held(body, W.held.kind, W.held.mat, handAt.L, s, seed * 37 + 1340)));
      if (outfit === 'wizard' && k === 'R') { // staff in the right hand, gem on top
        const top = [wr[0], wr[1] - .03 * H, Math.max(wr[2] + .5 * H, 1.1 * H)];
        parts.push(limb([wr[0], wr[1] - .03 * H, 0], top, .025 * H, .02 * H, mat.wood, seed * 37 + 40, 5));
        parts.push(icosphere(0, mat.gemBlue, seed * 37 + 41).scale(.06 * H, .06 * H, .08 * H).move(top[0], top[1], top[2] + .05 * H));
      }
      if (det && k === 'R' && !pir) { // flashlight: dark body, brass head, a bright glass
        const at = q => [wr[0] + hd[0] * q * H, wr[1] + hd[1] * q * H - .02 * H, wr[2] + hd[2] * q * H];
        parts.push(limb(at(-.05), at(.17), .035 * H, .035 * H, mat.dark, seed * 37 + 44, 6));
        parts.push(limb(at(.15), at(.26), .036 * H, .07 * H, mat.gold, seed * 37 + 45, 7, mat.lampLight));
        tip = at(.26);
      }
      parts.push(hand);
      chain('arm' + k, parts);
    });
    if (!outfit) [-1, 0, 1].forEach((k, i) => { // tuft: three little leaves
      const b = [k * .04 * H, .02 * H, zc + rz * .95], tip = [k * .12 * H, .03 * H - (k ? 0 : .02 * H), zc + rz + .13 * H - Math.abs(k) * .03 * H];
      const leaf = limb(b, tip, .035 * H, .006 * H, base, seed * 37 + 30 + i, 4); leaf.bias = H * .1; meshes.push(leaf);
    });
    ['hair', 'pants', 'shirt', 'beard', 'back'].forEach(k => { if (W[k]) WEAR[k](pieces(k), W[k].kind, W[k].mat); });
    if (outfit === 'kid' && !W.hair) { // hair cap: low at the back, a fringe high above the eyes
      const hairM = icosphere(Math.max(d, 1), o.hair || mat.hair, seed * 37 + 50).jitter(.05, rng(seed * 37 + 51));
      const cut = new Set();
      hairM.v = hairM.v.map((p, i) => { const z0 = .3 - .42 * p[1]; if (p[2] < z0) { cut.add(i); return [p[0], p[1], z0]; } return p; });
      hairM.f = hairM.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
      hairM.center = [0, 0, 0];
      hairM.scale(rx * 1.05, ry * 1.06, rz * 1.04).move(0, ry * .03, zc);
      hairM.bias = rz * .6; meshes.push(hairM);
      if (!hat && !(pir && pir.hat)) [[-.06, .05, .18], [.05, .08, .14]].forEach(([x, y, h], i) => { // cowlick
        const tf = limb([x * H, y * H, zc + rz * .9], [x * H * 2.2, y * H + .05 * H, zc + rz + h * H], .05 * H, .006 * H, o.hair || mat.hair, seed * 37 + 52 + i, 4);
        tf.bias = rz * .7; meshes.push(tf);
      });
    }
    if (hog) { // the spiny cap: a purple shell cut low at the back and high over the face, spines on it pointing out and back
      const sm = o.spine || mat.hedgeSpine, cutZ = p => -.01 - (p[1] > 0 ? .97 : .59) * p[1], sd = seed * 37 + 300, rand = rng(sd);
      const cap = icosphere(Math.max(d, 1), sm, sd).jitter(.04, rng(sd + 1)), cut = new Set();
      // whole triangles only: one that crosses the cut line is dropped (bending it to the line left slivers over the face, under the eyes)
      cap.v.forEach((p, i) => { if (p[2] < cutZ(p) - .1) cut.add(i); });
      cap.f = cap.f.filter(f => !(cut.has(f[0]) || cut.has(f[1]) || cut.has(f[2])));
      cap.center = [0, 0, 0]; cap.scale(rx * 1.04, ry * 1.05, rz * 1.03).move(0, ry * .02, zc); cap.bias = rz * .6; meshes.push(cap);
      const N = 150, ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        const z = 1 - (i + .5) / N * 2, rr = Math.sqrt(1 - z * z), a = i * ga, p = [Math.cos(a) * rr, Math.sin(a) * rr, z];
        if (p[2] < cutZ(p) + .1) continue;
        const b = [p[0] * rx * 1.0, p[1] * ry * 1.0, zc + p[2] * rz * 1.0], n = norm([p[0] / rx, p[1] / ry, p[2] / rz]);
        const dir = norm([n[0] * 1.1, n[1] + .4, n[2] + (p[2] < -.3 ? -.05 : .25) + (p[1] < -.3 ? .35 : 0)]), L = (.12 + rand() * .06) * H * (p[1] < -.3 ? .75 : 1);
        const sp = limb(b, [b[0] + dir[0] * L, b[1] + dir[1] * L, b[2] + dir[2] * L], .05 * H, .004 * H, sm, sd + 10 + i, 4);
        sp.bias = rz * .6 + p[2] * rz * .1; meshes.push(sp);
      }
      [-1, 1].forEach((sx, i) => { // little round ears peeking out of the spines
        const ear = icosphere(0, mat.hedgeFeet, sd + 200 + i).scale(.065 * H, .035 * H, .07 * H).move(sx * rx * .8, -ry * .3, zc + rz * .5);
        ear.bias = rz * .7; meshes.push(ear);
      });
      const s0 = [0, -ry * .78, zc - rz * .1], s1 = [0, -ry * 1.62, zc - rz * .2];
      const snout = limb(s0, s1, .14 * H, .05 * H, o.faceMat || mat.hedgeFace, sd + 210, 6); snout.bias = rz * .9; meshes.push(snout);
      const nose = icosphere(0, mat.hedgeFeet, sd + 211).scale(.075 * H, .06 * H, .062 * H).move(s1[0], s1[1] - .015 * H, s1[2] + .015 * H); nose.bias = rz; meshes.push(nose);
    }
    // the bandana's knot and tails hang at the back: sorted by depth with the head (in the 'hat' group they were drawn over the face)
    if (pir && pir.hat) pirateHat(pir.hat, pir.hatMat || mat.dark, pir.trim || mat.gold, { rx, ry, rz, zc, y: 0 }, seed).forEach((m, i) => { if (pir.hat === 'bandana' && !m.overFace) { m.bias = 0; meshes.push(m); return; } m.group = 'hat'; m.order = i; m.bias = rz * 1.3; meshes.push(m); });
    else if (hat) hatMeshes(hat, H, rx, ry, rz, zc, seed).forEach((m, i) => { m.group = 'hat'; m.order = i; m.bias = rz * 1.2; m.item = 'hat'; meshes.push(m); });
    if (outfit === 'wizard') {
      const beard = limb([0, -ry * .8, zc - rz * .12], [0, -ry * .98, zc - rz * 1.05], .19 * H, .01 * H, o.beard || mat.white, seed * 37 + 60, 7);
      beard.bias = rz * .5; meshes.push(beard);
      const hb = zc + rz * .74;
      const brim = cylinder(10, .95, robe, seed * 37 + 61).scale(.46 * H, .42 * H, .035 * H).move(0, ry * .05, hb);
      const hat = cone(7, robe, seed * 37 + 62, rng(seed * 37 + 63), .55).scale(.27 * H, .25 * H, .62 * H)
        .map(p => [p[0], p[1] + Math.pow(p[2] / (.62 * H), 2) * .2 * H, p[2]]).move(0, ry * .05, hb);
      brim.bias = rz * 1.2; hat.bias = rz * 1.3; meshes.push(brim, hat);
    }
    if (det) {
      // moustache: two thick tapered wings (wiggles while he talks)
      const tk = o.talk || 0, mz = zc + (.025 + tk * .015) * H, sd = seed * 37 + 230;
      if (lady) { // long copper hair under the fedora: high over the face, down to the shoulders at the sides and the back; two locks frame the face
        const hm = o.hair || mat.ladyHair, hairM = icosphere(Math.max(d, 1), hm, sd + 40).jitter(.05, rng(sd + 41)), cut = new Set();
        hairM.v = hairM.v.map((p, i) => { const z0 = p[1] < 0 ? -.55 - 1.2 * p[1] : -.55 - .35 * p[1]; if (p[2] < z0) { cut.add(i); return [p[0], p[1], z0]; } return p; });
        hairM.f = hairM.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
        hairM.center = [0, 0, 0]; hairM.scale(rx * 1.08, ry * 1.08, rz * 1.03).move(0, ry * .04, zc); hairM.bias = rz * .6; meshes.push(hairM);
        [-1, 1].forEach((sx, i) => { const lk = limb([sx * rx * .78, -ry * .6, zc + rz * .5], [sx * rx * 1.0, -ry * .48, zc - rz * .42], .085 * H, .04 * H, hm, sd + 42 + i, 5); lk.bias = rz * .8; meshes.push(lk); });
      }
      if (!lady) [-1, 1].forEach((sx, i) => {
        const w = limb([sx * .012 * H, -ry * 1.02, mz], [sx * .2 * H, -ry * .9, mz - (.055 - .02 * tk) * H], .062 * H, .014 * H, o.hair || mat.hair, sd + i, 5);
        w.group = 'stache'; w.order = (sx > 0) === ((o.rot || 0) >= 0) ? 0 : 1; w.bias = rz * .9; meshes.push(w);   // the far wing under the near one
      });
      const nose = icosphere(0, skin, sd + 3).scale(.05 * H, .05 * H, .045 * H).move(0, -ry * 1.07, mz + .075 * H); nose.group = 'stache'; nose.order = 3; nose.bias = rz * .9; meshes.push(nose);
      // fedora: a wide brim (dips at the front), a band, a crown with a crease
      if (!(pir && pir.hat)) {
      fedora(H, 1, ry, zc + rz * .6, felt, mat.gemRed, sd + 5).forEach((m, k) => { m.group = 'hat'; m.order = k; m.bias = rz * 1.3; meshes.push(m); });
      }
    }
    if (o.only === 'shirt') { // a shirt on its own: the part of the body it covers
      const q = z => rx * Math.sqrt(1 - ((z - zc) / rz) ** 2), zs = [-.68, -.46, -.22].map(k => zc + k * rz), torso = drum(12, zs.map(z => [q(z), z]), shirt, seed * 37 + 1400, rng(3), null, null, { ry: .9, clean: true });
      torso.item = 'shirt'; torso.center = [0, 0, zc]; meshes.push(torso);
    }
    const obj = place(o.only ? meshes.filter(m => m.item === o.only) : meshes, Object.assign({ rot: 0 }, o), .3 * H, { ordered: 'depth' });
    { const r = o.rot || 0, c = Math.cos(r), sn = Math.sin(r); obj.hands = {}; // obj.hands.L / .R: each hand in the world (something held is drawn there)
      Object.keys(handAt).forEach(k => { const q = handAt[k]; obj.hands[k] = [q[0] * c - q[1] * sn + obj.x, q[0] * sn + q[1] * c + obj.y, q[2] + obj.z]; }); }
    if (det) {
      obj.front = { group: 'armR', ref: egg, margin: rx * 2 };
      const r = o.rot || 0, c = Math.cos(r), sn = Math.sin(r);
      if (tip) obj.tip = [tip[0] * c - tip[1] * sn + obj.x, tip[0] * sn + tip[1] * c + obj.y, tip[2] + obj.z];
    }
    if (o.only) return obj; // an item alone has no face
    if (W.held) obj.front = { group: 'armL', ref: egg, margin: rx * .3 };
    if (outfit === 'wizard') obj.front = { group: 'armR', ref: egg, margin: rx * .3 };
    const r = o.rot || 0;
    obj.face = { c: [obj.x, obj.y, obj.z + zc], r: rx, browColor: lady ? '#5a2010' : det ? '#241a14' : outfit === 'wizard' ? '#f4f5f6' : hog ? '#3a1660' : outfit === 'kid' ? (o.browColor || '#3a271b') : '#4a1216', glasses: o.glasses, k: [.9, 1, rz / rx], f: [Math.sin(r), -Math.cos(r), 0], u: [Math.cos(r), Math.sin(r), 0],
      style: 'buddy', eyeK: 1.4, lashes: lady || o.lashes, patch: pir && pir.patch, patchColor: pir && pir.patchColor, hatOn: !!(hat || (pir && pir.hat) || det || outfit === 'wizard'), noMouth: outfit === 'wizard' || hog || !!(W.beard && W.beard.kind === 'long'), noCheeks: hog, ring: hog ? '#4a2c1e' : undefined, mouthUp: det ? -.12 : W.beard ? -.2 : undefined, brows: o.brows, gaze: o.gaze, blink: o.blink, talk: o.talk,
      expr: o.expression || (det ? 'squint' : null) || poseExpression[o.pose || 'stand'] || 'happy' };
    return obj;
  };

  // the hedgehog (test): a buddy in the 'hedgehog' outfit — walks on two legs, all the poses and the face life
  make.hedgehog = o => make.buddy(Object.assign({ size: 110 }, o, { outfit: 'hedgehog' }));

  // flat face layer on the low-poly head (eyes, brows, mouth, cheeks)
  // a pirate's eye patch: two straps tied at its upper edges (one to the side of the head, one up over the forehead toward
  // inner), then the patch over their ends, with a small shine. c = the eye, rx/ry = the patch, s = the face's scale
  const HAT_STRAP = .5;
  function patchSvg(c, rx, ry, s, inner, color, hatK) { // color: the patch's own colour (the shop's patch); the straps stay dark
    // hatK: under a hat the strap over the forehead ends where the hat begins (× its length) — the patch is under the hat
    const f1 = n => n.toFixed(1), K = '#1c1d21', P = color || K, w = f1(s * .05);
    const line = (x1, y1, x2, y2) => `<path d="M${f1(x1)},${f1(y1)} L${f1(x2)},${f1(y2)}" fill="none" stroke="${K}" stroke-width="${w}" stroke-linecap="round"/>`;
    return line(c[0] - inner * rx * .85, c[1] - ry * .45, c[0] - inner * (rx + s * .3), c[1] - ry * .2 - s * .12)
      + line(c[0] + inner * rx * .55, c[1] - ry * .8, c[0] + inner * (rx * .55 + s * .42 * (hatK || 1)), c[1] - ry * .8 - s * .5 * (hatK || 1))
      + `<ellipse cx="${f1(c[0])}" cy="${f1(c[1])}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${P}"/><ellipse cx="${f1(c[0] - rx * .32)}" cy="${f1(c[1] - ry * .38)}" rx="${f1(rx * .28)}" ry="${f1(ry * .16)}" fill="${color ? '#ffffff' : '#474a52'}" opacity="${color ? .35 : 1}"/>`;
  }
  function face(obj, cam) {
    const F = obj.face; if (!F) return '';
    const toCam = [0, -Math.cos(cam.a), Math.sin(cam.a)];
    const style = F.style || 'kid';
    if ((style === 'kid' || style === 'buddy') && dot(F.f, toCam) < .15) return ''; // facing away
    // a point on the head surface (head ellipsoid radii = F.r × F.k); .vis = it faces the camera
    const K = F.k || [.93, 1, 1.02];
    const at = (fw, sd, up) => {
      const n0 = norm([fw, sd, up]), k = [n0[0] * K[0], n0[1] * K[1], n0[2] * K[2]];
      const v = norm([F.f[0] * fw / K[0] + F.u[0] * sd, F.f[1] * fw / K[0] + F.u[1] * sd, up / K[2]]);
      const q = project([F.c[0] + (F.f[0] * k[0] + F.u[0] * k[1]) * F.r, F.c[1] + (F.f[1] * k[0] + F.u[1] * k[1]) * F.r, F.c[2] + k[2] * F.r], cam);
      q.vis = dot(v, toCam) > .2; return q;
    };
    const s = F.r * cam.s, E = '#2b2f33', R = '#8a2f35';
    const EYE = F.eye || { kid: [.93, .36, .06], buddy: [.92, .33, .2], animal: [.62, .78, .22], monster: [.85, .45, .22], cyclops: [.97, 0, .12], spider: [.88, .42, .14] }[style];
    const both = [at(EYE[0], -EYE[1], EYE[2]), at(EYE[0], EYE[1], EYE[2])], m = at(.95, 0, F.glasses && F.glasses.kind === 'eye' ? -.26 : F.mouthUp != null ? F.mouthUp : style === 'monster' ? -.3 : style === 'cyclops' ? -.42 : style === 'buddy' ? -.12 : -.36);
    // the shop's one big eye (glasses kind 'eye'): the two eyes become one in the middle, the item's colour is the iris
    const one = F.glasses && F.glasses.kind === 'eye' ? at(.95, 0, .2) : null, eyes = one ? [one].filter(e => e.vis) : both.filter(e => e.vis);
    if (one) { one.inner = 1; F.eyeK = 1.75; F.ring = '#7a4a34'; F.iris = F.glasses.color; }
    both.forEach((e, i) => { e.inner = Math.sign(both[1 - i][0] - e[0]) || 1; });
    const f1 = n => n.toFixed(1);
    const P = (d, w, fill) => `<path d="${d}" fill="${fill || 'none'}" stroke="${fill ? 'none' : E}" stroke-width="${f1(s * (w || .055))}" stroke-linecap="round" stroke-linejoin="round"/>`;
    // optional life: gaze [x, y] in -1..1 moves the pupils (frames and brows stay), blink closes the eyes, talk 0..1 opens the mouth
    const gz = F.gaze ? [F.gaze[0] * s * .075, F.gaze[1] * s * .06] : [0, 0];
    const dotEye = (e, k) => F.blink ? P(`M${f1(e[0] - s * .1 * k)},${f1(e[1])} Q${f1(e[0])},${f1(e[1] + s * .06)} ${f1(e[0] + s * .1 * k)},${f1(e[1])}`)
      : (k *= F.eyeK || 1, (F.ring ? `<ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(s * .14 * k)}" ry="${f1(s * .17 * k)}" fill="#fff8e8" stroke="${F.ring}" stroke-width="${f1(s * .055 * k)}"/><ellipse cx="${f1(e[0] + gz[0])}" cy="${f1(e[1] + gz[1])}" rx="${f1(s * .095 * k)}" ry="${f1(s * .12 * k)}" fill="${F.iris || '#4fb0d6'}"/>` : '') + (e = [e[0] + gz[0], e[1] + gz[1]], `<ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(s * (F.ring ? .055 : .085) * k)}" ry="${f1(s * (F.ring ? .075 : .125) * k)}" fill="${E}"/><circle cx="${f1(e[0] + s * .03 * k)}" cy="${f1(e[1] - s * .045 * k)}" r="${f1(s * .03 * k)}" fill="#fff"/>`));
    const cheeks = F.noCheeks ? '' : eyes.map(e => `<ellipse cx="${f1(e[0])}" cy="${f1(e[1] + s * .2)}" rx="${f1(s * .1)}" ry="${f1(s * .06)}" fill="#ff7b7b" opacity=".45"/>`).join('');
    // innerUp > 0: inner end raised (worried/sad); < 0: lowered (angry)
    const brow = (e, innerUp, lift) => P(`M${f1(e[0] - e.inner * s * .1)},${f1(e[1] - s * (lift - innerUp))} L${f1(e[0] + e.inner * s * .1)},${f1(e[1] - s * (lift + innerUp))}`, .045);
    // BIG thick brows: a tapered, slightly arched wedge, thick at the inner end. Their shape carries the expression.
    // innerUp > 0 raises the inner end (worried, sad), < 0 lowers it (angry); lift = height above the eye; arch = bow
    const kE = F.eyeK || 1, BC = F.browColor || E;
    const bigBrow = (e, innerUp, lift, arch, k, color) => {
      k = (k || 1) * kE;
      // optional life: F.brows = [tilt, lift] for both, or [[tilt, lift], [tilt, lift]] one by one (added to the expression)
      const bo = F.brows ? (Array.isArray(F.brows[0]) ? F.brows[e.inner < 0 ? 1 : 0] : F.brows) : null;
      if (bo) { innerUp += bo[0]; lift += bo[1]; }
      const w = s * .21 * k, t0 = s * .07 * k, t1 = s * .15 * k, o0 = e[0] - e.inner * w, i0 = e[0] + e.inner * w * .85;
      const yo = e[1] - s * (lift - innerUp) * kE, yi = e[1] - s * (lift + innerUp) * kE, cx = (o0 + i0) / 2, cy = (yo + yi) / 2 - s * arch * kE;
      const d = `M${f1(o0)},${f1(yo)} Q${f1(cx)},${f1(cy)} ${f1(i0)},${f1(yi)} L${f1(i0)},${f1(yi + t1)} Q${f1(cx)},${f1(cy + (t0 + t1) * .5)} ${f1(o0)},${f1(yo + t0)} Z`;
      return `<path d="${d}" fill="${color || BC}" stroke="${color || BC}" stroke-width="${f1(s * .025 * k)}" stroke-linejoin="round"/>`;
    };
    // per expression: [innerUp, lift, arch]
    const BROW = { happy: [0, .3, .07], joy: [-.01, .37, .12], surprised: [.03, .46, .12], scared: [.13, .37, .03], sad: [.12, .29, -.01] };
    const brows = (key, k) => { const b = BROW[key] || BROW.happy; return eyes.map(e => bigBrow(e, b[0], b[1], b[2], k)).join(''); };
    if (!m.vis && !eyes.length) return '';
    let out = '';
    if (style === 'animal') return `<g class="face">${eyes.map(e => dotEye(e, .85) + bigBrow(e, .03, .24, .05, .75, '#2b2f33')).join('')}</g>`;
    if (style === 'cyclops') {
      const e = both[0]; if (!e.vis) return '';
      // optional life, as in the other characters: gaze moves the iris, blink shuts the lid, talk opens the mouth, brows
      // [[tilt, lift] left, right] tip the one wide brow; expr 'joy' smiles wide, 'surprised' shrinks the iris, 'sad' turns the mouth
      const X = F.expr, gx = gz[0] * 1.45, gy = gz[1] * 1.7, ir = X === 'surprised' ? .8 : 1;
      out += `<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="${f1(s * .32)}" fill="#fff"/><circle cx="${f1(e[0] + gx)}" cy="${f1(e[1] + s * .03 + gy)}" r="${f1(s * .19 * ir)}" fill="#7b3fd1"/>`;
      out += `<circle cx="${f1(e[0] + gx)}" cy="${f1(e[1] + s * .04 + gy)}" r="${f1(s * .1 * ir)}" fill="${E}"/><circle cx="${f1(e[0] + s * .07 + gx)}" cy="${f1(e[1] - s * .06 + gy)}" r="${f1(s * .055)}" fill="#fff"/>`;
      if (F.patch) out += patchSvg(e, s * .36, s * .36, s, 1); // a pirate: the one eye under a patch
      else if (F.blink) out += `<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="${f1(s * .335)}" fill="#43bb6c"/>` + P(`M${f1(e[0] - s * .27)},${f1(e[1] + s * .04)} Q${f1(e[0])},${f1(e[1] + s * .2)} ${f1(e[0] + s * .27)},${f1(e[1] + s * .04)}`, .05);
      if (m.vis) {
        const w = X === 'joy' ? .2 : .13, dip = X === 'joy' ? .2 : X === 'sad' || X === 'angry' ? -.1 : .12;
        out += F.talk ? `<ellipse cx="${f1(m[0])}" cy="${f1(m[1] + s * .04)}" rx="${f1(s * .13)}" ry="${f1(s * (.03 + .12 * F.talk))}" fill="${R}"/>`
          : P(`M${f1(m[0] - s * w)},${f1(m[1] - s * .02)} Q${f1(m[0])},${f1(m[1] + s * dip)} ${f1(m[0] + s * w)},${f1(m[1] - s * .02)}`, .05);
      }
      { const w = s * .4, y = e[1] - s * .46, t = s * .13; // one wide brow
        const bo = F.brows ? (Array.isArray(F.brows[0]) ? F.brows : [F.brows, F.brows]) : null, L = bo ? -s * bo[0][1] : 0, Rr = bo ? -s * bo[1][1] : 0, Md = (L + Rr) / 2 - (bo ? s * (bo[0][0] + bo[1][0]) * .5 : 0) + (X === 'angry' ? s * .17 : 0);
        out += `<path d="M${f1(e[0] - w)},${f1(y + t * .4 + L)} Q${f1(e[0])},${f1(y - s * .12 + Md)} ${f1(e[0] + w)},${f1(y + t * .4 + Rr)} L${f1(e[0] + w * .9)},${f1(y + t * 1.1 + Rr)} Q${f1(e[0])},${f1(y - s * .12 + t * 1.4 + Md)} ${f1(e[0] - w * .9)},${f1(y + t * 1.1 + L)} Z" fill="#124d2c" stroke="#124d2c" stroke-width="${f1(s * .02)}" stroke-linejoin="round"/>`; }
      return `<g class="face">${out}</g>`;
    }
    if (style === 'spider') {
      // three yellow eyes in an arc (the middle one bigger and higher) with slit pupils that follow the gaze, angry brows,
      // a grumpy mouth between the fangs that opens with the roar
      const E3 = [at(.88, -.42, .14), at(.96, 0, .36), at(.88, .42, .14)], gx = gz[0] * 1.2, gy = gz[1] * 1.2;
      E3.forEach((e, i) => { e.inner = i === 1 ? 1 : Math.sign(E3[1][0] - e[0]) || 1; });
      E3.forEach((e, i) => {
        if (!e.vis) return;
        const k = i === 1 ? 1.45 : 1.15, rx = s * .12 * k, ry = s * .105 * k;
        if (F.blink) { out += P(`M${f1(e[0] - rx)},${f1(e[1])} Q${f1(e[0])},${f1(e[1] + ry)} ${f1(e[0] + rx)},${f1(e[1])}`, .05); return; }
        out += `<ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(rx)}" ry="${f1(ry)}" fill="#ffd23f"/><ellipse cx="${f1(e[0] + gx)}" cy="${f1(e[1] + gy)}" rx="${f1(s * .03 * k)}" ry="${f1(s * .085 * k)}" fill="${E}"/>`;
      });
      E3.forEach((e, i) => { if (e.vis && i !== 1) out += bigBrow(e, -.13, .2, 0, .85, '#1f1030'); });
      if (E3[1].vis) { const e = E3[1], w = s * .17, y = e[1] - s * .2; out += `<path d="M${f1(e[0] - w)},${f1(y - s * .05)} L${f1(e[0])},${f1(y + s * .03)} L${f1(e[0] + w)},${f1(y - s * .05)}" fill="none" stroke="#1f1030" stroke-width="${f1(s * .07)}" stroke-linecap="round" stroke-linejoin="round"/>`; }
      const mo = at(.95, 0, -.42);
      if (mo.vis) out += F.roar > .05 ? `<ellipse cx="${f1(mo[0])}" cy="${f1(mo[1])}" rx="${f1(s * .12)}" ry="${f1(s * (.03 + .1 * F.roar))}" fill="${R}"/>`
        : P(`M${f1(mo[0] - s * .1)},${f1(mo[1] + s * .03)} Q${f1(mo[0])},${f1(mo[1] - s * .05)} ${f1(mo[0] + s * .1)},${f1(mo[1] + s * .03)}`, .05);
      return `<g class="face">${out}</g>`;
    }
    if (style === 'monster') {
      out += eyes.map(e => `<ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(s * .1)}" ry="${f1(s * .085)}" fill="#ffd23f"/><ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(s * .028)}" ry="${f1(s * .07)}" fill="${E}"/>`).join('');
      out += eyes.map(e => bigBrow(e, -.12, .17, 0, .95, '#1f1030')).join('');
      const Mo = F.mouth;
      if (Mo) {
        // a corner shows only when its side of the snout faces the camera (profile → half a mouth)
        const side = sgn => dot([F.u[0] * sgn, F.u[1] * sgn, 0], toCam) > -.25;
        const top = [side(-1) ? Mo.L : null, Mo.tip, side(1) ? Mo.R : null].filter(Boolean);
        const down = (p, k) => [p[0], p[1], p[2] - Mo.drop * k];
        const kOf = p => (p === Mo.tip ? 1 : .35); // the jaw opens most at the front
        const P2 = p => { const q = project(p, cam); return f1(q[0]) + ',' + f1(q[1]); };
        const lower = top.slice().reverse().map(p => down(p, kOf(p)));
        out += `<polygon points="${top.concat(lower).map(P2).join(' ')}" fill="${R}"/>`;
        // teeth hang from the upper line
        let teeth = '';
        for (let i = 0; i < top.length - 1; i++) {
          const a = top[i], b = top[i + 1], n = 3;
          for (let j = 0; j < n; j++) {
            const t0 = j / n, t1 = (j + 1) / n, at3 = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
            const p0 = at3(t0 + .05), p1 = at3(t1 - .05), pm = down(at3((t0 + t1) / 2), .45);
            teeth += `<polygon points="${P2(p0)} ${P2(p1)} ${P2(pm)}" fill="#fff"/>`;
          }
        }
        out += teeth;
      }
      return `<g class="face">${out}</g>`;
    }
    // glasses: flat frames over the eyes (kind round | square), lightly tinted so the expression still reads
    const glasses = () => {
      const G = F.glasses; if (!G || !G.kind || G.kind === 'eye' || G.kind === 'mask' || !eyes.length) return '';
      const c = G.color || '#33373b', r = s * .25, w = `fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="${f1(s * .075)}" stroke-linejoin="round"`;
      const line = (x1, y1, x2, y2) => `<path d="M${f1(x1)},${f1(y1)} L${f1(x2)},${f1(y2)}" fill="none" stroke="${c}" stroke-width="${f1(s * .075)}" stroke-linecap="round"/>`;
      let g = '';
      eyes.forEach(e => {
        g += G.kind === 'sun' ? `<path d="M${f1(e[0] - r * 1.15)},${f1(e[1] - r * .75)} h${f1(r * 2.3)} q${f1(r * .1)},${f1(r * 1.75)} ${f1(-r * 1.15)},${f1(r * 1.75)} t${f1(-r * 1.15)},${f1(-r * 1.75)} Z" fill="#23262d" stroke="${c}" stroke-width="${f1(s * .085)}" stroke-linejoin="round"/><path d="M${f1(e[0] - r * .7)},${f1(e[1] - r * .4)} L${f1(e[0] - r * .1)},${f1(e[1] - r * .4)} L${f1(e[0] - r * .55)},${f1(e[1] + r * .3)} Z" fill="#fff" opacity=".28"/>`
          : G.kind === 'square' ? `<rect x="${f1(e[0] - r * 1.05)}" y="${f1(e[1] - r * .85)}" width="${f1(r * 2.1)}" height="${f1(r * 1.75)}" rx="${f1(s * .07)}" ${w}/>`
          : `<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="${f1(r)}" ${w}/>`;
        const x = e[0] - e.inner * r * 1.05; g += line(x, e[1] - r * .25, x - e.inner * s * .16, e[1] - r * .35);
      });
      if (eyes.length === 2) { const a = eyes[0], b = eyes[1]; g += line(a[0] + a.inner * r, a[1], b[0] + b.inner * r, b[1]); }
      return g;
    };
    // a hero's mask: a coloured band under the eyes, with pointed ends and light eye holes
    if (F.glasses && F.glasses.kind === 'mask' && eyes.length) {
      const c = F.glasses.color || '#33373b', far = shade(c, .72), h = s * .27;
      eyes.forEach(e => { const o = -e.inner; out += `<path d="M${f1(e[0] - o * s * .36)},${f1(e[1] - h * .55)} Q${f1(e[0])},${f1(e[1] - h * 1.35)} ${f1(e[0] + o * s * .42)},${f1(e[1] - h * 1.5)} Q${f1(e[0] + o * s * .36)},${f1(e[1] + h * .6)} ${f1(e[0])},${f1(e[1] + h)} Q${f1(e[0] - o * s * .24)},${f1(e[1] + h * .9)} ${f1(e[0] - o * s * .36)},${f1(e[1] + h * .3)} Z" fill="${c}" stroke="${far}" stroke-width="${f1(s * .03)}" stroke-linejoin="round"/><ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(s * .18)}" ry="${f1(s * .2)}" fill="#fff"/>`; });
    }
    switch (F.expr) {
      case 'joy':
        out += eyes.map(e => P(`M${f1(e[0] - s * .1 * kE)},${f1(e[1] + s * .03)} Q${f1(e[0])},${f1(e[1] - s * .13 * kE)} ${f1(e[0] + s * .1 * kE)},${f1(e[1] + s * .03)}`)).join('') + brows('joy');
        if (!F.noMouth) out += P(`M${f1(m[0] - s * .2)},${f1(m[1] - s * .07)} Q${f1(m[0])},${f1(m[1] + s * .32)} ${f1(m[0] + s * .2)},${f1(m[1] - s * .07)} Z`, 0, R)
          + `<ellipse cx="${f1(m[0])}" cy="${f1(m[1] + s * .1)}" rx="${f1(s * .08)}" ry="${f1(s * .045)}" fill="#ef7f86"/>`;
        out += cheeks;
        break;
      case 'surprised':
        out += eyes.map(e => dotEye(e, 1.3)).join('') + brows('surprised');
        if (!F.noMouth) out += `<ellipse cx="${f1(m[0])}" cy="${f1(m[1])}" rx="${f1(s * .07)}" ry="${f1(s * .1)}" fill="${R}"/>`;
        break;
      case 'scared':
        out += eyes.map(e => `<ellipse cx="${f1(e[0])}" cy="${f1(e[1])}" rx="${f1(s * .12 * kE)}" ry="${f1(s * .16 * kE)}" fill="#fff" stroke="${E}" stroke-width="${f1(s * .03)}"/><circle cx="${f1(e[0])}" cy="${f1(e[1] + s * .02)}" r="${f1(s * .045 * kE)}" fill="${E}"/>`).join('');
        out += brows('scared');
        if (!F.noMouth) out += P(`M${f1(m[0] - s * .16)},${f1(m[1])} q${f1(s * .04)},${f1(-s * .06)} ${f1(s * .08)},0 t${f1(s * .08)},0 t${f1(s * .08)},0 t${f1(s * .08)},0`, .045);
        break;
      case 'squint': // a detective: lids half down, one brow raised; the mouth shows only while he talks (under the moustache)
        if (!F.noMouth && F.talk) out += `<ellipse cx="${f1(m[0])}" cy="${f1(m[1] + s * .05)}" rx="${f1(s * .1)}" ry="${f1(s * (.02 + .07 * F.talk))}" fill="${R}"/>`;
        else if (F.lashes) out += P(`M${f1(m[0] - s * .13)},${f1(m[1] + s * .02)} Q${f1(m[0] + s * .02)},${f1(m[1] + s * .1)} ${f1(m[0] + s * .14)},${f1(m[1] - s * .02)}`, .05); // a sly smile (no moustache)
        out += eyes.map(e => {
          if (F.blink) return dotEye(e, 1);
          const w = s * .15, x = e[0], y = e[1] + s * .02;
          return `<path d="M${f1(x - w)},${f1(y - s * .02)} Q${f1(x)},${f1(y - s * .06)} ${f1(x + w)},${f1(y - s * .02)} Q${f1(x)},${f1(y + s * .19)} ${f1(x - w)},${f1(y - s * .02)} Z" fill="#fff"/>`
            + `<circle cx="${f1(x + gz[0])}" cy="${f1(y + s * .03 + Math.max(-s * .045, Math.min(s * .05, gz[1] * .8)))}" r="${f1(s * .065)}" fill="${E}"/>` + P(`M${f1(x - w)},${f1(y - s * .02)} Q${f1(x)},${f1(y - s * .07)} ${f1(x + w)},${f1(y - s * .02)}`, .06);
        }).join('') + eyes.map(e => (e.inner < 0 ? bigBrow(e, .02, .3, .08, .95) : bigBrow(e, -.05, .2, .02, .95))).join('');
        break;
      case 'puzzled': // confused: one brow up, one down, a small crooked mouth
        out += eyes.map(e => dotEye(e, e.inner < 0 ? 1.15 : .95)).join('') + eyes.map(e => (e.inner < 0 ? bigBrow(e, .03, .46, .12) : bigBrow(e, -.03, .28, 0))).join('');
        if (!F.noMouth) out += P(`M${f1(m[0] - s * .13)},${f1(m[1] + s * .03)} q${f1(s * .07)},${f1(-s * .1)} ${f1(s * .13)},${f1(-s * .02)} t${f1(s * .13)},${f1(-s * .02)}`);
        out += cheeks;
        break;
      case 'angry': // brows down at the inner ends, a frown (pirates)
        out += eyes.map(e => dotEye(e, .95)).join('') + eyes.map(e => bigBrow(e, -.15, .25, -.02)).join('');
        if (!F.noMouth) out += P(`M${f1(m[0] - s * .15)},${f1(m[1] + s * .07)} Q${f1(m[0])},${f1(m[1] - s * .07)} ${f1(m[0] + s * .15)},${f1(m[1] + s * .07)}`);
        break;
      case 'sad':
        out += eyes.map(e => dotEye(e, .9)).join('') + brows('sad');
        if (!F.noMouth) out += P(`M${f1(m[0] - s * .14)},${f1(m[1] + s * .06)} Q${f1(m[0])},${f1(m[1] - s * .08)} ${f1(m[0] + s * .14)},${f1(m[1] + s * .06)}`);
        break;
      default: // happy
        out += eyes.map(e => dotEye(e, 1)).join('') + brows('happy');
        if (!F.noMouth) out += F.talk ? P(`M${f1(m[0] - s * .16)},${f1(m[1] - s * .04)} Q${f1(m[0])},${f1(m[1] + s * (.1 + .24 * F.talk))} ${f1(m[0] + s * .16)},${f1(m[1] - s * .04)} Z`, 0, R)
          : P(`M${f1(m[0] - s * .18)},${f1(m[1] - s * .03)} Q${f1(m[0])},${f1(m[1] + s * .15)} ${f1(m[0] + s * .18)},${f1(m[1] - s * .03)}`);
        out += cheeks;
    }
    // F.lashes: two small strokes at the outer corner of each open eye (the lady detective)
    if (F.lashes && !F.blink && !(F.glasses && F.glasses.kind === 'sun')) out += eyes.map(e => { const x = e[0] - e.inner * s * .13 * kE, y = e[1] - s * .04 * kE, dx = -e.inner * s * .07;
      return P(`M${f1(x)},${f1(y)} l${f1(dx)},${f1(-s * .05)} M${f1(x - e.inner * s * .02)},${f1(y + s * .04)} l${f1(dx)},${f1(-s * .01)}`, .04); }).join('');
    // F.patch 'L' | 'R': a pirate's eye patch over one eye (the screen-left / right one when facing the camera) and its strap
    if (F.patch) { const e = both[F.patch === 'R' ? 1 : 0];
      if (e.vis) { const r = s * .15 * kE; out += patchSvg([e[0], e[1] + r * .1], r * 1.15, r * 1.05, s, e.inner, F.patchColor, F.hatOn ? HAT_STRAP : 0); } }
    return `<g class="face">${out}${glasses()}</g>`;
  }

  // ---------- buildings: toy village (slightly exaggerated: thick roofs, big doors and windows, a little crooked) ----------
  // a gable roof as two thick slabs from the ridge down to the eaves (ridge along y, so the front shows the gable)
  function roofSlabs(w, d, H, over, t, m, seed, ridgeZ) {
    const hw = w / 2 + over, L = Math.hypot(hw, H), a = Math.atan2(H, hw), e = t * .6;
    return [1, -1].map((sx, i) => box(L + e, d + 2 * over, t, m, seed + i, .06).move((L + e) / 2 - e, 0, 0).rotY(-a)
      .map(p => [p[0] * sx, p[1], p[2] + ridgeZ]));
  }
  // triangle wall under the roof (front and back gables)
  function gableWall(w, d, gh, m, seed) {
    const mesh = new Mesh(m, seed), A = [], B = [];
    [[-w / 2, 0], [w / 2, 0], [0, gh]].forEach(([x, z]) => { A.push(mesh.add([x, -d / 2, z])); B.push(mesh.add([x, d / 2, z])); });
    mesh.tri(A[0], A[1], A[2]).tri(B[0], B[2], B[1]);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; mesh.tri(A[i], B[i], B[j]).tri(A[i], B[j], A[j]); }
    mesh.center = [0, 0, gh / 3];
    return mesh;
  }
  // arched door on a front wall at y = fy (facing −y)
  function door(x, fy, z0, w, h, seed) {
    const leaf = box(w, w * .18, h, mat.wood, seed, .06).move(x, fy - w * .09, z0);
    const arch = lidPrism(w * .18, w, w * .5, 4, mat.wood, seed + 1).rotZ(Math.PI / 2).move(x, fy - w * .09, z0 + h);
    const knob = icosphere(0, mat.gold, seed + 2).scale(w * .08).move(x + w * .28, fy - w * .22, z0 + h * .5);
    knob.bias = w;
    return [leaf, arch, knob];
  }
  // window: wooden frame, glass, cross bars — on a wall facing direction n (−y front or ±x sides)
  function windowOn(c, n, sz, seed) {
    const side = Math.abs(n[0]) > .5, B = (a, b, h, m, k, sd) => (side ? box(b, a, h, m, sd, .05) : box(a, b, h, m, sd, .05)).move(c[0] + n[0] * k, c[1] + n[1] * k, c[2] - h / 2);
    const parts = [B(sz, sz * .14, sz, mat.wood, sz * .05, seed), B(sz * .74, sz * .14, sz * .74, mat.glass, sz * .1, seed + 1),
      B(sz * .08, sz * .14, sz * .78, mat.wood, sz * .16, seed + 2), B(sz * .78, sz * .14, sz * .08, mat.wood, sz * .17, seed + 3)];
    parts.forEach((m, i) => { m.bias = i * .5; });
    return parts;
  }
  Object.assign(make, {
    // cottage: stone base, plaster walls, gable roof with chimney, arched door and big windows. o.roof: red | blue | green
    house(o) {
      const S = o.size || 160, seed = o.seed || 1, rand = rng(seed * 97), w = S, d = S * .78, h = S * .55, H = S * .42, over = S * .1;
      const roofM = mat['roof' + ({ blue: 'Blue', green: 'Green' }[o.roof] || 'Red')], meshes = [];
      meshes.push(box(w * 1.06, d * 1.06, S * .07, mat.masonry, seed * 97, .06));
      meshes.push(box(w, d, h, mat.plaster, seed * 97 + 1, .02).move(0, 0, S * .05));
      const tilt = (rand() - .5) * .06; // a little crooked
      const fy = -d / 2, zb = S * .05, zt = zb + h, gh = H * (w / 2) / (w / 2 + over);
      {
        const roofParts = [gableWall(w, d, gh, mat.plaster, seed * 97 + 2).move(0, 0, zt)]
          .concat(roofSlabs(w, d, H, over, S * .09, roofM, seed * 97 + 3, zt + H));
        const ch = box(S * .13, S * .13, S * .42, mat.masonry, seed * 97 + 6, .04).rotY(.05).move(w * .24, d * .12, h + H * .35);
        const chTop = box(S * .17, S * .17, S * .05, mat.masonry, seed * 97 + 7, .08).move(w * .24 + S * .02, d * .12, h + H * .35 + S * .42);
        roofParts.push(ch, chTop);
        // the half of the gable away from the light, a shade darker — exactly along the gable's edges
        roofParts.push(decal([[0, zt + gh], [w / 2, zt], [0, zt]], fy, mat.plasterShade, seed * 97 + 8));
        roofParts.forEach(m => { m.rotZ(tilt); meshes.push(m); });
      }
      // small light wedges hanging from the bottom of each window frame
      [-1, 1].forEach((sx, i) => meshes.push(decal([[sx * w * .3 - S * .1, S * .3], [sx * w * .3 + S * .1, S * .3], [sx * w * .3, S * .25]], fy, mat.plasterShade, seed * 97 + 12 + i)));
      door(0, fy, S * .06, S * .24, S * .26, seed * 97 + 10).forEach(m => meshes.push(m));
      [-1, 1].forEach((sx, i) => windowOn([sx * w * .3, fy, S * .4], [0, -1, 0], S * .2, seed * 97 + 20 + 4 * i).forEach(m => meshes.push(m)));
      // annex on one side: lower, with its own slanted roof — breaks the symmetry
      const ax = rand() < .5 ? -1 : 1, aw = w * .5, ad = d * .8, aH = h * .78, aL = h * .5, axc = ax * (w / 2 + aw / 2 - S * .02);
      const hiL = ax < 0 ? aL : aH, hiR = ax < 0 ? aH : aL; // high side against the house
      meshes.push(block(aw, ad, hiL, hiR, mat.plaster, seed * 97 + 40).move(axc, d * .08, S * .05));
      meshes.push(monoRoof(axc - aw / 2, axc + aw / 2, S * .05 + hiL, S * .05 + hiR, ad, S * .06, S * .07, roofM, seed * 97 + 41).move(0, d * .08, 0));
      windowOn([axc, d * .08 - ad / 2, S * .3], [0, -1, 0], S * .17, seed * 97 + 44).forEach(m => meshes.push(m));
      windowOn([-ax * w / 2, 0, S * .36], [-ax, 0, 0], S * .2, seed * 97 + 30).forEach(m => meshes.push(m));
      return place(meshes, Object.assign({ rot: 0 }, o), S * .7, { ordered: 'depth' });
    },
    // round stone tower with a pointed roof and a flag
    tower(o) {
      const S = o.size || 240, seed = o.seed || 1, rand = rng(seed * 101), r = S * .2, Ht = S * .62, meshes = [];
      const roofM = mat['roof' + ({ blue: 'Blue', green: 'Green' }[o.roof] || 'Blue')];
      meshes.push(cylinder(8, .88, mat.masonry, seed * 101).scale(r, r, Ht));
      meshes.push(cylinder(8, 1, mat.masonry, seed * 101 + 1).scale(r * 1.02, r * 1.02, S * .05).move(0, 0, Ht - S * .05)); // ledge
      const roof = cone(8, roofM, seed * 101 + 2, rand, .6).scale(r * 1.4, r * 1.4, S * .36).map(p => [p[0] + (p[2] / (S * .36)) ** 2 * S * .03, p[1], p[2]]).move(0, 0, Ht);
      meshes.push(roof);
      const top = [S * .03, 0, Ht + S * .36];
      meshes.push(limb(top, [top[0], 0, top[2] + S * .14], S * .01, S * .008, mat.dark, seed * 101 + 3, 4));
      const fl = new Mesh(mat.flag, seed * 101 + 4), ft = top[2] + S * .14, fw = S * .13, wave = Math.sin((o.t || 0) * 4) * S * .015;
      const v = [[0, 0, ft], [fw, wave, ft - S * .035], [0, 0, ft - S * .07]].map(q => [q[0] + top[0], q[1] - S * .004, q[2]]);
      const v2 = v.map(q => [q[0], q[1] + S * .008, q[2]]);
      const ids = v.concat(v2).map(q => fl.add(q));
      fl.tri(ids[0], ids[1], ids[2]).tri(ids[3], ids[5], ids[4]).tri(ids[0], ids[3], ids[4]).tri(ids[0], ids[4], ids[1]).tri(ids[1], ids[4], ids[5]).tri(ids[1], ids[5], ids[2]);
      meshes.push(fl);
      door(0, -r * .95, 0, S * .13, S * .14, seed * 101 + 10).forEach(m => meshes.push(m));
      windowOn([0, -r * .9, Ht * .66], [0, -1, 0], S * .1, seed * 101 + 20).forEach(m => meshes.push(m));
      return place(meshes, Object.assign({ rot: 0 }, o), r * 1.2, { ordered: 'depth' });
    },
    // stone well with a little roof, crossbar, rope and bucket
    well(o) {
      const S = o.size || 100, seed = o.seed || 1, r = S * .32, meshes = [];
      meshes.push(cylinder(9, 1, mat.masonry, seed * 103, mat.water).scale(r, r, S * .3));
      [-1, 1].forEach((sx, i) => meshes.push(limb([sx * r * .85, 0, S * .25], [sx * r * .85, 0, S * .78], S * .03, S * .028, mat.wood, seed * 103 + 1 + i, 5)));
      meshes.push(limb([-r * .9, 0, S * .64], [r * .9, 0, S * .64], S * .025, S * .025, mat.wood, seed * 103 + 3, 5));
      meshes.push(limb([0, 0, S * .64], [0, 0, S * .42], S * .006, S * .006, mat.dark, seed * 103 + 4, 4));
      meshes.push(cylinder(7, 1.15, mat.wood, seed * 103 + 5).scale(S * .06, S * .06, S * .09).move(0, 0, S * .33));
      roofSlabs(r * 2, r * 1.3, S * .22, S * .06, S * .05, mat.roofRed, seed * 103 + 6, S * 1.0).forEach(m => meshes.push(m));
      return place(meshes, Object.assign({ rot: 0 }, o), r * 1.1, { ordered: 'depth' });
    },
    // wooden fence along x: pointed posts + two rails
    fence(o) {
      const L = o.length || 200, n = o.posts || Math.max(2, Math.round(L / 40) + 1), h = o.height || 50, seed = o.seed || 1, rand = rng(seed * 107), meshes = [];
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + i * L / (n - 1), hh = h * (.92 + rand() * .16), lean = (rand() - .5) * .05 * h;
        meshes.push(limb([x, 0, 0], [x + lean, 0, hh], h * .07, h * .065, mat.wood, seed * 107 + i, 5));
        meshes.push(cone(5, mat.wood, seed * 107 + 50 + i, rand, .6).scale(h * .07, h * .07, h * .14).move(x + lean, 0, hh));
      }
      [.35, .72].forEach((k, j) => { const b = box(L, h * .05, h * .1, mat.wood, seed * 107 + 90 + j, .1).move(0, -h * .06, h * k); b.bias = h * .2; meshes.push(b); });
      return place(meshes, Object.assign({ rot: 0 }, o), 0, { ordered: 'depth' });
    },
    // flat pond / lake: faceted water with a few ripples
    water(o) {
      const rx = o.rx || 120, ry = o.ry || 70, rand = rng((o.seed || 1) * 109), m = new Mesh(mat.water, (o.seed || 1) * 109);
      const c = m.add([0, 0, 0]), A = ring(m, 6, { r: .5, rx, ry, z: 0, jr: .15, ja: .4, jz: 1.5 }, rand), B = ring(m, 13, { r: 1, rx, ry, z: 0, jr: .07, ja: .3, jz: 1 }, rand);
      fan(m, c, A); stitch(m, A, B);
      m.center = [0, 0, -50]; // facets face up
      return place([m], o, 0);
    },
    // wooden bridge along x: arched deck of planks, posts and rails, stone ends
    bridge(o) {
      const L = o.length || 260, W = o.width || L * .3, n = o.planks || 11, arch = o.arch == null ? L * .12 : o.arch, seed = o.seed || 1, rand = rng(seed * 113), meshes = [];
      const z0 = L * .04, zAt = t => z0 + arch * Math.sin(Math.PI * t);
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, x = -L / 2 + t * L, slope = Math.atan(arch * Math.PI / L * Math.cos(Math.PI * t));
        meshes.push(box(L / n * .9, W * (.96 + rand() * .08), L * .035, mat.wood, seed * 113 + i, .12).rotY(-slope).move(x, (rand() - .5) * W * .03, zAt(t)));
      }
      const ph = W * .5, tops = { '-1': [], '1': [] };
      [0, .25, .5, .75, 1].forEach((t, j) => [-1, 1].forEach(sy => {
        const x = -L / 2 + t * L * .98 + L * .01, z = zAt(t) + L * .03, y = sy * W * .46;
        meshes.push(limb([x, y, z - L * .02], [x, y, z + ph], W * .05, W * .045, mat.wood, seed * 113 + 40 + j * 2 + (sy > 0 ? 1 : 0), 5));
        tops[sy].push([x, y, z + ph * .92]);
      }));
      [-1, 1].forEach(sy => { const tp = tops[sy]; for (let j = 0; j < tp.length - 1; j++) meshes.push(limb(tp[j], tp[j + 1], W * .035, W * .035, mat.wood, seed * 113 + 70 + j + (sy > 0 ? 10 : 0), 5)); });
      [-1, 1].forEach((sx, i) => meshes.push(box(L * .12, W * 1.15, z0 + L * .02, mat.masonry, seed * 113 + 90 + i, .1).move(sx * L * .5, 0, -L * .01)));
      return place(meshes, Object.assign({ rot: 0 }, o), 0, { ordered: 'depth' });
    },
  });

  // decal: a flat polygon [x, z] lying just in front of a wall that faces −y (at y = fy), in its own material
  function decal(pts, fy, m, seed) {
    const mesh = new Mesh(m, seed), ids = pts.map(q => mesh.add([q[0], fy - .8, q[1]]));
    for (let i = 1; i < ids.length - 1; i++) mesh.tri(ids[0], ids[i], ids[i + 1]);
    const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
    mesh.center = [cx, fy + 40, cz]; mesh.bias = .6;
    return mesh;
  }
  // a jittered round drum / pillar from rings (organic, like the trees): rs = [[radius, z], ...]
  function drum(n, rs, m, seed, rand, capTop, capBottom, o) {
    o = o || {};
    // o.clean: no jitter (exact joints) · o.offAll: every ring at the same angle (flat faces, e.g. .5 with n=4 → a face toward the camera)
    // o.off0: shifts which rings get the half-step twist (so stacked drums continue the same pattern)
    const mesh = new Mesh(m, seed), R = rs.map((q, i) => ring(mesh, n, { r: q[0], z: q[1], off: o.offAll != null ? o.offAll : ((i + (o.off0 || 0)) % 2 ? .5 : 0),
      jr: o.clean ? 0 : (o.jr == null ? .07 : o.jr), ja: o.clean ? 0 : .25, jz: o.clean ? 0 : q[0] * .04, rx: 1, ry: o.ry || 1, x: (o.lean || 0) * q[1] }, rand));
    for (let i = 0; i < R.length - 1; i++) stitch(mesh, R[i], R[i + 1]);
    const last = rs[rs.length - 1];
    if (o.apex != null) fan(mesh, mesh.add([(o.lean || 0) * o.apex, 0, o.apex]), R[R.length - 1]);
    else fan(mesh, mesh.add([(o.lean || 0) * last[1], 0, last[1]]), R[R.length - 1], capTop);
    fan(mesh, mesh.add([0, 0, rs[0][1]]), R[0], capBottom);
    mesh.center = [0, 0, (rs[0][1] + last[1]) / 2];
    return mesh;
  }

  // ---------- playful blocks: big clean planes, crooked on purpose ----------
  // block: w × d footprint, front-left / front-right heights (a slanted top), o.lean shifts the top in x, o.back = [hBL, hBR]
  function block(w, d, hL, hR, m, seed, o) {
    o = o || {};
    const mesh = new Mesh(m, seed), lean = o.lean || 0, hb = o.back || [hL, hR], x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
    const B = [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]].map(q => mesh.add(q));
    const T = [[x0 + lean, y0, hL], [x1 + lean, y0, hR], [x1 + lean, y1, hb[1]], [x0 + lean, y1, hb[0]]].map(q => mesh.add(q));
    const quad = (a, b, c, d2, mm) => { mesh.tri(a, b, c, mm).tri(a, c, d2, mm); };
    quad(B[0], B[1], T[1], T[0]); quad(B[1], B[2], T[2], T[1]); quad(B[2], B[3], T[3], T[2]); quad(B[3], B[0], T[0], T[3]);
    quad(T[0], T[1], T[2], T[3], o.topMat); quad(B[0], B[3], B[2], B[1]);
    mesh.center = [lean / 2, 0, (hL + hR + hb[0] + hb[1]) / 8];
    return mesh;
  }
  // single-slope roof slab from (x0, z0) down to (x1, z1), depth d, overhang, thickness t
  function monoRoof(x0, x1, z0, z1, d, over, t, m, seed) {
    const L = Math.hypot(x1 - x0, z0 - z1) + 2 * over, a = Math.atan2(z0 - z1, x1 - x0);
    const sl = box(L, d + 2 * over, t, m, seed, .06).move(L / 2 - over, 0, 0).rotY(-a).move(x0, 0, z0);
    return sl;
  }
  // a grid of window panes on a front face at y = fy (lean: the face leans by `lean` over height `h`)
  function panes(x0, x1, z0, z1, cols, rows, fy, m, seed, o) {
    o = o || {};
    const out = [], cw = (x1 - x0) / cols, rh = (z1 - z0) / rows, ww = cw * (o.fill || .62), wh = rh * (o.fillH || .62), lean = o.lean || 0, h = o.h || 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const z = z0 + (r + .5) * rh, x = x0 + (c + .5) * cw + lean * z / h;
      const pn = box(ww, Math.max(1.5, ww * .12), wh, m, seed + r * 31 + c, .02).move(x, fy - ww * .05, z - wh / 2); pn.bias = 1; out.push(pn);
    }
    return out;
  }
  Object.assign(make, {
    // skyscraper: a leaning tower with a slanted top, a lower annex, a spire. o.style: bands | stripes | glass. o.mat: towerBlue | coral | teal | violet
    // crystal tower: a cluster of 2–3 leaning, twisted faceted crystals (built like the trees and the igloo);
    // the facets that face you turn to glass. o.mat: towerBlue | coral | teal | violet
    skyscraper(o) {
      const S = o.size || 320, seed = o.seed || 1, rand = rng(seed * 137), body = mat[o.mat || 'towerBlue'], meshes = [];
      const crystal = (x, H, r, lean, sd) => {
        const tw = rand() * .5;
        const c = drum(6, [[r, 0], [r * (.9 + rand() * .1), H * .42], [r * (.7 + rand() * .12), H * .74], [r * .42, H * .88]], body, sd, rand, null, null, { lean, apex: H, jr: .1 });
        c.move(x, 0, 0);
        c.patch = { mat: mat.glass, dir: [0, -1, 0], th: .86 };
        return c;
      };
      const r = S * .12;
      meshes.push(crystal(0, S, r, (rand() - .5) * .08, seed * 137));
      const side = rand() < .5 ? -1 : 1;
      meshes.push(crystal(side * r * 1.45, S * (.5 + rand() * .2), r * .8, side * (.05 + rand() * .06), seed * 137 + 1));
      if (rand() < .7) meshes.push(crystal(-side * r * 1.3, S * (.3 + rand() * .15), r * .65, -side * (.04 + rand() * .05), seed * 137 + 2));
      return place(meshes, Object.assign({ rot: 0 }, o), r * 2, { ordered: 'depth' });
    },
    // office tower: the crystal cluster turned into offices — square parts with a flat front facing you,
    // a grid of white/yellow office windows, and on top a helipad or antennas. o.mat, o.windows: 'windowLight' | 'officeWhite'
    officeTower(o) {
      const S = o.size || 340, seed = o.seed || 1, rand = rng(seed * 179), body = mat[o.mat || 'towerBlue'], meshes = [];
      const win = mat[o.windows || (rand() < .5 ? 'windowLight' : 'officeWhite')], C = Math.SQRT1_2;
      const part = (x, H, R, lean, sd, top) => {
        const rs = [[R, 0], [R * .93, H * .5], [R * .86, H]], Rz = z => z < H * .5 ? R + (R * .93 - R) * z / (H * .5) : R * .93 + (R * .86 - R * .93) * (z - H * .5) / (H * .5);
        meshes.push(drum(4, rs, body, sd, rand, null, null, { clean: true, offAll: .5, lean }).move(x, 0, 0));
        const rows = Math.max(3, Math.round(H / (R * .55))), cols = 3;
        for (let rI = 0; rI < rows; rI++) {
          const z = H * .07 + (rI + .5) * (H * .86 / rows), hw = Rz(z) * C, fy = -Rz(z) * C;
          for (let c = 0; c < cols; c++) {
            const cx = x + lean * z + (c - (cols - 1) / 2) * (hw * 2 * .78 / cols);
            const pn = box(hw * 2 * .78 / cols * .62, 2, H * .86 / rows * .5, win, sd + 10 + rI * 7 + c, .02).move(cx, fy - 1.2, z - H * .86 / rows * .25);
            pn.bias = 1; meshes.push(pn);
          }
        }
        const tx = x + lean * H, Rt = R * .86 * C;
        if (top === 'helipad') {
          const pad = cylinder(10, 1, mat.dark, sd + 90).scale(Rt * .9, Rt * .9, S * .012).move(tx, 0, H); pad.bias = 2; meshes.push(pad);
          [[-Rt * .28, 0, Rt * .08, Rt * .7], [Rt * .28, 0, Rt * .08, Rt * .7], [0, 0, Rt * .56, Rt * .1]].forEach(([dx, dy, w, d2], i) => {
            const b = box(w, d2, S * .004, mat.officeWhite, sd + 91 + i, 0).move(tx + dx, dy, H + S * .012); b.bias = 3; meshes.push(b);
          });
        } else {
          [[-Rt * .4, .2], [Rt * .3, .13]].forEach(([dx, h], i) => {
            meshes.push(limb([tx + dx, 0, H], [tx + dx, 0, H + S * h], S * .008, S * .005, mat.metal, sd + 95 + i, 4));
            const b = icosphere(0, mat.flag, sd + 97 + i).scale(S * .012).move(tx + dx, 0, H + S * h); b.bias = 2; meshes.push(b);
          });
        }
      };
      const R = S * .14, side = rand() < .5 ? -1 : 1;
      part(0, S, R, 0, seed * 179, o.top || (rand() < .5 ? 'helipad' : 'antenna'));
      // wings: each starts exactly on the tower's side wall at the roof line and slopes down and out in big facets —
      // a continuation of the tower's shape, not a separate crystal
      const hw0 = R * Math.SQRT1_2, hwH = R * .86 * Math.SQRT1_2; // tower half-width at the bottom and at the top
      const wing = (sx, H1, H2, ww, sd) => {
        const m = new Mesh(body, sd), X = q => [sx * q[0], q[1], q[2]];
        const xin = z => hw0 + (hwH - hw0) * z / S; // inner face lies on the tower's (slightly tapering) side
        const A = m.add(X([xin(0), -hw0 * .98, 0])), B = m.add(X([xin(0), hw0 * .98, 0]));
        const Cc = m.add(X([xin(H1), -hwH * .96, H1])), Dd = m.add(X([xin(H1), hwH * .96, H1]));
        const E = m.add(X([xin(0) + ww, -hw0 * .55, 0])), F = m.add(X([xin(0) + ww, hw0 * .55, 0]));
        const G = m.add(X([xin(0) + ww * .62, -hw0 * .3, H2])), Hh = m.add(X([xin(0) + ww * .62, hw0 * .3, H2]));
        const P = m.add(X([xin(H1 * .82) + ww * .18, -hw0 * .05, H1 * .9]));
        m.tri(A, E, G).tri(A, G, Cc).tri(Cc, G, P);                  // front: two big facets and a top facet
        m.tri(B, Dd, Hh).tri(B, Hh, F).tri(Dd, P, Hh);              // back
        m.tri(E, F, Hh).tri(E, Hh, G).tri(G, Hh, P).tri(Cc, P, Dd);  // outer and top
        m.center = X([xin(0) + ww * .4, 0, H1 * .4]);
        meshes.push(m);
      };
      wing(side, S * (.92 + rand() * .06), S * (.45 + rand() * .12), R * (.9 + rand() * .3), seed * 179 + 10);
      wing(-side, S * (.62 + rand() * .12), S * (.25 + rand() * .1), R * (1.1 + rand() * .3), seed * 179 + 11);
      return place(meshes, Object.assign({ rot: 0 }, o), R * 2, { ordered: 'depth' });
    },
    // stepped temple (after the jungle-temple reference): a flat-fronted rocky plinth facing the camera (fits the
    // flat style), and on it the temple turned at an angle — a lit face and a face in shadow — with tiers in two
    // sandstone tones, stairs up the lit face, a round shrine on top, rocks, bushes and palms around
    stepTemple(o) {
      const S = o.size || 280, seed = o.seed || 1, rand = rng(seed * 181), C = Math.SQRT1_2, meshes = [];
      const bw = S * .85, bd = S * .6, bh = o.plinth === false ? 0 : S * .13, baseR = bw / 2 / C;   // o.plinth === false: no rocky base (the map)
      if (bh) meshes.push(drum(4, [[baseR, 0], [baseR * .95, bh]], mat.sandstone, seed * 181, rand, null, null, { offAll: .5, ry: bd / bw, jr: .03 }));
      if (bh) [[-.46, -.3, .2], [.5, -.25, .16], [-.36, .3, .14], [.42, .32, .18]].forEach(([x, y, k], i) =>
        meshes.push(make.rock({ size: S * k, h: .8, seed: seed * 181 + 70 + i, mat: mat.sandstone }).meshes[0].move(x * bw, y * bd, 0)));
      // the shrine, built facing −y, then turned: thin wide stone slabs, column stories in front of a dark recess
      // (the dark breaks the stone into layers and reads as wide entrances), a round story and a roof
      const up = [], C2 = C, sq = (w, z0, h, m, sd) => drum(4, [[w / 2 / C2, z0], [w / 2 / C2 * .99, z0 + h]], m, sd, rand, null, null, { clean: true, offAll: .5 });
      const rnd = (r, z0, h, m, sd, r2) => drum(10, [[r, z0], [r2 == null ? r * .98 : r2, z0 + h]], m, sd, rand, null, null, { clean: true });
      const L = mat.sandstoneLight, D = mat.sandstone, K = mat.stoneDark;
      let z = bh;
      const slab = (w, h, m) => { up.push(sq(w, z, h, m, seed * 181 + up.length)); z += h; };
      const story = (w, h, n) => { // dark recessed core + thin columns along the front and both sides
        up.push(sq(w * .78, z, h, K, seed * 181 + up.length));
        const half = w / 2 * .9, col = (x, y) => up.push(drum(4, [[w * .028 / C2, z], [w * .025 / C2, z + h]], L, seed * 181 + up.length, rand, null, null, { clean: true, offAll: .5 }).move(x, y, 0));
        for (let i = 0; i < n; i++) col(-half + i * 2 * half / (n - 1), -half);
        for (let i = 1; i < n - 1; i++) { col(-half, -half + i * 2 * half / (n - 1)); col(half, -half + i * 2 * half / (n - 1)); }
        z += h;
      };
      const W = S * .5;
      slab(W * 1.06, S * .035, L); slab(W, S * .028, D);
      story(W * .92, S * .11, 5);
      slab(W * .98, S * .03, L); slab(W * .88, S * .026, D); slab(W * .8, S * .024, L);
      // round story and roof
      const rr = W * .3;
      up.push(rnd(rr * .8, z, S * .08, K, seed * 181 + 50));
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * .32; if (Math.sin(a) > .2) continue; up.push(drum(4, [[S * .009, z], [S * .008, z + S * .08]], L, seed * 181 + 51 + i, rand, null, null, { clean: true }).move(Math.cos(a) * rr * .95, Math.sin(a) * rr * .95, 0)); }
      z += S * .08;
      up.push(rnd(rr * 1.18, z, S * .028, L, seed * 181 + 70)); z += S * .028;
      up.push(rnd(rr * 1.0, z, S * .022, D, seed * 181 + 71)); z += S * .022;
      up.push(rnd(rr * .72, z, S * .05, L, seed * 181 + 72, rr * .42)); z += S * .05;
      up.push(rnd(rr * .3, z, S * .03, D, seed * 181 + 73, rr * .12));
      if (o.stairs !== false) for (let k = 0; k < 4; k++) up.push(box(W * .3, S * .04, S * .0155, L, seed * 181 + 80 + k, .03).move(0, -W * .53 - S * .04 * (3 - k) * .6, bh + k * S * .0155));
      const turn = o.turn == null ? -.6 : o.turn;
      up.forEach(m => { m.rotZ(turn); meshes.push(m); });
      // bushes on the plinth and palms around
      for (let i = 0; i < 5; i++) make.bush({ size: S * (.07 + rand() * .05), seed: seed * 181 + 60 + i }).meshes.forEach(mm => { mm.move((rand() - .5) * bw * .9, -bd * (.25 + rand() * .2), bh); meshes.push(mm); });
      [[-.52, .05, .55], [.55, .1, .5], [.3, .35, .62]].forEach(([x, y, k], i) => make.palm({ size: S * k * (o.palms == null ? 1 : o.palms), seed: seed * 181 + 80 + i }).meshes.forEach(mm => { mm.move(x * bw, y * bd, bh * .6); meshes.push(mm); }));
      return place(meshes, Object.assign({ rot: 0 }, o), bw * .55, { ordered: 'depth' });
    },
    // palm tree: a curved trunk and drooping fronds
    palm(o) {
      const S = o.size || 200, seed = o.seed || 1, rand = rng(seed * 191), meshes = [], bend = (rand() < .5 ? -1 : 1) * S * (.12 + rand() * .1);
      const pts = [0, 1, 2, 3, 4].map(i => [bend * (i / 4) ** 2, 0, i / 4 * S * .78]);
      for (let i = 0; i < 4; i++) meshes.push(limb(pts[i], pts[i + 1], S * (.05 - i * .006), S * (.044 - i * .006), mat.trunk, seed * 191 + i, 5));
      const top = pts[4];
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.28 + rand() * .4, mid = [top[0] + Math.cos(a) * S * .2, top[1] + Math.sin(a) * S * .14, top[2] + S * .05];
        const tip = [top[0] + Math.cos(a) * S * .38, top[1] + Math.sin(a) * S * .26, top[2] - S * (.1 + rand() * .08)];
        meshes.push(limb(top, mid, S * .055, S * .045, mat.leaf, seed * 191 + 10 + i, 3), limb(mid, tip, S * .045, S * .006, mat.leaf, seed * 191 + 20 + i, 3));
      }
      meshes.push(icosphere(0, mat.trunk, seed * 191 + 40).scale(S * .045).move(top[0] + S * .03, top[1] - S * .02, top[2] - S * .03));
      return place(meshes, Object.assign({ rot: 0 }, o), S * .15, { ordered: 'depth' });
    },
    // tall tower of a few big polygons in palette tones (like the low-poly trees and refs 30/39). o.style:
    //   twist   — a square prism whose rings turn half a step each level → big triangle facets, short pyramid top
    //   tiers   — stacked tapering tiers, like a pine
    //   setback — a wide base, narrower middle, slim top and a needle
    tallTower(o) {
      const S = o.size || 380, seed = o.seed || 1, rand = rng(seed * 173), body = mat[o.mat || 'towerBlue'], r = o.width || S * .16, meshes = [];
      const style = o.style || 'twist', lean = (rand() - .5) * .04;
      if (style === 'twist') {
        meshes.push(drum(4, [[r, 0], [r * .97, S * .3], [r * .93, S * .58], [r * .86, S * .84]], body, seed * 173, rand, null, null, { apex: S, jr: .02, lean }));
      } else if (style === 'tiers') {
        let rr = r * 1.25, z0 = 0;
        for (let i = 0; i < 3; i++) {
          const h = S * (.3 - i * .02), top = rr * .8;
          const op = { clean: true, off0: i, lean };
          if (i === 2) op.apex = z0 + h + S * .14;
          meshes.push(drum(5, [[rr, z0], [top, z0 + h]], body, seed * 173 + i, rand, null, null, op));
          z0 += h; rr = top * .9; // the next tier stands on a clean ledge, a little narrower, same angle
        }
      } else { // setback
        meshes.push(drum(4, [[r * 1.3, 0], [r * 1.22, S * .4]], body, seed * 173, rand, null, null, { jr: .02 }));
        meshes.push(drum(4, [[r * .95, S * .4], [r * .9, S * .7]], body, seed * 173 + 1, rand, null, null, { jr: .02, lean }));
        meshes.push(drum(4, [[r * .6, S * .7], [r * .5, S * .86]], body, seed * 173 + 2, rand, null, null, { jr: .02, apex: S * .93, lean }));
        meshes.push(limb([lean * S * .93, 0, S * .92], [lean * S, 0, S * 1.08], r * .07, r * .02, mat.metal, seed * 173 + 3, 4));
      }
      return place(meshes, Object.assign({ rot: 0 }, o), r * 1.6, { ordered: 'depth' });
    },
    // stump house: a fat tree stump with roots, a cut top, a leafy crown, a door and a window
    stumpHouse(o) {
      const S = o.size || 180, seed = o.seed || 1, rand = rng(seed * 149), meshes = [];
      meshes.push(drum(9, [[S * .27, 0], [S * .23, S * .26], [S * .25, S * .44]], mat.trunk, seed * 149, rand, mat.woodEnd));
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * 6.28 + rand() * .6;
        meshes.push(limb([Math.cos(a) * S * .25, Math.sin(a) * S * .2, S * .1], [Math.cos(a) * S * .45, Math.sin(a) * S * .36, 0], S * .07, S * .025, mat.trunk, seed * 149 + 10 + i, 5));
      }
      const leaf = mat[['leaf', 'leafYellow', 'leafTeal'][Math.floor(rand() * 3)]];
      // the crown is a cap: about twice as wide as the stump and overhanging it (the mushroom proportion)
      const crown = icosphere(2, leaf, seed * 149 + 20).jitter(.07, rand).floor(-.3);
      crown.scale(S * .5, S * .47, S * .32).move(0, 0, S * .5); meshes.push(crown);
      meshes.push(icosphere(1, leaf, seed * 149 + 21).jitter(.12, rand).scale(S * .17, S * .16, S * .13).move(S * .12, S * .04, S * .78));
      door(-S * .03, -S * .23, S * .02, S * .15, S * .15, seed * 149 + 30).forEach(m => meshes.push(m));
      windowOn([S * .13, -S * .22, S * .22], [0, -1, 0], S * .1, seed * 149 + 40).forEach(m => meshes.push(m));
      return place(meshes, Object.assign({ rot: 0 }, o), S * .4, { ordered: 'depth' });
    },
    // mushroom house: a cream stalk with a door and a round window, a big red spotted cap
    mushroomHouse(o) {
      const S = o.size || 180, seed = o.seed || 1, rand = rng(seed * 163), meshes = [];
      meshes.push(drum(8, [[S * .26, 0], [S * .22, S * .25], [S * .24, S * .44]], mat.plaster, seed * 163, rand));
      const cap = icosphere(2, mat.mushroom, seed * 163 + 1).jitter(.04, rand).floor(-.25);
      cap.scale(S * .48, S * .46, S * .32).move(0, 0, S * .46);
      meshes.push(cap);
      for (let i = 0; i < 7; i++) { // white spots on the cap
        const a = rand() * 6.28, el = .35 + rand() * .9, n = [Math.cos(a) * Math.cos(el), Math.sin(a) * Math.cos(el), Math.sin(el)];
        const sp = icosphere(0, mat.ballWhite, seed * 163 + 10 + i).scale(S * .055, S * .055, S * .022).move(n[0] * S * .48, n[1] * S * .46, S * .46 + n[2] * S * .32);
        sp.bias = S * .05; meshes.push(sp);
      }
      door(0, -S * .23, 0, S * .16, S * .14, seed * 163 + 20).forEach(m => meshes.push(m));
      windowOn([S * .13, -S * .21, S * .25], [0, -1, 0], S * .09, seed * 163 + 30).forEach(m => meshes.push(m));
      return place(meshes, Object.assign({ rot: 0 }, o), S * .45, { ordered: 'depth' });
    },
    // round building with a giant ball for a dome. o.ball: soccer | basket
    dome(o) {
      const S = o.size || 200, seed = o.seed || 1, rand = rng(seed * 167), R = S * .24, meshes = [], ball = o.ball || 'soccer';
      meshes.push(drum(9, [[R, 0], [R * .93, S * .18], [R * .97, S * .32]], mat[o.wall || 'plaster'], seed * 167, rand, null, null, { jr: .04 }));
      const b = icosphere(2, ball === 'basket' ? mat.basket : mat.ballWhite, seed * 167 + 1);
      b.f.forEach(f => {
        if (ball === 'soccer') { if (f[0] < 12 || f[1] < 12 || f[2] < 12) f[3] = mat.dark; } // a black pentagon around each of the 12 corners
        else { const cross = k => { const q = [b.v[f[0]][k], b.v[f[1]][k], b.v[f[2]][k]].map(x => x - .021); return Math.min(...q) < 0 && Math.max(...q) > 0; }; if (cross(0) || cross(2)) f[3] = mat.dark; } // seams: the faces that cross two great circles
      });
      const Rb = R * 1.75; // the ball is the cap: much wider than the base
      b.scale(Rb).rotZ(.4).move(0, 0, S * .3 + Rb * .82);
      meshes.push(b);
      door(0, -R * .95, 0, S * .14, S * .12, seed * 167 + 10).forEach(m => meshes.push(m));
      windowOn([R * .55, -R * .82, S * .2], [0, -1, 0], S * .07, seed * 167 + 20).forEach(m => meshes.push(m));
      return place(meshes, Object.assign({ rot: 0 }, o), R, { ordered: 'depth' });
    },
    // igloo: a dome of ice facets, an entrance tunnel, a little second dome for fun
    igloo(o) {
      const S = o.size || 160, seed = o.seed || 1, R = S * .5, meshes = [];
      const domeOf = (r, sd, det, x) => {
        const dm = icosphere(det, mat.ice, sd).jitter(.02, rng(sd)), cut = new Set();
        dm.v = dm.v.map((q, i) => { if (q[2] < 0) { cut.add(i); return [q[0], q[1], 0]; } return q; });
        dm.f = dm.f.filter(f => !(cut.has(f[0]) && cut.has(f[1]) && cut.has(f[2])));
        dm.center = [0, 0, 0];
        return dm.scale(r, r * .95, r * .82).map(q => [q[0] + q[2] * .08, q[1], q[2]]).move(x, 0, 0);
      };
      meshes.push(domeOf(R, seed * 151, 2, 0), domeOf(R * .42, seed * 151 + 1, 1, R * .95));
      const tun = lidPrism(R * .7, R * .72, R * .42, 4, mat.ice, seed * 151 + 2).rotZ(Math.PI / 2).move(-R * .15, -R * 1.0, 0);
      const hole = lidPrism(R * .05, R * .5, R * .3, 4, mat.windowDark, seed * 151 + 3).rotZ(Math.PI / 2).move(-R * .15, -R * 1.36, 0);
      hole.bias = R; meshes.push(tun, hole);
      return place(meshes, Object.assign({ rot: 0 }, o), R * 1.1, { ordered: 'depth' });
    },
    // ancient stone ruin: a platform, columns of different heights (some broken), a fallen column, scattered blocks
    ruin(o) {
      const S = o.size || 240, seed = o.seed || 1, rand = rng(seed * 157), st = mat.sandstone, r = S * .05, meshes = [];
      const base = icosphere(1, st, seed * 157).jitter(.16, rand).scale(1, 1, 1).floor(0); // sculpted stone, not a flat slab
      base.scale(S * .56, S * .26, S * .1); meshes.push(base);
      [[-S * .36, S * .06], [S * .4, -S * .04]].forEach(([x, y], i) => meshes.push(make.rock({ size: S * .14, h: .7, seed: seed * 157 + 70 + i, mat: st }).meshes[0].move(x, y, S * .04)));
      const hs = [1, .5, .82, .28], xs = [-.38, -.13, .13, .38];
      hs.forEach((k, i) => {
        const x = xs[i] * S, h = S * .5 * k;
        meshes.push(cylinder(8, .9, st, seed * 157 + 10 + i).scale(r, r, h).move(x, 0, S * .06));
        if (k > .8) meshes.push(box(r * 2.8, r * 2.8, S * .035, st, seed * 157 + 20 + i, .05).move(x, 0, S * .06 + h));
        else meshes.push(cone(6, st, seed * 157 + 30 + i, rand, .8).jitter(.25, rand).scale(r * .92, r * .92, S * .05).rotY((rand() - .5) * .5).move(x, 0, S * .06 + h - S * .01));
      });
      const lz = S * .06 + S * .5 * .82 + S * .035;
      meshes.push(box(S * .34, r * 2.6, S * .06, st, seed * 157 + 40, .05).rotY(-.08).move(xs[2] * S + S * .06, 0, lz + S * .01));
      meshes.push(limb([-S * .3, -S * .32, r], [S * .02, -S * .38, r], r, r * .95, st, seed * 157 + 50, 8));
      for (let i = 0; i < 3; i++) meshes.push(box(S * (.07 + rand() * .05), S * .06, S * .05, st, seed * 157 + 60 + i, .1).rotZ(rand() * 2).move(S * (.15 + i * .1), -S * (.3 + rand() * .06), 0));
      return place(meshes, Object.assign({ rot: 0 }, o), S * .5, { ordered: 'depth' });
    },
  });

  // ---------- side-view game world (bridge game) — approved 21.11.2026 ----------
  Object.assign(charMat, {
    fire: M(['#9c2a14', '#e0541f', '#ff8a2e', '#ffd23f'], .06), ember: M(['#5a1a10', '#8e2a18', '#c2402a'], .05),
    swamp: M(['#2f4a1c', '#4d6e2a', '#7a9a3e', '#a8c46a'], .07),
  });
  Object.assign(make, {
    // a stretch of land seen from the side: grass top (depth o.depth), a grass lip, a smooth earth front face in a few
    // big facets (no noise). x 0 → o.w, top at z = 0, front face down to z = −o.h. edgeL / edgeR = a pit on that side.
    // o.float = closed underneath like the floating island (narrowing ends, a few hanging points)
    ground(o) {
      const w = o.w || 400, h = o.h || 150, D = o.depth || 40, seed = o.seed || 1, rand = rng(seed * 137);
      const top = o.top || mat.grass, lipM = o.lip || mat.grassSide, side = o.side || mat.earth, rock = o.rock || mat.stone;
      const n = Math.max(o.float ? 3 : 1, Math.round(w / Math.min(o.step || 150, o.float ? w / 3 : 1e9))), lip = o.lipH == null ? Math.min(10, h * .08) : o.lipH;
      // two meshes, each with its center far away on its inner side (a wide slab has no single center that orients every facet)
      const topM = new Mesh(top, seed * 137), face = new Mesh(side, seed * 137 + 1);
      topM.center = [w / 2, D / 2, -1e6]; face.center = [w / 2, 1e6, -h / 2];
      const xs = []; for (let i = 0; i <= n; i++) xs.push(i === 0 ? 0 : i === n ? w : (i + (rand() - .5) * .5) * w / n);
      const jag = (i, k) => (i === 0 && o.edgeL ? (k % 2 ? 4 : -2) : i === n && o.edgeR ? (k % 2 ? -4 : 2) : 0);
      const grid = (mesh, rows, at) => rows.map((r, k) => xs.map((x, i) => at(x + jag(i, k), r, i, k)));
      const tri4 = (mesh, P, pick) => {
        const id = P.map(row => row.map(p => mesh.add(p)));
        for (let k = 0; k < id.length - 1; k++) for (let i = 0; i < n; i++) {
          const a = id[k][i], b = id[k][i + 1], c = id[k + 1][i + 1], d = id[k + 1][i];
          if ((i + k) % 2) { mesh.tri(a, b, c, pick(k, i)); mesh.tri(a, c, d, pick(k, i)); } else { mesh.tri(a, b, d, pick(k, i)); mesh.tri(b, c, d, pick(k, i)); }
        }
      };
      // top: front edge (y 0) → back (y D), bumpy so the grass gets several shades
      const T = grid(topM, [0, D], (x, y, i, k) => [x, y, k ? (rand() - .5) * D * .1 : 0]);
      tri4(topM, T, () => top);
      // lip + front face (y ≈ 0, jittered in depth so every facet catches the light differently)
      const zs = [0, -lip, -h * (o.float ? .45 : .55), -h];
      // float: closed underneath like the island — the body narrows at both ends and ends in a few big hanging points,
      // its lower faces turn back and down (they catch less light: volume instead of a flat wall)
      const ins1 = Math.min(w * .12, h * .3), ins2 = Math.min(w * .3, h * .7);
      const F = grid(face, zs, (x, z, i, k) => {
        if (o.float && k >= 2) {
          const end = i === 0 ? 1 : i === n ? -1 : 0, bottom = k === 3;
          return [x + end * (bottom ? ins2 : ins1) + (!end && bottom ? (rand() - .5) * w / n * .4 : 0), D * (bottom ? .5 : .15),
            bottom ? -h * (i % 2 ? .78 + rand() * .1 : .95 + rand() * .05) * (end ? .7 : 1) : z + (rand() - .5) * h * .12];
        }
        return [x, k === 0 || k === zs.length - 1 ? 0 : (rand() - .5) * 8 - 1, z + (k === 2 ? (rand() - .5) * h * .2 : 0)];
      });
      F[0] = T[0];
      tri4(face, F, k => (k === 0 ? lipM : o.rocks && rand() < o.rocks ? rock : side));
      return place([topM, face], o, 0);
    },
    // a flame: a pointed cone in fire colors with a glowing core (draw each flame in its own group to flicker it)
    flame(o) {
      const S = o.size || 60, seed = o.seed || 1, rand = rng(seed * 139);
      const outer = cone(5, mat.fire, seed * 139, rand, .55).scale(S * .26, S * .2, S), core = cone(4, mat.gold, seed * 139 + 1, rand, .5).scale(S * .13, S * .1, S * .55).move(0, -S * .12, 0);
      core.bias = S;
      return place([outer, core], o, 0, { ordered: 'depth' });
    },
    // a thorn: a tall thin spike (pit of thorns)
    thorn(o) {
      const S = o.size || 60, seed = o.seed || 1;
      return place([cone(4, o.mat || mat.stone, seed * 149, rng(seed * 149), .4).scale(S * .2, S * .16, S)], o, 0);
    },
    // a lily pad floating flat on the water
    lily(o) {
      const S = o.size || 30, m = new Mesh(o.mat || mat.leaf, (o.seed || 1) * 151), rand = rng((o.seed || 1) * 151);
      const c = m.add([0, 0, S * .05]), A = ring(m, 7, { r: S / 2, ry: .45, z: 0, jr: .1, ja: .3 }, rand);
      fan(m, c, A); m.center = [0, 0, -S];
      return place([m], o, 0);
    },
  });

  // ---------- flat side-view parts (2D, for game layers that must line up exactly with the play grid) ----------
  const flat = {
    // a spider web (waiting for approval): strands are thin lines, so it is flat. o.r = radius, o.kind 'round' | 'corner'
    // (a quarter that fans out from 0,0 toward +x +y — flip or rotate it for other corners), o.spokes, o.rings, o.color,
    // o.opacity, o.seed. → path markup around 0,0
    web(o) {
      o = o || {}; const r = o.r || 60, corner = o.kind === 'corner', n = o.spokes || (corner ? 5 : 9), rings = o.rings || 5, rand = rng(o.seed || 1);
      const a0 = corner ? 0 : rand() * 6.28, sp = [];
      for (let i = 0; i < n; i++) sp.push([corner ? a0 + Math.PI / 2 * i / (n - 1) : a0 + Math.PI * 2 * i / n, r * (.86 + rand() * .2)]);
      const f1 = v => v.toFixed(1);
      let d = '';
      sp.forEach(([a, L]) => { d += `M0,0L${f1(Math.cos(a) * L)},${f1(Math.sin(a) * L)}`; });
      for (let k = 1; k <= rings; k++) {
        const f = k / (rings + .4), pts = sp.map(([a, L]) => { const q = L * f * (.92 + rand() * .12); return [Math.cos(a) * q, Math.sin(a) * q]; });
        const list = corner ? pts : pts.concat([pts[0]]);
        for (let i = 1; i < list.length; i++) {
          const p = list[i - 1], q = list[i], mx = (p[0] + q[0]) / 2 * .9, my = (p[1] + q[1]) / 2 * .9; // each thread sags toward the middle
          d += (i === 1 ? `M${f1(p[0])},${f1(p[1])}` : '') + `Q${f1(mx)},${f1(my)} ${f1(q[0])},${f1(q[1])}`;
        }
      }
      const w = o.width || Math.max(.8, r * .014);
      return `<path d="${d}" fill="none" stroke="${o.color || '#fff'}" stroke-opacity="${o.opacity == null ? .7 : o.opacity}" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`;
    },
    // a thin bridge seen from the side (approved design from the bridge game): a deck in one color per segment,
    // a post on every unit, a wooden rail on top. segs = [{n, color}], unit = px per unit. → {svg, w, h}
    bridge(o) {
      const U = o.unit || 40, segs = o.segs || [{ n: 5, color: '#ad7a45' }], n = segs.reduce((s, g) => s + g.n, 0), w = n * U, H = 24, deckY = 14;
      const post = o.post || '#8A5A34', rail = o.rail || '#A06A40';
      let el = '', x = 0;
      segs.forEach(g => { const sw = g.n * U; el += `<rect x="${x}" y="${deckY}" width="${sw}" height="8" fill="${g.color}"/><rect x="${x}" y="${deckY}" width="${sw}" height="3" fill="rgba(255,255,255,.35)"/>`; x += sw; });
      el += `<rect x="0" y="${deckY + 6}" width="${w}" height="2" fill="rgba(0,0,0,.18)"/>`;
      for (let i = 0; i <= n; i++) { const px = Math.min(w - 3, Math.max(0, i * U - 1.5)); el += `<rect x="${px}" y="3" width="3" height="${deckY - 2}" fill="${post}"/>`; }
      el += `<rect x="0" y="2" width="${w}" height="3" rx="1.5" fill="${rail}"/>`;
      return { svg: `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" style="display:block;overflow:visible">${el}</svg>`, w, h: H, deckY };
    },
    // the pointing hand (approved — the hand of all the games): a flat tapping hand, index finger up, blue sleeve.
    // → { svg, w: 44, h: 62, tip: [14, 0] } — tip = the fingertip, place it on what to press
    hand() {
      const el = '<polygon points="10,4 14,0 18,4 18,28 10,28" fill="#FFDDB8"/><polygon points="14,0 18,4 18,28 14,28" fill="#F6C99A"/>'
        + '<polygon points="18,16 25,15 26,28 18,28" fill="#F6C99A"/><polygon points="26,18 32,18 33,30 26,30" fill="#EBB585"/>'
        + '<polygon points="4,26 34,26 36,46 8,48" fill="#FFDDB8"/><polygon points="20,26 34,26 36,46 22,47" fill="#F6C99A"/>'
        + '<polygon points="0,30 6,27 9,38 3,39" fill="#FFDDB8"/>'
        + '<polygon points="7,47 36,45 37,60 8,62" fill="#3D6FE0"/><polygon points="22,46 36,45 37,60 23,61" fill="#2D57C2"/>';
      return { svg: `<svg width="44" height="62" viewBox="0 0 44 62" style="display:block">${el}</svg>`, inner: el, w: 44, h: 62, tip: [14, 0] };
    },
  };

  // ---------- the detective's tower (elevator game) ----------
  // one floor seen from the front, like a toy house: a dark shaft on the left, a window, and an iron stairway outside on the
  // right, going up to the next floor. x = 0 is the tower's left edge, z = 0 the floor, y = 0 where a character stands.
  // o: w, h (floor to floor), shaft (its width), sx0 → sx1 (the stairs' bottom and top; omit sx0 for none), lit, ledge, seed
  Object.assign(make, {
    towerFloor(o) {
      const w = o.w, h = o.h, sw = o.shaft, L = o.ledge || h * .34, seed = o.seed || 1, fy = L / 2, D = h * .5, meshes = [];
      const put = (b, x, y, z) => { meshes.push(b.move(x, y, z)); return b; };
      put(box(w - sw, D, h, o.mat || mat.brick, seed * 61, .03), sw + (w - sw) / 2, fy + D / 2, 0);
      put(box(sw, D, h, mat.masonry, seed * 61 + 1, .02), sw / 2, fy + D / 2, 0);
      meshes.push(decal([[sw * .12, 0], [sw * .88, 0], [sw * .88, h], [sw * .12, h]], fy, mat.windowDark, seed * 61 + 2));
      [.3, .7].forEach((k, i) => put(box(sw * .05, 1, h, mat.iron, seed * 61 + 3 + i, .02), sw * k, fy - 1.5, 0));
      // window, dark or lit
      // o.plain: a bare wall — no window and no ledge (nothing to count floor by floor); o.noLedge: the window only
      const ws = Math.min(h * .56, (w - sw) * .3), wx = o.winX != null ? o.winX : sw + (w - sw) * .22, wz = h * .5;
      const B = (a, b, c, m, dx, dz, k, sd) => put(box(a, b, c, m, sd, .04), wx + dx, fy - k, wz - c / 2 + dz);
      // o.noWindow: the wall and the ledge without a window (variety from floor to floor)
      if (!o.plain && !o.noWindow) {
        B(ws * 1.16, 2, ws * 1.2, mat.wood, 0, 0, 1, seed * 61 + 10);
        B(ws * .94, 2, ws * .98, o.lit ? mat.lampLight : mat.windowDark, 0, 0, 2.4, seed * 61 + 11);
        B(ws * .09, 2, ws, mat.wood, 0, 0, 3.4, seed * 61 + 12); B(ws * .96, 2, ws * .09, mat.wood, 0, 0, 3.6, seed * 61 + 13);
      }
      // ledge to walk on
      if (!o.plain && !o.noLedge) put(box(w + h * .12, L, h * .09, mat.iron, seed * 61 + 20, .04), w / 2, 0, -h * .09);
      if (o.sx0 != null) {
        const n = 4, x0 = o.sx0, x1 = o.sx1, dx = (x1 - x0) / n;
        meshes.push(limb([x0, L * .3, -h * .03], [x1, L * .3, h * .95], h * .035, h * .035, mat.iron, seed * 61 + 30, 4));
        for (let i = 0; i < n; i++) put(box(Math.abs(dx) * 1.12, L * .8, h * .075, mat.iron, seed * 61 + 31 + i, .05), x0 + dx * (i + .5), 0, h * (i + 1) / n - h * .11);
        meshes.push(limb([x0, -L * .4, -h * .03], [x1, -L * .4, h * .95], h * .035, h * .035, mat.iron, seed * 61 + 40, 4));
      }
      return place(meshes, Object.assign({ rot: 0 }, o, { x: 0 }), 0, { ordered: 'list' });
    },
    // ---------- furniture for the floors of a building (pop game, 4.12.2026 — waiting for approval) ----------
    // front view (rot 0), x = 0 the middle, z = 0 the floor, against the wall (y > 0 is toward it). o.size = height basis, o.mat = the cloth / wood
    sofa(o) {
      const S = o.size || 100, m = o.mat || mat.robe, seed = o.seed || 1, me = [], put = (b, x, y, z) => me.push(b.move(x, y, z));
      put(box(S * 1.1, S * .14, S * .34, m, seed * 91 + 1, .1), 0, S * .18, S * .2);                       // back
      put(box(S * 1.1, S * .42, S * .2, m, seed * 91, .08), 0, 0, S * .08);                               // seat
      [-1, 1].forEach((sx, i) => put(box(S * .16, S * .46, S * .3, m, seed * 91 + 2 + i, .12), sx * S * .55, 0, S * .06));
      [-1, 1].forEach((sx, i) => put(box(S * .06, S * .06, S * .08, mat.woodInner, seed * 91 + 4 + i, .05), sx * S * .5, -S * .16, 0));
      return place(me, Object.assign({ rot: 0 }, o), 0, { ordered: 'list' });
    },
    wardrobe(o) {
      const S = o.size || 100, m = o.mat || mat.wood, seed = o.seed || 1, me = [], put = (b, x, y, z) => me.push(b.move(x, y, z));
      put(box(S * .62, S * .32, S * 1.12, m, seed * 93, .04), 0, 0, S * .04);
      [-1, 1].forEach((sx, i) => put(box(S * .27, S * .04, S * .98, o.door || m, seed * 93 + 1 + i, .03), sx * S * .145, -S * .17, S * .1));
      [-1, 1].forEach((sx, i) => me.push(icosphere(0, mat.gold, seed * 93 + 4 + i).scale(S * .022).move(sx * S * .035, -S * .2, S * .62)));
      put(box(S * .7, S * .36, S * .06, m, seed * 93 + 6, .06), 0, 0, S * 1.16);                         // crown
      [-1, 1].forEach((sx, i) => put(box(S * .06, S * .06, S * .05, mat.woodInner, seed * 93 + 7 + i, .05), sx * S * .26, -S * .1, 0));
      return place(me, Object.assign({ rot: 0 }, o), 0, { ordered: 'list' });
    },
    table(o) {
      const S = o.size || 100, m = o.mat || mat.wood, seed = o.seed || 1, me = [], put = (b, x, y, z) => me.push(b.move(x, y, z));
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], i) => put(box(S * .06, S * .06, S * .42, m, seed * 95 + i, .05), sx * S * .38, sy * S * .15, 0));
      put(box(S * .92, S * .46, S * .06, m, seed * 95 + 4, .06), 0, 0, S * .42);
      return place(me, Object.assign({ rot: 0 }, o), 0, { ordered: 'list' });
    },
    // a chest of drawers; o.drawers (3): the game can write numbers on the drawer fronts (their middles: obj.labels, in model space)
    dresser(o) {
      const S = o.size || 100, m = o.mat || mat.wood, seed = o.seed || 1, n = o.drawers || 3, me = [], labels = [], put = (b, x, y, z) => me.push(b.move(x, y, z));
      put(box(S * .76, S * .34, S * .62, m, seed * 97, .04), 0, 0, S * .05);
      for (let i = 0; i < n; i++) { const z = S * (.08 + .19 * i); put(box(S * .66, S * .04, S * .16, o.door || m, seed * 97 + 1 + i, .04), 0, -S * .18, z);
        labels.push([0, -S * .21, z + S * .08]); }
      put(box(S * .82, S * .38, S * .05, m, seed * 97 + 9, .06), 0, 0, S * .67);
      [-1, 1].forEach((sx, i) => put(box(S * .06, S * .06, S * .05, mat.woodInner, seed * 97 + 10 + i, .05), sx * S * .32, -S * .1, 0));
      const obj = place(me, Object.assign({ rot: 0 }, o), 0, { ordered: 'list' }); obj.labels = labels; return obj;
    },
    // triangular roof with a thick rim, a round window and an antenna with a bulb; stands at z = 0
    towerRoof(o) {
      const w = o.w, h = o.h, seed = o.seed || 1, D = h * .5, meshes = [], cx = w / 2, over = w * .07, hw = w / 2 + over;
      const gh = h * (w / 2) / hw;
      meshes.push(limb([cx, D * .6, h * .8], [cx, D * .6, h * 1.62], w * .014, w * .008, mat.iron, seed * 67, 4));
      meshes.push(limb([cx - w * .08, D * .6, h * 1.3], [cx + w * .08, D * .6, h * 1.3], w * .008, w * .008, mat.iron, seed * 67 + 1, 4));
      meshes.push(icosphere(0, mat.flag, seed * 67 + 2).scale(w * .03).move(cx, D * .6, h * 1.66));
      meshes.push(gableWall(w, D, gh, mat.brick, seed * 67 + 3).move(cx, D / 2, 0));
      meshes.push(decal([[cx, gh], [cx + w / 2, 0], [cx, 0]], 0, M(['#4a2233', '#743846', '#9a5658'], .02), seed * 67 + 4));
      const ds = h * .2; [[1.25, mat.wood, 1], [1, mat.lampLight, 2]].forEach(([k, m, b], i) => { const d = disc(ds * k, 2, 8, m, seed * 67 + 5 + i, .02).move(cx, -b, h * .34 - ds * k); meshes.push(d); });
      roofSlabs(w, D, h, over, h * .16, mat.roofBlue, seed * 67 + 8, h).forEach(m => meshes.push(m.move(cx, D / 2, 0)));
      return place(meshes, Object.assign({ rot: 0 }, o), 0, { ordered: 'list' });
    },
    // the elevator cabin, in two layers: part 'back' (lit inside) goes behind the rider, 'front' (posts, gate) over the rider
    lift(o) {
      const w = o.w, h = o.h, seed = o.seed || 1, meshes = [], g = mat.gold, t = w * .09;
      const put = (b, x, y, z) => meshes.push(b.move(x, y, z));
      if (o.part === 'front') {
        [-1, 1].forEach((sx, i) => put(box(t, t, h * .9, g, seed * 71 + i, .05), sx * (w / 2 - t / 2), -t, 0));
        [.12, .3].forEach((k, i) => put(box(w * .86, t * .5, t * .55, g, seed * 71 + 4 + i, .05), 0, -t * 1.2, h * k));
        put(box(w * 1.06, t * 1.6, t * 1.1, g, seed * 71 + 2, .06), 0, -t, h * .86);
        put(box(w * 1.06, t * 1.6, t * .9, g, seed * 71 + 8, .06), 0, -t, -t * .5);
      } else {
        put(box(w * .94, t, h * .9, mat.wood, seed * 71 + 10, .02), 0, t, 0);
        put(box(w * .8, 1, h * .78, mat.lampLight, seed * 71 + 11, .03), 0, t * .4, h * .04);
      }
      return place(meshes, Object.assign({ rot: 0 }, o, { w: undefined }), 0, { ordered: 'list' });
    },
    // the evidence board: a wooden frame around dark cork
    board(o) {
      const w = o.w, h = o.h, seed = o.seed || 1, f = o.frame || Math.min(w, h) * .05, meshes = [];
      const put = (b, x, y, z) => meshes.push(b.move(x, y, z));
      put(box(w, 8, h, mat.wood, seed * 73, .02), 0, 4, 0);
      put(box(w - 2 * f, 4, h - 2 * f, mat.cork, seed * 73 + 1, .04), 0, -2, f);
      return place(meshes, Object.assign({ rot: 0 }, o), 0, { ordered: 'list' });
    },
  });

  // ---------- backdrops (whole scenes) ----------
  const scenes = {
    // noir backdrop (the elevator game): LP.useTheme('noir') first. A night city in two rows with a big faceted
    // moon, long clouds and lit windows. Markup for viewBox 0 0 1200 800 (slice); the ground is the game's.
    noir(o) {
      o = o || {}; const T = theme, W = 1200, id = o.id || 'noir', sky = o.sky || T.sky; // o.sky: another sky (an almost black one for contrast); the city does not change
      let svg = `<defs><linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
        <radialGradient id="${id}glow"><stop offset="0" stop-color="${T.glow}" stop-opacity="${o.sky ? .34 : .55}"/><stop offset=".5" stop-color="${T.glow}" stop-opacity="${o.sky ? .07 : .16}"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="800" fill="url(#${id}sky)"/><circle cx="600" cy="190" r="260" fill="url(#${id}glow)"/>`;
      svg += draw({ meshes: [icosphere(1, M(['#b7ae96', '#dcd3b4', '#f2ead0', '#fffbea'], .05), 5).scale(86)] }, camera({ a: .2, ox: 600, oy: 190 }));
      const rand = rng(77); for (let i = 0; i < 26; i++) { const x = rand() * W, y = rand() * 330, r = 1.2 + rand() * 1.8; svg += `<polygon points="${x.toFixed(1)},${(y - r * 1.6).toFixed(1)} ${(x + r).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y + r * 1.6).toFixed(1)} ${(x - r).toFixed(1)},${y.toFixed(1)}" fill="#fff" opacity="${(.35 + rand() * .4).toFixed(2)}"/>`; }
      [[180, 150, 130, 170, 'long'], [780, 250, 150, 210, 'long'], [1080, 110, 110, 190, 'long']].forEach(([x, y, sz, dur, kind], i) => {
        svg += `<g class="cloud" style="animation-duration:${dur}s;animation-delay:${-(x / 1400 * dur).toFixed(1)}s" opacity="${o.sky ? .3 : .8}">${draw(make.cloud({ size: sz, seed: i + 3, detail: 1, kind }), camera({ a: .16, ox: 0, oy: y }))}</g>`;
      });
      // o.clear = [x0, x1]: no building of the city may stand there (behind the game's own tower)
      const at = (list, oy, fog) => list.forEach(([mk, x, opt]) => {
        const cam = camera({ a: .1, ox: x, oy }), l = facets(make[mk](Object.assign({ fog }, opt)), cam), b = bounds(l);
        if (!o.clear || b.x + b.w < o.clear[0] || b.x > o.clear[1]) svg += polys(l);
      });
      at([['tallTower', 70, { size: 420, seed: 2, style: 'setback', mat: 'violet' }], ['tallTower', 250, { size: 330, seed: 3, style: 'tiers', mat: 'towerBlue' }], ['tallTower', 420, { size: 440, seed: 4, style: 'twist', mat: 'teal' }],
        ['tallTower', 660, { size: 360, seed: 6, style: 'setback', mat: 'towerBlue' }], ['tallTower', 830, { size: 440, seed: 5, style: 'tiers', mat: 'violet' }], ['tallTower', 1010, { size: 340, seed: 8, style: 'twist', mat: 'teal' }], ['tallTower', 1150, { size: 420, seed: 9, style: 'setback', mat: 'towerBlue' }]], 720, .55);
      at([['officeTower', 160, { size: 270, seed: 2, mat: 'towerBlue', windows: 'windowLight', top: 'antenna' }], ['officeTower', 545, { size: 240, seed: 3, mat: 'teal', windows: 'windowLight', top: 'antenna' }],
        ['officeTower', 925, { size: 260, seed: 4, mat: 'violet', windows: 'windowLight', top: 'helipad' }]], 800, .3);
      return svg;
    },
    // spider world backdrop (twins game, portrait phones — approved 28.11.2026): LP.useTheme('spider') first. Dusk between
    // purple and orange: a big low faceted sun, purple ridges running to the bottom in a warm fog, bare trees on the hills, webs in the
    // top corners, long clouds, glowing spores. The middle third (x 380–820) is what a portrait phone sees.
    spider(o) {
      o = o || {}; const T = theme, W = 1200, id = o.id || 'spd', sx = 690, sy = 250;
      let svg = `<defs><linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset=".55" stop-color="${T.sky[1]}"/><stop offset="1" stop-color="${T.sky[2]}"/></linearGradient>
        <radialGradient id="${id}glow"><stop offset="0" stop-color="${T.glow}" stop-opacity=".85"/><stop offset=".45" stop-color="${T.glow}" stop-opacity=".3"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="800" fill="url(#${id}sky)"/><circle cx="${sx}" cy="${sy}" r="260" fill="url(#${id}glow)"/><polygon points="${Array.from({ length: 11 }, (_, i) => { const t = i / 11 * 6.283 + .3; return (sx + Math.cos(t) * 62).toFixed(1) + ',' + (sy + Math.sin(t) * 62).toFixed(1); }).join(' ')}" fill="${T.sun}"/>`;
      [[300, 140, 170, 160], [900, 190, 150, 180]].forEach(([x, y, sz, dur], i) => {
        svg += `<g class="cloud" style="animation-duration:${dur}s;animation-delay:${-(x / 1400 * dur).toFixed(1)}s" opacity=".55">${draw(make.cloud({ size: sz, seed: i + 5, detail: 1, kind: 'long' }), camera({ a: .16, ox: 0, oy: y }))}</g>`;
      });
      const rand = rng(41); for (let i = 0; i < 22; i++) { const x = rand() * W, y = 120 + rand() * 480, r = 1.4 + rand() * 2.2; svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#ffc46a" opacity="${(.25 + rand() * .45).toFixed(2)}"/>`; }
      const BASE = 860, ca = Math.cos(.16);
      [{ oy: 520, width: 1700, h: 250, count: 6, seed: 7, fog: .5, snow: false }, { oy: 600, width: 1800, h: 180, count: 7, seed: 15, fog: .28, snow: false, mat: mat.leaf },
       { oy: 650, width: 1900, h: 110, count: 8, seed: 23, fog: .1, snow: false, mat: mat.grass }].forEach(r => {
        svg += draw(make.ridge(Object.assign({ skirt: (BASE - r.oy) / ca }, r)), camera({ a: .16, ox: W / 2, oy: r.oy }));
      });
      const trees = [[330, 632, 100, 1], [560, 620, 82, 2], [820, 634, 108, 3]];   // few: a bare tree is many facets
      trees.forEach(([x, y, sz, k]) => { const l = facets(make.tree({ size: sz, seed: k * 11, kind: 'bare', fog: .2 }), camera({ a: .3, ox: x, oy: y })), b = bounds(l);
        if (!o.clear || b.x + b.w < o.clear[0] || b.x > o.clear[1]) svg += polys(l); });
      // webs hang in the top corners of what a portrait phone sees (x 390–810) and of the wide picture — never behind the game in the middle
      [[392, 1, 150, 3], [808, -1, 150, 4], [0, 1, 190, 5], [1200, -1, 190, 6]].forEach(([x, k, r, sd]) => {
        svg += `<g transform="translate(${x},0) scale(${k},1)">${flat.web({ r, kind: 'corner', seed: sd, opacity: .5, spokes: 6, rings: 6 })}</g>`; });
      return svg;
    },
    // meadow backdrop (approved in the bridge game, 21.11.2026): sky and sun glow from the theme, a far snowy ridge in fog,
    // two rows of green hills whose shapes run down to the bottom, drifting clouds of three kinds, a few low-detail trees. Markup for viewBox 0 0 1200 800 (use preserveAspectRatio
    // "xMidYMid slice"). Clouds come in <g class="cloud"> with a duration and delay: animate .cloud in the page to drift them.
    meadow(o) {
      o = o || {}; const T = theme, W = 1200, id = o.id || 'mdw';
      let svg = `<defs><linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset=".55" stop-color="${T.sky[1]}"/><stop offset="1" stop-color="${T.sky[2]}"/></linearGradient>
        <radialGradient id="${id}glow"><stop offset="0" stop-color="${T.glow}" stop-opacity=".9"/><stop offset=".4" stop-color="${T.glow}" stop-opacity=".4"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="800" fill="url(#${id}sky)"/><circle cx="210" cy="140" r="200" fill="url(#${id}glow)"/><polygon points="${Array.from({ length: 9 }, (_, i) => { const t = i / 9 * 6.283 + .2; return (210 + Math.cos(t) * 38).toFixed(1) + ',' + (140 + Math.sin(t) * 38).toFixed(1); }).join(' ')}" fill="${T.sun}"/>`; // a faceted sun, not a perfect disc
      // clouds: three kinds, never two the same in a row
      [[120, 130, 170, 140, 'long'], [560, 80, 120, 180, 'round'], [860, 210, 100, 110, 'tall'], [1060, 150, 150, 160, 'long']].forEach(([x, y, s, dur, kind], i) => {
        svg += `<g class="cloud" style="animation-duration:${dur}s;animation-delay:${-(x / 1400 * dur).toFixed(1)}s">${draw(make.cloud({ size: s, seed: i + 3, detail: 1, kind }), camera({ a: .16, ox: 0, oy: y }))}</g>`;
      });
      // mountains and hills (approved), unchanged — only each cone's base continues down along its own slope to the bottom
      // of the picture (no flat band under them)
      const BASE = 860, ca = Math.cos(.16);
      [{ oy: 540, width: 1700, h: 230, count: 5, seed: 5, fog: .55, snow: .74 }, { oy: 610, width: 1800, h: 190, count: 6, seed: 13, fog: .3, snow: false, mat: mat.leaf },
       { oy: 650, width: 1900, h: 120, count: 8, seed: 21, fog: .1, snow: false, mat: mat.grass }].forEach(r => {
        svg += draw(make.ridge(Object.assign({ skirt: (BASE - r.oy) / ca }, r)), camera({ a: .16, ox: W / 2, oy: r.oy }));
      });
      [[70, 640, 90, 1], [190, 625, 70, 2], [1110, 640, 95, 3], [1000, 628, 66, 4], [300, 648, 60, 5], [900, 646, 64, 6]].forEach(([x, y, s, k]) => {
        const t = k % 3 ? make.tree({ size: s, seed: k * 7, kind: 'round', detail: 0, fog: .15 }) : make.pine({ size: s * 1.1, seed: k * 7, fog: .15 });
        const l = facets(t, camera({ a: .3, ox: x, oy: y })), b = bounds(l);
        // o.clear = [x0, x1]: no tree may stand there (behind the game's own tower), as in the noir backdrop
        if (!o.clear || b.x + b.w < o.clear[0] || b.x > o.clear[1]) svg += polys(l);
      });
      return svg;
    },
  };

  // desert day backdrop (test for the reduction practice, 28.11.2026): LP.useTheme('desert') first. A high faceted sun, thin
  // long clouds, far flat-topped mesas in a warm haze, a red rock ridge, then sand dunes that run to the bottom; a few cacti and
  // rocks at the sides. o.clear = [x0, x1]: nothing tall stands there. Markup for viewBox 0 0 1200 800 (slice).
  scenes.desert = function (o) {
    o = o || {}; const T = theme, W = 1200, id = o.id || 'dsr', sx = 930, sy = 140;
    let svg = `<defs><linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset=".55" stop-color="${T.sky[1]}"/><stop offset="1" stop-color="${T.sky[2]}"/></linearGradient>
      <radialGradient id="${id}glow"><stop offset="0" stop-color="${T.glow}" stop-opacity=".95"/><stop offset=".4" stop-color="${T.glow}" stop-opacity=".4"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="800" fill="url(#${id}sky)"/><circle cx="${sx}" cy="${sy}" r="230" fill="url(#${id}glow)"/><polygon points="${Array.from({ length: 10 }, (_, i) => { const t = i / 10 * 6.283 + .2; return (sx + Math.cos(t) * 50).toFixed(1) + ',' + (sy + Math.sin(t) * 50).toFixed(1); }).join(' ')}" fill="${T.sun}"/>`;
    [[160, 110, 150, 170, 'long'], [640, 70, 120, 200, 'long']].forEach(([x, y, sz, dur, kind], i) => {
      svg += `<g class="cloud" style="animation-duration:${dur}s;animation-delay:${-(x / 1400 * dur).toFixed(1)}s" opacity=".75">${draw(make.cloud({ size: sz, seed: i + 7, detail: 1, kind }), camera({ a: .16, ox: 0, oy: y }))}</g>`;
    });
    // mesas: wide drums with a flat top, few sides — big clean planes
    const rand = rng(o.seed || 9), mesas = [];
    [[-430, 170, 130, 1], [-120, 110, 90, 2], [250, 200, 150, 3], [520, 120, 80, 4]].forEach(([x, r, h, k]) => {
      const m = drum(6, [[r, -60], [r * .93, h * .82], [r * .8, h]], mat.mountain, 300 + k, rand, null, null, { ry: .45, jr: .05 });
      m.v = m.v.map(p => (p[2] > h * .99 ? [p[0], p[1], h] : p)); mesas.push(m.move(x, (k % 2) * 20, 0));
    });
    svg += draw(place(mesas, { fog: .45 }, 0, { ordered: true }), camera({ a: .16, ox: W / 2, oy: 520 }));
    const BASE = 860, ca = Math.cos(.16);
    [{ oy: 585, width: 1800, h: 120, count: 7, seed: 31, fog: .25, snow: false, mat: mat.earth }, { oy: 640, width: 1900, h: 80, count: 8, seed: 37, fog: .08, snow: false, mat: mat.grass },
     { oy: 680, width: 2000, h: 55, count: 9, seed: 43, fog: 0, snow: false, mat: mat.grassSide }].forEach(r => {
      svg += draw(make.ridge(Object.assign({ skirt: (BASE - r.oy) / ca }, r)), camera({ a: .16, ox: W / 2, oy: r.oy }));
    });
    [[80, 660, 120, 'cactus', 1], [250, 650, 80, 'cactus', 2], [1110, 662, 130, 'cactus', 3], [980, 650, 70, 'cactus', 4], [360, 668, 40, 'rock', 5], [860, 670, 46, 'rock', 6]].forEach(([x, y, sz, mk, k]) => {
      const l = facets(make[mk]({ size: sz, seed: k * 5, fog: .12, mat: mk === 'rock' ? mat.sandstone : undefined }), camera({ a: .3, ox: x, oy: y })), b = bounds(l);
      if (!o.clear || b.x + b.w < o.clear[0] || b.x > o.clear[1]) svg += polys(l);
    });
    return svg;
  };

  // ---------- biomes: a ground and the things that belong on it, kept together (ice things on ice, a forest on grass…) ----------
  // ground: materials by name ('grass') or [theme, name] for another theme's material. decor: [make, options, height × the
  // hero's height, tall] — tall things stand at the back of the ground, behind the character; small ones in front.
  const biomes = {
    meadow: { top: 'grass', side: 'earth', decor: [['tree', { kind: 'round', detail: 0 }, 2.2, 1], ['bush', {}, .42], ['flower', {}, .36], ['rock', {}, .13]] },
    hills:  { top: 'grass', side: ['desert', 'earth'], decor: [['tree', { kind: 'tall', detail: 0 }, 2.3, 1], ['stump', {}, .3], ['bush', {}, .42], ['flower', {}, .36]] },
    desert: { top: ['desert', 'grass'], lip: ['desert', 'grassSide'], side: 'sandstone', decor: [['cactus', {}, 1.4, 1], ['rock', { mat: 'sandstone' }, .13], ['log', {}, .28]] },
    rocky:  { top: 'leafTeal', side: 'stone', decor: [['tree', { kind: 'bare' }, 2, 1], ['rock', {}, .16], ['stump', {}, .3]] },
    forest: { top: 'pine', side: 'trunk', decor: [['pine', {}, 2.4, 1], ['tree', { kind: 'round', detail: 0, mat: 'leafTeal' }, 2.1, 1], ['stump', {}, .3], ['log', {}, .28], ['bush', { mat: 'pine' }, .42]] },
    ice:    { top: 'snow', lip: 'snow', side: ['ice', 'stone'], decor: [['pine', { mat: 'ice' }, 2.2, 1], ['rock', { mat: 'ice' }, .15], ['bush', { mat: 'snow' }, .36]] },
    // the spider world (LP.useTheme('spider') first — approved 28.11.2026)
    webwood: { top: ['spider', 'grass'], lip: ['spider', 'grassSide'], side: ['spider', 'earth'], decor: [['tree', { kind: 'bare', web: true }, 2.1, 1], ['toadstool', { mat: ['spider', 'glowcap'] }, .32], ['stump', {}, .3], ['rock', { mat: ['spider', 'stone'] }, .14]] },
    crystal: { top: ['spider', 'leafTeal'], lip: ['spider', 'grassSide'], side: ['spider', 'stone'], decor: [['rock', { mat: ['spider', 'crystal'], h: 1.7 }, .8, 1], ['toadstool', { mat: ['spider', 'glowcap'] }, .32], ['rock', { mat: ['spider', 'stone'] }, .15]] },
    ember:   { top: ['spider', 'autumn'], lip: ['spider', 'leafYellow'], side: ['spider', 'earth'], decor: [['tree', { kind: 'bare', web: true }, 2, 1], ['toadstool', { mat: ['spider', 'glowcap'] }, .3], ['log', {}, .28]] },
  };
  const matOf = v => (v == null ? undefined : Array.isArray(v) ? themes[v[0]].mat[v[1]] : mat[v]);
  // → { top, lip, side (ready for make.ground), decor: [{ size, tall, make(o) }] }
  function biome(name) {
    const b = biomes[name] || biomes.meadow, g = { name, top: matOf(b.top), lip: matOf(b.lip), side: matOf(b.side) };
    g.decor = b.decor.map(([mk, opt, size, tall], i) => ({ id: name + i, mk, size, tall: !!tall, web: !!opt.web,
      make: o => make[mk](Object.assign({}, opt, opt.mat ? { mat: matOf(opt.mat) } : null, o)) }));
    return g;
  }

  // ---------- the child's own hero ----------
  // More kinds and three more slots (22.12.2026, WEAR above): hair, pants, shoes, shirt also take a kind; beard, back, held: {kind, color}.
  // look = { shirt|pants|shoes|hair: {color}, glasses|hat: {kind, color} } (shirt kind: stripes | coat; glasses kind: round | square | patch) — every slot optional; an empty look is the
  // default hero. Every game and page draws the child's character through this one function.
  function hero(look, o) {
    const L = look || {}, m = k => (L[k] && L[k].color ? dye(L[k].color) : undefined);
    const browOf = c => { const [h, s, l] = toHsl(c); return fromHsl(h, s, Math.min(l * .6, .34)); };
    const kind = k => L[k] && L[k].kind, hatK = kind('hat');
    // pieces from the games' characters (shop, 14.12.2026): pirate hats, an eye patch, a striped shirt; the detective's coat
    const pirHat = hatK === 'tricorn' || hatK === 'bandana', patch = kind('glasses') === 'patch', stripes = kind('shirt') === 'stripes';
    const pirate = pirHat || patch || stripes ? { hat: pirHat ? hatK : undefined, hatMat: pirHat ? dye(L.hat.color || '#33373b') : undefined, trim: mat.gold,
      patch: patch ? 'R' : undefined, patchColor: patch ? L.glasses.color : undefined, stripes: stripes ? mat.white : undefined, rows: stripes } : undefined;
    const coat = kind('shirt') === 'coat', wear = {};
    Object.keys(WEAR).forEach(k => { if (kind(k) && L[k].color && !(k === 'shirt' && (coat || stripes))) wear[k] = { kind: L[k].kind, mat: dye(L[k].color) }; });
    return make.buddy(Object.assign({ outfit: 'kid', size: 100, shirt: m('shirt'), pants: m('pants'), shoe: m('shoes'), hair: m('hair'),
      browColor: L.hair && L.hair.color ? browOf(L.hair.color) : undefined, pirate, wear, trench: coat, coat: coat ? m('shirt') : undefined,
      glasses: patch ? undefined : L.glasses, hat: hatK && !pirHat ? { kind: hatK, mat: dye(L.hat.color || '#ef5c55') } : undefined }, o));
  }

  // one item alone, as it is worn (the shop's picture of it). Glasses are a flat layer on the face: they have no body here
  const item = (slot, worn, o) => hero({ [slot]: worn }, Object.assign({ pose: 'stand', t: 0, rot: -.35, only: slot }, o, { only: slot }));

  // the characters (approved 22.12.2026): each one is a look, so all of its pieces can come out of a box.
  // LP.character(id, { pose, t, rot, … }) — like hero(), with the character's own skin, lashes and size
  const cast = {
    wizard: { name: 'קוסם', look: { shirt: { kind: 'robe', color: '#6a44b0' }, hat: { kind: 'wizard', color: '#6a44b0' }, beard: { kind: 'long', color: '#e9edf0' }, hair: { color: '#e9edf0' }, held: { kind: 'staff', color: '#5aa2f0' }, shoes: { kind: 'curl', color: '#8a5fc4' } } },
    warlock: { name: 'מכשף מרושע', look: { shirt: { kind: 'robe', color: '#c22a35' }, hat: { kind: 'horns', color: '#33363f' }, beard: { kind: 'goatee', color: '#2f3138' }, hair: { kind: 'long', color: '#2f3138' }, held: { kind: 'orb', color: '#ef3b45' }, shoes: { kind: 'curl', color: '#33363f' }, pants: { color: '#33363f' } }, o: { brows: [-.12, -.06] } },
    huntress: { name: 'ציידת', look: { shirt: { kind: 'hunter', color: '#4fae55' }, pants: { color: '#7a5436' }, shoes: { kind: 'boots', color: '#8a5a34' }, hair: { kind: 'braids', color: '#b5562a' }, hat: { kind: 'robin', color: '#3f8f4a' }, back: { kind: 'quiver', color: '#a86b3c' }, held: { kind: 'bow', color: '#a86b3c' } }, o: { lashes: true } },
    dancer: { name: 'רקדנית', look: { shirt: { kind: 'ruffle', color: '#ee77ab' }, pants: { kind: 'tutu', color: '#f59ac2' }, shoes: { kind: 'ballet', color: '#ee77ab' }, hair: { kind: 'bun', color: '#4a2c1e' }, hat: { kind: 'tiara', color: '#f2c431' }, held: { kind: 'ribbon', color: '#8a5fc4' } }, o: { lashes: true } },
    giantess: { name: 'ענקית חד־עין', look: { shirt: { kind: 'fluff', color: '#b98a5a' }, pants: { kind: 'fur', color: '#e0973f' }, shoes: { kind: 'paws', color: '#8a5a34' }, hair: { kind: 'wild', color: '#d63a45' }, glasses: { kind: 'eye', color: '#4fae55' }, held: { kind: 'club', color: '#9a6a3e' } }, o: { lashes: true, size: 150 } },
    unicorn: { name: 'נערת חד־קרן', look: { shirt: { color: '#f4eefb' }, pants: { kind: 'gown', color: '#a984dd' }, shoes: { kind: 'fluffy', color: '#ee77ab' }, hair: { kind: 'mane', color: '#ee77ab' }, hat: { kind: 'unicorn', color: '#f2c431' }, back: { kind: 'tail', color: '#ee77ab' }, held: { kind: 'wand', color: '#f2c431' } }, o: { lashes: true } },
    footballer: { name: 'כדורגלן', look: { shirt: { kind: 'jersey', color: '#4776c0' }, pants: { kind: 'shorts', color: '#4776c0' }, shoes: { kind: 'cleats', color: '#f58b2e' }, hair: { color: '#2b1c14' }, glasses: { kind: 'sun', color: '#f2c431' }, held: { kind: 'ball', color: '#33363f' } }, o: { skin: material(['#6b3d22', '#935a35', '#b87849', '#d99b69'], .03) } },
    superhero: { name: 'גיבור על', look: { shirt: { kind: 'emblem', color: '#4776c0' }, pants: { kind: 'belt', color: '#d63a45' }, shoes: { kind: 'winged', color: '#ef5c55' }, hair: { color: '#24252c' }, glasses: { kind: 'mask', color: '#d63a45' }, back: { kind: 'cape', color: '#ef5c55' }, held: { kind: 'shield', color: '#ef5c55' } } },
    // the rival of the course's story (docs/course/story-plan.md, approved 23.12.2026): not in the magic duel, his pieces are ordinary shop pieces
    aphror: { name: 'אפרור', look: { shirt: { kind: 'robe', color: '#59606f' }, pants: { color: '#3b4050' }, shoes: { kind: 'curl', color: '#3b4050' }, hair: { color: '#cfd6e0' }, beard: { kind: 'goatee', color: '#cfd6e0' }, held: { kind: 'staff', color: '#8fd0c4' }, hat: { kind: 'crown', color: '#f2c431' }, back: { kind: 'cape', color: '#7a4a86' } }, o: { skin: material(['#a98a80', '#cfaea0', '#ead0c2', '#f8e6db'], .03), expression: 'squint' } },
  };
  const character = (id, o) => hero(cast[id].look, Object.assign({}, cast[id].o, o));

  // the colours the hero wears now (look from the shop) — for particles when the hero bursts, and anything else that should match
  function heroColors(look) {
    const L = look || {}, c = (k, d) => (L[k] && L[k].color) || d, shirt = c('shirt', '#ef5c55');
    return [shirt, shade(shirt, .78), '#f2bb92', c('pants', '#4776c0'), c('hair', '#5e4130'), c('shoes', '#3f444c')]
      .concat(L.hat && L.hat.kind ? [L.hat.color || '#ef5c55'] : [], L.glasses && L.glasses.kind ? [L.glasses.color || '#33373b'] : []);
  }

  // ---------- living characters (the elevator game, 24.11.2026): for every character in every game ----------
  // a character is never frozen, also while nothing happens: it looks where something happens, blinks, its brows play, it
  // makes faces and small acts while waiting. One mind per character:
  //   const m = LP.mind({ acts: [...] });  each frame: m(now in ms, input) → { pose, t, rot, expression, gaze, blink, talk, brows }
  // input: look [x, y] in -1..1 (or null: glances around), talking, pose + expression the game wants now (pose 'stand' = free),
  //   mood 'calm' | 'happy' | 'unhappy' (brows), idle: true = waiting for the child, acts are allowed, rot: the resting turn.
  const ACTS = [{ pose: 'wave', expression: 'happy', ms: 1900 }, { expression: 'joy', ms: 1500 }, { expression: 'surprised', ms: 1200 },
    { pose: 'think', expression: 'puzzled', ms: 2000 }, { pose: 'wave', expression: 'joy', ms: 1800 }, { pose: 'jump', expression: 'joy', ms: 1000 }];
  const BROW_ACTS = [[[0, .09], [0, .09]], [[.02, .13], [-.02, -.04]], [[-.02, -.04], [.02, .13]], [[-.06, -.05], [-.06, -.05]], [[.06, .05], [.06, .05]], [[0, .14], [0, .14]]];
  const MOODS = { calm: [0, 0], happy: [.02, .1], unhappy: [-.05, -.03] };
  function mind(o) {
    o = o || {};
    const acts = o.acts || ACTS, turn = o.turn == null ? .3 : o.turn, R = (a, b) => a + Math.random() * (b - a);
    const g = [0, 0], b = [[0, 0], [0, 0]];
    let t0 = null, poseNow = '', poseT = 0, act = null, actEnd = 0, nextAct = 0, lastAct = -1, blinkAt = 0, blink2 = false, glance = [0, 0], nextGlance = 0, brow = null, browEnd = 0, nextBrow = 0, rot = null;
    return function (now, inp) {
      inp = inp || {};
      if (t0 == null) { t0 = now; blinkAt = now + R(800, 2500); nextAct = now + R(2500, 5000); nextBrow = now + R(700, 1800); nextGlance = now + R(800, 2000); }
      const free = !inp.pose || inp.pose === 'stand' || inp.pose === o.rest;
      // acts, only while waiting; never the same one twice in a row
      if (act && (now > actEnd || !inp.idle || !free)) { act = null; nextAct = now + R(2600, 5200); }
      if (!act && inp.idle && free && !inp.talking && acts.length && now > nextAct) {
        let i = Math.floor(Math.random() * acts.length); if (i === lastAct) i = (i + 1) % acts.length;
        lastAct = i; act = acts[i]; actEnd = now + act.ms;
      }
      if (!inp.idle) nextAct = Math.max(nextAct, now + 1200);
      const pose = !free ? inp.pose : (act && act.pose) || o.rest || 'stand';
      if (pose !== poseNow) { poseNow = pose; poseT = now; }
      // eyes: at what happens, or small glances around
      if (now > nextGlance) { nextGlance = now + R(900, 2800); glance = Math.random() < .45 ? [0, 0] : [R(-.8, .8), R(-.5, .5)]; }
      const want = inp.look || glance, far = Math.abs(want[0] - g[0]) + Math.abs(want[1] - g[1]);
      if (far > 1 && now > blinkAt - 900 && now < blinkAt) blinkAt = now; // a big jump of the eyes often comes with a blink
      for (let i = 0; i < 2; i++) g[i] += (want[i] - g[i]) * .3;
      if (now > blinkAt + 130) { blink2 = !blink2 && Math.random() < .2; blinkAt = now + (blink2 ? 180 : R(1800, 4600)); }
      // brows: they play while nothing is said, bounce with the words, and carry the mood
      if (brow && now > browEnd) { brow = null; nextBrow = now + R(900, 2600); }
      if (!brow && now > nextBrow) { brow = BROW_ACTS[Math.floor(Math.random() * BROW_ACTS.length)]; browEnd = now + R(450, 1100); }
      const md = MOODS[inp.mood] || MOODS.calm, sp = inp.talking ? .05 * Math.sin(now / 170) : 0, k = inp.mood && inp.mood !== 'calm' ? .4 : 1;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) b[i][j] += ((brow ? brow[i][j] * k : 0) + md[j] + (j ? sp : 0) - b[i][j]) * .35;
      const base = inp.rot || 0, wr = base + g[0] * turn;
      rot = rot == null || inp.snap ? wr : rot + (wr - rot) * .35;
      return { pose, t: (now - poseT) / 1000, rot, expression: (act && act.expression) || inp.expression, gaze: [g[0], g[1]], blink: now >= blinkAt && now <= blinkAt + 130,
        talk: inp.talking ? .15 + .85 * Math.abs(Math.sin(now / 95) * Math.cos(now / 410)) : 0, brows: [b[0].slice(), b[1].slice()] };
    };
  }
  // ---------- smooth motion (16.12.2026, from the penalty test): what moves is a picture on a <canvas>, not SVG polygons ----------
  // Hundreds of SVG polygons that change many times a second cost the browser layout and paint on every frame. Here the flat
  // triangles are drawn by WebGL (one hidden canvas for the whole page) and copied into the canvas of the character.
  // A device without WebGL, or a very small picture, gets the same polygons from the 2D canvas.
  let triDraw = null;
  function tris(c, l, box, w, h) {
    if (w * h < 17000) return false; // a canvas this small lives in the main memory: copying from WebGL would be the slow part
    if (!triDraw) triDraw = triMaker();
    return triDraw(c, l, box, w, h);
  }
  const triMaker = () => {
    let cv=null,gl=null,loc=null,buf=null,data=new Float32Array(6*3*800);const rgb={};
    const col=h=>rgb[h]||(rgb[h]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));
    try{
      cv=document.createElement('canvas');gl=cv.getContext('webgl',{antialias:true,alpha:true,depth:false,stencil:false});
      if(gl){
        const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o},pr=gl.createProgram();
        gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;attribute vec3 c;uniform vec4 b;varying vec3 v;void main(){v=c;gl_Position=vec4((p.x-b.x)/b.z*2.-1.,1.-(p.y-b.y)/b.w*2.,0.,1.);}'));
        gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}'));
        gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))gl=null;
        else{gl.useProgram(pr);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);loc=gl.getUniformLocation(pr,'b');
          const p=gl.getAttribLocation(pr,'p'),c=gl.getAttribLocation(pr,'c');gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(c);gl.vertexAttribPointer(p,2,gl.FLOAT,false,20,0);gl.vertexAttribPointer(c,3,gl.FLOAT,false,20,8);gl.clearColor(0,0,0,0)}
      }
    }catch(e){gl=null}
    if(cv)cv.addEventListener('webglcontextlost',()=>{gl=null});
    /* the polygons into c (a canvas w × h that shows box [x, y, w, h] of the library's units) */
    return (c,l,box,w,h)=>{
      if(!l.length)return true;if(!gl)return false;
      if(cv.width<w||cv.height<h){cv.width=Math.max(cv.width,w);cv.height=Math.max(cv.height,h)}
      if(data.length<l.length*15)data=new Float32Array(l.length*30);
      let n=0;for(const f of l){const k=col(f.fill);for(const q of f.pts){data[n++]=q[0];data[n++]=q[1];data[n++]=k[0];data[n++]=k[1];data[n++]=k[2]}}
      gl.viewport(0,cv.height-h,w,h);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(loc,box[0],box[1],box[2],box[3]);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,n/5);
      if(gl.isContextLost())return false;
      c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(cv,0,0,w,h,0,0,w,h);c.restore();return true}
  };
  function paintPolys(c, l) {
    c.lineWidth = .7; c.lineJoin = 'round';
    for (const f of l) {
      const q = f.pts; c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) c.lineTo(q[i][0], q[i][1]); c.closePath();
      c.fillStyle = c.strokeStyle = f.fill; c.fill(); c.stroke();
    }
  }
  const roundRect = (p, x, y, w, h, r) => { p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); };
  // the flat face: the SVG string of face() (paths, ellipses, circles, rects, polygons) → canvas
  function paintSvg(c, svg) {
    for (const m of svg.matchAll(/<(path|ellipse|circle|rect|polygon)\s([^>]*?)\/?>/g)) {
      const a = {}; for (const t of m[2].matchAll(/([\w-]+)="([^"]*)"/g)) a[t[1]] = t[2];
      const p = m[1] === 'path' ? new Path2D(a.d) : m[1] === 'polygon' ? new Path2D('M' + a.points.trim().replace(/\s+/g, 'L') + 'Z') : new Path2D();
      if (m[1] === 'rect') roundRect(p, +a.x, +a.y, +a.width, +a.height, +a.rx || 0);
      else if (m[1] === 'ellipse' || m[1] === 'circle') p.ellipse(+a.cx, +a.cy, +(a.rx || a.r), +(a.ry || a.r), 0, 0, 7);
      const o = +(a.opacity || 1);
      if (a.fill !== 'none') { c.globalAlpha = o * (a['fill-opacity'] || 1); c.fillStyle = a.fill || '#000'; c.fill(p); }
      if (a.stroke && a.stroke !== 'none') { c.globalAlpha = o; c.strokeStyle = a.stroke; c.lineWidth = +(a['stroke-width'] || 1); c.lineCap = a['stroke-linecap'] || 'butt'; c.lineJoin = a['stroke-linejoin'] || 'miter'; c.stroke(p); }
    }
    c.globalAlpha = 1;
  }
  // facets + face → a canvas of w × h pixels, k pixels to a unit, showing box [x, y, …]. Meshes marked .overFace go over the face
  function paint(c, list, faceSvg, box, k, body) { // body: the picture of everything under the face, when it did not change
    const w = c.canvas.width, h = c.canvas.height, b = [box[0], box[1], w / k, h / k];
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    const put = l => { if (l.length && !tris(c, l, b, w, h)) paintPolys(c, l); };
    if (body) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(body, 0, 0); c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k); } else put(list.filter(f => !f.over));
    if (faceSvg) paintSvg(c, faceSvg); put(list.filter(f => f.over));
  }
  // a thing that does not change, drawn once: → { canvas, vb } (put it with drawImage, or into the page). o: h = height in px, a, pad
  function picture(obj, o) {
    const cam = camera({ a: o.a == null ? .3 : o.a }), l = facets(obj, cam), q = bounds(l), p = Math.max(q.w, q.h) * (o.pad == null ? .02 : o.pad) + .5;
    const vb = [q.x - p, q.y - p, q.w + 2 * p, q.h + 2 * p], k = o.h / vb[3] * Math.min(2, root.devicePixelRatio || 1), cv = root.document.createElement('canvas');
    cv.width = Math.ceil(vb[2] * k); cv.height = Math.ceil(vb[3] * k); paint(cv.getContext('2d'), l, face(obj, cam), vb, k);
    return { canvas: cv, vb };
  }
  // the element a character lives in: <div data-lp="" style={LP.frame(vb, w, h)}>. The size is only a default (as the width / height of
  // an <svg>): a game's CSS may set another one, and 'auto' keeps the proportions of vb
  const px = v => (typeof v === 'number' ? v + 'px' : v);
  const frame = (vb, w, h) => ({ '--lpw': px(w), '--lph': px(h), aspectRatio: vb[2] + ' / ' + vb[3] });
  if (root.document && root.document.head) {
    const st = root.document.createElement('style');
    st.textContent = ':where([data-lp]){display:block;position:relative;flex-shrink:0;width:var(--lpw);height:var(--lph)}';
    root.document.head.prepend(st);
  }
  // the canvas inside an element (a <div> as big as the view box vb): the same place as an <svg> with this viewBox,
  // preserveAspectRatio xMidYMax meet and overflow visible. It grows when a pose goes out of the box, and follows the element's size
  function surface(el, vb) {
    const cv = el.ownerDocument.createElement('canvas'), c = cv.getContext('2d');
    cv.style.cssText = 'position:absolute;display:block;max-width:none;pointer-events:none'; el.replaceChildren(cv);
    const m = Math.max(vb[2], vb[3]) * .06;
    let x0 = vb[0] - m, y0 = vb[1] - m, x1 = vb[0] + vb[2] + m, y1 = vb[1] + vb[3] + m, W = 0, H = 0, zoom = 1, zoomAt = 0, was = '', last = null, seen = null, base = null, baseOf = null, baseSig = '';
    const size = () => { const s = root.getComputedStyle(el); W = parseFloat(s.width) || 0; H = parseFloat(s.height) || 0; };
    const draw = (l, f, now) => {
      last = [l, f];
      for (const p of l) for (const q of p.pts) { if (q[0] < x0) x0 = q[0] - m; if (q[0] > x1) x1 = q[0] + m; if (q[1] < y0) y0 = q[1] - m; if (q[1] > y1) y1 = q[1] + m; }
      if (!(W > 0 && H > 0)) return;
      if (now > zoomAt) { zoomAt = now + 500; const z = Math.max(1, Math.min(3, el.getBoundingClientRect().width / W)); if (z > zoom * 1.15 || z < zoom * .6) zoom = z; } // a world that zooms in: stay sharp
      const s = Math.min(W / vb[2], H / vb[3]), k = Math.min(s * Math.min(slowDevice ? 1.35 : 2, root.devicePixelRatio || 1) * zoom, 2048 / Math.max(x1 - x0, y1 - y0));
      const sig = [x0, y0, x1, y1, W, H, k].join();
      if (sig !== was) {
        was = sig; cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((y1 - y0) * k);
        cv.style.left = ((W - vb[2] * s) / 2 + (x0 - vb[0]) * s) + 'px'; cv.style.top = (H - vb[3] * s + (y0 - vb[1]) * s) + 'px';
        cv.style.width = cv.width / k * s + 'px'; cv.style.height = cv.height / k * s + 'px';
      }
      // the same body as in the last picture, only the face moved: the body is kept as a picture, and just copied
      if (l.keep && cv.width * cv.height < 40000) { // a small body that comes back again and again (the steps of a wing): each one keeps its own picture
        if (!l.pic || l.picSig !== sig) { l.pic = el.ownerDocument.createElement('canvas'); l.pic.width = cv.width; l.pic.height = cv.height; paint(l.pic.getContext('2d'), l.filter(q => !q.over), '', [x0, y0], k); l.picSig = sig; }
        paint(c, l, f, [x0, y0], k, l.pic);
      } else if (l === seen) {
        if (baseOf !== l || baseSig !== sig) {
          base = base || el.ownerDocument.createElement('canvas'); if (base.width !== cv.width || base.height !== cv.height) { base.width = cv.width; base.height = cv.height; }
          paint(base.getContext('2d'), l.filter(q => !q.over), '', [x0, y0], k); baseOf = l; baseSig = sig;
        }
        paint(c, l, f, [x0, y0], k, base);
      } else paint(c, l, f, [x0, y0], k);
      seen = l;
    };
    size();
    const ro = root.ResizeObserver && new root.ResizeObserver(() => { const a = W, b = H; size(); if ((a !== W || b !== H) && last) draw(last[0], last[1], 0); });
    if (ro) ro.observe(el);
    return { draw, stop() { if (ro) ro.disconnect(); } };
  }
  // many characters on a page: one new body a frame (unless one is already late), so that no frame carries all of them
  // a slow device: when most of the frames come late for a while, the characters move a little less often and are drawn a little less
  // sharp (for the rest of the page). LP.slow() tells a game to do the same with its own canvases
  let slowDevice = false, paceAt = 0, late = 0;
  const pace = now => { const d = now - paceAt; if (d < 4) return; paceAt = now; if (d < 250) late = Math.max(0, late + (d > 30 ? d : -d)); if (late > 2500) slowDevice = true; };
  let slotAt = -1e9;
  const slot = (now, last, gap) => { if (slowDevice && now - last < gap * 1.5) return false; if (Math.abs(now - slotAt) < 4 && now - last < gap * 1.9) return false; slotAt = now; return true; };

  // a thing that moves in a loop (a monster, a boat, a walking animal; or a chest, drawn once): build(t in seconds) → object, or null
  // = keep the last picture. el = a <div> the size of vb. o: build, vb, a, fps, run (false = once), until (seconds). → stop()
  function live(el, o) {
    const cam = camera({ a: o.a == null ? .3 : o.a }), sf = surface(el, o.vb), gap = 1000 / (o.fps || 20) - 2, t0 = root.performance.now();
    const draw = now => { const x = o.build((now - t0) / 1000); if (x) sf.draw(facets(x, cam).map(f => (f.over ? Object.assign(f, { over: false }) : f)), face(x, cam), now); };
    let raf = 0, last = t0;
    draw(t0);
    const loop = now => {
      pace(now);
      if (now - last >= gap && slot(now, last, gap)) { last = now; draw(now); }
      if (o.until != null && (now - t0) / 1000 > o.until) { draw(t0 + o.until * 1000); return; }
      raf = root.requestAnimationFrame(loop);
    };
    if (o.run !== false) raf = root.requestAnimationFrame(loop);
    return () => { root.cancelAnimationFrame(raf); sf.stop(); };
  }

  // draws a living character and keeps it alive: in a <div> the size of o.vb — on a canvas (the rule); inside a bigger <svg> (a <g>) — as
  // polygons (a fixed pool of polygons; a resting body is not redrawn, only its
  // face). o: make(p) → object, mind, input() → the mind's input (+ anything make needs; a number in `redraw` forces a new body),
  // a = camera tilt, fps, talkBody: the body moves with the words (a moustache). → stop()
  const MOVING = { run: 1, kick: 1, kickL: 1, ready: 1, dive: 1, slide: 1, walk: 1, jump: 1, cheer: 1, scared: 1, wave: 1, think: 1 };
  function perform(el, o) {
    if (o.vb && !el.namespaceURI.endsWith('svg')) return performCanvas(el, o);
    const NS = 'http://www.w3.org/2000/svg', D = el.ownerDocument, cam = camera({ a: o.a == null ? .3 : o.a }), g = D.createElementNS(NS, 'g'), fg = D.createElementNS(NS, 'g'), og = D.createElementNS(NS, 'g'), pool = [], opool = [];
    el.replaceChildren(g, fg, og); // og: meshes marked .overFace (pirate hats), over the face layer
    const m = o.mind || mind(), still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let obj = null, key = '', faceWas = '', last = -1e9, raf = 0;
    const body = x => { const all = facets(x, cam); layer(all.filter(f => !f.over), pool, g); layer(all.filter(f => f.over), opool, og); };
    const layer = (l, pool, g) => {
      for (let i = 0; i < Math.max(l.length, pool.length); i++) {
        let p = pool[i];
        if (!p) { p = D.createElementNS(NS, 'polygon'); p.setAttribute('stroke-width', '.7'); p.setAttribute('stroke-linejoin', 'round'); g.appendChild(p); pool.push(p); }
        const f = l[i];
        if (!f) { if (!p._h) { p.setAttribute('display', 'none'); p._h = 1; } continue; }
        if (p._h) { p.removeAttribute('display'); p._h = 0; }
        p.setAttribute('points', f.pts.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '));
        if (p._f !== f.fill) { p.setAttribute('fill', f.fill); p.setAttribute('stroke', f.fill); p._f = f.fill; }
      }
    };
    const frame = now => {
      const inp = o.input ? o.input() : {}, p = m(now, inp);
      if (still) Object.assign(p, { blink: false, talk: 0 });
      const k = [p.pose, p.expression, Math.round(p.rot * 40), inp.redraw, o.talkBody ? p.talk.toFixed(1) : ''].join('|');
      if (!obj || MOVING[p.pose] || k !== key) { key = k; obj = o.make(Object.assign({}, inp, p)); body(obj); }
      else if (obj.face) Object.assign(obj.face, { gaze: p.gaze, blink: p.blink, talk: p.talk, brows: p.brows });
      const f = face(obj, cam); if (f !== faceWas) { faceWas = f; fg.innerHTML = f; }
    };
    const loop = now => { raf = root.requestAnimationFrame(loop); if (now - last < 1000 / (o.fps || 18) - 2) return; last = now; frame(now); };
    frame(root.performance.now());
    raf = root.requestAnimationFrame(loop);
    return () => root.cancelAnimationFrame(raf);
  }
  const SETTLED = { kick: 1.1, kickL: 1.1, dive: 1 }; // seconds after which a pose no longer moves
  function performCanvas(el, o) {
    const cam = camera({ a: o.a == null ? .3 : o.a }), sf = surface(el, o.vb), gap = 1000 / (o.fps || 18) - 2, m = o.mind || mind();
    const still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let obj = null, key = '', was = null, list = [], last = -1e9, raf = 0;
    // o.cache = how many bodies to keep: a body that was already built (the same pose, expression, turn and redraw) is used again. Only when
    // everything make() looks at is in the key. o.onBody(obj): the body on the screen changed
    const kept = o.cache ? new Map() : null;
    const frame = now => {
      const inp = o.input ? o.input() : {}, p = m(now, inp); let body = false;
      if (still) Object.assign(p, { blink: false, talk: 0 });
      // with a cache, the first moments of a moving pose go in steps, so the next walk or jump finds them ready
      const steps = kept && MOVING[p.pose] && p.t < 1.4; if (steps) p.t = Math.round(p.t * 20) / 20;
      const k = [p.pose, p.expression, Math.round(p.rot * 40), inp.redraw, o.talkBody ? p.talk.toFixed(1) : '', steps ? p.t : ''].join('|');
      if (!obj || k !== key || (MOVING[p.pose] && !steps && !(p.t > SETTLED[p.pose]))) {
        const keep = kept && (steps || !MOVING[p.pose]), old = keep && kept.get(k); key = k; body = true;
        if (old) { obj = old[0]; list = old[1]; if (obj.face) Object.assign(obj.face, { gaze: p.gaze, blink: p.blink, talk: p.talk, brows: p.brows }); }
        else {
          obj = o.make(Object.assign({}, inp, p)); list = facets(obj, cam);
          if (keep) { list.keep = true; if (kept.size >= o.cache) kept.delete(kept.keys().next().value); kept.set(k, [obj, list]); }
        }
        if (o.onBody) o.onBody(obj);
      }
      else if (obj.face) Object.assign(obj.face, { gaze: p.gaze, blink: p.blink, talk: p.talk, brows: p.brows });
      const f = face(obj, cam); if (body || f !== was) { was = f; sf.draw(list, f, now); }
    };
    const loop = now => { raf = root.requestAnimationFrame(loop); pace(now); if (now - last < gap || !slot(now, last, gap)) return; last = now; frame(now); };
    frame(root.performance.now());
    raf = root.requestAnimationFrame(loop);
    return () => { root.cancelAnimationFrame(raf); sf.stop(); };
  }
  // where to look, from the middle of an element to a point on the screen (client coordinates) → [x, y] in -1..1
  function lookAt(el, x, y) {
    if (!el) return null      // the character is gone (unmounted): nowhere to look
    const r = el.getBoundingClientRect(), c = n => Math.max(-1, Math.min(1, n));
    return [c((x - r.left - r.width / 2) / 110), c((y - r.top - r.height * .4) / 100)];
  }

  // ---------- space (the slide game ״מגלשת הפורטלים״, 5.12.2026 — new, waiting for approval) ----------
  // a night of deep navy and violet; the islands are moon rock (lilac grey dust on dark stone). The game tints the ground
  // with the colour of the last portal (LP.dye of a mix), so these are only the starting ones.
  themes.space = {
    sky: ['#05071c', '#161040', '#36195a'], fog: '#241c4a', sun: '#ffe9a8', glow: '#8a6cff', shadow: '#05040f',
    mat: Object.assign({}, themes.day.mat, {
      grass: M(['#4c4766', '#6f6a8c', '#9a95b6', '#cdc8e2'], .08), grassSide: M(['#36324e', '#4f4a6c', '#6c6790'], .05),
      earth: M(['#14112a', '#221e40', '#353058', '#4f4876'], .07), stone: M(['#1e1b36', '#332f52', '#514c76', '#7d78a2', '#b2aed0'], .07),
      mountain: M(['#1a1638', '#2a2552', '#423b70', '#655d94'], .05), cloud: M(['#2a2050', '#3c2f6c', '#57478c', '#7a68ae'], .03),
      crystal: M(['#0e3a5e', '#1a6ea0', '#3fb0e0', '#b8ecff'], .05),
    }),
  };
  charMat.ufoSkin = M(['#1d5418', '#3a8a20', '#68be36', '#b2ec68'], .07);   // toxic lime: not the narrator alien's teal green
  charMat.ufoBelly = M(['#6a7610', '#a0b028', '#d0dc58', '#f0f6a6'], .05);
  charMat.ufoHull = M(['#3a3f52', '#6a7288', '#a4acc0', '#e2e6f0'], .04);

  // the alien monster in its flying saucer: the spider's big head (three eyes, angry brows, fangs) in toxic green, sunk in a
  // metal saucer instead of the spider legs; two little arms hold the rim, antennae with glowing tips, lights blink around the
  // rim (t). roar 0..1 opens the fangs. It only hovers (no beam). obj.face style 'spider'.
  make.ufo = function (o) {
    const S = o.size || 100, seed = o.seed || 1, t = o.t || 0, rand = rng(seed * 103), d = clampD(o.detail == null ? 1 : o.detail);
    const skin = mat.ufoSkin, roar = o.roar || 0, meshes = [], bob = Math.sin(t * 2.1) * .025 * S, tilt = Math.sin(t * 1.3) * .03 * S;
    const zs = S * .2 + bob, R = S * .52;
    // the saucer: a flat lens, a raised deck on it, and a gold collar that hides the bottom of the head
    meshes.push(icosphere(d, mat.ufoHull, seed * 103 + 1).scale(R, R * .86, S * .085).move(0, 0, zs));
    const deck = icosphere(0, mat.ufoHull, seed * 103 + 2).scale(R * .62, R * .54, S * .07).move(0, 0, zs + S * .05); deck.bias = S * .02; meshes.push(deck);
    const hr = S * .24, hc = [tilt * .4, 0, zs + S * .1 + hr * .78];
    const head = icosphere(d, skin, seed * 103 + 3).jitter(.05, rand).scale(hr * 1.06, hr * .95, hr).move(hc[0], hc[1], hc[2]);
    head.patch = { mat: mat.ufoBelly, dir: [0, -.25, -1], th: .74 }; meshes.push(head);
    const collar = noCaps(cylinder(9, 1, mat.gold, seed * 103 + 4)).scale(hr * .98, hr * .86, S * .07).move(0, 0, zs + S * .07); collar.bias = S * .6; meshes.push(collar);
    // lights around the rim: they blink one after the other
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.08 + i * .105), on = Math.floor(t * 5 + i) % 3 === 0;
      const l = icosphere(0, on ? mat.lampLight : mat.iron, seed * 103 + 10 + i).scale(S * .034).move(Math.cos(a) * R * .9, Math.sin(a) * R * .78, zs + S * .01);
      l.bias = S * .7; meshes.push(l);
    }
    // little arms: from the sides of the head down to the front of the rim, the hands grip it
    [-1, 1].forEach((sx, i) => {
      const sh = [hc[0] + sx * hr * .82, hc[1] - hr * .2, hc[2] - hr * .35], hand = [sx * S * .26, -R * .62, zs + S * .07 + Math.sin(t * 3 + i) * .01 * S];
      const a = limb(sh, hand, S * .038, S * .03, skin, seed * 103 + 30 + i, 5); a.bias = S * .65;
      const h = icosphere(0, skin, seed * 103 + 32 + i).scale(S * .045).move(hand[0], hand[1], hand[2]); h.bias = S * .66;
      meshes.push(a, h);
      // antennae with glowing tips
      const wig = Math.sin(t * 3.2 + i * 1.7) * .035 * S, tip = [hc[0] + sx * S * .2 + wig, S * .03, hc[2] + hr + S * .2];
      meshes.push(limb([hc[0] + sx * hr * .35, 0, hc[2] + hr * .8], tip, S * .018, S * .01, skin, seed * 103 + 34 + i, 4));
      const b = icosphere(0, mat.lampLight, seed * 103 + 36 + i).scale(S * .042).move(tip[0], tip[1], tip[2]); b.bias = S * .02; meshes.push(b);
    });
    // fangs below the face
    [-1, 1].forEach((sx, i) => {
      const f = limb([hc[0] + sx * .07 * S, hc[1] - hr * .78, hc[2] - .1 * S], [hc[0] + sx * (.05 + roar * .06) * S, hc[1] - hr * .95, hc[2] - .22 * S], .036 * S, .006 * S, mat.horn, seed * 103 + 40 + i, 5);
      f.bias = S * .08; meshes.push(f);
    });
    const obj = place(meshes, Object.assign({ rot: 0 }, o), S * .5, { ordered: 'depth' });
    const r = o.rot || 0, C = Math.cos(r), Sn = Math.sin(r), W = p => [obj.x + p[0] * C - p[1] * Sn, obj.y + p[0] * Sn + p[1] * C, obj.z + p[2]];
    obj.face = { c: W(hc), r: hr * 1.06, k: [.95 / 1.06, 1, 1 / 1.06], f: [Sn, -C, 0], u: [C, Sn, 0], style: 'spider', roar,
      gaze: o.gaze, blink: o.blink, brows: o.brows };
    return obj;
  };

  // pieces of satellites thrown on the moon ground. kind 0: a broken solar panel half sunk in the dust; 1: a fallen dish on its
  // stem; 2: a gold foil body with one bent wing and an antenna. Small things: they stand in front of the characters.
  make.satellite = function (o) {
    const S = o.size || 60, seed = o.seed || 1, rand = rng(seed * 107), kind = o.kind == null ? Math.floor(rand() * 3) : o.kind, meshes = [];
    if (kind === 0) {
      const p = box(S * .95, S * .5, S * .05, mat.glass, seed * 107 + 1, .02).rotY(.42).move(0, 0, S * .08); meshes.push(p);
      [-.3, 0, .3].forEach((k, i) => meshes.push(box(S * .04, S * .52, S * .06, mat.metal, seed * 107 + 2 + i, .02).rotY(.42).move(k * S * .95 * Math.cos(.42), 0, S * .085 + k * S * .95 * Math.sin(.42))));
      meshes.push(limb([-S * .5, 0, S * -.05], [-S * .62, -S * .05, S * .2], S * .03, S * .02, mat.metal, seed * 107 + 6, 4));
    } else if (kind === 1) {
      meshes.push(limb([0, 0, 0], [S * .05, 0, S * .32], S * .05, S * .035, mat.metal, seed * 107 + 1, 5));
      const dish = cone(9, mat.ballWhite, seed * 107 + 2, rand, .72).scale(S * .36, S * .36, S * .2).rotY(Math.PI).rotY(-.9).move(S * .1, 0, S * .52);
      meshes.push(dish, limb([S * .1, 0, S * .5], [S * .3, -S * .04, S * .62], S * .015, S * .01, mat.metal, seed * 107 + 3, 4));
    } else {
      meshes.push(box(S * .36, S * .34, S * .34, mat.gold, seed * 107 + 1, .1));
      meshes.push(box(S * .62, S * .26, S * .035, mat.glass, seed * 107 + 2, .02).rotY(-.55).move(S * .42, 0, S * .32));
      meshes.push(limb([-S * .1, 0, S * .34], [-S * .2, -S * .03, S * .64], S * .018, S * .01, mat.metal, seed * 107 + 3, 4));
      meshes.push(icosphere(0, mat.lampLight, seed * 107 + 4).scale(S * .04).move(-S * .2, -S * .03, S * .66));
    }
    return place(meshes, Object.assign({ rot: (rand() - .5) * 1.2 }, o), S * .4, { ordered: 'depth' });
  };

  // the space backdrop: LP.useTheme('space') first. A deep sky with two soft nebulae, many stars (some in <g class="twinkle">,
  // four-point sparkles in <g class="spark">), a big faceted ringed planet, a small moon, far drifting asteroids, and meteors in
  // <g class="meteor"> (the page animates them across, from top right to bottom left). Markup for viewBox 0 0 1200 800 (slice).
  // The middle third (x 380–820) stays quiet: nothing big stands behind the game there.
  scenes.space = function (o) {
    o = o || {}; const T = theme, W = 1200, id = o.id || 'spc', rand = rng(o.seed || 17);
    let svg = `<defs><linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset=".6" stop-color="${T.sky[1]}"/><stop offset="1" stop-color="${T.sky[2]}"/></linearGradient>
      <radialGradient id="${id}n1"><stop offset="0" stop-color="#9a5cff" stop-opacity=".5"/><stop offset=".5" stop-color="#6a3cd0" stop-opacity=".18"/><stop offset="1" stop-color="#6a3cd0" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}n2"><stop offset="0" stop-color="#2ec4ff" stop-opacity=".38"/><stop offset=".5" stop-color="#1a7ad0" stop-opacity=".12"/><stop offset="1" stop-color="#1a7ad0" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}n3"><stop offset="0" stop-color="#ff5ca8" stop-opacity=".3"/><stop offset="1" stop-color="#ff5ca8" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#9fd8ff" stop-opacity="0"/></linearGradient></defs>
      <rect width="${W}" height="800" fill="url(#${id}sky)"/>
      <ellipse class="nebula" cx="260" cy="300" rx="420" ry="260" fill="url(#${id}n1)"/><ellipse class="nebula" style="animation-delay:-4s" cx="980" cy="560" rx="380" ry="240" fill="url(#${id}n2)"/>
      <ellipse class="nebula" style="animation-delay:-8s" cx="640" cy="120" rx="300" ry="150" fill="url(#${id}n3)"/>`;
    for (let i = 0; i < 110; i++) {
      const x = rand() * W, y = rand() * 800, r = .7 + rand() * 1.6, op = (.3 + rand() * .6).toFixed(2), c = ['#fff', '#fff', '#cfe6ff', '#ffe7c4'][Math.floor(rand() * 4)];
      const dot = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" opacity="${op}"/>`;
      svg += i % 4 === 0 ? `<g class="twinkle" style="animation-duration:${(1.4 + rand() * 2.4).toFixed(1)}s;animation-delay:${(-rand() * 3).toFixed(1)}s">${dot}</g>` : dot;
    }
    for (let i = 0; i < 14; i++) {   // four-point sparkles
      const x = rand() * W, y = rand() * 760, s = 5 + rand() * 7, c = ['#fff', '#bfe8ff', '#ffd6f2'][i % 3];
      svg += `<g class="spark" style="animation-duration:${(2.2 + rand() * 2.5).toFixed(1)}s;animation-delay:${(-rand() * 4).toFixed(1)}s"><polygon points="${x},${(y - s).toFixed(1)} ${(x + s * .22).toFixed(1)},${(y - s * .22).toFixed(1)} ${(x + s).toFixed(1)},${y} ${(x + s * .22).toFixed(1)},${(y + s * .22).toFixed(1)} ${x},${(y + s).toFixed(1)} ${(x - s * .22).toFixed(1)},${(y + s * .22).toFixed(1)} ${(x - s).toFixed(1)},${y} ${(x - s * .22).toFixed(1)},${(y - s * .22).toFixed(1)}" fill="${c}"/></g>`;
    }
    // the ringed planet (right) and a small moon (left), faceted; the ring's back half behind the planet, its front half over it
    const px = 1010, py = 190, pr = 92, ring = (half) => `<path d="M${px - pr * 1.9},${py + 8} A${pr * 1.9},${pr * .42} -12 0 ${half} ${px + pr * 1.9},${py - 8}" fill="none" stroke="#f2c28a" stroke-width="10" stroke-linecap="round" opacity=".75"/><path d="M${px - pr * 1.62},${py + 7} A${pr * 1.62},${pr * .34} -12 0 ${half} ${px + pr * 1.62},${py - 7}" fill="none" stroke="#c98a5c" stroke-width="6" opacity=".6"/>`;
    svg += ring(1) + draw({ meshes: [icosphere(1, M(['#5a2c5e', '#9a4a72', '#d27a7e', '#f6b894'], .05), 21).scale(pr)] }, camera({ a: .2, ox: px, oy: py })) + ring(0);
    svg += draw({ meshes: [icosphere(1, M(['#5e5a7a', '#8c88a8', '#bdb9d6', '#e8e6f4'], .05), 23).jitter(.05, rand).scale(34)] }, camera({ a: .2, ox: 170, oy: 150 }));
    // far asteroids, faded, drifting slowly (class "drift")
    [[90, 520, 34, 1], [300, 690, 22, 2], [880, 700, 28, 3], [1150, 470, 40, 4], [1080, 760, 18, 5], [40, 330, 20, 6]].forEach(([x, y, s, k]) => {
      svg += `<g class="drift" style="animation-duration:${14 + k * 3}s;animation-delay:${-k * 2}s">${draw(make.rock({ size: s, seed: k * 13, detail: 0, fog: .45, mat: mat.stone }), camera({ a: .3, ox: x, oy: y }))}</g>`;
    });
    // meteors: a faceted head and a fading tail; the page moves each one across (CSS)
    [[1260, 60, 8, 7], [1000, -40, 6, 11], [1320, 260, 7, 13]].forEach(([x, y, s, dur], i) => {
      svg += `<g class="meteor" style="animation-duration:${dur}s;animation-delay:${-(i * 3.7).toFixed(1)}s"><g transform="translate(${x},${y}) rotate(-30)"><polygon points="0,${-s * .5} ${s * 22},${-s * .12} ${s * 22},${s * .12} 0,${s * .5}" fill="url(#${id}tail)"/>${draw(make.rock({ size: s * 2, seed: 30 + i, detail: 0, mat: M(['#7a3a1a', '#d46a2a', '#ffb060', '#fff2c0'], .04) }), camera({ a: .3, ox: 0, oy: s * .8 }))}</g></g>`;
    });
    return svg;
  };

  // ---------- the penalty test (8.12.2026 — new, waiting for approval) ----------
  Object.assign(make, {
    // a soccer ball: white faceted sphere, a black pentagon around each of the 12 corners (as the dome's ball).
    // o.spin = [a, b]: rolled around the screen axis and around the vertical axis (a flying ball turns)
    soccerBall(o) {
      const S = o.size || 40, R = S / 2, sp = o.spin || [0, 0];
      const b = icosphere(2, o.mat || mat.ballWhite, (o.seed || 1) * 171);
      b.f.forEach(f => { if (f[0] < 12 || f[1] < 12 || f[2] < 12) f[3] = mat.dark; });
      b.rotZ(.35 + sp[1]).rotY(.2 + sp[0]).scale(R).move(0, 0, R);
      b.center = [0, 0, R];
      return place([b], Object.assign({ rot: 0 }, o), R * .9);
    },
  });

  // ---------- the map's buildings (19.12.2026 — new, no approval round yet: Yiftach comments after he sees them on the map) ----------
  Object.assign(make, {
    // a cinema: a brick house with a flat roof and, instead of the gable, a big movie camera on the roof
    // (two film reels, a lens facing the street, a tripod), a gold marquee with lamps over the door
    cinema(o) {
      const S = o.size || 200, seed = o.seed || 1, w = S, d = S * .7, h = S * .5, fy = -d / 2, meshes = [];
      meshes.push(box(w * 1.06, d * 1.06, S * .05, mat.masonry, seed * 211, .06));
      meshes.push(box(w, d, h, mat.brick, seed * 211 + 1, .02).move(0, 0, S * .05));
      const zr = S * .05 + h;
      meshes.push(box(w * 1.1, d * 1.1, S * .05, mat.dark, seed * 211 + 2, .05).move(0, 0, zr));
      const zt = zr + S * .05;
      door(0, fy, S * .05, S * .2, S * .24, seed * 211 + 10).forEach(m => meshes.push(m));
      const sign = box(w * .62, d * .14, S * .085, mat.gold, seed * 211 + 3, .08).move(0, fy - d * .06, S * .05 + S * .3); sign.bias = S * .02; meshes.push(sign);
      for (let i = 0; i < 5; i++) { const l = icosphere(0, mat.lampLight, seed * 211 + 20 + i).scale(S * .018).move(-w * .26 + i * w * .13, fy - d * .14, S * .05 + S * .3); l.bias = S * .05; meshes.push(l); }
      [-1, 1].forEach((sx, i) => windowOn([sx * w * .33, fy, S * .38], [0, -1, 0], S * .17, seed * 211 + 30 + 4 * i).forEach(m => meshes.push(m)));
      // the camera on the roof
      const bz = zt + S * .3;
      [-.2, .2].forEach((k, i) => meshes.push(limb([k * S * .5, 0, zt], [k * S * .12, 0, bz - S * .06], S * .014, S * .012, mat.metal, seed * 211 + 40 + i, 4)));
      meshes.push(limb([0, S * .12, zt], [0, S * .02, bz - S * .06], S * .014, S * .012, mat.metal, seed * 211 + 43, 4));
      const body = box(S * .36, S * .22, S * .2, mat.dark, seed * 211 + 44, .1).move(0, 0, bz - S * .08); body.bias = 0; meshes.push(body);
      meshes.push(limb([0, fy * .12 - S * .1, bz + S * .02], [0, fy * .12 - S * .32, bz + S * .02], S * .075, S * .1, mat.metal, seed * 211 + 45, 8));
      const lens = icosphere(1, mat.glass, seed * 211 + 46).scale(S * .065).move(0, fy * .12 - S * .335, bz + S * .02); lens.bias = S * .08; meshes.push(lens);
      [[-S * .09, S * .13, S * .15], [S * .1, S * .13, S * .1]].forEach(([x, r, dz], i) => {
        const z = bz + S * .12 + dz * .55, reel = limb([x, -S * .03, z], [x, S * .05, z], r, r, mat.metal, seed * 211 + 50 + i, 10);
        reel.bias = S * .02; meshes.push(reel);
        const hub = limb([x, -S * .045, z], [x, -S * .03, z], r * .35, r * .35, mat.gold, seed * 211 + 54 + i, 6); hub.bias = S * .05; meshes.push(hub);
      });
      return place(meshes, Object.assign({ rot: 0 }, o), S * .7, { ordered: 'depth' });
    },
    // a police station: a blue house with a white band, a flat roof with two sirens, a big gold badge over the door
    policeStation(o) {
      const S = o.size || 200, seed = o.seed || 1, w = S, d = S * .7, h = S * .5, fy = -d / 2, meshes = [];
      meshes.push(box(w * 1.06, d * 1.06, S * .05, mat.masonry, seed * 223, .06));
      meshes.push(box(w, d, h, mat.towerBlue, seed * 223 + 1, .02).move(0, 0, S * .05));
      const zr = S * .05 + h;
      meshes.push(box(w * 1.08, d * 1.08, S * .05, mat.white, seed * 223 + 2, .05).move(0, 0, zr));
      meshes.push(box(w * 1.01, d * 1.01, S * .045, mat.white, seed * 223 + 3, .03).move(0, 0, S * .05 + h * .62));
      door(0, fy, S * .05, S * .2, S * .24, seed * 223 + 10).forEach(m => meshes.push(m));
      const badge = limb([0, fy - S * .005, S * .05 + h * .8], [0, fy - S * .04, S * .05 + h * .8], S * .11, S * .11, mat.gold, seed * 223 + 4, 6); badge.bias = S * .03; meshes.push(badge);
      const star = limb([0, fy - S * .04, S * .05 + h * .8], [0, fy - S * .055, S * .05 + h * .8], S * .055, S * .055, mat.goldLight || mat.lampLight, seed * 223 + 5, 5); star.bias = S * .06; meshes.push(star);
      [-1, 1].forEach((sx, i) => windowOn([sx * w * .33, fy, S * .36], [0, -1, 0], S * .17, seed * 223 + 30 + 4 * i).forEach(m => meshes.push(m)));
      const zt = zr + S * .05;
      meshes.push(limb([0, 0, zt], [0, 0, zt + S * .05], S * .11, S * .1, mat.metal, seed * 223 + 6, 8));
      [[-1, mat.gemBlue], [1, mat.gemRed]].forEach(([sx, m], i) => { const l = icosphere(1, m, seed * 223 + 7 + i).scale(S * .055).move(sx * S * .06, 0, zt + S * .1); l.bias = S * .02; meshes.push(l); });
      return place(meshes, Object.assign({ rot: 0 }, o), S * .7, { ordered: 'depth' });
    },
    // a supermarket: a wide white store with big shop windows, a green-and-white striped awning, and a big shopping cart on the flat roof
    supermarket(o) {
      const S = o.size || 200, seed = o.seed || 1, w = S * 1.15, d = S * .7, h = S * .42, fy = -d / 2, meshes = [];
      meshes.push(box(w * 1.05, d * 1.06, S * .05, mat.masonry, seed * 241, .06));
      meshes.push(box(w, d, h, mat.plaster, seed * 241 + 1, .02).move(0, 0, S * .05));
      const zr = S * .05 + h;
      meshes.push(box(w * 1.06, d * 1.08, S * .05, mat.roofGreen, seed * 241 + 2, .05).move(0, 0, zr));
      const zt = zr + S * .05;
      door(0, fy, S * .05, S * .2, S * .24, seed * 241 + 10).forEach(m => meshes.push(m));
      [-1, 1].forEach((sx, i) => [.25, .4].forEach((k, j) => windowOn([sx * w * k, fy, S * .2], [0, -1, 0], S * .13, seed * 241 + 30 + 4 * (2 * i + j)).forEach(m => meshes.push(m))));
      // the striped awning over the door and the windows
      const n = 8, aw = w * .92 / n;
      for (let i = 0; i < n; i++) { const st = box(aw * 1.01, d * .14, S * .045, i % 2 ? mat.white : mat.roofGreen, seed * 241 + 50 + i, .02).move(-w * .46 + aw * (i + .5), fy - d * .06, S * .05 + h * .78); st.bias = S * .03; meshes.push(st); }
      const sign = box(w * .4, d * .06, S * .07, mat.gemRed, seed * 241 + 4, .08).move(0, fy - d * .03, S * .05 + h * .93); sign.bias = S * .04; meshes.push(sign);
      // the cart on the roof: a wire basket on legs and wheels, a red handle at the back
      const cz = zt + S * .1, bw = S * .46, bd = S * .3, bh = S * .2, cx = 0, cy = S * .02;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => {
        meshes.push(limb([cx + sx * bw * .38, cy + sy * bd * .35, zt + S * .04], [cx + sx * bw * .42, cy + sy * bd * .4, cz], S * .012, S * .012, mat.metal, seed * 241 + 60 + i, 4));
        const wh = icosphere(0, mat.dark, seed * 241 + 64 + i).scale(S * .03).move(cx + sx * bw * .38, cy + sy * bd * .35, zt + S * .03); wh.bias = S * .01; meshes.push(wh);
      });
      meshes.push(box(bw * .92, bd * .92, S * .02, mat.metal, seed * 241 + 70, .02).move(cx, cy, cz));
      const rim = (z, k, i) => {
        const x = bw / 2 * k, y = bd / 2 * k;
        [[[-x, -y], [x, -y]], [[x, -y], [x, y]], [[x, y], [-x, y]], [[-x, y], [-x, -y]]].forEach(([p, q], j) =>
          meshes.push(limb([cx + p[0], cy + p[1], z], [cx + q[0], cy + q[1], z], S * .011, S * .011, mat.metal, seed * 241 + 80 + i * 4 + j, 4)));
      };
      rim(cz + bh, 1, 0); rim(cz + bh * .5, .96, 1);
      for (let i = 0; i <= 6; i++) {
        const x = -bw / 2 + bw * i / 6;
        meshes.push(limb([cx + x * .92, cy - bd * .46, cz], [cx + x, cy - bd / 2, cz + bh], S * .008, S * .008, mat.metal, seed * 241 + 100 + i, 4));
      }
      [-1, 1].forEach((sx, i) => meshes.push(limb([cx + sx * bw * .46, cy - bd * .46, cz], [cx + sx * bw / 2, cy + bd / 2, cz + bh], S * .008, S * .008, mat.metal, seed * 241 + 110 + i, 4)));
      [-1, 1].forEach((sx, i) => meshes.push(limb([cx + sx * bw * .45, cy + bd / 2, cz + bh], [cx + sx * bw * .45, cy + bd * .72, cz + bh * 1.35], S * .011, S * .011, mat.metal, seed * 241 + 114 + i, 4)));
      const handle = limb([cx - bw * .5, cy + bd * .72, cz + bh * 1.35], [cx + bw * .5, cy + bd * .72, cz + bh * 1.35], S * .025, S * .025, mat.gemRed, seed * 241 + 118, 6); handle.bias = S * .02; meshes.push(handle);
      // products in the basket
      [[mat.gemRed, -.25], [mat.gold, 0], [mat.gemGreen, .25]].forEach(([m, k], i) => { const p = icosphere(0, m, seed * 241 + 120 + i).scale(S * .055).move(cx + k * bw, cy, cz + bh * .85); p.bias = S * .01; meshes.push(p); });
      return place(meshes, Object.assign({ rot: 0 }, o), S * .7, { ordered: 'depth' });
    },
    // a portal: a ring of glowing blocks around a bright disc, standing, facing you
    portal(o) {
      const S = o.size || 100, seed = o.seed || 1, R = S * .5, n = 14, meshes = [];
      for (let i = 0; i < n; i++) {
        const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
        meshes.push(limb([Math.cos(a0) * R, 0, R + Math.sin(a0) * R], [Math.cos(a1) * R, 0, R + Math.sin(a1) * R], S * .07, S * .07, i % 2 ? mat.crystal || mat.violet : mat.violet, seed * 233 + i, 5));
      }
      const disc = icosphere(1, mat.gemBlue, seed * 233 + 40).scale(R * .86, S * .03, R * .86).move(0, 0, R); disc.bias = -S * .05; meshes.push(disc);
      const base = box(S * .5, S * .22, S * .06, mat.masonry, seed * 233 + 41, .08); meshes.push(base);
      return place(meshes, Object.assign({ rot: 0 }, o), R, { ordered: 'depth' });
    },
  });

  // ---------- the course's story (docs/course/story-plan.md, approved 23.12.2026) ----------
  // Aphror's castle on a floating rock. o: size, tilt, links (of the chain), landed (on the ground: a shallow base)
  {
  const C_WALL = material(['#4d5266', '#6d7389', '#969db2', '#c5cbd9'], .07), C_ROOF = material(['#33254f', '#4e3a75', '#73599f', '#a48bc9'], .06), C_LIT = material(['#d99a2e', '#f6c653', '#ffe08a', '#fff3c4'], .03);
  // a flat plate on a front wall (y = fy): points [x, z]
  function plate(pts, fy, m, seed) { const q = new Mesh(m, seed), ids = pts.map(p => q.add([p[0], fy, p[1]])), c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); fan(q, q.add([c[0], fy - 1.5, c[1]]), { ids }); q.center = [c[0], fy + 60, c[1]]; return q; }
  const archPts = (x, z, w, h) => [[x - w / 2, z], [x + w / 2, z], [x + w / 2, z + h * .62], [x + w * .3, z + h * .9], [x, z + h], [x - w * .3, z + h * .9], [x - w / 2, z + h * .62]];
  make.castle = function (o) {
    const S = o.size || 300, sd = o.seed || 5, rand = rng(sd), out = [];
    const isl = make.island({ rx: S * .56, ry: S * .33, depth: S * (o.landed ? .07 : .52), seed: sd });
    out.push(...isl.meshes);
    // the chain: links seen in turn from the front and from the side
    const chain = [], n = o.links == null ? 9 : o.links;
    for (let i = 0; i < n; i++) {
      const z = -S * .5 - i * S * .062, P = Array.from({ length: 6 }, (_, j) => { const a = j / 6 * Math.PI * 2, u = Math.cos(a) * S * (i % 2 ? .008 : .024), v = Math.sin(a) * S * .042; return [S * .035 + u + Math.sin(i * .5) * S * .012, i % 2 ? Math.cos(a) * S * .02 : 0, z + v]; });
      P.forEach((p, j) => chain.push(limb(p, P[(j + 1) % 6], S * .009, S * .009, mat.metal, sd + 400 + i * 7 + j, 4)));
    }
    const tower = (x, y, r, h, rh, lean, k, wins) => {
      const at = p => [p[0] + x + (p[2] / h) * lean, p[1] + y, p[2]], add = m => out.push(m.map(at));
      add(cylinder(8, .9, C_WALL, sd + k).scale(r, r, h).rotZ(Math.PI / 8));
      wins.forEach(([wx, wz, w], i) => { const rr = -r * (1 - .1 * wz) * .94; add(plate(archPts(wx * r, wz * h - w * .16, w * 1.36, w * 2.05), rr - 1, mat.dark, sd + k + 20 + i)); add(plate(archPts(wx * r, wz * h, w, w * 1.7), rr - 3, C_LIT, sd + k + 30 + i)); });
      add(cylinder(8, 1.08, C_WALL, sd + k + 1).scale(r * 1.06, r * 1.06, S * .035).rotZ(Math.PI / 8).move(0, 0, h - S * .02));
      add(cone(8, C_ROOF, sd + k + 2, rand, .55).scale(r * 1.42, r * 1.42, rh).map(p => [p[0] + (p[2] / rh) ** 2 * lean * 1.4, p[1], p[2]]).move(0, 0, h + S * .01));
      return [x + lean * 2.4, y, h + rh];
    };
    const flag = (p, w, k) => { out.push(limb(p, [p[0], p[1], p[2] + w * 1.5], S * .006, S * .005, mat.dark, sd + k, 4)); const wv = Math.sin((o.t || 0) * 4) * w * .12;
      const q = [[p[0], p[2] + w * 1.5], [p[0] + w * 1.15, p[2] + w * 1.3 + wv], [p[0] + w * .85, p[2] + w * 1.05 + wv], [p[0] + w * 1.15, p[2] + w * .78 + wv], [p[0], p[2] + w * .75]]; out.push(plate(q, p[1] - 2, mat.gold, sd + k + 1)); };
    const top = tower(S * .05, S * .14, S * .13, S * .66, S * .3, S * .025, 40, [[0, .78, S * .05]]);
    flag(top, S * .11, 60);
    tower(-S * .3, S * .04, S * .1, S * .4, S * .23, -S * .02, 80, [[0, .55, S * .04]]);
    tower(S * .33, S * .03, S * .095, S * .3, S * .2, S * .025, 120, [[0, .5, S * .038]]);
    // the front wall with teeth, the gate and a banner of himself
    const W = S * .25, wh = S * .23, wy = -S * .06;
    out.push(cylinder(8, .97, C_WALL, sd + 160).scale(W, W * .62, wh).rotZ(0).move(0, wy, 0));
    for (let i = 0; i < 5; i++) { const x = (i - 2) * W * .4, y = wy - Math.sqrt(Math.max(0, 1 - (x / W) ** 2)) * W * .5; out.push(cylinder(4, .94, C_WALL, sd + 170 + i).scale(S * .034, S * .03, S * .05).rotZ(Math.PI / 4).move(x, y, wh - 2)); }
    const fy = wy - W * .62 - 2;
    out.push(plate(archPts(0, 0, S * .13, S * .15), fy, mat.dark, sd + 180), plate(archPts(0, 0, S * .098, S * .13), fy - 2, mat.wood, sd + 181));
    if (o.chainFront !== false) out.unshift(...chain);
    out.forEach(m => { if (o.tilt) m.rotY(o.tilt); m.rotZ(0).move(o.x || 0, o.y || 0, o.z || 0); });
    return { meshes: out, ordered: true, x: o.x || 0, y: o.y || 0, z: o.z || 0 };
  };
  }
  // a theme with its colour taken out: k = 0 grey ... 1 the theme itself. Returns the name for useTheme
  function fadeTheme(k, name = 'day') {
    const id = name + '~' + k.toFixed(2), T = themes[name]; if (themes[id]) return id;
    const fade = c => { const [r, g, b] = hex2rgb(c), l = (.3 * r + .59 * g + .11 * b) * .86 + 26, w = [l * .97, l, l * 1.02]; return rgb2hex([r, g, b].map((v, i) => w[i] + (v - w[i]) * k)); };
    const t = { sky: T.sky.map(fade), mat: {} };
    for (const f of ['fog', 'sun', 'glow', 'shadow']) t[f] = fade(T[f]);
    for (const m in T.mat) t.mat[m] = material(T.mat[m].stops.map(s => fade(rgb2hex(s))), T.mat[m].v);
    themes[id] = t; return id;
  }

  const KICK_AT = .3;
  const LP = { KICK_AT, fadeTheme, slow: () => slowDevice, mind, perform, live, frame, surface, paint, paintPolys, paintSvg, roundRect, picture, lookAt, hero, item, cast, character, heroColors, dye, flat, scenes, biomes, biome, rng, camera, poses, face, project, facets, polys, draw, drawLayered, bounds, hull, castShadow, outline, material, mat, themes, useTheme, make, Mesh, icosphere, cone, cylinder, limb, ring, stitch, fan, hex2rgb, rgb2hex };
  root.LP = LP;
  useTheme('day');
})(typeof window !== 'undefined' ? window : globalThis);
