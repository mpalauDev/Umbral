// Vida fuera del mapa: criaturas que cruzan volando el abismo e islotes a lo lejos con las suyas encima.
// Es solo fondo: va siempre por debajo del suelo de las salas, así que nunca tapa el juego, no choca y no da luz. La bruma del abismo lo aleja más cuanto más abajo está.
import * as THREE from '../vendor/three.module.min.js';
import { U, RIGHT, UP, VIEW, BACK, sheet, sprite } from '../render/gfx.js';
import { cuadro, hojaSuelta, loadCreature, medidas } from '../criaturas/actor.js';
import { rng, noise, clamp, TAU } from '../nucleo/util.js';
import { THEMES, merge } from './world.js';
import { entorno, roca } from './salas.js';
import { SUELO, PARED, caja, tubo, cono, bola } from './muebles.js';

// Ajustes: cada cuántos segundos pasa alguien, cuántos a la vez, qué parte van en bandada, lo más que puede medir quien vuela (alto y ancho del dibujo, en píxeles: los más grandes taparían el mapa y no salen), y los islotes (rejilla, cuántos huecos se llenan y con cuánta gente)
const CADA = [2.5, 6.5], A_LA_VEZ = 3, BANDADA = .35, TALLA = [64, 72], REJILLA = 4.4, ISLOTES = .8, HABITADO = .7, VARIANTES = 4, ID = 252;
const radio = v => 1.4 + v * .32, entre = (a, b) => a + Math.random() * (b - a), toma = L => L[Math.floor(Math.random() * L.length)];

// Aves de respaldo, dibujadas aquí, para cuando las criaturas no traen dibujo. Miran a la izquierda, como todas. Cada color: ala de atrás y sombra, cuerpo, luz
let aves; const hojasAve = () => aves ||= [[0x4a4270, 0x7a70b4, 0xb4ace4, 1], [0x2e5a6c, 0x58a0ac, 0xa8dcd8, 1], [0x6a3a58, 0xb86a90, 0xf0b0c8, 1.6]].map(([c, d, e, k]) => {
  const w = Math.round(36 * k), h = Math.round(34 * k), q = document.createElement('canvas'), x = q.getContext('2d'); q.width = w * 4; q.height = h;
  const forma = (color, P) => { x.fillStyle = '#' + color.toString(16).padStart(6, '0'); x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * k, b * k)); x.closePath(); x.fill(); };
  [-13, -5, 9, -3].forEach((a, f) => { // a: hasta dónde llega la punta del ala
    x.setTransform(1, 0, 0, 1, f * w, 0); const m = 17;
    forma(c, [[14, m - 1], [18, m + a * .85], [23, m + a * .7], [21, m]]); forma(d, [[27, m - 1], [35, m - 4], [33, m], [35, m + 4], [27, m + 2]]);
    forma(d, [[4, m - 1], [7, m - 4], [12, m - 4], [22, m - 3], [29, m], [22, m + 4], [13, m + 4], [7, m + 2]]); forma(e, [[8, m + 1], [13, m + 1], [22, m + 1], [17, m + 4], [12, m + 4]]); forma(0xf0b050, [[1, m], [5, m - 2], [5, m + 1]]);
    forma(d, [[12, m - 1], [18, m + a], [22, m + a * 1.1], [28, m + a * .8], [24, m]]); forma(e, [[14, m - 1], [18, m + a * .8], [20, m + a * .8], [20, m]]); forma(0x1a1428, [[7, m - 3], [9, m - 3], [9, m - 1], [7, m - 1]]);
  }); x.setTransform(1, 0, 0, 1, 0, 0);
  const s = sheet(q, 4, () => 0); s.orden = [[0, 130], [1, 90], [2, 150], [3, 90]]; s.total = 460; s.foot = 0; return s;
});

// ---------- islotes
function islote(tema, v) {
  const th = THEMES[tema], R = rng(v * 131 + tema.length * 17 + 7), e = entorno(th), g = new THREE.Group(), r = radio(v), wood = [], glow = [], pon = a => { wood.push(...a.M); glow.push(...a.G); };
  const edge = (x, z) => Math.hypot(x, z) - r + (noise(x * .9 + v * 7, z * .9) - .5) * 1.1; g.add(roca(edge, [-r - 1.2, -r - 1.2], [r + 1.2, r + 1.2], v * 9, v * 5, () => clamp(th.over + .15), e, 4.6));
  // al fondo, algo alto; delante queda sitio para quien viva aquí
  const alto = v, bx = -r * .42, bz = -r * .42;
  if (alto === 3 && th.adornos.some(a => ['casas', 'cobijo', 'horno', 'nidal'].includes(a))) { const id = ['casas', 'nidal', 'cobijo', 'horno'].find(a => th.adornos.includes(a)), a = PARED[id](R, th), m = new THREE.Matrix4().makeRotationY(Math.PI / 4 * (R() < .5 ? 0 : 2)).setPosition(bx - .4, 0, bz - .4); for (const q of [...a.M, ...a.G]) q.applyMatrix4(m); pon(a); }
  else if (th.over > .3) for (let i = 0; i < 1 + alto % 3; i++) { const x = bx + (i ? R.r(-.8, .9) : 0), z = bz + (i ? R.r(-.8, .9) : 0), h = R.r(.8, 1.3); wood.push(tubo(.09, .15, h, x, h / 2, z, th.tronco, 0, 7)); if (R() < .5) for (let k = 0; k < 3; k++) wood.push(cono(.62 - k * .15, .75, x, h + .1 + k * .42, z, th.leaf[(k + 1) % 3], 0, 8)); else for (let k = 0; k < 5; k++) wood.push(bola(R.r(.34, .5), x + R.r(-.35, .35), h + R.r(.1, .7), z + R.r(-.35, .35), th.leaf[k % 3])); }
  else { for (const q of [-1, 1]) wood.push(tubo(.17, .2, 1.5 + q * .35, bx + q * .5, .75 + q * .17, bz - q * .5, th.wall[1], 0, 8)); wood.push(caja(1.9, .2, .5, bx, 1.2, bz, th.wall[0], 0, Math.PI / 4, 0, .3)); }
  const chicos = th.adornos.filter(a => Object.hasOwn(SUELO, a)); for (let i = 0; i < 2 && chicos.length; i++) { const a = i * 2.4 + v; pon(SUELO[R.pick(chicos)].pon(R, th, Math.cos(a) * r * .55, -Math.sin(a) * r * .55)); }
  if (wood.length) g.add(new THREE.Mesh(merge(wood), e.mat({}, 0))); if (glow.length) g.add(new THREE.Mesh(merge(glow), e.mat({}, 1))); return g;
}

export class Fauna {
  // criaturas: el catálogo. salvajes: las que viven en esta planta, que son las que se dejan ver
  constructor(gfx, piso, criaturas, salvajes) {
    const vale = i => criaturas[i] && criaturas[i].rareza !== 'jefe'; Object.assign(this, { gfx, vuelos: [], espera: 1.2, t: 0, molde: new Map(), pausa: 0, turno: 0 }); this.g = new THREE.Group(); gfx.scene.add(this.g);
    this.viven = salvajes.filter(vale); const vuelan = L => L.filter(i => vale(i) && criaturas[i].vuela && criaturas[i].tipos?.includes('volador')); this.voladoras = vuelan(this.viven); if (this.voladoras.length < 4) this.voladoras = [...new Set([...this.voladoras, ...vuelan(Object.keys(criaturas).slice(0, 151))])];
    this.islotes = this.reparte(piso); for (let i = 0; i < 5 && this.voladoras.length; i++) loadCreature(toma(this.voladoras)).catch(() => {});
  }
  // En los huecos que dejan salas y pasillos, sin tocarlos
  reparte(piso) {
    const R = rng(piso.salas[0].semilla + 91), cajas = piso.salas.map(s => ({ x0: s.x - s.ci * 2 - 1, z0: s.z - s.cj * 2 - 1, x1: s.x - s.ci * 2 - 1 + s.w * 2, z1: s.z - s.cj * 2 - 1 + s.h * 2, s }));
    const tramos = piso.enlaces.flatMap(e => e.camino.slice(1).map((b, i) => { const a = e.camino[i]; return { x0: Math.min(a[0], b[0]) - 1.4, z0: Math.min(a[1], b[1]) - 1.4, x1: Math.max(a[0], b[0]) + 1.4, z1: Math.max(a[1], b[1]) + 1.4 }; }));
    const lejos = (c, x, z) => Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)), L = [], m = f => (k, g) => f(...cajas.map(c => c[k])) + g, min = m(Math.min), max = m(Math.max);
    for (let x = min('x0', -14); x < max('x1', 14); x += REJILLA) for (let z = min('z0', -14); z < max('z1', 14); z += REJILLA) {
      const px = x + R.r(-1.6, 1.6), pz = z + R.r(-1.6, 1.6), v = R.i(VARIANTES), y = -R.r(1.7, 3.4), r = radio(v) + .8; if (R() > ISLOTES || [...cajas, ...tramos].some(c => lejos(c, px, pz) < r) || L.some(q => Math.hypot(q.x - px, q.z - pz) < r + radio(q.v))) continue;
      L.push({ x: px, z: pz, y, v, tema: cajas.reduce((a, b) => lejos(b, px, pz) < lejos(a, px, pz) ? b : a).s.tema, gente: R() < HABITADO, sorteo: R() });
    } return L;
  }
  sprite(h) { const m = sprite(h, ID); m.material.uniforms.uTint.value.setScalar(1); m.renderOrder = 0; return m; }
  suelta(m) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); }
  // El dibujo de una que vuele y no sea muy grande. Hasta que no se carga no se sabe cuánto mide: la que se pasa, fuera de la lista
  hoja() { for (let i = 0; i < 6 && this.voladoras.length; i++) { const id = toma(this.voladoras), h = hojaSuelta(id); if (!h) { loadCreature(id).catch(() => {}); continue; } const { alto, ancho } = medidas(id); if (alto <= TALLA[0] && ancho <= TALLA[1]) return h; this.voladoras = this.voladoras.filter(q => q !== id); } return null; }

  // Alguien cruza la pantalla de lado a lado
  echaAVolar(sala) {
    const g = this.gfx, W = g.w * U / 2, H = g.h * U / 2, dir = Math.random() < .5 ? -1 : 1, h = this.hoja() || toma(hojasAve()), chica = h.h < 50, n = chica && Math.random() < BANDADA ? 3 + Math.floor(Math.random() * 3) : 1;
    // de varias alturas, la que menos pasa por detrás de la sala
    const tapa = s => { let n = 0; for (let k = -4; k <= 4; k++) { const p = g.target.clone().addScaledVector(RIGHT, k / 4 * W).addScaledVector(UP, s); p.addScaledVector(VIEW, -p.y / VIEW.y); if (sala.edge(p.x, p.z) < .4) n++; } return n; }, s = Array.from({ length: 4 }, () => entre(-.9, .9) * H).map(s => [tapa(s), s]).sort((a, b) => a[0] - b[0])[0][1], y = -h.h * U * 1.16 - entre(.2, 1), v = entre(1.3, 2.6), sube = entre(-.12, .16);
    for (let i = 0; i < n; i++) {
      // por debajo del suelo de cuerpo entero, para no asomar por encima de un puente
      const p = g.target.clone().addScaledVector(RIGHT, -dir * (W + 1.5 + (i ? Math.ceil(i / 2) * 1.15 : 0))).addScaledVector(UP, s + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .62 : 0)); p.addScaledVector(VIEW, (y - p.y) / VIEW.y);
      const m = this.sprite(h), u = m.material.uniforms; u.uFlip.value = dir > 0 ? 1 : 0; this.g.add(m); this.vuelos.push({ m, h, p, dir, v, sube, f: Math.random() * 3, on: entre(1.4, 2.2), amp: entre(.12, .3), grupo: i });
    }
  }
  desplaza(dx, dz) { for (const q of this.vuelos) { q.p.x -= dx; q.p.z -= dz; } }

  monta(q) {
    const k = q.tema + q.v; let g = this.molde.get(k); if (!g) this.molde.set(k, g = islote(q.tema, q.v)); q.g = g.clone(); q.g.position.set(q.x, q.y, q.z); this.isl.add(q.g); if (!q.gente || !this.viven.length) return; q.quien = this.viven[Math.floor(q.sorteo * this.viven.length)]; loadCreature(q.quien).catch(() => {}); q.f = q.sorteo * 9; q.salto = 3 + q.sorteo * 5;
  }
  desmonta(q) { this.isl.remove(q.g); q.g = null; if (q.m) this.suelta(q.m); q.m = null; }
  get isl() { return this._isl ||= this.g.add(new THREE.Group()).children.at(-1); }

  update(dt, pv, h) {
    const T = this.gfx.target, o = pv.sala[pv.actual].s, W = this.gfx.w * U / 2, H = this.gfx.h * U / 2; this.t += dt; this.isl.position.set(-o.x, 0, -o.z);
    // islotes: se montan al acercarse, de uno en uno, y se guardan al alejarse
    this.pausa -= dt; for (const q of this.islotes) {
      const x = q.x - o.x - T.x, z = q.z - o.z - T.z, a = Math.abs(x * RIGHT.x + z * RIGHT.z), b = Math.abs(x * UP.x + (q.y - T.y) * UP.y + z * UP.z);
      if (!q.g) { if (this.pausa <= 0 && a < W + 4 && b < H + 5) { this.monta(q); this.pausa = .08; } continue; } if (a > W + 8 || b > H + 9) { this.desmonta(q); continue; }
      if (!q.quien) continue; if (!q.m) { const s = hojaSuelta(q.quien); if (!s) continue; q.m = this.sprite(s); q.h = s; q.m.position.set(q.x + .45, q.y, q.z + .45); this.isl.add(q.m); }
      // respira, mira hacia donde estás y de vez en cuando da un par de botes
      q.f += dt; q.salto -= dt; const u = q.m.material.uniforms, k = q.salto < 0 ? Math.abs(Math.sin(-q.salto * 7)) : 0; if (q.salto < -TAU / 7) q.salto = entre(4, 11); q.m.position.y = q.y + k * .4; u.uFrame.value = cuadro(q.h, q.f); u.uFlip.value = (h.x - q.x + o.x) * RIGHT.x + (h.z - q.z + o.z) * RIGHT.z > 0 ? 1 : 0;
    }
    if ((this.espera -= dt) < 0) { this.espera = entre(...CADA); if (new Set(this.vuelos.map(q => q.h)).size < A_LA_VEZ) this.echaAVolar(pv.room); }
    this.vuelos = this.vuelos.filter(q => {
      q.f += dt; q.p.addScaledVector(RIGHT, q.dir * q.v * dt).addScaledVector(BACK, q.sube * dt); q.m.position.copy(q.p); q.m.position.y += Math.sin(q.f * q.on + q.grupo) * q.amp; q.m.material.uniforms.uFrame.value = cuadro(q.h, q.f);
      const a = q.p.clone().sub(T).dot(RIGHT) * q.dir; if (a < W + 5 && a > -W - 14) return true; this.suelta(q.m); return false;
    });
  }
  destruir() { for (const q of this.vuelos) this.suelta(q.m); for (const q of this.islotes) if (q.g) this.desmonta(q); for (const g of this.molde.values()) g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.gfx.scene.remove(this.g); this.vuelos = []; this.islotes = []; }
}
