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
};
