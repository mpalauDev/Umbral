// Caminar por un lugar tranquilo (el exterior del Refugio y el Salón de la Fama): etiquetas, usar lo que se tiene delante, ir solo hasta lo que se pulsa y la cámara.
// Sirve igual con teclado, ratón, dedo y mando: el mando y el botón del móvil llaman a g.swipe, y aquí se convierte en «usar».
import { BACK } from '../render/gfx.js';
import { angDiff, camino, lerp } from '../nucleo/util.js';
import { enBorde } from '../interfaz/ui.js';
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { wear } from './skins.js';

const E = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
export const coarse = () => matchMedia('(pointer:coarse)').matches;

// build(): construye la sala. inicio: [x, z, giro]. sitios(p): lista de { k, p, r, y, at?, name, verb, ic, c, go, solo? }; solo: se usa al pisarlo. p es el paseo:
// { room, h, fin(valor), abre(f), root, ST }. alMontar(p) y tick(dt, p): lo propio de cada lugar. Devuelve lo que se pase a fin(), o false si se sale al título
export async function pasea(g, { build, inicio: [x, z, ry], titulo, sub, sitios, alMontar, alEmpezar, tick, tema = 'exploracion', luz = 1 }) {
  const m = g.meta; g.mode = 'trans'; g.heroSpd = 0; g.ptr = g.destino = null; g.ui.tip('');
  if (g.gfx.wipe > 0) { g.gfx.wipeAt = g.hero.position.clone().setY(1); await g.tween(.28, t => { g.gfx.wipe = 1 - t; }); }
  g.setRoom({ theme: 'jardin', kind: 'hub', exits: [], build }); wear(g, m.skin); g.gfx.sat = 1.08; g.gfx.dim = g.base = luz; g.lampMul = 1; g.music(tema); document.body.classList.remove('title', 'fight', 'dark'); document.body.classList.add('hub');
  const room = g.room, h = g.hero, root = E('div', 'hubui'); g.ui.root.append(root); document.querySelector('#path').innerHTML = document.querySelector('#rel').innerHTML = document.querySelector('#team').innerHTML = ''; document.querySelector('#bag').innerHTML = `<span title="Ceniza">${icon('ceniza', '#ffc94a', 2)}${m.ceniza}</span>`;
  h.position.set(x, 0, z); h.rotation.y = ry; let near = null, walk = null, route = [], atasco = 0, listo; const out = new Promise(r => { listo = r; }), key = coarse() ? '' : '<kbd>E</kbd>';
  const abre = async f => { if (g.mode !== 'explore') return; snd('ui_confirmar'); g.mode = 'panel'; g.heroSpd = 0; g.ptr = null; root.hidden = true; try { await f(); } finally { if (room.off) { root.hidden = false; if (g.mode === 'panel') g.mode = 'explore'; } } };
  const fin = v => { room.off?.(); listo(v); }, p = { g, room, h, fin, abre, root, camara: null }, ST = p.ST = sitios(p);
  const ve = s => camino(h.position, s.p, (a, b) => room.free(a, b, .33));
  for (const s of ST) { s.el = E('button', 'htag'); s.el.style.setProperty('--c', s.c); s.el.onclick = () => { if (g.mode !== 'explore') return; if (near === s) s.go(); else { g.destino = null; walk = s; route = ve(s); } }; root.append(s.el); }
  const act = document.querySelector('#act'), actT = act.textContent, onKey = e => { if (e.repeat || g.mode !== 'explore' || g.ui.key || !near) return; const k = e.key.toLowerCase(); if (k === 'e' || k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); near.go(); } }; addEventListener('keydown', onKey, true);
  g.swipe = () => { if (g.mode === 'explore' && near) near.go(); else Object.getPrototypeOf(g).swipe.call(g); };
  room.off = () => { removeEventListener('keydown', onKey, true); delete g.swipe; act.textContent = actT; root.remove(); document.body.classList.remove('hub'); h.position.y = 0; g.heroCast = 0; room.off = null; };
  room.alTitulo = () => fin(false);
  room.tick = dt => {
    if (!room.off) return; tick?.(dt, p);
    if (walk) { const K = g.keys, d = walk.p.clone().sub(h.position).setY(0); if (g.mode !== 'explore' || g.ptr || g.destino || g.palanca?.velocidad || K.w || K.a || K.s || K.d || K.ArrowUp || K.ArrowDown || K.ArrowLeft || K.ArrowRight) walk = null; else if (near === walk) { const s = walk; walk = null; g.heroSpd = 0; s.go(); } else { while (route.length && Math.hypot(route[0].x - h.position.x, route[0].z - h.position.z) < .3) route.shift(); if (route.length) d.set(route[0].x - h.position.x, 0, route[0].z - h.position.z); d.normalize(); const p0 = h.position.clone().setY(0); h.position.addScaledVector(d, 5 * dt); room.move(h.position, .32); atasco = dt && Math.hypot(h.position.x - p0.x, h.position.z - p0.z) < dt ? atasco + dt : 0; if (atasco > .6) { atasco = 0; walk = null; g.heroSpd = 0; return; } h.rotation.y += angDiff(h.rotation.y, Math.atan2(d.x, d.z)) * (1 - Math.exp(-16 * dt)); g.heroSpd = 1; } }
    if (room.altura) h.position.y = room.altura(h.position.x, h.position.z);
    if (p.camara) { g.gfx.target.lerp(p.camara, 1 - Math.exp(-3.4 * dt)); g.gfx.zoom = lerp(g.gfx.zoom, g.gfx.zE, 1 - Math.exp(-5 * dt)); }
    near = null; if (g.mode === 'explore') { let b = 1e9; for (const s of ST) { if (s.oculto?.()) continue; const d = Math.hypot(h.position.x - s.p.x, h.position.z - s.p.z); if (d < s.r && d / s.r < b) { b = d / s.r; near = s; } } }
    act.textContent = near ? 'Usar' : actT;
    for (const s of ST) {
      const n = near === s, html = `${n ? key : ''}${icon(s.ic, s.c, 2)}<b>${n && s.verb ? s.verb : s.name}</b>`; if (s.h !== html) { s.h = html; s.el.innerHTML = html; } const [px, py] = g.gfx.project((s.at || s.p).clone().setY(s.y)), alto = innerWidth < innerHeight, lejos = s.oculto?.() || g.mode === 'cine' || !n && (py < (alto ? 150 : 24) || py > innerHeight - 20 || px < -10 || px > innerWidth + 10); s.el.hidden = lejos; s.el.classList.toggle('on', n); if (lejos) continue;
      const [a, b] = enBorde(s.el, [px, py], s.el.offsetWidth / 2 + 8, alto ? 166 : 80, false, false); s.el.style.transform = `translate(${Math.round(a)}px,${Math.round(b)}px) translate(-50%,-100%)`;
    }
    if (g.mode === 'explore' && near?.solo && Math.hypot(h.position.x - near.p.x, h.position.z - near.p.z) < .7) near.go();
  };
  await alMontar?.(p); g.gfx.target.copy(h.position).addScaledVector(BACK, 1.3); g.gfx.zoom = g.gfx.zE; room.tick(0); g.ui.room(sub, titulo); g.gfx.wipeAt = h.position.clone().setY(1); await g.tween(.42, t => { g.gfx.wipe = t; }); g.gfx.wipeAt = null; await alEmpezar?.(p); if (room.off) g.mode = 'explore';
  return out;
}
