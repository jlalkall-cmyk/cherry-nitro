// Building a part, on screen. The part fills with colour as each set of three snaps in.
import { makeBuild, Build } from './puzzle.js';
import { HELPERS, buildSize } from './data.js';
import { save, keep } from './save.js';
import { part, icon } from './art.js';
import { partArt } from './partart.js';
import { sfx } from './audio.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** spec: { part, stars, gain }. gain is a line such as "Top speed 187 to 192 km/h". */
export function openWorkbench(root, spec, { onDone, onQuit }) {
  const g = new Build(makeBuild(buildSize(spec.stars), 1 + Math.floor(Math.random() * 1e6)));
  let extra = false, over = false;
  root.innerHTML = `<section class="bench">
    <header class="bar"><button class="round" data-b="quit" aria-label="Leave the garage">${icon.back}</button><h1>${spec.part.name}</h1><span class="pill coins">${icon.coin}<b></b></span></header>
    <div class="plan"><div class="making">${partArt(spec.part.id, 'grey')}${partArt(spec.part.id, 'colour')}</div><div><p class="gain">${spec.gain}</p><small>Sets still to fit</small><div class="needs"></div></div></div>
    <div class="pile"></div>
    <div class="shelf" aria-label="Tray"></div>
    <p class="tip">Three the same snap into the part. Don't let the tray fill up!</p>
    <footer><button class="helper" data-b="undo">${icon.undo}<span>Undo</span></button><button class="helper" data-b="magnet">${icon.magnet}<span>Finish a set</span><em>${icon.coin}${HELPERS.magnet}</em></button>
      <button class="helper" data-b="slot">${icon.plus}<span>Tray space</span><em>${icon.coin}${HELPERS.slot}</em></button></footer></section>`;
  const $ = (s) => root.querySelector(s), pile = $('.pile'), shelf = $('.shelf'), needs = $('.needs'), colour = $('.colour'), els = new Map();

  function addPiece(p) {
    const b = document.createElement('button');
    b.className = 'piece'; b.innerHTML = part(p.type); b.dataset.id = p.id; b.setAttribute('aria-label', p.type);
    b.style.cssText = `left:${p.x / 6 * 100}%;top:${p.y / 6 * 100 + 6}%;z-index:${p.layer * 10 + 1};--up:${p.layer * -3}px`;
    pile.append(b); els.set(p.id, b);
  }
  for (const p of g.pieces.values()) addPiece(p);

  function draw(joined) {
    shelf.innerHTML = Array.from({ length: g.slots }, (_, i) => `<span>${g.tray[i] ? part(g.tray[i].type) : ''}</span>`).join('');
    shelf.classList.toggle('full', g.tray.length >= g.slots - 1);
    needs.innerHTML = Object.entries(g.need).map(([t, n]) => `<span class="${n < 0.01 ? 'fitted' : ''} ${t === joined ? 'pop' : ''}">${part(t)}<b>${n < 0.01 ? icon.check : Math.round(n)}</b></span>`).join('');
    colour.style.clipPath = `inset(${100 - g.done / g.sets * 100}% 0 0 0)`;
    if (joined) { const m = $('.making'); m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); }
    for (const [id, el] of els) if (g.pieces.has(id)) { const free = g.isFree(id); el.classList.toggle('under', !free); el.tabIndex = free ? 0 : -1; }
    $('.coins b').textContent = save.coins;
    $('[data-b=undo]').disabled = !g.last; $('[data-b=magnet]').disabled = save.coins < HELPERS.magnet; $('[data-b=slot]').disabled = extra || save.coins < HELPERS.slot;
  }
  function fly(el, target, then) {
    const a = el.getBoundingClientRect(), b = target?.getBoundingClientRect();
    if (!b || calm.matches || !el.animate) { el.remove(); then(); return; }
    el.style.zIndex = 999; el.classList.add('flying');
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    const anim = el.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(${b.width / a.width})` }], { duration: 210, easing: 'cubic-bezier(.3,.1,.3,1)' });
    let ran = false; const end = () => { if (!ran) { ran = true; el.remove(); then(); } };
    anim.onfinish = end; anim.oncancel = end;
  }
  function play() {
    const events = g.events.splice(0), join = events.find((e) => e.type === 'join'), moved = events.filter((e) => e.type === 'tray' && els.has(e.piece.id));
    for (const [id, el] of els) if (g.pieces.has(id)) el.classList.toggle('under', !g.isFree(id));
    let waiting = moved.length;
    for (const e of moved) {
      const el = els.get(e.piece.id); els.delete(e.piece.id);
      fly(el, shelf.children[Math.min(e.at, shelf.children.length - 1)], () => { sfx('fit'); if (--waiting === 0) { draw(join?.kind); if (join) sfx('boxDone'); finish(); } });
    }
  }
  function finish() {
    if (over || (!g.won && !g.lost)) return;
    over = true;
    if (g.won) { $('.making').classList.add('built'); setTimeout(() => onDone(g.neat), 900); } else setTimeout(stuck, 300);
  }
  function stuck() {
    sfx('lose');
    const can = save.coins >= HELPERS.slot && !extra, d = document.createElement('div'); d.className = 'sheet-wrap';
    d.innerHTML = `<div class="sheet"><h2>The tray is full</h2><p>You fitted ${g.done} of ${g.sets} sets. Try to finish one kind before you start another.</p>${can ? `<button class="big" data-b="slot">More tray space <em>${icon.coin}${HELPERS.slot}</em></button>` : ''}<button class="big ${can ? 'soft' : ''}" data-b="again">Start again, free</button></div>`;
    $('.bench').append(d);
  }
  $('.bench').addEventListener('click', (e) => {
    const piece = e.target.closest('.piece'), b = e.target.closest('[data-b]')?.dataset.b;
    if (piece && !over && els.has(+piece.dataset.id)) {
      if (g.take(+piece.dataset.id)) { sfx('pick'); play(); } else { sfx('no'); piece.classList.remove('shake'); void piece.offsetWidth; piece.classList.add('shake'); }
    }
    if (b === 'quit') onQuit();
    if (b === 'again') openWorkbench(root, spec, { onDone, onQuit });
    if (b === 'undo' && !over) { const p = g.undo(); if (p) { addPiece(p); sfx('tap'); draw(); } }
    if (b === 'magnet' && !over && save.coins >= HELPERS.magnet && g.magnet()) { save.coins -= HELPERS.magnet; keep(); play(); }
    if (b === 'slot' && !extra && save.coins >= HELPERS.slot && !g.won) { extra = true; save.coins -= HELPERS.slot; keep(); g.addSlot(); over = false; sfx('buy'); root.querySelector('.sheet-wrap')?.remove(); draw(); }
  });
  draw();
  return g;
}
