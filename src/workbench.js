// The garage puzzle on screen.
import { makePuzzle, Puzzle } from './puzzle.js';
import { HELPERS } from './data.js';
import { save, keep } from './save.js';
import { part, partColor, partShape, icon } from './art.js';
import { sfx } from './audio.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function openWorkbench(root, level, { title, onDone, onQuit }) {
  const seed = level.n * 13 + 1 + Math.floor(Math.random() * 1e6);
  const g = new Puzzle(makePuzzle(level.puzzle, seed));
  let extra = false, over = false;

  root.innerHTML = `<section class="bench">
    <header class="bar"><button class="round" data-b="quit" aria-label="Leave the garage">${icon.back}</button><h1>${title}</h1><span class="pill coins">${icon.coin}<b></b></span></header>
    <p class="tip">Tap loose parts to fill the toolboxes. Parts nobody wants yet sit on the shelf.</p>
    <div class="boxes"></div>
    <div class="shelf" aria-label="Shelf"></div>
    <div class="pile"></div>
    <footer><button class="helper" data-b="magnet">${icon.magnet}<span>Finish a box</span><em>${icon.coin}${HELPERS.magnet}</em></button>
      <button class="helper" data-b="slot">${icon.plus}<span>Extra shelf</span><em>${icon.coin}${HELPERS.slot}</em></button></footer></section>`;
  const $ = (s) => root.querySelector(s), pile = $('.pile'), boxes = $('.boxes'), shelf = $('.shelf');

  const els = new Map();
  for (const p of g.pieces.values()) {
    const b = document.createElement('button');
    b.className = 'piece'; b.innerHTML = part(p.type); b.dataset.id = p.id; b.setAttribute('aria-label', p.type);
    b.style.cssText = `left:${p.x * 20}%;top:${p.y * 20}%;z-index:${p.layer * 10 + 1};--up:${p.layer * -3}px`;
    pile.append(b); els.set(p.id, b);
  }

  function drawTray(pop) {
    boxes.innerHTML = g.open.map((b, i) => b
      ? `<div class="toolbox ${pop === i ? 'pop' : ''}" style="--c:${partColor(b.type)}"><i></i>${[0, 1, 2].map((k) => `<span>${k < b.got ? part(b.type) : partShape(b.type)}</span>`).join('')}</div>`
      : '<div class="toolbox empty">Done</div>').join('')
      + `<div class="soon"><small>${g.boxes - g.boxesDone} left</small>${g.order.slice(0, 2).map((b) => `<span>${part(b.type)}</span>`).join('')}</div>`;
    shelf.innerHTML = Array.from({ length: g.slots }, (_, i) => `<span>${g.held[i] ? part(g.held[i].type) : ''}</span>`).join('');
    shelf.classList.toggle('full', g.held.length >= g.slots - 1);
  }
  function drawPile() {
    for (const [id, el] of els) if (g.pieces.has(id)) { const free = g.isFree(id); el.classList.toggle('under', !free); el.tabIndex = free ? 0 : -1; }
    $('.coins b').textContent = save.coins;
    $('[data-b=magnet]').disabled = save.coins < HELPERS.magnet;
    $('[data-b=slot]').disabled = extra || save.coins < HELPERS.slot;
  }

  function fly(el, target, then) {
    const a = el.getBoundingClientRect(), b = target?.getBoundingClientRect();
    if (!b || calm.matches || !el.animate) { el.remove(); return then(); }
    el.style.zIndex = 999; el.classList.add('flying');
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2, s = b.width / a.width;
    const anim = el.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.45}px,${dy * 0.5 - 24}px) scale(1.12)`, offset: 0.45 }, { transform: `translate(${dx}px,${dy}px) scale(${s})` }], { duration: 270, easing: 'cubic-bezier(.3,.1,.3,1)' });
    let ran = false;
    const end = () => { if (!ran) { ran = true; el.remove(); then(); } };
    anim.onfinish = end; anim.oncancel = end;
  }

  function play() {
    const events = g.events.splice(0), done = events.find((e) => e.type === 'boxDone');
    const moved = events.filter((e) => e.piece && els.has(e.piece.id));
    moved.forEach((e, i) => {
      const el = els.get(e.piece.id); els.delete(e.piece.id);
      const target = e.type === 'hold' ? shelf.children[g.held.indexOf(e.piece)] : boxes.children[e.box]?.querySelectorAll('span')[e.at];
      fly(el, target, () => {
        sfx(e.type === 'hold' ? 'no' : 'fit');
        if (i === moved.length - 1) { drawTray(done ? done.box : -1); if (done) sfx('boxDone'); finish(); }
      });
    });
    drawPile();
  }

  function finish() {
    if (over || (!g.won && !g.lost)) return;
    over = true;
    if (g.won) setTimeout(() => onDone(g.grade), 450);
    else setTimeout(showStuck, 350);
  }

  function showStuck() {
    sfx('lose');
    const d = document.createElement('div');
    d.className = 'sheet-wrap';
    d.innerHTML = `<div class="sheet"><h2>The shelf is full</h2><p>No loose part fits a toolbox. ${save.coins >= HELPERS.slot && !extra ? 'Add a shelf and keep going, or start again.' : 'Give it another go!'}</p>
      ${save.coins >= HELPERS.slot && !extra ? `<button class="big" data-b="slot">Extra shelf <em>${icon.coin}${HELPERS.slot}</em></button>` : ''}<button class="big ${save.coins >= HELPERS.slot && !extra ? 'soft' : ''}" data-b="again">Start again</button></div>`;
    root.querySelector('.bench').append(d);
  }

  root.querySelector('.bench').addEventListener('click', (e) => {
    const piece = e.target.closest('.piece'), b = e.target.closest('[data-b]')?.dataset.b;
    if (piece && !over) {
      const id = +piece.dataset.id;
      if (!els.has(id)) return;
      if (g.take(id)) { sfx('pick'); play(); } else { sfx('no'); piece.classList.remove('shake'); void piece.offsetWidth; piece.classList.add('shake'); }
    }
    if (b === 'quit') onQuit();
    if (b === 'again') openWorkbench(root, level, { title, onDone, onQuit });
    if (b === 'magnet' && !over && save.coins >= HELPERS.magnet && g.magnet()) { save.coins -= HELPERS.magnet; keep(); play(); }
    if (b === 'slot' && !extra && save.coins >= HELPERS.slot && !g.won) {
      extra = true; save.coins -= HELPERS.slot; keep(); g.addSlot(); over = false; sfx('buy');
      root.querySelector('.sheet-wrap')?.remove(); drawTray(); drawPile();
    }
  });
  drawTray(); drawPile();
  return g;
}
