// Lo que te hace cada isla por ser como es: la mina a oscuras y sus lámparas, la corriente de la ciudad, las piedras y el suelo caliente del volcán, el viento de los árboles, el aire bajo el mar, los espejos que dicen la verdad.
// Son métodos de Game (se añaden a su prototipo en game.js). En qué salas pasa cada cosa, en islas.json (oscuras, lamparas, corriente, piedras, caliente, cenizas, viento, aire); lo que se ve, en escenario/peligros.js.
// En la partida: run.aire, los segundos que quedan. En cada sala: prendida, su lámpara; espejo, { bien, mal: la marea en la que se falló }; casa, lo que ya se ha usado en la tuya.
import * as THREE from '../vendor/three.module.min.js';
import { chest } from '../escenario/world.js';
import { icon } from '../interfaz/icons.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { traje } from '../criaturas/trajes.js';
import { encuentro } from './equilibrio.js';
import { lampara, cuadro, ceniza, burbuja, piedra } from '../escenario/peligros.js';
import { pasaMarea } from './islas.js';
import { rng } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Salas con nombre que no llevan lo que les tocaría por su tipo: lo suyo se pone aquí o en leyendas.js
const PROPIAS = new Set(['camara', 'puntos', 'mural', 'observatorio', 'chimenea', 'hogar', 'espejos']);
// Segundos de cada cosa. viento: calma, aviso y racha; piedra: entre una y otra, aviso y caída; calor: lo que aguantas quieto
export const RITMO = { viento: [4.2, .9, 1.7], empuje: 3.1, piedra: [1.7, 1.15, .3], calor: [.7, 1.5], burbuja: 14, llena: 30 };

export const Peligros = {
  esPropia(s) { return !!s.lugar && PROPIAS.has(s.lugar); },
  // Un sitio libre de la sala, siempre el mismo para la misma semilla: firme, apartado del centro, de las puertas y de lo que ya hay
  sitioEn(s, r, sal = 1, { aire = .8, centro = 2.9, entre = 2.4 } = {}) {
    const L = this.run.puntos[s.id] || [], R = rng(s.semilla + sal * 97), bien = (x, z, k) => r.free(x, z, aire * k) && Math.hypot(x, z) > centro * k && !r.doors.some(d => Math.hypot(d.pos.x - x, d.pos.z - z) < 2.8 * k) && !L.some(q => Math.hypot(q.p.x - x, q.p.z - z) < entre * k) && !(r.muelle && Math.hypot(r.muelle.x - x, r.muelle.z - z) < 2.6 * k);
    for (const k of [1, .75, .5]) for (let i = 0; i < 260; i++) { const x = R.r(-s.w, s.w), z = R.r(-s.h, s.h); if (bien(x, z, k)) return V(x, 0, z); } return null;
  },

  // ---------- al entrar en cada sala. monta: está recién construida
  entraPeligro(s, r, monta) {
    const d = this.isla, pv = this.pv, P = this.run.puntos[s.id] ||= [], sec = pv.paso.filter(p => p.e.medallas && !p.abierto && this.cuantasGanadas >= p.e.medallas); this.caen = []; this.soplo = null; this.calor = 0; this.pausaPiedra = 2; if (sec.length) { for (const p of sec) p.abierto = true; pv.ver(); }
    if (monta) { if (d.lamparas?.includes(s.id)) this.ponLampara(P, s, r); if (d.corriente?.salas.includes(s.id)) this.ponCuadro(P, s, r); if (d.cenizas && !s.mapa && s.tema.endsWith('_ladera') && s.tipo !== 'inicio') this.ponCenizas(P, s, r); if (d.aire && !this.respira(s) && !s.mapa) this.ponBurbujas(P, s, r); if (s.lugar === 'espejos') this.ponEspejos(P, s, r); if (s.lugar === 'hogar') this.ponHogar(P, s, r); if (d.sube && s.lugar === 'chimenea') this.ponSubida(P, r); }
    if (this.aOscuras(s)) { this.apagaSala(s, r); this.ensenaAviso('oscuras', 'Aquí dentro solo se ve lo que alumbra tu farol.'); }
    if (d.aire) { if (this.respira(s)) this.tomaAire(Infinity); else this.ensenaAviso('aire', 'Bajo el agua el aire se acaba. Las burbujas grandes te lo devuelven.'); }
    if (this.don('intuye') && r.doors.some(q => q.tapa && !pv.paso[q.puerta.enlace].abierto) && !s.dicho) { s.dicho = true; this.diceHeroe('El espejo se ha empañado. Aquí hay un muro que miente', 3); }
    this.gente(s, r, monta); this.leyendaEn?.(s, r, monta);
  },
  // Con el mar cambiado: vuelve a caer ceniza y los espejos se olvidan de tu error
  trasPeligro() { const R = this.run; if (this.isla.cenizas) for (const s of R.mapa.piso.salas) if (s.gastos) s.gastos = s.gastos.filter(q => !q.startsWith('ceniza_')); for (const s of R.mapa.piso.salas) { const r = this.pv.sala[s.id]?.room; if (!r || !s.montada) continue; for (const u of R.puntos[s.id] || []) if (u.ceniza) u.m.visible = true; if (s.lugar === 'espejos') this.ponEspejos(R.puntos[s.id] ||= [], s, r); } this.leyendaMarea?.(); },

  // En cada fotograma de explorar
  tickPeligro(dt) {
    const s = this.sala, d = this.isla, r = this.room; if (!s || this.pv.dentroDe) { this.base = 1; return; }
    if (this.aOscuras(s)) { this.base = this.don('lampara') ? .34 : .15; } else if (d.oscuras?.includes(s.id)) this.base = 1;
    if (d.aire) this.tickAire(s, dt); this.leyendaTick?.(s, r, dt); if (this.mode !== 'explore') return;
    if (d.viento?.includes(s.id)) this.tickViento(s, r, dt); if (d.piedras?.includes(s.id)) this.tickPiedras(s, r, dt); if (this.mode === 'explore' && d.caliente?.includes(s.id)) this.tickCalor(dt); if (r.espejea) r.espejea(dt);
  },

  // ---------- la mina
  aOscuras(s) { return !!this.isla.oscuras?.includes(s.id) && !s.prendida; },
  // Apaga lo que brilla en la sala, menos lo que marca las puertas
  apagaSala(s, r, si = true) { for (const l of r.lights) if (!l.puerta) { if (si) { l.suya ??= l.base || 0; l.base = 0; l.i = 0; } else if (l.suya !== undefined) { l.base = l.suya; delete l.suya; } } },
  ponLampara(P, s, r) {
    const p = this.sitioEn(s, r, 3, { entre: 3 }); if (!p) return; const L = lampara(r, p.x, p.z); L.pon(!!s.prendida); r.colliders.push({ x: p.x, z: p.z, r: .3 }); const c = [1.7, 1.15, .5], l = this.luz(r, p.clone().add(V(.5, 1.6, .2)), c, 11, 2.2, 2); if (!s.prendida) l.suya = 2.2, l.base = 0;
    P.push({ p, y: 2.4, cerca: 1.7, lejos: 6, fijo: true, vale: () => !s.prendida, html: c => `${icon('fuego', '#ffc860', 2)}<b>Lámpara apagada</b>${c ? '<span>prenderla con el farol</span>' : ''}`, go: () => { if (this.mode !== 'explore') return; s.prendida = true; L.pon(true); this.apagaSala(s, r, false); snd('llamarada', { gain: .6 }); this.fx.burst(p.clone().setY(1.6), 40, 'fuego', 3, { up: 1 }); this.gfx.shake = .06; this.cuentaLamparas(); } });
  },
  cuentaLamparas() {
    const d = this.isla, S = this.run.mapa.piso.salas, n = d.lamparas.filter(id => S.find(s => s.id === id)?.prendida).length, pv = this.pv; if (n < d.lamparas.length) return this.diceHeroe(['Una menos a oscuras', 'Ya van dos', 'Se oye algo moverse, muy abajo'][n - 1] ?? '', 2.4);
    for (const p of pv.paso) if (p.e.barrera === 'lamparas') p.abierto = true; pv.ver(); snd('puerta', { rate: .6 }); snd('reliquia', { gain: .6, delay: .3 }); this.gfx.shake = .35; this.ui.banner('La mina despierta', 'Un portón pesado se ha abierto en alguna parte', 'fuego', true);
  },

  // ---------- la corriente
  ponCuadro(P, s, r) {
    const K = this.isla.corriente; let p = r.cuadro; if (!p) { p = this.sitioEn(s, r, 5); if (!p) return; cuadro(r, p.x, p.z); r.colliders.push({ x: p.x, z: p.z, r: .45 }); p = p.clone(); } const ids = Object.keys(K.nombres), otro = () => ids.find(q => q !== this.run.mapa.piso.corriente);
    P.push({ p, y: 2.7, cerca: 1.9, lejos: 8, fijo: true, vale: () => this.pv.limpia(s.id), html: c => `${icon('electrico', K.colores[this.run.mapa.piso.corriente], 2)}<b>Cuadro eléctrico</b><span>${c ? `dar la luz al ${K.nombres[otro()]}` : `luz en el ${K.nombres[this.run.mapa.piso.corriente]}`}</span>`, go: () => this.mode === 'explore' && this.cambiaCorriente(otro(), p) });
    this.ensenaAviso('corriente', 'La corriente da para medio barrio. Al mandarla a un lado se abren sus puertas y se cierran las del otro.');
  },
  cambiaCorriente(a, p) {
    const piso = this.run.mapa.piso, K = this.isla.corriente, pv = this.pv; piso.corriente = a; for (const q of pv.paso) if (q.e.corriente) q.abierto = pasaMarea(piso, q.e); pv.ver(); snd('chispazo'); snd('puerta', { delay: .25 }); this.gfx.flash = .35; this.gfx.flashC = a === 'norte' ? [.5, .9, 1] : [1, .85, .4]; this.gfx.shake = .15; this.fx.burst(p.clone().setY(1.5), 40, 'electrico', 4, { up: 1 }); this.ui.banner(`Luz en el ${K.nombres[a]}`, 'Las puertas del otro lado se han cerrado', 'electrico', true); this.ui.hud();
  },
  // Lo que le falta a un paso cerrado de una isla, con sus nombres; '' si no tiene nada suyo que decir
  faltaPaso(d) { const e = this.isla && this.pv?.paso[d.puerta.enlace]?.e; if (!e) return ''; if (e.corriente) return `solo con luz en el ${this.isla.corriente.nombres[e.corriente]}`; if (e.medallas) return `hacen falta ${e.medallas} medallas, llevas ${this.cuantasGanadas}`; return ''; },

  // ---------- quien no se ve: corta el paso hasta que le das
  async asomaInvisible() {
    const R = this.run, h = this.hero.position, r = this.room, d = r.doors.find(q => this.pv.barrera(q) === 'invisible'), K = this.D.islas.mareas[this.marea]; if (!d) return; this.mode = 'trans'; this.heroSpd = 0; const T = encuentro(this, { prof: 9 }, { i: this.recorrido.i, nivelExtra: this.riesgo('nivel_rival'), dureza: this.dureza(), brio: this.brio(), cuantos: 1, rara: true, pesos: this.pesosSalvajes() }); this.sorteaShiny(T); await necesita(T.map(traje)); if (this.run !== R) return;
    const p = d.pos.clone().setY(0), a = this.spawnAct(traje(T[0])); if (lejos(p, h) < 1.6) p.addScaledVector(p.clone().sub(h).setY(0).normalize(), 1); this.pv.mover(p, .4); a.pos.copy(p); a.dis = 1; a.face(h.clone().sub(p).dot(RIGHT)); snd('fallo', { rate: .5 }); await this.tween(.7, t => { a.dis = 1 - t * .9 - (Math.sin(t * 40) > 0 ? 0 : .1 * (1 - t)); }); a.dis = 0; a.squash(1.3, .7); snd('encuentro', { gain: .7 }); this.fx.burst(a.mid, 40, 'psiquico', 3, { up: 1 }); this.diceHeroe('¡Estaba ahí todo el rato!', 1.6); await this.wait(.8); if (this.run !== R) return;
    this.foeT = T; this.foes = [a]; this.foe = a; this.tr = null; this.visto(); this.mode = 'explore'; return this.fight(false);
  },

  // ---------- el volcán
  ponCenizas(P, s, r) { for (let k = 0; k < this.isla.cenizas; k++) { const p = this.sitioEn(s, r, 11 + k, { aire: .6, entre: 1.9, centro: 2.4 }); if (!p) continue; const clave = 'ceniza_' + k, u = { ceniza: true, fijo: true, solo: true, p, y: 1, cerca: .95, vale: () => !s.gastos?.includes(clave) && this.pv.limpia(s.id), go: () => { (s.gastos ||= []).push(clave); u.m.visible = false; snd('paso', { rate: .7 }); this.fx.dust(p, 10, 1.4); this.gana(2 + Math.floor(this.cuantasGanadas / 2), p); } }; u.m = ceniza(r, p.x, p.z); u.m.visible = !s.gastos?.includes(clave); P.push(u); } },
  tickPiedras(s, r, dt) {
    const h = this.hero.position, [cada, aviso, cae] = RITMO.piedra; for (const q of [...this.caen]) { q.t += dt; if (q.t < aviso) q.m.pon(q.t / aviso); else if (q.t < aviso + cae) q.m.cae((q.t - aviso) / cae); else { this.caen.splice(this.caen.indexOf(q), 1); q.m.quita(); snd('derrumbe', { gain: .35 }); this.gfx.shake = Math.max(this.gfx.shake, .1); this.fx.burst(q.p.clone().setY(.3), 26, 'piedra', 3.4, { up: 2, x: { add: 0 } }); this.fx.dust(q.p, 14, 2); if (lejos(q.p, h) < 1.25 && !this.dash && !(this.intocable > 0)) { if (this.don('amianto')) this.ui.float(h.clone().setY(2), 'Ni te enteras', '#ffe08a'); else return this.dana('Te ha caído una piedra del volcán', { vuelve: false, de: q.p }); } } }
    if ((this.pausaPiedra -= dt) > 0) return; this.pausaPiedra = cada * (this.despejada ? 1.9 : 1) * (.7 + Math.random() * .6); const p = h.clone().setY(0); if (this.heroSpd > .1) p.add(V(Math.sin(this.hero.rotation.y), 0, Math.cos(this.hero.rotation.y)).multiplyScalar(Math.random() * 4)); else p.add(V(Math.random() - .5, 0, Math.random() - .5).multiplyScalar(2)); if (!r.free(p.x, p.z, .5) || r.doors.some(d => lejos(d.pos, p) < 2)) return; this.caen.push({ p, t: 0, m: piedra(r, p.x, p.z) });
  },
  tickCalor(dt) { const [avisa, quema] = RITMO.calor, h = this.hero.position; if (this.heroSpd > .05 || this.dash) { this.calor = Math.max(0, this.calor - dt * 3); return; } this.calor += dt; if (this.calor > avisa && Math.random() < dt * 30) this.fx.p(h.x + (Math.random() - .5) * .7, .1, h.z + (Math.random() - .5) * .7, { vy: 1.4, l: .5, s: 4, s2: 1, ramp: 'fuego' }); if (this.calor < quema) return; this.calor = 0; if (this.don('amianto')) return; this.ensenaAviso('caliente', 'El suelo quema. Aquí no te puedes quedar quieto.'); return this.dana('Te has quemado los pies', { vuelve: false, de: h.clone().add(V(Math.random() - .5, 0, Math.random() - .5)) }); },

  // ---------- el viento. Empuja, pero nunca te tira: a pie no se pasa del borde; lo peligroso es saltar con él de cara
  tickViento(s, r, dt) {
    const Q = this.soplo ||= { t: 0, n: s.semilla % 4, d: null }, [calma, aviso, racha] = RITMO.viento, h = this.hero.position; Q.t += dt; if (Q.t < calma) return; if (!Q.d) { const a = [RIGHT, BACK, RIGHT.clone().negate(), BACK.clone().negate()]; Q.d = a[Q.n++ % 4].clone(); snd('huida', { rate: .45, gain: .35 }); }
    const sopla = Q.t > calma + aviso; for (let k = 0; k < (sopla ? 3 : 1); k++) if (Math.random() < dt * 60) { const p = h.clone().addScaledVector(Q.d, -5 + Math.random() * 6).add(V((Math.random() - .5) * 9, 0, (Math.random() - .5) * 9)); this.fx.p(p.x, h.y + .3 + Math.random() * 2, p.z, { vx: Q.d.x * (sopla ? 13 : 5), vz: Q.d.z * (sopla ? 13 : 5), l: .5, s: 3, s2: 1, ramp: 'luz' }); }
    if (!sopla) return; if (Q.t > calma + aviso + racha) { Q.t = Math.random(); Q.d = null; return; } const v = Q.d.clone().multiplyScalar(RITMO.empuje * (this.don('viento')?.valor ?? 1) * dt); if (r.zona) { if (!this.encima) this.anda(v, !!this.dash); } else { h.add(v); r.move(h, .32); }
  },

  // ---------- el aire
  get aireMax() { return (this.isla?.aire ?? 0) * (this.don('aire')?.valor ?? 1); },
  respira(s) { return ['inicio', 'tienda', 'hoguera'].includes(s.tipo) || s.lugar === 'chimenea'; },
  tomaAire(n) { this.run.aire = Math.min(this.aireMax, (this.run.aire ?? this.aireMax) + n); this.pintaAire(); },
  tickAire(s, dt) {
    const R = this.run; if (this.respira(s)) return; const a = R.aire ?? this.aireMax; R.aire = Math.max(0, a - dt); const n = Math.ceil(R.aire); if (n !== Math.ceil(a)) { this.pintaAire(); if (n === 15) { this.diceHeroe('Me queda poco aire', 2); snd('ui_error', { gain: .4 }); } } if (Math.random() < dt * 2) this.fx.p(this.hero.position.x, this.hero.position.y + 2, this.hero.position.z, { vy: 1.6, l: 1.2, s: 4, s2: 2, ramp: 'vinculo', sw: 2 });
    if (R.aire > 0) return; R.aire = 20; this.pintaAire(); return this.dana('Te has quedado sin aire', { vuelve: false });
  },
  pintaAire() {
    let e = document.querySelector('#aire'); const si = !!this.isla?.aire && !!this.run && !this.respira(this.sala ?? {}); if (!si) return e?.remove(); if (!e) { e = document.createElement('div'); e.id = 'aire'; e.innerHTML = `${icon('agua', '#8ae8ff', 2)}<i><b></b></i>`; document.querySelector('#ui').append(e); } const k = (this.run.aire ?? this.aireMax) / this.aireMax; e.querySelector('b').style.width = Math.round(k * 100) + '%'; e.classList.toggle('poco', k < .25); e.setAttribute('aria-label', `Aire: ${Math.ceil(this.run.aire ?? this.aireMax)} segundos`);
  },
  ponBurbujas(P, s, r) { for (let k = 0; k < 2; k++) { const p = this.sitioEn(s, r, 31 + k, { aire: .6, entre: 2 }); if (!p) continue; let vuelve = -1; const u = { fijo: true, solo: true, p, y: 1, cerca: 1, vale: () => this.time > vuelve && (this.run.aire ?? this.aireMax) < this.aireMax - 4, go: () => { vuelve = this.time + RITMO.burbuja; u.m.visible = false; snd('curar', { rate: 1.5, gain: .5 }); this.fx.burst(p.clone().setY(1), 30, 'agua', 2.4, { up: 2 }); this.tomaAire(RITMO.llena); this.wait(RITMO.burbuja).then(() => { u.m.visible = true; }); } }; u.m = burbuja(r, p.x, p.z); P.push(u); } },
  ponSubida(P, r) { const p = V(0, 0, -3.4); r.colliders.push({ x: 0, z: -4.4, r: .6 }); P.push({ p, y: 2.6, cerca: 2, lejos: 9, fijo: true, html: c => `${icon('agua', '#d0f8ff', 2)}<b>El agua tira hacia arriba</b>${c ? '<span>dejarse llevar</span>' : ''}`, go: async () => { if (this.mode !== 'explore') return; if (this.islas().find(q => q.p.id === this.isla.sube)?.aqui !== false) return; snd('huida', { rate: .6 }); this.fx.burst(this.hero.position.clone().setY(1), 60, 'agua', 4, { up: 3 }); await this.zarpa(this.isla.sube, '', true); } }); },

  // ---------- los tres cofres: solo uno está de verdad, y solo se ve mirándolo del revés
  ponEspejos(P, s, r) {
    for (let i = P.length - 1; i >= 0; i--) if (P[i].reflejo) P.splice(i, 1); for (const c of r.cajas || []) { r.group.remove(c.g); r.colliders.splice(r.colliders.indexOf(c.col), 1); } r.cajas = []; r.espejea = null; const E = s.espejo ||= {}; if (E.bien || E.mal === this.marea) return;
    const bueno = Math.floor(rng(s.semilla + (this.marea === 'alta' ? 7 : 3))() * 3); r.cajas = r.cofres.map((p, i) => { const c = chest(r.group, 'dorado'); c.g.position.copy(p); c.col = { x: p.x, z: p.z, r: .8 }; r.colliders.push(c.col); return c; });
    r.cofres.forEach((p, i) => P.push({ reflejo: true, fijo: true, p, y: 1.8, cerca: 1.9, lejos: 5, html: c => `${icon('cofre', '#ffd070', 2)}<b>Un cofre</b>${c ? '<span>abrirlo</span>' : ''}`, go: async () => {
      if (this.mode !== 'explore') return; for (let k = P.length - 1; k >= 0; k--) if (P[k].reflejo) P.splice(k, 1); r.espejea = null; this.sinEtiquetas(); const C = [...r.cajas], fuera = k => { C[k].g.visible = false; r.colliders.splice(r.colliders.indexOf(C[k].col), 1); this.fx.burst(r.cofres[k].clone().setY(.6), 40, 'psiquico', 3, { up: 1 }); };
      if (i === bueno) { E.bien = true; C.forEach((_, k) => k !== i && fuera(k)); r.cajas = [C[i]]; snd('cristal'); const l = this.luz(r, p.clone().setY(1.2), [1, .8, 1.4], 5, 1.3, 1); return this.openChest(C[i], l, { ...this.D.piso.cofres.dorado, nombre: 'El cofre que sí estaba' }, 'dorado'); }
      E.mal = this.marea; C.forEach((_, k) => fuera(k)); r.cajas = []; snd('fallo', { rate: .6 }); this.gfx.shake = .15; this.diceHeroe('No había nada. Solo lo parecía', 2.4);
    } }));
    r.espejea = dt => { const q = r.espejos[bueno], h = this.hero.position; if (lejos(q, h) < 7 && Math.random() < dt * 5) this.fx.p(q.x + (Math.random() - .5) * 1.2, .7 + Math.random() * 1.6, q.z + .2, { vy: .3, l: .9, s: 3, s2: 1, ramp: 'luz' }); };
  },

  // ---------- tu casa: la cama y lo que haya en la cocina, una vez por cada medalla que traigas
  ponHogar(P, s, r) {
    const n = () => this.cuantasGanadas + 1, C = s.casa ||= { cama: 0, mesa: 0 };
    P.push({ p: r.cama, y: 1.8, cerca: 1.7, lejos: 6, fijo: true, html: c => `${icon('luna', '#a8c8ff', 2)}<b>Tu cama</b>${c ? `<span>dormir hasta que ${this.fase?.id === 'noche' ? 'amanezca' : 'se haga de noche'}</span>` : ''}`, go: async () => { if (this.mode !== 'explore') return; const cura = C.cama < n(); C.cama = n(); this.mode = 'trans'; this.heroSpd = 0; const g = this.gfx; snd('curar', { rate: .6 }); g.wipeAt = this.hero.position.clone().setY(1); await this.tween(.5, t => { g.wipe = 1 - t; }); if (cura) { this.cura(1); for (const c of this.team) if (c.vida > 0) this.M.descansa?.(c); this.daCorazones(99); } this.duerme(); await this.wait(.6); await this.abreTelon(); this.mode = 'explore'; this.diceHeroe(cura ? 'La almohada sigue oliendo igual' : 'He dormido a ratos. Descansar de verdad, con la próxima medalla', 2.6); this.ui.hud(); } });
    P.push({ p: r.cocina, y: 1.9, cerca: 1.7, lejos: 6, fijo: true, vale: () => C.mesa < n(), html: c => `${icon('corazon', '#ff9a7a', 2)}<b>La mesa de la cocina</b>${c ? '<span>hay algo tapado con un paño</span>' : ''}`, go: () => { if (this.mode !== 'explore') return; C.mesa = n(); snd('recoger'); this.fx.burst(r.cocina.clone().setY(1), 24, 'luz', 2, { up: 1 }); this.cura(.3); this.daCorazones(1, this.hero.position); this.item('tesoro', this.hero.position); this.diceHeroe('Bizcocho. Todavía templado', 2.4); this.ui.hud(); } });
  }
};
