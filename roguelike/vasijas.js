// Vasijas, cajas y barriles: dónde se ponen y qué sueltan al romperlos. Los números, en "vasijas" de partida.json (piso).
// sitios y premioVasija son reglas sin gráficos ni DOM; Vasijas son métodos de Game (se añaden a su prototipo en game.js).
import * as THREE from '../vendor/three.module.min.js';
import { ROMPIBLES, frasco, ponRompible, vistelo } from '../escenario/rompibles.js';
import { rng, easeOut } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';

// Qué suelta una: 'pocion', 'bola', 'objeto', 'ceniza' o '' si está vacía. premios: cuántos han salido ya en esta sala, sin contar la ceniza
export function premioVasija(K, premios, rnd) {
  let r = rnd(); if (premios < K.maxPorSala) for (const k of ['pocion', 'bola', 'objeto']) if ((r -= K[k]) < 0) return k;
  return rnd() < K.ceniza ? 'ceniza' : '';
}
// Montones nuevos hasta que la sala tenga unas "cuantas". Van pegados al borde, lejos de las puertas y de lo que haya en evita: [{ x, z, r }].
// Sirve para cualquier sala con suelo(x, z), free(x, z, margen), lim, doors y jars. Devuelve [{ x, z, monton }]
export function sitios(room, cuantas, evita, R) {
  const L = [], lim = room.lim, D = room.doors.map(d => ({ x: d.pos.x, z: d.pos.z, r: 2.8 })), hay = () => room.jars.length + L.length, lejos = (x, z, Q, m = 0) => Q.every(q => Math.hypot(q.x - x, q.z - z) > q.r + m);
  for (let i = 0, monton = 0; i < 400 && hay() < cuantas; i++) {
    const x = R.r(lim.x0, lim.x1), z = R.r(lim.z0, lim.z1); if (room.suelo(x, z) < -1.7 || Math.hypot(x, z) < 4.2 || !lejos(x, z, D) || !lejos(x, z, evita, .8) || !lejos(x, z, [...room.jars, ...L].map(j => ({ x: j.x, z: j.z, r: 2.4 })))) continue;
    const n = Math.min(1 + R.i(3), cuantas - hay()), giro = R() * 6.28, S = []; for (let k = 0; k < n; k++) { const a = giro + k * 2.1, d = n > 1 ? .46 : 0, p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, monton }; if (room.free(p.x, p.z, .4)) S.push(p); }
    if (S.length) { L.push(...S); monton++; }
  }
  return L;
}
export const Vasijas = {
  // Al pisar una sala por primera vez. Una sala que no las quiera (un puzle, por ejemplo) pone room.sinVasijas = true
  llenaVasijas(s, r) {
    if (r.sinVasijas || r.llena || !r.env || !r.lim) return; r.llena = true;
    const K = this.D.piso.vasijas, R = rng(s.semilla + 41), T = Object.keys(ROMPIBLES), h = this.hero.position, evita = [{ x: h.x, z: h.z, r: 1.6 }, ...(this.puntos || []).map(q => ({ x: q.p.x, z: q.p.z, r: 2 })), ...(this.mata ? [{ x: this.mata.p.x, z: this.mata.p.z, r: 2.2 }] : []), ...(this.foes || []).map(f => ({ x: f.pos.x, z: f.pos.z, r: 2 }))];
    for (const j of r.jars) vistelo(j, R.pick(T));
    const de = {}; for (const q of sitios(r, K.porSala[0] + R.i(K.porSala[1] - K.porSala[0] + 1), evita, R)) ponRompible(r, de[q.monton] ??= R.pick(T), q.x, q.z, R);
    if (r.jars.length && s.tipo !== 'inicio' && !this.ui._tip) this.ensenaAviso('vasijas', 'Rompe a golpes las vasijas, las cajas y los barriles: algunos guardan pociones o bolas.');
  },
  // Romper una
  smash(j) {
    const t = ROMPIBLES[j.tipo] || ROMPIBLES.vasija, p = new THREE.Vector3(j.x, .3, j.z), r = this.room, R = this.run; j.on = false; j.m.visible = false;
    this.fx.burst(p, 26, t.rampa, 3, { l: .8, x: { r0: t.r0, r1: .9, add: 0 } }); this.fx.burst(p, 7, t.rampa, 2.4, { l: 1.1, s: 6, up: 1.6, x: { r0: t.r0, r1: t.r0 + .2, s2: 4, add: 0 } }); this.fx.dust(p, 8); snd('jarra', { rate: t.tono }); this.rompeRareza(p); if (!R) return; this.suceso('vasija');
    if (!r.llave) { r.llave = true; if (Math.random() < this.D.piso.llaves.vasijas) this.daLlaves(1, p); }
    const K = this.D.piso.vasijas, saco = this.has('saco_hondo'), que = premioVasija(K, r.premios || 0, Math.random); let dado = false;
    if (que === 'bola') { const [id] = Object.keys(this.daBolas(1, p) || {}); if (id) { dado = true; this.salta(this.bolaMesh(id), p); } }
    else if (que === 'pocion' || que === 'objeto') { const id = this.menu.sortear('vasijas', Math.random, o => !!(o.vida || o.vidaPct) === (que === 'pocion')); if (id && this.menu.dar(id)) { dado = true; this.ui.float(p.clone().setY(1.6), `+1 ${this.menu.def(id).nombre}`, '#c9ec74'); this.salta(frasco(this.hero.material, que === 'pocion'), p); } }
    if (dado) { r.premios = (r.premios || 0) + 1; snd('recoger'); this.fx.star(p.clone().setY(.8), 1.1, 'luz'); }
    // Lo que no cabe en la mochila se cambia por ceniza. Con el saco, todas la sueltan
    if (saco || que && !dado) { this.gana((saco ? 2 : 1) + this.favor('vasijas'), p); const h = this.hero.position; for (let i = 0; i < 6; i++) this.fx.p(p.x, p.y, p.z, { to: h.clone().setY(1), vy: 1 + Math.random(), l: .35 + Math.random() * .2, s: 3, s2: 2, ramp: 'luz' }); snd('recoger', { gain: .6 }); }
  },
  // El premio salta de entre los trozos, se ve un momento en el aire y vuela hasta ti. Ya está en la mochila: esto es solo el dibujo
  async salta(m, p) {
    const g = this.gfx.scene, h = this.hero.position; g.add(m); m.scale.setScalar(.9);
    m.traverse(o => { const c = o.geometry?.attributes.acol; if (c) for (let i = 0; i < c.count; i++) c.setW(i, c.getW(i) * .12); }); // con menos brillo propio, para que se le vean los colores al lado del farol
    await this.tween(.5, t => { m.position.set(p.x, .3 + easeOut(t) * 1.25, p.z); m.rotation.y = t * 7; }); const y = m.position.y;
    await this.tween(.26, t => { const k = t * t; m.position.set(p.x + (h.x - p.x) * k, y + (1 - y) * k, p.z + (h.z - p.z) * k); m.scale.setScalar(.9 - k * .55); });
    g.remove(m); m.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }
};
