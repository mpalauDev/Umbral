// Animación y sonido de cada ataque. KIND dice qué forma usa cada uno; FORMA contiene las coreografías nuevas.
// Las formas antiguas (melee, aliento, rayo, proy, caida, aura, muro, oscuro) están en battle.js.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, UP, VIEW } from '../render/gfx.js';
import { lerp, hex, easeOut } from '../nucleo/util.js';
import { RAMP } from '../render/fx.js';
import { TC } from '../interfaz/icons.js';

// Forma, sonido, variante, remate y caída de cada movimiento. Salen de assets.json (role "move_animation"), no del código.
// Los que no la traen usan la de su categoría.
export const KIND = {}, VAR = {}, FIN = {}, CAE = {};
const PROPIO = {}, POR_CATEGORIA = { fisico: 'melee', especial: 'proy', estado: 'aura' };
export function registraAnimaciones(filas, D) {
  for (const T of [KIND, VAR, FIN, CAE, PROPIO]) for (const k in T) delete T[k]; for (const [id, a] of Object.entries(D.ataques)) KIND[id] = POR_CATEGORIA[a.categoria];
  for (const { role, move_id: id, meta: m = {} } of filas) if (role === 'move_animation' && D.ataques[id]) { if (FORMAS.has(m.shape)) KIND[id] = m.shape; if (m.style) VAR[id] = m.style; if (m.finish) FIN[id] = m.finish; if (m.landing) CAE[id] = m.landing; if (m.sound) PROPIO[id] = m.sound; }
}
// Sonido de cada forma para los ataques sin grabación propia
const SON = { melee: 'tachon', aliento: 'hervor', rayo: 'chispazo', proy: 'caldo_espeso', caida: 'derrumbe', aura: 'juramento', muro: 'almena', oscuro: 'apagon', ola: 'marejada', lluvia: 'tormenta', pilar: 'derrumbe', cura: 'curar', animo: 'juramento', onda: 'fractura', picado: 'rodar', luna: 'fractura', chispa: 'chispazo', corona: 'destello', meteoro: 'cometa', golpe: 'tachon' };
export const sfx = id => PROPIO[id] || SON[KIND[id]] || 'tachon';
// Formas nuevas: ola por el suelo, lluvia, pilares, ondas, caída en picado, media luna, chispa, corona y las de apoyo
export const FORMA = {
  async ola({ act, s, home, rp, G, at, hit, tgt, D }) {
    const { fx, gfx } = this; act.squash(1.25, .75); act.cast = 1; await this.wait(act.big ? .26 : .1); act.squash(.85, 1.2); const A = home.clone().addScaledVector(RIGHT, s * .8), B = tgt.clone().addScaledVector(RIGHT, s * 1.2), an = G.length > 1 ? 3 : 1.7; let h = false; fx.light(A, hex(RAMP[rp][2]), 8, 2, .5);
    await this.tw(.4, t => { const c = A.clone().lerp(B, t); fx.wave(c, an * (.5 + t * .5), rp, 1 + t * 1.3, 20); if (!h && t > .72) { h = true; hit(1.1); gfx.shake = Math.max(gfx.shake, .22); for (const g of G) fx.pillar(at(g).act.pos, .9, rp, 22); } }); act.cast = 0; if (D.pone.some(e => this.M.estados.def(e).display?.tick === 'llama')) for (const g of G) fx.flame(at(g).act.pos, 1.8, 30, rp, 1.3); await this.wait(.08);
  },
  async lluvia({ act, home, rp, G, at, hit, id }) {
    const { fx, gfx } = this; act.squash(.85, 1.2); act.cast = 1; fx.ring(home, 1.7, rp, .4); fx.rise(home, act.w * .5, rp, 20); await this.wait(.16); const nieve = VAR[id] === 'nieve', arena = VAR[id] === 'arena'; let h = 0;
    await this.tw(.5, t => { for (const g of G) { const q = at(g).act.pos; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.3, r = Math.random() * 1.5; if (arena) fx.p(q.x + Math.cos(a) * r, .05, q.z + Math.sin(a) * r, { vx: -Math.sin(a) * 4, vz: Math.cos(a) * 4, vy: 1.5 + Math.random() * 3, l: .45, s: 6, s2: 2, ramp: rp, add: 0, a: .85, r0: .1 }); else fx.p(q.x + Math.cos(a) * r - RIGHT.x * 1.4, 3.4 + Math.random(), q.z + Math.sin(a) * r - RIGHT.z * 1.4, { vx: RIGHT.x * 4, vz: RIGHT.z * 4, vy: nieve ? -8 : -6, l: .5, s: nieve ? 5 : 7, s2: 3, ramp: rp, add: nieve ? 1 : 0, sw: nieve ? 0 : 9, r1: .7 }); } } if (t > .4 + h * .3 && h < 1) { h++; hit(1.05); for (const g of G) fx.slash(at(g).act.mid, 1.3, rp, Math.random() * 6, .25); } }); gfx.kick.y -= .04; act.cast = 0; await this.wait(.05);
  },
  async pilar({ act, home, rp, G, at, hit, id }) {
    const { fx, gfx } = this; act.squash(1.35, .65); act.cast = 1; await this.tw(.14, t => { act.y = Math.sin(t * Math.PI) * .7; }); act.y = 0; fx.dust(home, 18, 3); fx.ring(home, 2, rp, .4); gfx.shake = .25; await this.wait(.07); let k = 0;
    for (const g of G) { const u = at(g), q = u.act.pos; fx.ring(q, 1.6, rp, .25); await this.wait(.08); fx.pillar(q, .9, rp, VAR[id] === 'tierra' ? 34 : 56); if (VAR[id] === 'tierra') fx.burst(q.clone().setY(.2), 22, 'polvo', 4, { up: 3 }); else fx.light(u.act.mid, [1.5, .8, .3], 8, 2.6, .4); gfx.shake = .3; u.act.pos.y = 0; k++; } hit(1.15); act.cast = 0; await this.wait(.14);
  },
  async onda({ act, home, rp, hit, G, at }) {
    const { fx, gfx } = this; act.cast = 1; for (let i = 0; i < 3; i++) { act.squash(i % 2 ? .85 : 1.2, i % 2 ? 1.2 : .82); act.rot = (i % 2 ? -1 : 1) * .16; fx.ring(home, 2.6 + i * 1.3, rp, .5); fx.quad(5, { p: act.mid.addScaledVector(VIEW, .4), s: 1.3 + i * .5, ramp: rp, d: .3, order: 6, top: 1, k0: 1, k1: 0 }); gfx.shake = Math.max(gfx.shake, .08); await this.wait(.1); } act.rot = 0; gfx.shock = { t: 0, p: act.mid, a: 5 }; for (const g of G) fx.ring(at(g).act.pos, 1.8, rp, .35); hit(); act.cast = 0; await this.wait(.1);
  },
  async picado({ act, s, home, rp, hit, mid, near, back, ghost, id }) {
    const { fx, gfx } = this; act.squash(.75, 1.35); fx.dust(home, 12, 2.4); let n = 0; await this.tw(.16, t => { act.y = 4.2 * easeOut(t); act.pos.copy(home).addScaledVector(RIGHT, -s * .4 * t); if (++n % 2) ghost(); }); await this.wait(.07); const p = act.pos.clone(); act.squash(.8, 1.25); if (VAR[id] === 'sol') fx.star(act.mid, 2, 'fuego', .3);
    await this.tw(.12, t => { act.pos.lerpVectors(p, near, t * t); act.y = 4.2 * (1 - t * t) + .05; act.rot = -s * .55; const m = act.mid; for (let i = 0; i < 6; i++) fx.p(m.x + (Math.random() - .5) * .8, m.y + (Math.random() - .5) * .8, m.z, { l: .28, s: 5, s2: 1, ramp: VAR[id] === 'sol' ? 'fuego' : rp }); ghost(); }); act.rot = 0; act.y = 0; fx.slash(mid(), 1.6, rp, s > 0 ? -1 : Math.PI + 1, .28, s); fx.ring(near, 2, rp, .4); fx.dust(near, 12, 3); gfx.shake = Math.max(gfx.shake, .18); if (VAR[id] === 'sol') fx.flame(near, 1.6, 40, 'fuego', 1.5); hit(1.1); await this.wait(.05); await back();
  },
  async luna({ act, s, rp, hit, mid, from }) {
    const { fx } = this; act.squash(.86, 1.2); act.cast = 1; const p = from(); fx.quad(4, { p: p.clone().addScaledVector(UP, .3), s: 1.5, ramp: rp, d: .3, top: 1, a: .7 }); await this.wait(.16); const q = mid(); let r = 0;
    await this.tw(.24, t => { const k = p.clone().lerp(q, t).addScaledVector(UP, Math.sin(t * Math.PI) * .7); r += .5; for (let i = 0; i < 9; i++) { const a = r + i * .26; fx.p(k.x + RIGHT.x * Math.cos(a) * .75, k.y + Math.sin(a) * .75, k.z + RIGHT.z * Math.cos(a) * .75, { l: .16, s: 5, s2: 2, ramp: rp }); } }); act.cast = 0; fx.slash(q, 1.5, rp, s > 0 ? 0 : Math.PI, .3, s); hit(); await this.wait(.1);
  },
  async corona({ act, home, rp, hit, G, at }) {
    const { fx, gfx } = this; act.cast = 1; const c = act.top.addScaledVector(UP, -.9); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.3; fx.p(c.x + RIGHT.x * Math.cos(a) * 3, c.y + Math.sin(a) * 3, c.z + RIGHT.z * Math.cos(a) * 3, { to: c, l: .3, s: 5, s2: 3, ramp: 'luz' }); } fx.glow(c, 2.6, 'luz', .6); await this.wait(.32); fx.star(c, 3.4, 'luz', .35); gfx.flash = .35; gfx.flashC = [1, .9, .7];
    for (const g of G) { const q = at(g).act.mid, d = q.clone().sub(c), L = d.length() + .4; fx.quad(3, { p: c.clone().addScaledVector(d, .5).addScaledVector(VIEW, .5), s: 1, sx: L * .55, sy: .7, rot: Math.atan2(d.dot(UP), d.dot(RIGHT)), ramp: rp, d: .34, order: 6, top: 1 }); fx.ring(at(g).act.pos, 1.9, 'luz', .4); } fx.light(c, [1.5, 1.2, .7], 14, 3, .5); hit(1.2); await this.wait(.2); act.cast = 0;
  },
  async chispa({ x, act, home, rp }) { const { fx } = this; act.squash(.85, 1.25); act.cast = 1; fx.ring(home, 2, rp, .4); for (const u of this.L[x.l]) if (u) { fx.zap(act.top, u.act.pos, rp); fx.star(u.act.mid, 1.1, rp, .25); } await this.wait(.22); act.cast = 0; },
  async cura({ x, act, home, rp, D }) { const { fx } = this; act.squash(.86, 1.2); act.cast = 1; fx.ring(home, 2, rp, .5); for (const u of D.alcance === 'aliadas' ? this.L[x.l] : [x]) if (u) { const p = u.act.pos; fx.glow(u.act.mid, 1.5, rp, .4); for (let i = 0; i < 26; i++) { const a = i * .48; fx.p(p.x + Math.cos(a) * u.act.w * .5, i * .05, p.z + Math.sin(a) * u.act.w * .5, { vy: 1.6, l: .35 + i * .012, s: 5, s2: 1, ramp: rp }); } } await this.wait(.28); act.cast = 0; },
  async animo({ act, home, rp }) { const { fx, gfx } = this; act.cast = 1; await this.tw(.42, t => { act.rot = act.big ? 0 : Math.sin(t * 12.6) * .18; act.y = act.big ? 0 : Math.abs(Math.sin(t * 9.4)) * .4; const a = t * 18; for (let i = 0; i < 3; i++) fx.p(home.x + Math.cos(a + i * 2.1) * act.w * .55, t * act.h, home.z + Math.sin(a + i * 2.1) * act.w * .55, { vy: 1, l: .45, s: 6, s2: 1, ramp: rp }); }); act.rot = act.y = 0; fx.star(act.mid, act.big ? 3 : 1.7, rp, .3); fx.ring(home, act.big ? 3.4 : 2, rp, .45); if (act.big) { gfx.shake = .25; fx.pillar(home, 1.4, rp, 60); } act.cast = 0; await this.wait(.06); }
};
const FORMAS = new Set(['golpe', 'melee', 'aliento', 'meteoro', 'oscuro', 'rayo', 'muro', 'caida', 'aura', 'proy', ...Object.keys(FORMA)]);
let _r, _b; const colr = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 4), h = hex(c); for (let i = 0; i < n; i++) a.set([...h, .1], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); return g; };
export const rockG = () => _r ||= (() => { const g = new THREE.DodecahedronGeometry(.34, 0); return colr(g, 0x9298b4); })(); export const blockG = () => _b ||= colr(new THREE.BoxGeometry(.42, .38, .4), 0x9298b4);
