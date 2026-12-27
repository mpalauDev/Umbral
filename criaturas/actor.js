// Actores: sprites de las criaturas con vida propia, y el jefe esculpido con la misma interfaz
import * as THREE from '../vendor/three.module.min.js';
import { U, sheet, sprite, RIGHT, BACK } from '../render/gfx.js';
import { clamp, damp, lerp, hex } from '../nucleo/util.js';
const GLOW = {
  brasilla: (r, g, b, x, y) => r > 225 && g > 105 && b < 170 && x > 38 && y < 46 ? .8 : r > 240 && g > 170 && b < 170 ? .55 : 0,
  candilo: (r, g, b, x, y) => y > 50 && r > 230 && g > 140 ? .95 : r > 240 && g > 200 && b < 170 ? .7 : 0,
  torrecol: (r, g, b, x, y) => x > 38 && x < 48 && y > 18 && y < 31 && r > 220 ? .95 : 0,
  calderana: (r, g, b, x, y) => y > 49 && r > 200 && g > 60 ? .9 : g > 200 && r < 190 && b < 120 ? .4 : 0, borrasco: (r, g, b) => r > 230 && g > 205 && b < 130 ? .8 : 0, gelmo: (r, g, b, x) => b > 240 && r > 150 && x < 32 ? .5 : 0, geodillo: (r, g, b) => r > 220 && b > 190 && g < 190 ? .4 : 0, polibro: (r, g, b) => g > 200 && b > 190 && r < 150 ? .6 : 0, cofrejo: (r, g, b, x) => x > 36 && r > 240 && g > 200 && b < 120 ? .3 : 0
};
const BASE = { celda: 64, pies: 61, alto: 55, ancho: 52, cara: [32, 30] };   // para lo que no es un bicho (entrenadores)
export const AURA = {}, SPR = {}, medidas = id => SPR[id] || BASE;
// Archivo del bicho: criaturas/sprites/<ID de tres cifras>.png, y _accion.png si en el bestiario lleva "accion": true
export const rutaSprite = (id, accion) => `criaturas/sprites/${String(SPR[id].num).padStart(3, '0')}${accion ? '_accion' : ''}.png`;
// Medidas y luz de cada hoja, del campo "sprite" del bestiario. "luz" es la luz tal cual; si no hay, sale de "aura"
export function registra(criaturas) { for (const [id, { num, sprite: s }] of Object.entries(criaturas)) { SPR[id] = { ...s, num }; if (s.luz) { AURA[id] = s.luz; continue; } const c = hex(parseInt(s.aura.slice(1), 16)), m = Math.max(...c); AURA[id] = c.map(v => v / m * 1.15); GLOW[id] = brillo(c); } }
// Lo que brilla solo en las criaturas nuevas: lo muy vivo que se parece al color de su aura
const brillo = c => { const l = Math.hypot(...c); return (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b); if (M < 225 || M - m < 95) return 0; const k = (r * c[0] + g * c[1] + b * c[2]) / (Math.hypot(r, g, b) * l); return k > .965 ? .7 : k > .93 ? .4 : 0; }; };
const sheets = {}, imgs = {}, cola = {};
const imagen = async (k, src) => { if (imgs[k]) return imgs[k]; const i = new Image(); i.src = src; await i.decode(); return imgs[k] = i; };
const hoja = (k, img, glow, pies) => { sheets[k] = sheet(img, 4, glow); if (pies) sheets[k].foot = img.height - pies; };
// Carga perezosa: cada criatura se pide una sola vez, y el jefe trae también su hoja de acción
export const loadCreature = id => cola[id] ||= (async () => { const s = medidas(id), g = GLOW[id] || (() => 0), i = await imagen(id, rutaSprite(id)), a = s.accion && await imagen(id + '_a', rutaSprite(id, true)); hoja(id, i, g, s.pies); if (a) { await new Promise(r => setTimeout(r, 0)); hoja(id + '_a', a, g, s.pies); } })();
export const necesita = ids => Promise.all([...new Set(ids.filter(Boolean))].map(loadCreature));
export const cargada = id => !!imgs[id];
const recorte = (id, x, y, n) => { const c = document.createElement('canvas'); c.width = c.height = n; if (imgs[id]) c.getContext('2d').drawImage(imgs[id], x, y, n, n, 0, 0, n, n); return c.toDataURL(); };
// Retrato de la cabeza, siempre a escala 1 en su lienzo
export function portrait(id, w) { const s = medidas(id), n = w || (s.celda === 64 ? 40 : s.celda === 96 ? 48 : 72), k = v => Math.round(Math.max(0, Math.min(s.celda - n, v - n / 2))); return recorte(id, k(s.cara[0]), k(s.cara[1]), n); }
export const fullPortrait = id => recorte(id, 0, 0, medidas(id).celda);
let vacia; const blanco = () => vacia ||= (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 2; return sheet(c, 4, () => 0); })();
let nid = 200;
export class Actor {
  constructor(game, id, def) {
    this.g = game; this.id = id; this.def = def; this.big = def.rareza === 'jefe'; const M = this.md = medidas(id); this.w = M.ancho * U; this.rs = this.big ? 1.75 : Math.max(.78, this.w * .36); this.hurt = 0; this.pos = new THREE.Vector3(); this.y = 0; this.flip = 0; this.t = Math.random() * 4; this.sx = 1; this.sy = 1; this.tx = 1; this.ty = 1; this.shear = 0; this.rot = 0; this.flash = 0; this.dis = 0; this.fly = def.vuela ? .28 : 0; this.fps = M.fps || (def.vuela ? 8 : 5); this.wind = 0; this.hitp = 0; this.cast = 0; this.vis = true; this.lit = 1; this.tint = [1, 1, 1]; this.hopT = 9; this.wob = 0;
    this.m = sprite(sheets[id] || blanco(), nid = nid >= 250 ? 201 : nid + 1); this.h = M.celda === 64 ? 1.95 : M.alto * U * 1.155; if (!sheets[id]) loadCreature(id).then(() => this.viste()); // si aún no ha llegado su hoja, aparece en cuanto llegue
    this.u = this.m.material.uniforms; game.gfx.scene.add(this.m); this.sh = game.fx.quad(7, { p: this.pos, s: this.rs, flat: 1, d: 1e9, ramp: 'polvo', order: -1 });
    this.light = { p: new THREE.Vector3(), c: AURA[id] || [1, .8, .5], r: this.big ? 7 : 3.8, i: 0, pri: 2 }; game.gfx.lights.push(this.light);
  }
  get mid() { return this.pos.clone().setY(this.y + this.fly + this.h * (this.big ? .44 : .487)); }
  get top() { return this.pos.clone().setY(this.y + this.fly + this.h); }
  viste() { if (this.off) return; const s = sheets[this.id], n = sprite(s, 0); this.m.geometry.dispose(); this.m.geometry = n.geometry; n.material.dispose(); this.hojaDe(s); }
  hojaDe(s) { this.u.tC.value = s.tC; this.u.tN.value = s.tN; }
  face(d) { this.flip = d > 0 ? 1 : 0; }              // +1 mira a la derecha de la pantalla
  squash(x, y) { this.sx = x; this.sy = y; }
  hit(power = 1) { this.flash = this.big ? .45 : this.md.celda > 64 ? .8 : 1; this.wob = .28 * power; this.squash(1.25, .75); this.hitp = 1; this.hurt = .42; }
  ghost(ramp, a = .7) { if (this.big || !sheets[this.id]) return; const gs = this.g.ghosts, q = gs.find(q => !q.on && q.id === this.id) || (() => { const s = sprite(sheets[this.id], 0); s.material.uniforms.uId.value = 1; this.g.gfx.scene.add(s); const o = { s, id: this.id }; gs.push(o); return o; })(); q.on = true; q.t = 0; const u = q.s.material.uniforms, v = this.u; q.s.visible = true; q.s.position.copy(this.m.position).addScaledVector(BACK, .06); u.uFrame.value = v.uFrame.value; u.uFlip.value = v.uFlip.value; u.uXf.value.copy(v.uXf.value); u.uRot.value = v.uRot.value; u.uFlash.value = .82; u.uFlashC.value.set(...hex(ramp).map(v => v * .62)); }
  update(dt) {
    this.t += dt; const u = this.u; this.flash = Math.max(0, this.flash - dt * 7); this.hitp = Math.max(0, this.hitp - dt * 4); this.wob *= Math.exp(-dt * 9);
    this.sx = damp(this.sx, this.tx, 16, dt); this.sy = damp(this.sy, this.ty, 16, dt); u.uFlash.value = this.flash; u.uDis.value = this.dis; this.m.visible = this.vis && this.dis < 1;
    const bob = this.fly ? Math.round(Math.sin(this.t * 2.2) * 2.5) * U : 0, w = Math.sin(this.t * 60) * this.wob;
    this.m.position.copy(this.pos); this.m.position.y = this.y + this.fly + bob; this.m.position.addScaledVector(RIGHT, w);
    this.hurt = Math.max(0, this.hurt - dt); const al = sheets[this.id + '_a'], ac = al && !this.trainer && (this.hurt > 0 ? 2 : this.wind > 0 || this.cast > 0 ? 0 : -1); // el jefe tiene fotogramas de carga y de dolor
    if (al && !this.trainer && sheets[this.id]) this.hojaDe(ac < 0 ? sheets[this.id] : al);
    { u.uFrame.value = al && !this.trainer && ac >= 0 ? ac + Math.floor(this.t * 9) % 2 : Math.floor(this.t * this.fps) % 4; u.uFlip.value = this.flip; u.uXf.value.set(this.sx, this.sy, this.shear, 0); u.uRot.value = this.rot; u.uTint.value.set(...this.tint); }
    const s = this.sh; s.m.position.set(this.pos.x, .035, this.pos.z); const k = this.rs * clamp(1 - this.y * .16, .35, 1) * (this.fly ? .8 : 1); s.m.scale.set(k, k, k); s.o.a = this.vis ? 1 - this.dis : 0;
    this.light.p.copy(this.mid); if (!this.big) this.light.p.addScaledVector(BACK, -.4).addScaledVector(RIGHT, this.id === 'brasilla' ? (this.flip ? -.6 : .6) : 0); this.light.i = this.vis ? (this.big ? 1.3 : this.id === 'brasilla' || this.id === 'candilo' ? 1 : .55) * (1 - this.dis) * this.lit * (.92 + .08 * Math.sin(this.t * 11)) : 0;
    if (this.id === 'brasilla' && this.vis && this.dis < .1 && Math.random() < dt * 9) { const p = this.m.position.clone().addScaledVector(RIGHT, (this.flip ? -1 : 1) * .6); this.g.fx.p(p.x, p.y + 1.1 + Math.random() * .5, p.z, { vy: .8, vx: (Math.random() - .5) * .5, l: .7, s: 2, s2: 1, ramp: 'fuego', sw: 3 }); }
  }
  dispose() { if (this.off) return; this.off = true; this.g.actors.delete(this); this.g.gfx.scene.remove(this.m); this.sh.kill = true; const L = this.g.gfx.lights, i = L.indexOf(this.light); if (i >= 0) L.splice(i, 1); this.m.geometry.dispose(); this.m.material.dispose(); }
}

// Entrenadores rivales: hoja de reposo y hoja de acción (0 y 1 mandan a la criatura, 2 y 3 derrota)
export const loadTrainer = id => cola['t_' + id] ||= (async () => { for (const [k, f] of [['t_' + id, id], ['t_' + id + '_a', id + '_accion']]) hoja(k, await imagen(k, `entrenadores/sprites/${f}.png`), (r, g, b) => r > 240 && g > 190 && b < 130 ? .5 : 0); })();
export class Trainer extends Actor {
  constructor(game, id) { super(game, 't_' + id, {}); this.trainer = true; this.alt = sprite(sheets['t_' + id + '_a'], nid = nid >= 250 ? 201 : nid + 1); this.alt.visible = false; game.gfx.scene.add(this.alt); }
  pose(n) { this.ps = n; this.pt = 0; this.squash(n === 'manda' ? .9 : 1.15, n === 'manda' ? 1.12 : .85); }
  update(dt) { super.update(dt); this.pt = (this.pt || 0) + dt; if (this.ps === 'manda' && this.pt > .9) this.ps = null; const on = !!this.ps; this.alt.visible = on && this.m.visible; if (!on) return; const v = this.alt.material.uniforms; this.alt.position.copy(this.m.position); for (const k of ['uFlip', 'uFlash', 'uRot']) v[k].value = this.u[k].value; v.uXf.value.copy(this.u.uXf.value); v.uFrame.value = (this.ps === 'manda' ? 0 : 2) + (Math.floor(this.pt * 4) % 2); this.m.visible = false; }
  dispose() { if (this.off) return; super.dispose(); this.g.gfx.scene.remove(this.alt); this.alt.geometry.dispose(); this.alt.material.dispose(); }
}
