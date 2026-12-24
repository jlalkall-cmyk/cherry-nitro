// All the flat pictures: icons, animal faces and garage parts, drawn as SVG.
const svg = (body, box = 24, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
const p = (d, extra = 'fill="currentColor"') => `<path d="${d}" ${extra}/>`;
const line = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';

export const icon = {
  heart: svg(p('M12 21C5 15.5 2 12 2 8.2 2 5.300 4.200 3.200 7 3.200c2 0 3.900 1.100 5 3 1.100-1.900 3-3 5-3 2.800 0 5 2.100 5 5C22 12 19 15.500 12 21z')),
  star: svg(p('M12 1.800l3.100 6.500 7.100.900-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.900z')),
  coin: svg('<circle cx="12" cy="12" r="10.500" fill="#ffc53d"/><circle cx="12" cy="12" r="8" fill="#ffdb70"/><path d="M12 17c-3.500-2.700-5-4.400-5-6.200 0-1.500 1.100-2.500 2.500-2.500 1 0 1.900.5 2.500 1.400.6-.9 1.500-1.400 2.500-1.400 1.400 0 2.500 1 2.500 2.500 0 1.800-1.500 3.500-5 6.200z" fill="#e8920c"/>'),
  fuel: svg(p('M4 4.500A2.500 2.500 0 0 1 6.500 2h5A2.500 2.500 0 0 1 14 4.500V21a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm3 1v4h4v-4z', 'fill="currentColor" fill-rule="evenodd"') + p('M14 12h1.500a1.500 1.500 0 0 1 1.500 1.500V17a1.700 1.700 0 0 0 3.400 0V9l-3-3', line.replace('2.6', '1.900'))),
  bolt: svg(p('M13.500 1.500L4 13.500h6.500L9 22.500 19.500 9.800h-7z')),
  pause: svg(p('M6 4h4v16H6zM14 4h4v16h-4z')),
  back: svg(p('M15 4l-8 8 8 8', line)),
  lock: svg(p('M7 10V7.500a5 5 0 0 1 10 0V10h.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2.500 0h5V7.500a2.500 2.500 0 0 0-5 0z', 'fill="currentColor" fill-rule="evenodd"')),
  wrench: svg(p('M21 6.500a5.500 5.500 0 0 1-7.600 5.100L7 18a2.500 2.500 0 0 1-3.500-3.500l6.400-6.400A5.500 5.500 0 0 1 17 3l-3.200 3.200 1 3 3 1z')),
  flag: svg(p('M5 2v20', line) + p('M6 3h14l-3.500 4.500L20 12H6z')),
  siren: svg(p('M6 17v-5a6 6 0 0 1 12 0v5zM4 18.500h16V22H4z') + p('M12 1v2M3.500 4.500L5 6M20.500 4.500L19 6', line)),
  box: svg(p('M12 1.800l9 4.600v11L12 22.200l-9-4.800v-11zm0 3L7 7.300l5 2.500 5-2.500z', 'fill="currentColor" fill-rule="evenodd"')),
  sound: svg(p('M3 9h4l6-5v16l-6-5H3z') + p('M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13', line.replace('2.6', '2'))),
  mute: svg(p('M3 9h4l6-5v16l-6-5H3z') + p('M17 9.500l5 5M22 9.500l-5 5', line.replace('2.6', '2'))),
  magnet: svg(p('M4 3h5v9a3 3 0 0 0 6 0V3h5v9a8 8 0 0 1-16 0z') + '<path d="M4 3h5v3.500H4zM15 3h5v3.500h-5z" fill="#fff"/>'),
  plus: svg(p('M12 4v16M4 12h16', line)),
  check: svg(p('M4 12.500l5.500 5.500L20 6.500', line)),
  brush: svg(p('M20.500 3.500c1.300 1.300-4 8.500-7.500 11l-3.500-3.500c2.500-3.500 9.700-8.800 11-7.500zM8 12.500l3.500 3.500c0 4-4 5.500-9 5 2-1.500 1.500-3 2-5 .5-2 2-3.300 3.500-3.500z')),
};
Object.assign(icon, {
  home: svg(p('M12 2.500L1.500 12H5v9.500h5.500V15h3v6.500H19V12h3.500z')),
  map: svg(p('M12 22s-7.500-7.300-7.500-12.500a7.500 7.500 0 0 1 15 0C19.500 14.700 12 22 12 22zm0-9.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'fill="currentColor" fill-rule="evenodd"')),
  trophy: svg(p('M7 2h10v2h4v3a5 5 0 0 1-4.600 5A6 6 0 0 1 13.500 14.800V18H17v4H7v-4h3.500v-3.200A6 6 0 0 1 7.600 12 5 5 0 0 1 3 7V4h4zm0 4H5v1a3 3 0 0 0 2 2.800zm10 0v3.800A3 3 0 0 0 19 7V6z', 'fill="currentColor" fill-rule="evenodd"')),
  gift: svg(p('M3 8h8V5.800C7 7 5.500 5.500 6 3.800 6.700 1.500 10.500 2 12 5c1.500-3 5.300-3.500 6-1.200.5 1.700-1 3.200-5 2V8h8v4h-8v10h-2V12H3zM4.500 13.500H9.500V22h-5zM14.500 13.500h5V22h-5z')),
  car: svg(p('M5 11l2-5.500A2.200 2.200 0 0 1 9 4h6a2.200 2.200 0 0 1 2 1.500L19 11a3 3 0 0 1 2 2.800V20h-4v-2H7v2H3v-6.200A3 3 0 0 1 5 11zm2.300-.5h9.400L15.200 6H8.800zM6.500 16a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm11 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z', 'fill="currentColor" fill-rule="evenodd"')),
  crown: svg(p('M2 6.500l5.500 4L12 3l4.500 7.500 5.500-4L20 19H4zM4 20.500h16V22H4z')),
  drift: svg(p('M3 20C4 11 9 8 20 7M15 2.500l5.500 4.500-5 5M3 13c1-4 3-6 6-7.500', line)),
  undo: svg(p('M8 4L3.500 8.500 8 13M4 8.500h10a5.500 5.500 0 0 1 0 11H8', line)),
  arrow: svg(p('M4 12h15M13 5.500l6.500 6.500-6.500 6.500', line)),
});
icon.race = icon.boss = icon.flag; icon.sprint = icon.bolt; icon.knockout = icon.heart; icon.chase = icon.siren; icon.garage = icon.wrench;

const FACE = {
  hamster: { fur: '#f7b56b', ear: 'round', earFur: '#e08f4a', muzzle: '#fff8ee', extra: '<ellipse cx="24" cy="70" rx="15" ry="14" fill="#fff3e2"/><ellipse cx="76" cy="70" rx="15" ry="14" fill="#fff3e2"/>' },
  koala: { fur: '#b3bad6', ear: 'round', earFur: '#8f98bd', muzzle: '#d9deef', extra: '<ellipse cx="50" cy="62" rx="8" ry="10" fill="#40395f"/>' },
  deer: { fur: '#c98a5a', ear: 'point', inner: '#ffd3c0', muzzle: '#fff1e2', extra: '<path d="M34 25q-10-10-7-24M29 13l-10-4M66 25q10-10 7-24M71 13l10-4" fill="none" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="36" r="3.500" fill="#ffe9d0"/><circle cx="60" cy="36" r="3.500" fill="#ffe9d0"/><circle cx="50" cy="31" r="3.500" fill="#ffe9d0"/>' },
  otter: { fur: '#8d6a5b', ear: 'round', earFur: '#6f5145', muzzle: '#f3dfcf', extra: '<ellipse cx="50" cy="70" rx="29" ry="20" fill="#d9b9a2"/>' },
  unicorn: { fur: '#fff', ear: 'point', inner: '#ffc4e3', muzzle: '#ffe6f3', extra: '<path d="M43 27L50-8l7 35z" fill="#ffd45e"/><path d="M45 17l9-4M44 24l12-5" stroke="#e8920c" stroke-width="2.500"/><path d="M24 34q8-14 26-10-10 4-12 14z" fill="#c79bff"/><path d="M52 24q18-2 24 11-12-6-20 0z" fill="#8ff0ff"/>' },
  cat: { fur: '#ffd9a8', ear: 'point', inner: '#ff9dba', muzzle: '#fff6ec', extra: '<path d="M42 22l3 12M50 19v14M58 22l-3 12" stroke="#f0a860" stroke-width="5" stroke-linecap="round"/>' },
  dog: { fur: '#f5a95c', ear: 'point', inner: '#ffd9c0', muzzle: '#fff8f0', extra: '<path d="M50 24c-6 10-7 20-7 30h14c0-10-1-20-7-30z" fill="#fff8f0"/>' },
  bunny: { fur: '#fff', ear: 'long', inner: '#ffb3cf', muzzle: '#fff' },
  fox: { fur: '#ff7d4d', ear: 'point', inner: '#5a2a3c', muzzle: '#fff3ea' },
  panda: { fur: '#fff', ear: 'round', earFur: '#3a3157', muzzle: '#fff', extra: '<ellipse cx="33" cy="54" rx="11" ry="13" fill="#3a3157" transform="rotate(25 33 54)"/><ellipse cx="67" cy="54" rx="11" ry="13" fill="#3a3157" transform="rotate(-25 67 54)"/>', eye: '#fff' },
  raccoon: { fur: '#a9a5c4', ear: 'round', earFur: '#6e6891', muzzle: '#fff', extra: '<path d="M14 54c8-14 26-14 36-2 10-12 28-12 36 2-6 14-26 16-36 5-10 11-30 9-36-5z" fill="#443c66"/>', eye: '#fff' },
  blackcat: { fur: '#3b3166', ear: 'point', inner: '#a582ff', muzzle: '#4d4180', eye: '#ffe07a', extra: '<path d="M50 20l2.600 5.500 6 .700-4.400 4.100 1.200 6L50 33.300l-5.400 3 1.200-6-4.400-4.100 6-.700z" fill="#ffe07a"/>' },
};
export function face(kind) {
  const waffles = kind === 'waffles', f = FACE[waffles ? 'dog' : kind], dark = '#33254f';
  const ears = { point: (c, s) => `<path d="M${50 - 38 * s} 48L${50 - 34 * s} 8 ${50 - 6 * s} 27z" fill="${c}" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>`, long: (c, s) => `<ellipse cx="${50 - 17 * s}" cy="20" rx="10" ry="25" fill="${c}" transform="rotate(${-9 * s} ${50 - 17 * s} 20)"/>`, round: (c, s) => `<circle cx="${50 - 28 * s}" cy="26" r="15" fill="${f.earFur || c}"/>` }[f.ear];
  const inner = f.inner ? (f.ear === 'long' ? `<ellipse cx="33" cy="20" rx="4.500" ry="17" fill="${f.inner}" transform="rotate(-9 33 20)"/><ellipse cx="67" cy="20" rx="4.500" ry="17" fill="${f.inner}" transform="rotate(9 67 20)"/>` : `<path d="M20 36l1.500-20 14 10zM80 36l-1.500-20-14 10z" fill="${f.inner}"/>`) : '';
  const eye = f.eye || dark;
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">${ears(f.fur, 1)}${ears(f.fur, -1)}${inner}<ellipse cx="50" cy="58" rx="40" ry="35" fill="${f.fur}"/>${f.extra || ''}
    <ellipse cx="50" cy="73" rx="19" ry="14" fill="${f.muzzle}"/><ellipse cx="34" cy="55" rx="5" ry="6.500" fill="${eye}"/><ellipse cx="66" cy="55" rx="5" ry="6.500" fill="${eye}"/>
    <circle cx="35.500" cy="52.500" r="1.800" fill="${f.eye ? dark : '#fff'}"/><circle cx="67.500" cy="52.500" r="1.800" fill="${f.eye ? dark : '#fff'}"/>
    <ellipse cx="22" cy="67" rx="6" ry="4" fill="#ff7fab" opacity=".6"/><ellipse cx="78" cy="67" rx="6" ry="4" fill="#ff7fab" opacity=".6"/>
    <path d="M45.500 66h9L50 71z" fill="${kind === 'blackcat' ? '#ff9dba' : dark}" stroke-linejoin="round"/><path d="M42 74q4 5 8 0q4 5 8 0" fill="none" stroke="${kind === 'blackcat' ? '#ffd9ec' : dark}" stroke-width="2.600" stroke-linecap="round"/>
    ${waffles ? '<path d="M20 31q30-16 60 0l-4-19q-26-11-52 0z" fill="#3f6bd8"/><path d="M17 34q33-17 66 0l-2-7q-31-14-62 0z" fill="#27408f"/><circle cx="50" cy="14" r="5" fill="#ffd45e"/>' : ''}</svg>`;
}

const PART = {
  gear: ['#ff5c8f', '#c9326a', `<g fill="#fff">${[0, 45, 90, 135].map((a) => `<rect x="43" y="18" width="14" height="64" rx="4" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="24"/></g><circle cx="50" cy="50" r="11" fill="#ff5c8f"/>`],
  bolt: ['#ffb02e', '#cf7d06', '<g fill="#fff"><path d="M32 18h36l7 14-7 13H32l-7-13z"/><path d="M41 49h18v32l-9 6-9-6z"/></g><path d="M41 58l18-5M41 68l18-5M41 78l18-5" stroke="#ffb02e" stroke-width="4"/>'],
  spring: ['#2fc28c', '#168a60', '<path d="M30 22h40M32 26l36 12-36 12 36 12-36 12M30 79h40" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'],
  piston: ['#4a9dff', '#1f69c4', '<g fill="#fff"><rect x="26" y="17" width="48" height="32" rx="7"/><rect x="43" y="46" width="14" height="22"/><circle cx="50" cy="73" r="13"/></g><path d="M26 28h48M26 36h48" stroke="#4a9dff" stroke-width="4"/><circle cx="50" cy="73" r="5" fill="#4a9dff"/>'],
  plug: ['#a868ff', '#7438c9', '<g fill="#fff"><rect x="42" y="13" width="16" height="14" rx="4"/><path d="M38 29h24l3 20H35z"/><rect x="28" y="50" width="44" height="13" rx="4"/><path d="M38 65h24v12H38z"/></g><path d="M50 78v7h13" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'],
  wheel: ['#574b8f', '#372d66', '<circle cx="50" cy="50" r="33" fill="#fff"/><circle cx="50" cy="50" r="21" fill="#574b8f"/><path d="M50 62c-9-7-12-11-12-15.500 0-4 3-6.500 6.300-6.500 2.500 0 4.600 1.300 5.700 3.400 1.100-2.100 3.200-3.400 5.700-3.400 3.300 0 6.300 2.500 6.300 6.500 0 4.500-3 8.500-12 15.500z" fill="#fff"/>'],
  nut: ['#ff7440', '#c44614', '<path d="M50 15l31 17.500v35L50 85 19 67.500v-35z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="15" fill="#ff7440"/>'],
  battery: ['#12b0c4', '#087a8a', '<g fill="#fff"><rect x="19" y="31" width="62" height="47" rx="9"/><rect x="28" y="21" width="13" height="13" rx="3"/><rect x="59" y="21" width="13" height="13" rx="3"/></g><path d="M54 36L38 57h11l-3 16 16-21H51z" fill="#12b0c4"/>'],
};
export const part = (type) => {
  const [c, d, body] = PART[type];
  return `<svg class="part" viewBox="0 0 100 100" aria-hidden="true"><rect x="3" y="7" width="94" height="91" rx="25" fill="${d}"/><rect x="3" y="2" width="94" height="90" rx="25" fill="${c}"/><path d="M14 24q2-13 15-14h30" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".45"/><g transform="translate(9 6) scale(.82)">${body}</g></svg>`;
};
export const partColor = (type) => PART[type][0];
export const partShape = (type) => `<svg class="part ghost" viewBox="0 0 100 100" aria-hidden="true">${PART[type][2]}</svg>`;
