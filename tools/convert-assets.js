// Turns the Kenney .glb files into one small json: positions, normals and baked vertex colours, no textures.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const PACKS = {
  'assets/kenney-city': ['building-garage', 'building-small-a', 'building-small-b', 'building-small-c', 'building-small-d', 'grass-trees', 'grass-trees-tall', 'pavement-fountain'],
};
const COMP = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function readGlb(file) {
  const buf = fs.readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString());
  const bin = buf.subarray(28 + jsonLen);
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    const [fn, size] = COMP[a.componentType], w = WIDTH[a.type];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || size * w;
    const out = [];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out.push(bin[fn](start + k * stride + c * size));
    return out;
  };
  return { json, read };
}

const out = {};
for (const [dir, names] of Object.entries(PACKS)) {
  const png = PNG.sync.read(fs.readFileSync(`${dir}/colormap.png`));
  for (const name of names) {
    const { json, read } = readGlb(`${dir}/${name}.glb`);
    const P = [], N = [], C = [], I = [];
    for (const node of json.nodes) {
      if (node.mesh === undefined) continue;
      const t = node.translation || [0, 0, 0];
      for (const prim of json.meshes[node.mesh].primitives) {
        const base = P.length / 3;
        const p = read(prim.attributes.POSITION), n = read(prim.attributes.NORMAL), uv = read(prim.attributes.TEXCOORD_0);
        for (let i = 0; i < p.length; i++) { P.push(p[i] + t[i % 3]); N.push(n[i]); }
        for (let i = 0; i < uv.length; i += 2) {
          const x = Math.min(png.width - 1, Math.max(0, Math.floor(uv[i] * png.width)));
          const y = Math.min(png.height - 1, Math.max(0, Math.floor(uv[i + 1] * png.height)));
          const o = (y * png.width + x) * 4;
          C.push(png.data[o], png.data[o + 1], png.data[o + 2]);
        }
        for (const i of read(prim.indices)) I.push(i + base);
      }
    }
    const max = P.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    const b64 = (arr) => Buffer.from(arr.buffer).toString('base64');
    out[name] = {
      s: max / 32767,
      p: b64(Int16Array.from(P, (v) => Math.round(v / max * 32767))),
      n: b64(Int8Array.from(N, (v) => Math.round(v * 127))),
      c: b64(Uint8Array.from(C)),
      i: b64(Uint16Array.from(I)),
    };
  }
}
fs.writeFileSync('src/kenney.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'models,', Math.round(fs.statSync('src/kenney.json').size / 1024), 'KB');
