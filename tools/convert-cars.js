// Packs the detailed cars into src/cars.json (hero cars, grouped by material) and src/traffic.json (one mesh + one picture each).
import fs from 'node:fs';
import { PNG } from 'pngjs';

const COMP = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function glb(file) {
  const buf = fs.readFileSync(file), len = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + len).toString()), bin = buf.subarray(28 + len);
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], [fn, size] = COMP[a.componentType], w = WIDTH[a.type];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || size * w, out = [];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out.push(bin[fn](start + k * stride + c * size));
    return out;
  };
  const image = (i) => { const im = json.images[i], v = json.bufferViews[im.bufferView]; if (im.mimeType !== 'image/png') throw new Error('expected png, got ' + im.mimeType); return PNG.sync.read(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); };
  return { json, read, image };
}
const b64 = (arr) => Buffer.from(arr.buffer).toString('base64');
const newMesh = () => ({ P: [], N: [], U: [], I: [] });
function pack(m) {
  const max = m.P.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  const count = m.P.length / 3;
  return { s: max / 32767, p: b64(Int16Array.from(m.P, (v) => Math.round(v / max * 32767))), n: b64(Int8Array.from(m.N, (v) => Math.round(v * 127))), i: b64(count > 65535 ? Uint32Array.from(m.I) : Uint16Array.from(m.I)), ...(count > 65535 ? { wide: 1 } : {}), ...(m.U.length ? { u: b64(Uint16Array.from(m.U, (v) => Math.round(Math.max(0, Math.min(1, v)) * 65535))) } : {}) };
}
/** Copy chosen triangles, turning the car round so the nose points down -z. */
function append(m, p, n, idx, keep, t = [0, 0, 0], uv = null) {
  const map = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const tri = [idx[i], idx[i + 1], idx[i + 2]];
    if (keep && !keep((p[tri[0] * 3 + 2] + p[tri[1] * 3 + 2] + p[tri[2] * 3 + 2]) / 3)) continue;
    for (const v of tri) {
      if (!map.has(v)) {
        map.set(v, m.P.length / 3);
        m.P.push(-(p[v * 3] + t[0]), p[v * 3 + 1] + t[1], -(p[v * 3 + 2] + t[2])); m.N.push(-n[v * 3], n[v * 3 + 1], -n[v * 3 + 2]);
        if (uv) m.U.push(...uv(v));
      }
      m.I.push(map.get(v));
    }
  }
}

const cars = {};
for (const name of ['quickstep', 'windshift', 'skipjack', 'longnote', 'bluehour', 'broadside']) {
  const { json, read } = glb(`assets/zuujis-cars/${name}.glb`), groups = {}, wheels = {};
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    const wheel = /^wheel_(fl|rl)$/.exec(node.name)?.[1];
    if (/^wheel/.test(node.name) && !wheel) continue; // the other side is the same wheel turned round
    for (const prim of json.meshes[node.mesh].primitives) {
      const mat = json.materials[prim.material].name, p = read(prim.attributes.POSITION), n = read(prim.attributes.NORMAL), idx = read(prim.indices);
      if (wheel) append(((wheels[wheel] ||= { at: node.translation, g: {} }).g[mat] ||= newMesh()), p, n, idx);
      else if (node.name === 'mirrors_and_aero') { append((groups[mat] ||= newMesh()), p, n, idx, (z) => z > -0.9, node.translation); append((groups['wing-' + mat] ||= newMesh()), p, n, idx, (z) => z <= -0.9, node.translation); }
      else append((groups[mat] ||= newMesh()), p, n, idx, null, node.translation);
    }
  }
  const roof = json.nodes.find((x) => x.name === 'glasshouse'), glass = json.meshes[roof.mesh].primitives.map((q) => json.accessors[q.attributes.POSITION]);
  const all = Object.values(groups).flatMap((g) => g.P.filter((_, i) => i % 3 === 2));
  cars[name] = {
    roof: Math.max(...glass.map((a) => a.max[1])), tail: all.reduce((a, v) => Math.max(a, v), 0), nose: all.reduce((a, v) => Math.min(a, v), 0),
    lamp: (() => { const h = groups.headlight.P, x = h.filter((_, i) => i % 3 === 0), y = h.filter((_, i) => i % 3 === 1), z = h.filter((_, i) => i % 3 === 2); return [(Math.max(...x) + Math.min(...x.filter((v) => v > 0))) / 2, Math.max(...y), Math.min(...z)]; })(),
    groups: Object.fromEntries(Object.entries(groups).filter(([, g]) => g.I.length).map(([k, g]) => [k, pack(g)])),
    wheels: Object.fromEntries(Object.entries(wheels).map(([k, w]) => [k, { at: w.at, groups: Object.fromEntries(Object.entries(w.g).map(([m, g]) => [m, pack(g)])) }])),
  };
}
fs.writeFileSync('src/cars.json', JSON.stringify(cars));

const traffic = [];
const COATS = { coupe_dengo: [96, 40, 150], hatchback_brigadeiro: [214, 210, 228], hatchback_jujuba: [22, 140, 150], hatchback_polvora: [236, 226, 236], minivan_pudim: [44, 58, 128] };
/** Repaint a body picture: every pixel keeps its difference from the old main colour. */
function recoat(im, to) {
  const seen = new Map(); let base = 0, top = 0;
  for (let i = 0; i < im.data.length; i += 4) { const k = im.data[i] << 16 | im.data[i + 1] << 8 | im.data[i + 2], n = (seen.get(k) || 0) + 1; seen.set(k, n); if (n > top) { top = n; base = k; } }
  const from = [base >> 16, base >> 8 & 255, base & 255];
  for (let i = 0; i < im.data.length; i += 4) if (from.every((v, c) => Math.abs(im.data[i + c] - v) < 26)) for (let c = 0; c < 3; c++) im.data[i + c] = Math.max(0, Math.min(255, im.data[i + c] - from[c] + to[c]));
}
for (const name of ['coupe_dengo', 'hatchback_brigadeiro', 'hatchback_jujuba', 'hatchback_polvora', 'minivan_pudim']) {
  const { json, read, image } = glb(`assets/kayquer-street/${name}.glb`), sheet = new PNG({ width: 512, height: 256 }), m = newMesh(), spots = new Map();
  let y = 0, swatch = 0;
  const place = (mi) => { // where this material's picture (or flat colour) sits on the shared sheet
    if (spots.has(mi)) return spots.get(mi);
    const pbr = json.materials[mi].pbrMetallicRoughness || {}, tex = pbr.baseColorTexture;
    let spot;
    if (tex) {
      const src = json.textures[tex.index].source, key = 'img' + src;
      if (!spots.has(key)) {
        const im = image(src), big = im.width > 128, x = big ? 0 : 256, py = big ? 0 : y;
        if (big) recoat(im, COATS[name]);
        PNG.bitblt(im, sheet, 0, 0, im.width, im.height, x, py); if (!big) y += im.height + 2;
        spots.set(key, { x, y: py, w: im.width, h: im.height });
      }
      spot = spots.get(key);
    } else {
      const c = (pbr.baseColorFactor || [1, 1, 1]).map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))), x = 400 + (swatch % 8) * 12, sy = 200 + Math.floor(swatch / 8) * 12; swatch++;
      for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) sheet.data.set([c[0], c[1], c[2], 255], ((sy + j) * 512 + x + i) * 4);
      spot = { x, y: sy, w: 10, h: 10, flat: 1 };
    }
    spots.set(mi, spot); return spot;
  };
  const visit = (ni, t) => {
    const node = json.nodes[ni], at = (node.translation || [0, 0, 0]).map((v, i) => v + t[i]);
    if (node.mesh !== undefined && node.name !== 'Shadow') for (const prim of json.meshes[node.mesh].primitives) {
      const s = place(prim.material), uv = prim.attributes.TEXCOORD_0 === undefined ? null : read(prim.attributes.TEXCOORD_0);
      append(m, read(prim.attributes.POSITION), read(prim.attributes.NORMAL), read(prim.indices), null, at, (v) => (s.flat || !uv ? [(s.x + 5) / 512, (s.y + 5) / 256] : [(s.x + Math.min(0.998, Math.max(0.002, uv[v * 2])) * s.w) / 512, (s.y + Math.min(0.998, Math.max(0.002, uv[v * 2 + 1])) * s.h) / 256]));
    }
    for (const k of node.children || []) visit(k, at);
  };
  for (const r of json.scenes[json.scene || 0].nodes) visit(r, [0, 0, 0]);
  for (let i = 3; i < sheet.data.length; i += 4) sheet.data[i] = 255;
  traffic.push({ ...pack(m), img: PNG.sync.write(sheet, { colorType: 2 }).toString('base64') });
}
fs.writeFileSync('src/traffic.json', JSON.stringify(traffic));
for (const f of ['cars', 'traffic']) console.log(f, Math.round(fs.statSync(`src/${f}.json`).size / 1024), 'KB');
for (const [k, c] of Object.entries(cars)) console.log(k, c.roof.toFixed(2), c.tail.toFixed(2), c.nose.toFixed(2), c.lamp.map((v) => v.toFixed(2)).join(), Object.keys(c.groups).join());
