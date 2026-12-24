// How each part of town looks. Scenery is [thing, how often].
export const THEMES = {
  show: { // the turntable behind the menus
    sky: ['#1b1140', '#5a2a8a', '#b0458f'], floor: '#2a1a58', ground: '#21184a', leaf: '#4a3fa0', lawn: '#2a2158', road: '#241d44', edge: '#ff5c9d', line: '#ff9fd0',
    hemi: ['#ffe6f6', '#6a4aa8', 1.5], sun: ['#fff0e6', 1], air: 'spark', stars: 70, near: [['trees', 1]], far: [['trees', 1]],
  },
  blossom: {
    sky: ['#170c3a', '#6a2a86', '#ff7fae'], ground: '#3d2a66', leaf: '#ff94bd', lawn: '#46327a', road: '#1f1a33', edge: '#ff4fa3', line: '#ffe3ef',
    hemi: ['#e3a8ff', '#5a2f80', 1.7], sun: ['#ffb0cc', 1.5], air: 'petal', moon: '#ffe9d6', stars: 70,
    near: [['house-a', 2], ['house-b', 2], ['house-d', 2], ['trees', 4], ['tall', 3], ['fountain', 1]], far: [['tall', 3], ['house-c', 2]],
  },
  neon: {
    sky: ['#0d0826', '#3f1a72', '#e0468f'], ground: '#21184a', leaf: '#4a3fa0', lawn: '#2a2158', road: '#15122a', edge: '#35e4ff', line: '#ff9fd0',
    hemi: ['#a99bff', '#4a2478', 1.9], sun: ['#ff9fd6', 1.5], air: 'spark', moon: '#ffd0ec', stars: 60,
    near: [['tower', 5], ['house-c', 2], ['house-b', 1], ['sign', 4]], far: [['tower', 1]],
  },
  bay: {
    sky: ['#1c1450', '#a83a86', '#ff9a62'], ground: '#7d4f6e', leaf: '#3fae8a', lawn: '#7d4f6e', road: '#251c38', edge: '#ffb02e', line: '#fff1d0',
    hemi: ['#ffc0b0', '#7a3f78', 1.8], sun: ['#ffa06a', 1.9], air: 'spark', moon: '#fff0c0', stars: 45, sea: '#35287a',
    near: [['palm', 5], ['house-a', 2], ['house-d', 2], ['sign', 1]], far: [['palm', 2], ['house-c', 1]],
  },
  star: {
    sky: ['#070d30', '#23427f', '#7cc9d8'], ground: '#6f86bd', leaf: '#dcecff', lawn: '#7f97cc', road: '#1a2142', edge: '#38e0ff', line: '#e9f6ff',
    hemi: ['#a9c2ff', '#3c4a82', 1.25], sun: ['#c8d8ff', 1.1], air: 'snow', moon: '#d3e6f5', stars: 110, aurora: true,
    near: [['tall', 5], ['trees', 3], ['house-d', 2], ['house-a', 1]], far: [['tall', 4]],
  },
  candy: {
    sky: ['#4a2a86', '#c65bb4', '#ffc2d4'], ground: '#f29cc0', leaf: '#8be3c9', lawn: '#f7b0cf', road: '#3a2347', edge: '#7ff5dc', line: '#fff3fa',
    hemi: ['#ffd9f0', '#b0609c', 2], sun: ['#ffd0e0', 1.6], air: 'spark', moon: '#fff3d0', stars: 40, hill: ['#e57bb0', '#b85aa8'], bloom: ['#ffffff', '#ffe45e', '#7ff5dc'],
    near: [['lolly', 6], ['cane', 4], ['house-a', 2], ['house-d', 2], ['trees', 2]], far: [['lolly', 3], ['tall', 2], ['house-c', 1]],
  },
  fairy: {
    sky: ['#06152f', '#16506a', '#7a5cc0'], ground: '#1d4a4c', leaf: '#2fae9a', lawn: '#22585a', road: '#141d33', edge: '#9dff9a', line: '#e4ffe9',
    hemi: ['#9fe8e0', '#2f3f78', 1.7], sun: ['#c8b8ff', 1.3], air: 'firefly', moon: '#e9fff0', stars: 90, hill: ['#1f5f6a', '#123a52'], bloom: ['#ff9fe0', '#9dff9a', '#8ff0ff'],
    near: [['tall', 6], ['mushroom', 5], ['trees', 4], ['house-b', 1]], far: [['tall', 5], ['mushroom', 1]],
  },
  cove: {
    sky: ['#0c2458', '#1c8aa8', '#ffb3a6'], ground: '#e0b592', leaf: '#35c0a0', lawn: '#e0b592', road: '#17283f', edge: '#38f0e0', line: '#fff6e0',
    hemi: ['#c0f4ff', '#6a6a9c', 1.8], sun: ['#ffc8a8', 1.7], air: 'bubble', moon: '#fff2dc', stars: 50, hill: ['#1f8fa6', '#176a8c'], bloom: ['#ff8fa8', '#ffffff', '#ffd45e'],
    near: [['palm', 6], ['coral', 5], ['house-a', 1], ['house-d', 2], ['sign', 1]], far: [['palm', 3], ['house-c', 1]],
  },
  cloud: {
    sky: ['#38307f', '#a27be0', '#ffcfd8'], ground: '#cfc0f2', leaf: '#ffc6e2', lawn: '#dccff8', road: '#33295c', edge: '#ffd45e', line: '#ffffff',
    hemi: ['#f0e0ff', '#8a7ac8', 1.7], sun: ['#ffe0ea', 1.5], air: 'spark', moon: '#fffbe0', stars: 80, hill: ['#e4d6ff', '#b9a2ea'], bloom: ['#ffffff', '#ff9fd0', '#ffe45e'],
    near: [['castle', 4], ['puff', 5], ['trees', 4], ['fountain', 1]], far: [['castle', 2], ['puff', 4]],
  },
};
Object.assign(THEMES.blossom, { hill: ['#a8528f', '#6a3580'], bloom: ['#ffd3e4', '#ff94bd', '#ffffff'] });
Object.assign(THEMES.neon, { hill: ['#4a2478', '#2c1858'], bloom: ['#ff5cb0', '#35e4ff', '#a06bff'] });
Object.assign(THEMES.bay, { hill: ['#b85a7a', '#7d3f78'], bloom: ['#ffd45e', '#ff8f6a', '#fff1d0'] });
Object.assign(THEMES.star, { hill: ['#a9c4ea', '#6a8cc8'], bloom: ['#ffffff', '#c8e6ff', '#9fd0ff'] });

/** How a place looks when the tour comes back: its own colours, pulled towards a new time of day. */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const TINTS = {
  moon: { sky: ['#030823', '#16306f', '#86a8e6'], own: 0.12, land: '#1d3a7c', by: 0.55, road: '#0f1730', edge: '#c4dcff', line: '#eaf2ff', hemi: ['#a8c4ff', '#2c3f80', 1.55], sun: ['#dbe8ff', 1.5], moon: '#d3def5', moonSize: 1.9, stars: 130, windows: '#ffd98a' },
  dawn: { sky: ['#5b4f9e', '#f0957f', '#ffd9a0'], own: 0.14, land: '#e8a884', by: 0.42, road: '#43323f', edge: '#ffcf6b', line: '#fff4dc', hemi: ['#ffdcc0', '#a8708a', 1.9], sun: ['#ffc48a', 2], moon: '#fff0c4', moonSize: 1.7, stars: 12, fog: [28, 205] },
  bloom: { sky: ['#5f7fdc', '#c9a0e8', '#ffc4de'], own: 0.16, land: '#5fa87c', by: 0.72, road: '#4a4368', edge: '#ff8fc4', line: '#ffffff', hemi: ['#ffeaf6', '#8f9cc8', 2], sun: ['#fff0d8', 1.7], moon: '#fff6d8', moonSize: 1.2, stars: 0, air: 'petal', petals: 2.6, flowers: ['#ff7fb8', '#ffe45e', '#ffffff'] },
  dark: { sky: ['#010103', '#0b0418', '#3a0d4a'], own: 0.08, land: '#0a0616', by: 0.74, road: '#07060d', edge: '#ff2fa8', line: '#8ff4ff', hemi: ['#8f7ad8', '#1c1034', 1.35], sun: ['#ff8fe0', 0.9], moon: null, moonSize: 1, stars: 150, windows: '#ff8fe8', neon: 2.1 },
};
export const TINT_NAMES = Object.keys(TINTS);
const made = {};
/** name is a theme, or a theme and a time of day such as "candy@moon". */
export function themeFor(name) {
  if (THEMES[name]) return THEMES[name];
  if (made[name]) return made[name];
  const [base, tint] = name.split('@'), T = THEMES[base], V = TINTS[tint], land = (c, k = 1) => mix(c, V.land, V.by * k);
  return (made[name] = { ...T, sky: V.sky.map((c, i) => mix(c, T.sky[i], V.own)), ground: land(T.ground), leaf: land(T.leaf, 0.7), lawn: land(T.lawn), road: V.road, edge: mix(V.edge, T.edge, 0.22), line: V.line, hemi: V.hemi, sun: V.sun, air: V.air || T.air, moon: V.moon, moonSize: V.moonSize, stars: V.stars, hill: T.hill.map((c) => land(c, 1.1)), bloom: V.flowers || T.bloom, petals: V.petals || 1, fog: V.fog, windows: V.windows, neon: V.neon || 1 });
}
