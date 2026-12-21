import fs from 'node:fs';
for (const f of process.argv.slice(2)) { const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); let tris = 0;
  console.log(f.split('/').pop(), 'ext', j.extensionsUsed, 'images', j.images?.length, 'mats', j.materials.map((m) => m.name + ':' + JSON.stringify(m.pbrMetallicRoughness?.baseColorFactor || '') + (m.pbrMetallicRoughness?.baseColorTexture ? 'tex' : '')).join(' '));
  for (const x of j.nodes) console.log('  ', x.name, 'mesh', x.mesh, 'kids', x.children?.length, 't', x.translation, 'r', x.rotation, 's', x.scale);
  for (const m of j.meshes) console.log('  mesh', m.name, m.primitives.map((p) => { const t = j.accessors[p.indices].count / 3; tris += t; const a = j.accessors[p.attributes.POSITION]; return `${j.materials[p.material].name}:${t} ${Object.keys(p.attributes)} ${a.min.map((v) => v.toFixed(2))}..${a.max.map((v) => v.toFixed(2))}`; }).join(' | '));
  console.log('  triangles', tris); }
