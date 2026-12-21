// Finds a good loop for every stop and writes which try worked to src/tracks.json. Run after changing track.js or the track numbers.
import fs from 'node:fs';
fs.writeFileSync('src/tracks.json', '[]');
const { levelAt, LEVELS } = await import('../src/data.js'), { Track } = await import('../src/track.js');
const picks = [];
for (let n = 0; n < LEVELS * 3; n++) { const l = levelAt(n); picks.push(l.kind === 'garage' ? 0 : new Track({ ...l.track, pick: null }).pick); }
fs.writeFileSync('src/tracks.json', JSON.stringify(picks) + '\n');
console.log(picks.length, 'tracks, tries needed', picks.join(' '));
