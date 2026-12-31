// Actores: sprites de las criaturas con vida propia, y el jefe esculpido con la misma interfaz
import * as THREE from '../vendor/three.module.min.js';
import { U, sheet, sprite, RIGHT, UP, BACK } from '../render/gfx.js';
import { clamp, damp, lerp, hex } from '../nucleo/util.js';
import { TC } from '../interfaz/icons.js';
import { leerGif, mideGif, tira } from './gif.js';
import { crearRecursos } from '../motor/recursos.js';
import { SHINY, MARCA, conShiny } from './trajes.js';
// Colores de las chispas que sueltan las shiny (RAMP, en render/fx.js)
const BRILLOS = ['luz', 'luz', 'hada', 'vinculo', 'electrico'];
// Lo que brilla solo en un dibujo: lista "glow" de su recurso. Vale la primera regla que cumple el píxel (r, g, b, x, y)
const deReglas = L => (r, g, b, x, y) => { const p = { r, g, b, x, y }; for (const q of L) if (Object.entries(q.above || {}).every(([k, v]) => p[k] > v) && Object.entries(q.below || {}).every(([k, v]) => p[k] < v)) return q.v; return 0; }, GLOW = {};
const BASE = { fija: 1, celda: 64, pies: 61, alto: 55, ancho: 52, cara: [32, 30] };   // para lo que no es un bicho (entrenadores)
// Los dibujos salen de assets.json (motor/recursos.js decide cuál toca). Medidas, luz y brillo van en "meta" y son opcionales: si faltan, salen del propio dibujo
export const AURA = {}, SPR = {}, medidas = id => SPR[id]?.celda ? SPR[id] : { ...SPR[id], ...BASE };
let R = null, base = ''; const rutaDe = a => /^(data|blob):/.test(a.path) ? a.path : a.path.startsWith('/') ? a.path.slice(1) : base + a.path;
export const rutaSprite = id => { const s = SPR[id]; return s.tira ? fullPortrait(id) : s.foto ? rutaDe(s.foto) : PUNTO; };
const PUNTO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
// variantes: { especie: variante } que se quiere ver; sin ella, el dibujo normal
export function registra(D, recursos, carpeta, variantes = {}) {
  R = crearRecursos(recursos); base = carpeta;
  // Las que traen dibujo shiny se apuntan dos veces: "id" y "id*"
  const T = new Set(recursos.filter(a => a.variant === SHINY && a.creature_id && !a.form_id).map(a => a.creature_id).filter(id => D.criaturas[id])); conShiny(T);
  for (const clave of [...Object.keys(D.criaturas), ...D.formas, ...[...T].map(id => id + MARCA)]) {
    const shiny = clave.endsWith(MARCA), id = shiny ? clave.slice(0, -1) : clave, { num, tipos, formaDe } = D.criaturas[id], op = { especie: formaDe, variante: shiny ? SHINY : variantes?.[formaDe ?? id] }, L = R.candidatos(id, 'idle', op), s = { aura: TC[tipos[0]] || '#ffffff', ...L[0]?.meta };
    SPR[clave] = { ...s, num, op, L, id, shiny, foto: L[0] ?? R.silueta, falta: !L.length };
    if (s.glow) GLOW[clave] = deReglas(s.glow); if (s.luz) { AURA[clave] = s.luz; continue; } const c = hex(parseInt(s.aura.slice(1), 16)), m = Math.max(...c); AURA[clave] = c.map(v => v / m * 1.15); GLOW[clave] ||= brillo(c);
  }
}
// Lo que brilla solo en las criaturas nuevas: lo muy vivo que se parece al color de su aura
const brillo = c => { const l = Math.hypot(...c); return (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b); if (M < 225 || M - m < 95) return 0; const k = (r * c[0] + g * c[1] + b * c[2]) / (Math.hypot(r, g, b) * l); return k > .965 ? .7 : k > .93 ? .4 : 0; }; };
const sheets = {}, imgs = {}, cola = {};
// GIF animado, o una imagen quieta o en tira: meta.columns dice cuántos fotogramas trae y meta.ms cuánto dura cada uno
const pide = async a => {
  const src = rutaDe(a), r = await fetch(src); if (!r.ok) throw new Error('No se encuentra ' + src); const b = await r.arrayBuffer(); if (String.fromCharCode(...new Uint8Array(b, 0, 3)) === 'GIF') return leerGif(b);
  const i = await createImageBitmap(new Blob([b])), n = a.meta?.columns || 1, w = Math.floor(i.width / n), h = i.height, c = document.createElement('canvas'); c.width = i.width; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), ms = a.meta?.ms || 200; x.drawImage(i, 0, 0);
  return { w, h, cuadros: Array.from({ length: n }, (_, k) => x.getImageData(k * w, 0, w, h).data), orden: Array.from({ length: n }, (_, k) => [k, ms]), total: n * ms, tira: true };
};
// El primer candidato que se pueda leer. Un dibujo que falta o está roto se anota en la consola y se pasa al siguiente
const primero = async L => { for (const a of L) try { return [a, await pide(a)]; } catch (e) { console.warn(e.message); } return []; };
// Sin dibujo ni silueta en el paquete sale este bulto oscuro: un bicho nunca puede quedar invisible
const vacio = () => { const q = new Uint8ClampedArray(64 * 64 * 4); for (let y = 22; y < 62; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot((x - 31.5) / 17, (y - 44) / (y < 44 ? 22 : 18)); if (d < 1) q.set(d > .88 ? [132, 104, 176, 255] : [52, 38, 78, 255], (y * 64 + x) * 4); } return { w: 64, h: 64, cuadros: [q], orden: [[0, 1000]], total: 1000 }; };
const imagen = async (k, src) => { if (imgs[k]) return imgs[k]; const i = new Image(); i.src = src; await i.decode(); return imgs[k] = i; };
const hoja = (k, img, glow, pies, g, liso) => { const s = sheets[k] = sheet(img, g ? g.cuadros.length : 4, glow, liso); if (pies) s.foot = img.height - pies; if (g) { s.orden = g.orden; s.total = g.total; } };
// Fotograma que toca a los t segundos, con la duración que trae cada uno en el GIF
export const cuadro = (s, t) => { let m = t * 1000 % s.total; for (const [n, d] of s.orden) if ((m -= d) < 0) return n; return 0; };
// Carga perezosa: cada criatura se pide una sola vez. Reposo primero y después lo demás: ataque, daño, victoria y espalda, si los tiene
export const loadCreature = id => cola[id] ||= (async () => {
  const s = SPR[id], g = GLOW[id] || (() => 0); let [a, f] = await primero(s.L); if (!f) { [a, f] = await primero(R.silueta ? [R.silueta] : []); s.falta = true; } if (!f) f = vacio(); s.foto = a ?? null; s.tira = !!f.tira && f.cuadros.length > 1 || !a;
  // El cuerpo se mide siempre en el propio dibujo: así pisa el suelo y se ve entero tenga el tamaño que tenga, que es como llegan los de los mods. De la ficha solo se aprovecha dónde está la cara, y si habla de este dibujo
  const m = mideGif(f); if (!s.cara || Math.abs((s.pies ?? m.pies) - m.pies) > 2 || s.cara[0] > f.w || s.cara[1] > f.h) s.cara = m.cara; Object.assign(s, { celdaX: m.celdaX, celda: m.celda, pies: m.pies, alto: m.alto, ancho: m.ancho, quieto: m.quieto }); imgs[id] = tira(f); hoja(id, imgs[id], g, s.pies, f); if (s.falta) return;
  const hechas = new Map(), H = s.hojas = {};
  for (const p of ['attack', 'hurt', 'victory', 'back']) { const [q, d] = await primero(R.candidatos(s.id, p, s.op).filter(q => !s.shiny || q.variant === SHINY)); if (!d) continue; /* una shiny sin dibujo de ataque se queda en reposo: con el normal cambiaría de color al atacar */ const k = `${id}|${rutaDe(q)}`; if (!hechas.has(k)) { await new Promise(r => setTimeout(r, 0)); hoja(k, tira(d), g, d.h === f.h ? s.pies : mideGif(d).pies, d); hechas.set(k, 1); } H[p] = { s: sheets[k], f: q.frames?.map(i => d.orden[Math.min(i, d.orden.length - 1)][0]) }; }
})();
export const necesita = ids => Promise.all([...new Set(ids.filter(Boolean))].map(loadCreature));
export const cargada = id => !!imgs[id];
// Hoja de reposo ya cargada de una criatura con dibujo propio, o null: para verla de lejos sin ponerla en juego
export const hojaSuelta = id => !SPR[id]?.falta && sheets[id]?.orden ? sheets[id] : null;
const recorte = (id, x, y, n) => { const c = document.createElement('canvas'); c.width = c.height = n; if (imgs[id]) { const W = SPR[id]?.celdaX || imgs[id].height, a = Math.max(0, x), b = Math.min(W, x + n); c.getContext('2d').drawImage(imgs[id], a, 0, b - a, imgs[id].height, a - x, -y, b - a, imgs[id].height); } return c.toDataURL(); };
// Retrato de la cabeza, siempre a escala 1 en su lienzo
export function portrait(id, w) { const s = medidas(id), W = s.celdaX || s.celda, H = s.celda, L = Math.max(W, H), n = w || (L < 48 ? L : L < 96 ? 40 : L < 128 ? 48 : 72), k = (v, m) => m <= n ? Math.round((m - n) / 2) : Math.round(Math.max(0, Math.min(m - n, v - n / 2))); return recorte(id, k(s.cara[0], W), k(s.cara[1], H), n); }
export const fullPortrait = id => { const s = medidas(id), W = s.celdaX || s.celda, n = Math.max(W, s.celda); return recorte(id, (W - n) >> 1, (s.celda - n) >> 1, n); };
let vacia; const blanco = () => vacia ||= (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 2; return sheet(c, 4, () => 0); })();
let nid = 200, pid = 250; // identificador de cada dibujo para la luz: 201 a 250, bichos; 251 a 254, personas
export class Actor {
  constructor(game, id, def) {
    this.g = game; this.id = id; this.def = def; this.big = def.rareza === 'jefe'; this.medir(); this.hurt = 0; this.pos = new THREE.Vector3(); this.y = 0; this.alza = 0; this.flip = 0; this.t = Math.random() * 4; this.sx = 1; this.sy = 1; this.tx = 1; this.ty = 1; this.shear = 0; this.rot = 0; this.flash = 0; this.dis = 0; this.fps = 5; this.wind = 0; this.hitp = 0; this.cast = 0; this.vis = true; this.lit = 1; this.tint = [1, 1, 1]; this.hopT = 9; this.celebra = 0; this.wob = 0; this.brillo = .15;
    this.m = sprite(sheets[id] || blanco(), nid = nid >= 250 ? 201 : nid + 1); if (!sheets[id]) loadCreature(id).then(() => this.viste()); // si aún no ha llegado su hoja, aparece en cuanto llegue
    this.u = this.m.material.uniforms; game.gfx.scene.add(this.m); this.sh = game.fx.quad(7, { p: this.pos, s: this.rs, flat: 1, d: 1e9, ramp: 'polvo', order: -1 });
    this.light = { p: new THREE.Vector3(), c: AURA[id] || [1, .8, .5], r: this.big ? 7 : 3.8, i: 0, pri: 2 }; game.gfx.lights.push(this.light);
  }
  medir() { const M = this.md = medidas(this.id), e = this.esc = (M.escala || 1) * (this.crece || 1); this.w = M.ancho * U * e; this.rs = this.big ? 1.75 : Math.max(.5, this.w * .36); this.h = (M.fija ? 1.95 : M.alto * U * 1.155) * e; this.fly = this.def.vuela ? M.quieto === false ? .06 : .16 : 0; }
  get mid() { return this.pos.clone().setY(this.alza + this.y + this.fly + this.h * (this.big ? .44 : .487)); }
  get top() { return this.pos.clone().setY(this.alza + this.y + this.fly + this.h); }
  viste() { if (this.off) return; this.medir(); const s = sheets[this.id], n = sprite(s, 0); this.m.geometry.dispose(); this.m.geometry = n.geometry; n.material.dispose(); this.hojaDe(s); }
  hojaDe(s) { if (this.hj === s) return; if (this.hj && (this.hj.fw !== s.fw || this.hj.h !== s.h || this.hj.foot !== s.foot)) { this.m.geometry.dispose(); this.m.geometry = sprite(s, 0).geometry; } this.u.tC.value = s.tC; this.u.tN.value = s.tN; this.u.uFrames.value = s.frames; this.hj = s; }
  // Más grande o más pequeña de lo suyo, para los cambios que solo duran un combate
  agranda(k) { this.crece = k; this.medir(); }
  face(d) { this.flip = d > 0 ? 1 : 0; }              // +1 mira a la derecha de la pantalla
  squash(x, y) { this.sx = x; this.sy = y; }
  hit(power = 1) { this.flash = this.big ? .45 : this.md.celda > 64 ? .8 : 1; this.wob = .28 * power; this.squash(1.25, .75); this.hitp = 1; this.hurt = .42; }
  ghost(ramp, a = .7) { if (this.big || !sheets[this.id]) return; const gs = this.g.ghosts, q = gs.find(q => !q.on && q.id === this.id) || (() => { const s = sprite(sheets[this.id], 0); s.material.uniforms.uId.value = 1; this.g.gfx.scene.add(s); const o = { s, id: this.id }; gs.push(o); return o; })(); q.on = true; q.t = 0; const u = q.s.material.uniforms, v = this.u; q.s.visible = true; q.s.position.copy(this.m.position).addScaledVector(BACK, .06); u.uFrame.value = v.uFrame.value; u.uFlip.value = v.uFlip.value; u.uXf.value.copy(v.uXf.value); u.uRot.value = v.uRot.value; u.uFlash.value = .82; u.uFlashC.value.set(...hex(ramp).map(v => v * .62)); }
  update(dt) {
    this.t += dt; const u = this.u; this.flash = Math.max(0, this.flash - dt * 7); this.hitp = Math.max(0, this.hitp - dt * 4); this.wob *= Math.exp(-dt * 9);
    this.sx = damp(this.sx, this.tx, 16, dt); this.sy = damp(this.sy, this.ty, 16, dt); u.uFlash.value = this.flash; u.uDis.value = this.dis; this.m.visible = this.vis && this.dis < 1;
    const bob = this.fly > .1 ? Math.round(Math.sin(this.t * 2.2) * 1.6) * U : 0, w = Math.sin(this.t * 60) * this.wob;
    this.m.position.copy(this.pos); this.m.position.y = this.alza + this.y + this.fly + bob; this.m.position.addScaledVector(RIGHT, w); // alza: la altura del suelo que pisa
    // Animación que toca: daño, ataque, victoria o reposo. Las que la criatura no tiene se ven como el reposo
    this.hurt = Math.max(0, this.hurt - dt); this.celebra = Math.max(0, this.celebra - dt); const H = !this.trainer && SPR[this.id]?.hojas, S = sheets[this.id], al = S && H ? this.hurt > 0 && H.hurt || (this.wind > 0 || this.cast > 0) && H.attack || this.celebra > 0 && H.victory || this.flip && H.back : null, dorso = !!al && al === H.back; if (S && !this.trainer) this.hojaDe(al ? al.s : S);
    { u.uFrame.value = al ? al.f ? al.f[Math.floor(this.t * 9) % al.f.length] : cuadro(al.s, this.t) : S?.orden ? cuadro(S, this.t) : Math.floor(this.t * this.fps) % 4; u.uFlip.value = dorso ? 0 : this.flip; u.uXf.value.set(this.sx * this.esc, this.sy * this.esc, this.shear, 0); u.uRot.value = this.rot; u.uTint.value.set(...this.tint); }
    const s = this.sh; s.m.position.set(this.pos.x, this.alza + .035, this.pos.z); const k = this.rs * clamp(1 - this.y * .16, .35, 1) * (this.fly ? .8 : 1); s.m.scale.set(k, k, k); s.o.a = this.vis ? 1 - this.dis : 0;
    this.light.p.copy(this.mid); if (!this.big) this.light.p.addScaledVector(BACK, -.4).addScaledVector(RIGHT, (this.flip ? -1 : 1) * (this.md.light_side || 0)); this.light.i = this.vis ? (this.big ? 1.3 : this.md.light_power ?? .55) * (1 - this.dis) * this.lit * (.92 + .08 * Math.sin(this.t * 11)) : 0;
    if (this.md.shiny && this.vis && this.dis < .1 && Math.random() < dt * 4) { const a = Math.random() * 6.28, p = this.mid; this.g.fx.p(p.x + Math.cos(a) * this.w * .5, p.y + (Math.random() - .4) * this.h * .8, p.z + Math.sin(a) * this.w * .5, { vy: .35, l: .8, s: 3, s2: 1, ramp: BRILLOS[Math.random() * BRILLOS.length | 0] }); }
    // Al salir da un destello, y luego otro cada par de segundos en un punto de su cuerpo
    if (this.md.shiny && this.vis && this.dis < .1 && this.tint[0] > .5 && (this.brillo -= dt) < 0) { const p = this.mid.addScaledVector(UP, (Math.random() - .5) * this.h * .7).addScaledVector(RIGHT, (Math.random() - .5) * this.w * .7); this.g.fx.star(p, this.brilla ? .6 : 1.5, 'luz', .4); if (!this.brilla) this.g.fx.burst(this.mid, 22, 'luz', 2.6, { up: 1.4, l: .8 }); this.brilla = true; this.brillo = 1.6 + Math.random() * 1.6; }
    if (this.md.embers && this.vis && this.dis < .1 && Math.random() < dt * 9) { const p = this.m.position.clone().addScaledVector(RIGHT, (this.flip ? -1 : 1) * .6); this.g.fx.p(p.x, p.y + 1.1 + Math.random() * .5, p.z, { vy: .8, vx: (Math.random() - .5) * .5, l: .7, s: 2, s2: 1, ramp: this.md.embers, sw: 3 }); }
  }
  dispose() { if (this.off) return; this.off = true; this.g.actors.delete(this); this.g.gfx.scene.remove(this.m); this.sh.kill = true; const L = this.g.gfx.lights, i = L.indexOf(this.light); if (i >= 0) L.splice(i, 1); this.m.geometry.dispose(); this.m.material.dispose(); }
}

// Entrenadores rivales: hoja de reposo y hoja de acción (0 y 1 mandan a la criatura, 2 y 3 derrota)
const brilloDe = (r, g, b) => r > 240 && g > 190 && b < 130 ? .5 : 0;
export const loadTrainer = (id, dibujo) => cola['t_' + id] ||= (async () => {
  if (dibujo) try { return await deMod(id, dibujo); } catch (e) { console.warn(e.message); } // el dibujo de un mod que no se puede leer deja paso al del juego
  for (const [k, f] of [['t_' + id, id], ['t_' + id + '_a', id + '_accion']]) hoja(k, await imagen(k, `entrenadores/sprites/${f}.png`), brilloDe, 0, null, true);
})();
// Un entrenador dibujado por un mod: un GIF, una imagen quieta o una tira de cuatro fotogramas, de cualquier tamaño. Sin imagen de acción se queda como en reposo
const cuatro = async src => { let f = await pide({ path: src }); if (f.tira && f.w >= f.h * 2.5) f = await pide({ path: src, meta: { columns: 4 } }); const n = f.cuadros.length; return { w: f.w, h: f.h, cuadros: [0, 1, 2, 3].map(i => f.cuadros[n > 4 ? Math.floor(i * n / 4) : i % n]) }; };
async function deMod(id, { base, accion }) {
  const f = await cuatro(base), a = accion ? await cuatro(accion).catch(() => f) : f, m = mideGif(f); SPR['t_' + id] = { ...m, escala: m.alto > 80 ? 64 / m.alto : 1 };
  imgs['t_' + id] = tira(f); hoja('t_' + id, imgs['t_' + id], brilloDe, m.pies); hoja('t_' + id + '_a', tira(a), brilloDe, a === f ? m.pies : mideGif(a).pies);
}
export class Trainer extends Actor {
  constructor(game, id) { super(game, 't_' + id, {}); this.trainer = true; this.fps = 3.5; this.u.uId.value = pid = pid >= 254 ? 251 : pid + 1; this.alt = sprite(sheets['t_' + id + '_a'], pid); this.alt.visible = false; game.gfx.scene.add(this.alt); }
  pose(n) { this.ps = n; this.pt = 0; this.squash(1, 1); }
  update(dt) { super.update(dt); this.pt = (this.pt || 0) + dt; if (this.ps === 'manda' && this.pt > .9) this.ps = null; const on = !!this.ps; this.alt.visible = on && this.m.visible; if (!on) return;
    const v = this.alt.material.uniforms;
    v.uDis.value = this.dis;
    v.uFlashC.value.copy(this.u.uFlashC.value);
    v.uTint.value.copy(this.u.uTint.value); this.alt.position.copy(this.m.position); for (const k of ['uFlip', 'uFlash', 'uRot']) v[k].value = this.u[k].value; v.uXf.value.copy(this.u.uXf.value); v.uFrame.value = (this.ps === 'manda' ? 0 : 2) + (Math.floor(this.pt * 4) % 2); this.m.visible = false; }
  dispose() { if (this.off) return; super.dispose(); this.g.gfx.scene.remove(this.alt); this.alt.geometry.dispose(); this.alt.material.dispose(); }
}
