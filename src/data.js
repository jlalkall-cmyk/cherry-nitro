import PICKS from './tracks.json' with { type: 'json' };

// Every number and name in the game. Change things here, not in the code.
export const CONFIG = {
  title: 'Cherry Nitro',
  dedication: 'made for you, with love', // shown under the title
};

// Speeds are metres a second, times in seconds.
export const DRIVE = {
  speed: 37, push: 15, brake: 17, pull: 21, turnMax: 2.1, help: 1.18, helpBend: 0.42, helpLine: 1.1,
  driftPull: 1.42, driftDrag: 2.2, scrape: 7, band: 0.045,
  boostTime: 1.5, boostMult: 1.3, towMult: 1.05, nitroNear: 12, nitroDrift: 21, nitroTow: 9, bustTime: 2.4,
  easePace: 0.03, easeMax: 5, driftStars: [0.2, 0.36, 0.52],
};

export const UPGRADES = {
  engine: { name: 'Engine', does: 'Higher top speed', per: 1.1 },
  tyres: { name: 'Tyres', does: 'Faster through every corner', per: 0.045 },
  nitro: { name: 'Nitro', does: 'Longer boosts', per: 0.17 },
  gearbox: { name: 'Gearbox', does: 'Quicker off the line and out of corners', per: 0.06 },
  bumper: { name: 'Bumper', does: 'Knocks and barriers slow you less', per: 0.08 },
};
export const UPGRADE_MAX = 12;
export const upgradeCost = (level) => (level < 8 ? Math.round(60 * Math.pow(1.48, level) / 5) * 5 : 950 + (level - 7) * 250);

export const PETS = {
  mochi: { name: 'Mochi', kind: 'cat', does: 'Close passes give twice the nitro', near: 2 },
  biscuit: { name: 'Biscuit', kind: 'dog', does: 'Picks up coins from further away', magnet: 4 },
  boba: { name: 'Boba', kind: 'bunny', does: 'Your first two knocks cost nothing', soft: 2 },
  peanut: { name: 'Peanut', kind: 'hamster', does: 'Finds a quarter more coins', coins: 1.25, cost: 600 },
  koko: { name: 'Koko', kind: 'koala', does: 'Drifts fill nitro a third faster', drift: 1.33, cost: 1000 },
  twinkle: { name: 'Twinkle', kind: 'unicorn', does: 'Starts every race with two nitros', nitro: 34, cost: 1800 },
};

// speed adds to top speed; grip, nitro and launch multiply.
export const CARS = {
  cherry: { name: 'Cherry', body: 'quickstep', paint: '#ff2f7e', does: 'Happy all-rounder', speed: 0, grip: 1, nitro: 1, launch: 1 },
  peachy: { name: 'Peachy', body: 'windshift', paint: '#ff7a4d', does: 'Glued to the corners', speed: 0.8, grip: 1.12, nitro: 1, launch: 1 },
  minty: { name: 'Minty', body: 'skipjack', paint: '#2fd6a8', does: 'Leaps off the line', speed: 1.4, grip: 1.05, nitro: 1, launch: 1.25 },
  taro: { name: 'Taro', body: 'longnote', paint: '#8a4dff', does: 'Nitro lasts and lasts', speed: 2.2, grip: 1.05, nitro: 1.4, launch: 1.05 },
  nova: { name: 'Nova', body: 'bluehour', paint: '#3c2f9e', does: 'Fastest car in town', speed: 4.5, grip: 1.1, nitro: 1.1, launch: 1.12 },
  // The next ones reshape the same bodies. stretch is wide, tall, long.
  bubble: { name: 'Bubble', body: 'quickstep', paint: '#7fe3ff', stretch: [0.94, 1.12, 0.84], does: 'Tiny, and turns on a penny', speed: 3.6, grip: 1.22, nitro: 1.05, launch: 1.25 },
  sugar: { name: 'Sugar', body: 'broadside', paint: '#ff9cc4', does: 'Big engine, bigger attitude', speed: 5.8, grip: 1.08, nitro: 1.15, launch: 1.3 },
  coral: { name: 'Coral', body: 'windshift', paint: '#ff6f61', stretch: [1.05, 0.9, 1.04], does: 'Low, wide and glued down', speed: 5.6, grip: 1.24, nitro: 1.15, launch: 1.15 },
  comet: { name: 'Comet', body: 'bluehour', paint: '#f4eef6', stretch: [1.06, 0.88, 1.06], does: 'The fastest thing on four wheels', speed: 7.6, grip: 1.2, nitro: 1.3, launch: 1.25 },
  pixie: { name: 'Pixie', body: 'skipjack', paint: '#c79bff', stretch: [0.95, 1.08, 0.88], does: 'Zips out of every corner', speed: 3.4, grip: 1.16, nitro: 1.2, launch: 1.35, cost: 2500 },
  duchess: { name: 'Duchess', body: 'longnote', paint: '#16121f', stretch: [1.03, 0.96, 1.08], does: 'Long, glossy, endless nitro', speed: 6.4, grip: 1.1, nitro: 1.6, launch: 1.1, cost: 6000 },
};

/** A car you race gets to know you: races needed for each car level, and what a level adds. */
export const CAR_LEVELS = [0, 3, 8, 15, 25, 40];
export const CAR_LEVEL_SPEED = 0.35;

// Garage-built parts. Every build adds one star, for good, to every car.
export const PARTS = [
  { id: 'turbo', name: 'Turbo Heart', does: 'top speed', stat: 'speed', per: 0.7 },
  { id: 'springs', name: 'Cloud Springs', does: 'cornering', stat: 'grip', per: 0.025 },
  { id: 'injector', name: 'Sparkle Injector', does: 'nitro time', stat: 'nitro', per: 0.1 },
  { id: 'gears', name: 'Zippy Gearbox', does: 'acceleration', stat: 'launch', per: 0.05 },
  { id: 'exhaust', name: 'Rainbow Exhaust', does: 'top speed', stat: 'speed', per: 0.6 },
  { id: 'brakes', name: 'Velvet Brakes', does: 'cornering', stat: 'grip', per: 0.02 },
  { id: 'fuel', name: 'Fairy Fuel', does: 'nitro filling', stat: 'charge', per: 0.06 },
  { id: 'armour', name: 'Diamond Bumper', does: 'knock protection', stat: 'tough', per: 0.06 },
];
export const PART_MAX = 5;
/** Coins for a kit to build the next star yourself. Garage levels hand out a kit for free. */
export const kitCost = (stars) => 250 + stars * 250;
export const HELPERS = { magnet: 80, slot: 50 };

// Gadgets: buy them once, take two into each race.
export const GADGETS = {
  rocket: { name: 'Rocket start', does: 'Blast off the line with a free boost', cost: 300, perk: { launch: 1 } },
  magnet: { name: 'Coin magnet', does: 'Coins fly in from further away', cost: 400, perk: { magnet: 3.6 } },
  scarf: { name: 'Slipstream scarf', does: 'Slipstreams are twice as strong', cost: 550, perk: { tow: 2 } },
  pillow: { name: 'Pillow bumper', does: 'One extra knock costs nothing', cost: 650, perk: { soft: 1 } },
  umbrella: { name: 'Umbrella', does: 'Wet and icy roads feel dry', cost: 800, perk: { dry: 1 } },
  ribbon: { name: 'Drift ribbon', does: 'Drifts fill nitro 40% faster', cost: 1000, perk: { drift: 1.4 } },
  purse: { name: 'Lucky purse', does: 'Half as many coins again', cost: 1400, perk: { coins: 1.5 } },
  bottle: { name: 'Spare bottle', does: 'Start with one more nitro', cost: 1600, perk: { nitro: 34 } },
};
export const GADGET_SLOTS = 2;

/** Everyone on the grid. flair nudges how quick they are. */
export const RACERS = {
  ruby: { name: 'Ruby', kind: 'fox', car: 'peachy', flair: 0.012, look: { glow: '#ff8a2f', vinyl: 'flames', rims: '#17141d' } },
  bao: { name: 'Bao', kind: 'panda', car: 'minty', flair: 0.008, look: { glow: '#3dff9a', vinyl: 'swoosh', rims: '#ffffff' } },
  bandit: { name: 'Bandit', kind: 'raccoon', car: 'taro', flair: 0.01, look: { glow: '#8f3dff', vinyl: 'leopard', rims: '#e0a526' } },
  nova: { name: 'Nova', kind: 'blackcat', car: 'nova', flair: 0.014, look: { glow: '#20d8ff', vinyl: 'butterfly', rims: '#a06bff' } },
  clover: { name: 'Clover', kind: 'bunny', car: 'cherry', flair: 0, look: { paint: '#f4eef6', glow: '#3dff9a', vinyl: 'blossom', rims: '#ffffff', topper: 'bunny' } },
  toast: { name: 'Toast', kind: 'dog', car: 'minty', flair: -0.004, look: { paint: '#ffcf3f', glow: '#ff8a2f', rims: '#17141d' } },
  truffle: { name: 'Truffle', kind: 'hamster', car: 'bubble', flair: 0.012, look: { glow: '#ff9fd0', vinyl: 'candy', rims: '#ff5c9d' } },
  fern: { name: 'Fern', kind: 'deer', car: 'sugar', flair: 0.012, look: { paint: '#2f9e6e', glow: '#8dffb8', vinyl: 'butterfly', rims: '#e0a526' } },
  pearl: { name: 'Pearl', kind: 'otter', car: 'coral', flair: 0.013, look: { glow: '#20d8ff', vinyl: 'swoosh', rims: '#ffffff' } },
  stardust: { name: 'Stardust', kind: 'unicorn', car: 'comet', flair: 0.015, look: { glow: 'rainbow', vinyl: 'stars', rims: '#a06bff' } },
  waffles: { name: 'Waffles', kind: 'waffles', car: 'cherry', look: { body: 'broadside', paint: '#2343b8', vinyl: 'swoosh', glow: '#4a7bff', topper: 'siren' } },
};

/** Beat a rival this many times and they will race you for their own car. */
export const SLIP_AT = 6;
const SHOWN = { ruby: '#e8431f', bao: '#f4eef6', bandit: '#5b4a8a', nova: '#1c1440', clover: '#f4eef6', toast: '#ffcf3f', truffle: '#ffb3d6', fern: '#2f9e6e', pearl: '#1ea7c4', stardust: '#e7d4ff', waffles: '#2343b8' };
export const slipCar = (id) => id + '-own';
for (const [id, r] of Object.entries(RACERS)) {
  const c = CARS[r.car];
  CARS[slipCar(id)] = { ...c, cost: 0, from: id, name: id === 'waffles' ? 'Patrol Waffles' : `${r.name}'s ${c.name}`, body: r.look.body || c.body, paint: SHOWN[id], does: id === 'waffles' ? 'Yes, the siren works' : 'Tuned by a rival, driven by you', speed: Math.max(c.speed, 3) + 1.4, grip: Math.max(c.grip, 1.08) + 0.04, nitro: Math.max(c.nitro, 1.1) + 0.05, launch: Math.max(c.launch, 1.1) + 0.05 };
}
/** Ranks go up with the levels. */
export const RANKS = [[0, 'Learner'], [3, 'Street Rookie'], [6, 'Blossom Racer'], [12, 'Neon Racer'], [18, 'Bay Cruiser'], [24, 'Star Driver'], [30, 'Sugar Racer'], [36, 'Fairy Racer'], [42, 'Sea Queen'], [48, 'Cloud Queen'], [60, 'Legend'], [78, 'Superstar'], [96, 'Queen of Nitro']];
/** All 18 stars in an area. */
export const CROWN_PRIZE = 500, BOUNTY = 75;

/** The areas, in order. kinds and names are the six levels in each. */
const FIRST = ['race', 'sprint', 'chase', 'race', 'garage', 'boss'], DRIFTY = ['race', 'drift', 'chase', 'knockout', 'garage', 'boss'], KNOCKY = ['knockout', 'sprint', 'drift', 'race', 'garage', 'boss'];
export const AREAS = [
  { name: 'Blossom Lane', theme: 'blossom', rival: 'ruby', line: 'Cute car. You can admire mine from behind.', kinds: FIRST, names: ['Blossom Loop', 'Petal Sprint', 'Officer Waffles', 'Cherry Grand Prix'] },
  { name: 'Neon Downtown', theme: 'neon', rival: 'bao', line: 'I had three bubble teas. I am VERY awake.', kinds: FIRST, names: ['Neon Circuit', 'Rainy Midnight Dash', 'Waffles returns', 'Downtown Grand Prix'], rain: [1, 3] },
  { name: 'Sunset Bay', theme: 'bay', rival: 'bandit', line: 'Finders keepers. I found first place.', kinds: FIRST, names: ['Boardwalk Loop', 'Palm Tree Sprint', 'Waffles at sunset', 'Bay Grand Prix'] },
  { name: 'Starlight Pass', theme: 'star', rival: 'nova', line: 'Everyone knows my tail lights. Nobody knows my headlights.', kinds: FIRST, names: ['Starlight Ring', 'Snowfall Sprint', 'Waffles on ice', 'Aurora Grand Prix'], slippery: [2] },
  { name: 'Candy Kingdom', theme: 'candy', rival: 'truffle', line: 'My cheeks are full of snacks and my tank is full of nitro.', kinds: DRIFTY, names: ['Lollipop Loop', 'Gumdrop Drift', 'Waffles wants waffles', 'Sugar Rush Knockout'] },
  { name: 'Fairy Forest', theme: 'fairy', rival: 'fern', line: 'You brake for deer, right?', kinds: KNOCKY, names: ['Toadstool Knockout', 'Firefly Sprint', 'Moss Drift', 'Enchanted Grand Prix'], rain: [3] },
  { name: 'Mermaid Cove', theme: 'cove', rival: 'pearl', line: 'I hold hands when I sleep. Not when I race.', kinds: DRIFTY, names: ['Seashell Circuit', 'Tidal Drift', 'Waffles goes swimming', 'Coral Knockout'], rain: [1] },
  { name: 'Cloud Castle', theme: 'cloud', rival: 'stardust', line: 'I leave rainbows. You will be seeing a lot of them.', kinds: KNOCKY, names: ['Castle Knockout', 'Rainbow Sprint', 'Cotton Drift', 'Royal Grand Prix'] },
];
export const PER_AREA = 6;
const TOURS = [['by Moonlight', 'moon'], ['at Dawn', 'dawn'], ['in Bloom', 'bloom'], ['After Dark', 'dark']], WORD_A = ['Glitter', 'Velvet', 'Honey', 'Midnight', 'Ribbon', 'Sherbet', 'Diamond', 'Dreamy', 'Peach', 'Lucky', 'Crystal'], WORD_B = { race: ['Circuit', 'Loop', 'Ring'], sprint: ['Sprint', 'Dash'], drift: ['Drift', 'Slide'], knockout: ['Knockout', 'Showdown'], chase: ['Chase', 'Getaway'] };
/** Area i (0-based). After the last one the tour goes on, with fresh tracks and names. */
export function areaAt(i) {
  // Each time round starts one area further on, so a track that returns never meets the same place in the same colours.
  const tour = Math.floor(i / AREAS.length), a = AREAS[(i + tour) % AREAS.length], [when, tint] = TOURS[(tour + 3) % TOURS.length];
  if (!tour) return { ...a, i, tour };
  const champions = ['nova', 'truffle', 'ruby', 'pearl', 'bao', 'stardust', 'bandit', 'fern'];
  return { ...a, i, tour, name: `${a.name} ${when}`, base: a.theme, tint, theme: `${a.theme}@${tint}`, rival: champions[(i + tour) % 8], line: 'Back for more? So am I.', kinds: i % 2 ? KNOCKY : DRIFTY, names: null };
}

export const TYRES = {
  grip: { name: 'Grip tyres', does: 'Best on twisty tracks', speed: 0.98, grip: 1.07, wet: 0.8 },
  slick: { name: 'Speed tyres', does: 'Best on long straights', speed: 1.035, grip: 0.96, wet: 0.72 },
  rain: { name: 'Rain tyres', does: 'Shrug off wet and icy roads', speed: 0.975, grip: 1, wet: 0.98 },
};

const BAKED = 72, OLD_TOWN = 24;
/** Level n (0-based; players see n + 1). Numbers only go up, and nothing repeats. */
export function levelAt(n) {
  const i = Math.floor(n / PER_AREA), s = n % PER_AREA, area = areaAt(i), kind = area.kinds[s];
  const hard = n < OLD_TOWN ? n / OLD_TOWN : n < 58 ? 0.82 + (n - OLD_TOWN) * 0.02 : Math.min(1.85, 1.5 + (n - 58) * 0.005);
  // Loops found ahead of time by tools/bake-tracks.js. The second time round they are mirrored.
  const t = n % BAKED, grown = Math.min(1, (t % OLD_TOWN) / OLD_TOWN + Math.floor(t / OLD_TOWN) * 0.3);
  const track = { pick: PICKS[t], seed: 11 + t * 3 + s, length: Math.round([1080, 2150, 1900, 980, 1080, 1080][s] * (1 + 0.16 * grown)), twist: 0.45 + 0.5 * grown + (s === 3 ? 0.1 : 0), hills: 3 + 3 * grown, mirror: Math.floor(n / BAKED) % 2 === 1 };
  const crowd = (i < 4 ? ['clover', 'toast', 'ruby', 'bao', 'bandit', 'nova'] : ['truffle', 'clover', 'fern', 'bao', 'pearl', 'ruby', 'nova', 'toast']).filter((id) => id !== area.rival);
  const from = i < 4 ? 0 : (n * 3) % crowd.length, four = [0, 1, 2, 3].map((k) => crowd[(from + k) % crowd.length]);
  const base = { chase: [36.4, 13, 1.05, 0.36], boss: [37.6, 19, 1.12, 0.62] }[kind] || [38.3, 19, 1.12, 0.62];
  return {
    n, kind, area, theme: area.theme, rival: area.rival, hard, track,
    name: kind === 'garage' ? 'Build: ' + PARTS[i % PARTS.length].name : kind === 'boss' ? 'Race ' + RACERS[area.rival].name : area.names ? area.names[s] : `${WORD_A[(n * 7) % WORD_A.length]} ${WORD_B[kind][n % WORD_B[kind].length]}`,
    part: kind === 'garage' ? PARTS[i % PARTS.length].id : null,
    rain: !!(area.rain?.includes(s) || area.slippery?.includes(s)),
    laps: kind === 'knockout' || (kind === 'race' && s === 3) ? 3 : kind === 'race' || kind === 'boss' ? 2 : 1,
    field: kind === 'drift' ? [] : kind === 'chase' ? ['waffles'] : kind === 'boss' ? [area.rival] : n === 0 ? ['clover', 'toast', area.rival] : [...four, area.rival],
    traffic: kind === 'chase' ? Math.min(17, 9 + i * 2) : 0,
    pace: base[0] + base[1] * hard, paceGrip: base[2] + base[3] * hard,
    reward: Math.round(60 + Math.min(n, 60) * 3),
  };
}
/** One on one for a rival's own car. It keeps pace with how far you have come. */
export function slipLevel(id, at) {
  const k = Object.keys(RACERS).indexOf(id), like = levelAt(Math.max(12, at)), hard = Math.min(1.9, like.hard + 0.06), base = levelAt([5, 11, 17, 29, 35, 41, 47, 53, 59, 65, 71][k]);
  return { ...base, n: -10 - k, slip: id, kind: 'boss', name: `${RACERS[id].name}'s car`, area: { name: 'Winner keeps the car', line: '' }, rival: id, field: [id], rain: false, theme: AREAS[k % AREAS.length].theme, track: { ...base.track, mirror: true }, hard, pace: 37.6 + 19 * hard, paceGrip: 1.12 + 0.62 * hard, reward: 300 };
}
/** Today's special race: same for the whole day, never one of the numbered levels. */
export function dailyLevel(day) {
  const l = levelAt(24 + (day * 6) % 48), t = (day * 7) % 12 * 6;
  const base = levelAt(t);
  return { ...l, n: -1, day, kind: 'race', name: 'Race of the day', rain: false, traffic: 0, laps: 2, field: ['clover', 'pearl', 'toast', 'bandit', 'truffle'], track: { ...base.track, mirror: true }, theme: AREAS[day % AREAS.length].theme, reward: 250 };
}
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
/** Fairy lights and snow, all through December and the first days of January. */
export const festive = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
export const DAILY_GIFTS = [60, 80, 100, 130, 160, 200, 400];

// The match-three build: how big the pile is for each star.
export const buildSize = (stars) => ({ sets: [9, 11, 12, 14, 15][Math.min(4, stars)], types: [5, 6, 7, 8, 8][Math.min(4, stars)], slots: 7 });

// Looks: [id, name, stars needed, coins]. Most unlock with stars; the ones with a price are bought once.
export const STYLE = {
  paint: [
    ['', 'Factory', 0], ['#ff2f7e', 'Hot pink', 0], ['#ff9cc4', 'Rose', 3], ['#f4eef6', 'Pearl', 5], ['#7a2bff', 'Ultraviolet', 8], ['#18c8e8', 'Ice blue', 11],
    ['#ffcf3f', 'Honey', 14], ['#2fd6a8', 'Mint', 18], ['#16121f', 'Midnight', 22], ['#c2123c', 'Cherry red', 28], ['#c98a5e', 'Rose gold', 36], ['#e0a526', 'Gold', 50], ['#ff6f61', 'Coral', 0, 300], ['#b8f0dc', 'Pistachio', 0, 300], ['#c79bff', 'Lilac', 60], ['#ff9a5c', 'Bunny peach', -1], ['#b98a62', 'Milk tea', -1], ['#2b3f8f', 'Heist blue', -1], ['#ffe3f6', 'Unicorn pearl', -1], ['#5a0f3c', 'Black cherry', 75],
  ],
  vinyl: [
    ['', 'None', 0], ['swoosh', 'Swoosh', 1], ['hearts', 'Hearts', 5], ['blossom', 'Blossom', 9], ['flames', 'Flames', 15], ['butterfly', 'Butterflies', 21], ['leopard', 'Leopard', 30],
    ['stars', 'Stardust', 0, 500], ['cherries', 'Cherries', 0, 700], ['candy', 'Candy stripe', 0, 900],
  ],
  rims: [
    ['', 'Silver', 0], ['#ff5c9d', 'Pink', 2], ['#17141d', 'Black', 6], ['#ffffff', 'White', 10], ['#e0a526', 'Gold', 17], ['#a06bff', 'Violet', 25], ['#20d8ff', 'Neon ice', 0, 400], ['#3dff9a', 'Neon lime', 0, 400],
  ],
  glow: [
    ['#ff2f8e', 'Pink', 0], ['', 'None', 0], ['#20d8ff', 'Ice', 4], ['#8f3dff', 'Violet', 7], ['#3dff9a', 'Lime', 13], ['#ff8a2f', 'Peach', 20], ['rainbow', 'Rainbow', 40],
  ],
  topper: [
    ['', 'None', 0], ['lashes', 'Lashes', 0], ['cat', 'Cat ears', 2], ['bow', 'Big bow', 7], ['bunny', 'Bunny ears', 12], ['crown', 'Crown', 45], ['unicorn', 'Unicorn horn', 0, 800], ['santa', 'Santa hat', -1], ['antlers', 'Antlers', -1],
  ],
  spoiler: [
    ['', 'Stock', 0], ['heart', 'Heart wing', 19], ['angel', 'Angel wings', 33],
  ],
  smoke: [
    ['#ff9fd0', 'Pink', 0], ['#ffffff', 'White', 0], ['#8ff0ff', 'Ice', 0, 250], ['#c79bff', 'Lilac', 0, 250], ['#ffd45e', 'Gold', 0, 500], ['rainbow', 'Rainbow', 0, 1200],
  ],
  flame: [
    ['', 'Violet', 0], ['#ff2f8e', 'Hot pink', 0, 350], ['#2ff0ff', 'Ice', 0, 350], ['#5dff8a', 'Lime', 0, 350], ['#ffb02e', 'Gold', 0, 600], ['rainbow', 'Rainbow', 0, 1500],
  ],
};
export const STYLE_NAMES = { paint: 'Paint', vinyl: 'Vinyl', rims: 'Rims', glow: 'Underglow', topper: 'Extras', spoiler: 'Spoiler', smoke: 'Drift smoke', flame: 'Nitro flames' };
