// Street circuits: closed loops with real corners, made from a seed and checked before use.
import { rng } from './rng.js';

const STEP = 3;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/** Even spacing round a closed line. */
function even(pts, step) {
  const n = pts.length, run = [0];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; run.push(run[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = run[n], count = Math.round(total / step), out = [];
  for (let i = 0, j = 0; i < count; i++) {
    const want = i / count * total;
    while (run[j + 1] < want) j++;
    const a = pts[j], b = pts[(j + 1) % n], t = (want - run[j]) / (run[j + 1] - run[j] || 1);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}
/** Headings and curvature (positive bends right) for a closed line. */
function shape(p) {
  const n = p.length, head = [], bend = [];
  for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[(i + 1) % n]; head.push(Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))); }
  for (let i = 0; i < n; i++) {
    const a = (i + n - 2) % n, b = (i + 2) % n, d = Math.hypot(p[b][0] - p[a][0], p[b][1] - p[a][1]);
    bend.push(-wrap(head[b] - head[a]) / (d || 1));
  }
  return { head, bend };
}

function attempt(rand, { length, twist, half }) {
  const n = 7 + Math.round(twist * 6), pts = [], squash = 0.62 + rand() * 0.3;
  for (let i = 0; i < n; i++) {
    const a = (i + (rand() - 0.5) * 0.5) / n * Math.PI * 2, r = 1 - (i % 2 ? 0.24 + 0.42 * twist * (0.35 + 0.65 * rand()) : 0.12 * rand());
    pts.push([Math.cos(a) * r, Math.sin(a) * r * squash]);
  }
  // A smooth line through the points, then to size.
  let line = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n]);
    for (let j = 0; j < 14; j++) { const t = j / 14; line.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  }
  let round = 0;
  line.forEach((q, i) => { const w = line[(i + 1) % line.length]; round += Math.hypot(w[0] - q[0], w[1] - q[1]); });
  line = even(line.map((q) => q.map((v) => v * length / round)), STEP);
  if (rand() < 0.5) line.reverse();
  // Ease only the corners that are too tight to drive.
  const tight = 1 / (half + 13);
  let s = shape(line);
  for (let k = 0; k < 260 && s.bend.some((b) => Math.abs(b) > tight); k++) {
    const hot = s.bend.map((b) => Math.abs(b) > tight * 0.92), m = line.length;
    line = line.map((q, i) => { for (let j = -5; j <= 5; j++) if (hot[(i + j + m) % m]) { const a = line[(i + m - 1) % m], b = line[(i + 1) % m]; return [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25]; } return q; });
    if (k % 10 === 9) line = even(line, STEP);
    s = shape(line);
  }
  line = even(line, STEP); s = shape(line);
  const m = line.length;
  if (s.bend.some((b) => Math.abs(b) > tight * 1.12)) return null;
  for (let i = 0; i < m; i += 3) for (let j = i + 27; j < m; j += 3) if (Math.min(j - i, m - j + i) * STEP > 80 && Math.hypot(line[i][0] - line[j][0], line[i][1] - line[j][1]) < half * 2 + 16) return null;
  // Enough proper corners, and at least one each way.
  let corners = 0, was = 0, left = false, right = false;
  for (let i = 0; i < m; i++) { let b = 0; for (let j = -2; j <= 2; j++) b += s.bend[(i + j + m) % m] / 5; const c = Math.abs(b) > 1 / 72 ? Math.sign(b) : 0; if (c && c !== was) corners++; if (c > 0) right = true; if (c < 0) left = true; was = c; }
  if (!left || !right || corners < 5 + Math.round(twist * 3)) return null;
  // Start on the longest straight.
  let best = [0, 0], run = 0;
  for (let i = 0; i < m * 2; i++) { run = Math.abs(s.bend[i % m]) < 1 / 170 ? run + 1 : 0; if (run > best[0] && run < m) best = [run, i]; }
  if (best[0] * STEP < 75) return null;
  const from = (best[1] - Math.round(best[0] * 0.42) + m * 2) % m;
  return [...line.slice(from), ...line.slice(0, from)];
}

export class Track {
  constructor({ seed, length = 1300, twist = 0.5, half = 8.5, hills = 5, pick = null, mirror = false }) {
    // Most random loops are no good. pick is the one that worked, found ahead of time by tools/bake-tracks.js.
    let line = null, rand;
    for (let i = pick ?? 0; !line && i < 6000; i++) { rand = rng(seed * 7919 + i * 101 + 13); line = attempt(rand, { length: length * 1.1, twist: twist * (i > 2500 ? 0.75 : 1), half }); if (line) this.pick = i; }
    if (!line) throw new Error('no track for seed ' + seed);
    if (mirror) line = line.map((p) => [-p[0], p[1]]);
    Object.assign(this, { half, line, n: line.length, hills, phase: [rand() * 6, rand() * 6, rand() * 6] });
    this.length = 0;
    line.forEach((p, i) => { const q = line[(i + 1) % this.n]; this.length += Math.hypot(q[0] - p[0], q[1] - p[1]); });
    this.step = this.length / this.n;
    const s = shape(line); this.head = s.head;
    this.bend = s.bend.map((_, i) => { let v = 0; for (let j = -2; j <= 2; j++) v += s.bend[(i + j + this.n) % this.n]; return v / 5; });
    this.corners = 0; let inside = false;
    for (const b of this.bend) { const c = Math.abs(b) > 1 / 75; if (c && !inside) this.corners++; inside = c; }
  }

  /** Gentle hills. The road and the ground share one height, so nothing floats. */
  height(x, z) { return this.hills * (Math.sin(x * 0.012 + this.phase[0]) * 0.5 + Math.sin(z * 0.014 + this.phase[1]) * 0.5 + Math.sin((x + z) * 0.007 + this.phase[2]) * 0.6); }

  index(s) { const i = Math.floor(s / this.step) % this.n; return i < 0 ? i + this.n : i; }
  curve(s) { return this.bend[this.index(s)]; }
  /** Where a point s metres round and off metres right of the centre is. Fills out with x, z and heading. */
  at(s, off, out) {
    const i = this.index(s), j = (i + 1) % this.n, t = ((s / this.step) % 1 + 1) % 1, a = this.line[i], b = this.line[j];
    const h = this.head[i] + wrap(this.head[j] - this.head[i]) * t;
    out.x = a[0] + (b[0] - a[0]) * t + Math.cos(h) * off; out.z = a[1] + (b[1] - a[1]) * t - Math.sin(h) * off; out.h = h;
    return out;
  }
  /** Nearest place on the track to a car that was last near sample i. */
  locate(x, z, i, out) {
    let best = i, bd = 1e9;
    for (let k = -7; k <= 7; k++) { const j = (i + k + this.n) % this.n, p = this.line[j], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = j; } }
    const p = this.line[best], h0 = this.head[best], along = -(x - p[0]) * Math.sin(h0) - (z - p[1]) * Math.cos(h0);
    const h = h0 - this.bend[best] * along;
    out.i = best; out.h = h; out.s = ((best * this.step + along) % this.length + this.length) % this.length;
    out.off = (x - p[0]) * Math.cos(h) - (z - p[1]) * Math.sin(h);
    return out;
  }
  /** Fastest sensible speed here, looking ahead for corners. */
  limit(s, pull, brake) {
    let v2 = 1e9;
    for (let d = 0; d <= 120; d += 6) { const k = Math.abs(this.curve(s + d)); if (k > 0.002) v2 = Math.min(v2, pull / k + 2 * brake * d); }
    return Math.sqrt(v2);
  }
  /** The outline as an SVG path in a size by size box, with a function to place dots on it. */
  map(size, pad = 6) {
    const xs = this.line.map((p) => p[0]), zs = this.line.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0, k = (size - pad * 2) / Math.max(w, d);
    const spot = (x, z) => [pad + (x - x0) * k + (size - pad * 2 - w * k) / 2, pad + (z - z0) * k + (size - pad * 2 - d * k) / 2];
    return { path: 'M' + this.line.filter((_, i) => i % 4 === 0).map((p) => spot(...p).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z', spot };
  }
}
export { wrap };
