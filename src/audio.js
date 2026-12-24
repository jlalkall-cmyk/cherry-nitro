// Every sound is made on the spot, so there are no sound files to load.
let ctx, out, musicBus, engine, noiseBuf, timer, muted = false;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export function startAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination);
  out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(squash);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.3; musicBus.connect(out);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const osc = ctx.createOscillator(), sub = ctx.createOscillator(), low = ctx.createBiquadFilter(), gain = ctx.createGain();
  osc.type = 'sawtooth'; sub.type = 'square'; low.type = 'lowpass'; low.frequency.value = 300; gain.gain.value = 0;
  osc.connect(low); sub.connect(low); low.connect(gain); gain.connect(out); osc.start(); sub.start();
  engine = { osc, sub, low, gain };
  let step = 0, next = ctx.currentTime + 0.1;
  timer ||= setInterval(() => {
    if (ctx.state !== 'running') { next = ctx.currentTime + 0.1; return; }
    if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.2) { bar(step++, next); next += song.beat; }
  }, 60);
}

export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.03); }
export function sleepAudio(hidden) { if (ctx) (hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); }

function tone(freq, t, len, { type = 'sine', gain = 0.2, to = null, bus = out, cut = 0, attack = 0.006 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  let end = o;
  if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); end = f; }
  end.connect(g); g.connect(bus); o.start(t); o.stop(t + len + 0.05);
}
function noise(t, len, { freq = 1000, to = null, q = 1, gain = 0.2, type = 'bandpass', bus = out } = {}) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + len);
}

// Dreamy synth-pop: four chords, a bouncy bass, sparkly arpeggio. Driving brings in the drums.
const SONGS = {
  calm: { beat: 0.17, drums: false, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 66]] },
  blossom: { beat: 0.132, drums: true, chords: [[53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 62], [57, 60, 64, 67]] },
  neon: { beat: 0.125, drums: true, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]] },
  bay: { beat: 0.138, drums: true, chords: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 60, 64, 67]] },
  candy: { beat: 0.12, drums: true, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]] },
  fairy: { beat: 0.135, drums: true, chords: [[52, 55, 59, 62], [57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 66]] },
  cove: { beat: 0.13, drums: true, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]] },
  cloud: { beat: 0.122, drums: true, chords: [[48, 55, 60, 64], [55, 59, 62, 66], [57, 60, 64, 67], [53, 57, 60, 64]] },
  star: { beat: 0.128, drums: true, chords: [[52, 55, 59, 62], [48, 52, 55, 59], [55, 59, 62, 66], [50, 54, 57, 61]] },
};
let song = SONGS.calm;
export function setSong(name) { song = SONGS[name.split('@')[0]] || SONGS.calm; }

function bar(step, t) {
  const s = step % 16, chord = song.chords[Math.floor(step / 16) % 4], bus = musicBus, long = song.beat;
  if (s === 0) for (const n of chord) for (const cents of [0.997, 1.003]) tone(midi(n) * cents, t, long * 17, { type: 'sawtooth', gain: 0.05, cut: 900, bus, attack: 0.2 });
  const arp = [0, 2, 1, 3, 2, 1, 3, 2][s % 8];
  if (song.drums || s % 2 === 0) tone(midi(chord[arp] + 12 + (Math.floor(step / 64) % 2 && s > 11 ? 12 : 0)), t, 0.24, { type: 'triangle', gain: 0.15, bus });
  if (!song.drums) return;
  if (s % 4 === 2 || s % 8 === 7) tone(midi(chord[0] - 12), t, 0.2, { type: 'sawtooth', gain: 0.32, cut: 480, bus });
  if (s % 4 === 0) tone(140, t, 0.2, { to: 42, gain: 0.7, bus });
  if (s % 8 === 4) { noise(t, 0.16, { freq: 1900, q: 0.6, gain: 0.4, bus }); tone(210, t, 0.1, { to: 150, gain: 0.2, bus }); }
  if (s % 2 === 0) noise(t, 0.04, { freq: 8500, type: 'highpass', gain: s % 4 === 2 ? 0.2 : 0.09, bus });
}

export function engineSound(speed, boost) {
  if (!ctx) return;
  const t = ctx.currentTime, on = speed > 0;
  // Pretend gears: the pitch climbs, drops back, climbs again.
  const gear = (speed % 13) / 13, f = 46 + gear * 34 + speed * 0.75 + (boost ? 26 : 0);
  engine.osc.frequency.setTargetAtTime(f, t, 0.06); engine.sub.frequency.setTargetAtTime(f / 2, t, 0.06);
  engine.low.frequency.setTargetAtTime(220 + speed * 7 + (boost ? 700 : 0), t, 0.1);
  engine.gain.gain.setTargetAtTime(on ? 0.05 + (boost ? 0.035 : 0) : 0, t, 0.08);
}

let coinRun = 0, coinAt = 0;
const SFX = {
  tap: (t) => tone(620, t, 0.08, { to: 880, gain: 0.12, type: 'triangle' }),
  coin: (t) => { coinRun = t - coinAt < 0.6 ? Math.min(coinRun + 1, 12) : 0; coinAt = t; const n = 79 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][coinRun]; tone(midi(n), t, 0.16, { gain: 0.13, type: 'triangle' }); },
  fuel: (t) => [67, 72, 76].forEach((n, i) => tone(midi(n), t + i * 0.06, 0.18, { gain: 0.16, type: 'triangle' })),
  near: (t) => { noise(t, 0.28, { freq: 700, to: 2600, gain: 0.35, q: 1.5 }); tone(midi(88), t + 0.03, 0.2, { gain: 0.09 }); },
  charge: (t) => [76, 83, 88].forEach((n, i) => tone(midi(n), t + i * 0.05, 0.2, { gain: 0.1 })),
  boost: (t) => { noise(t, 1.1, { freq: 400, to: 3800, gain: 0.5, q: 0.7 }); tone(110, t, 0.5, { to: 440, type: 'sawtooth', gain: 0.14, cut: 1400 }); },
  bump: (t) => { noise(t, 0.3, { freq: 420, to: 90, gain: 0.8, q: 0.6 }); tone(170, t, 0.28, { to: 48, gain: 0.5 }); },
  smash: (t) => { noise(t, 0.25, { freq: 1500, to: 200, gain: 0.55 }); tone(midi(84), t, 0.25, { gain: 0.14, type: 'triangle' }); },
  shield: (t) => tone(500, t, 0.4, { to: 1300, gain: 0.22 }),
  skid: (t) => noise(t, 0.24, { freq: 1500, to: 1150, gain: 0.13, q: 5 }),
  jump: (t) => tone(260, t, 0.45, { to: 900, gain: 0.2, type: 'triangle' }),
  land: (t) => noise(t, 0.16, { freq: 260, gain: 0.45 }),
  win: (t) => [72, 76, 79, 84, 88].forEach((n, i) => tone(midi(n), t + i * 0.1, 0.5, { gain: 0.18, type: 'triangle' })),
  lose: (t) => [67, 64, 60].forEach((n, i) => tone(midi(n), t + i * 0.17, 0.4, { gain: 0.16, type: 'triangle' })),
  star: (t) => [84, 91].forEach((n, i) => tone(midi(n), t + i * 0.06, 0.35, { gain: 0.15 })),
  buy: (t) => [72, 79, 84].forEach((n, i) => tone(midi(n), t + i * 0.05, 0.25, { gain: 0.16, type: 'triangle' })),
  pick: (t) => tone(420, t, 0.1, { to: 700, gain: 0.18, type: 'triangle' }),
  fit: (t) => { tone(midi(76), t, 0.12, { gain: 0.15, type: 'triangle' }); noise(t, 0.04, { freq: 3000, gain: 0.16 }); },
  boxDone: (t) => [79, 83, 86, 91].forEach((n, i) => tone(midi(n), t + i * 0.045, 0.24, { gain: 0.14, type: 'triangle' })),
  no: (t) => tone(190, t, 0.14, { to: 140, gain: 0.18, type: 'triangle' }),
  count: (t) => tone(midi(72), t, 0.2, { gain: 0.2, type: 'triangle' }),
  go: (t) => tone(midi(84), t, 0.5, { gain: 0.22, type: 'triangle' }),
};
export function sfx(name) { if (ctx && ctx.state === 'running' && !muted) SFX[name](ctx.currentTime); }
