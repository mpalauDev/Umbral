// Los vecinos que te encuentras por el camino y sus misiones secundarias: dónde están, qué les pasa, qué cuenta para cada encargo y qué se gana.
// Son métodos de Game (se añaden a su prototipo en game.js). Quién es cada uno, qué dice y qué pide, en misiones.json; las reglas, en misiones.js; las pantallas, en interfaz/misiones-ui.js.
import { traje } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { pieza } from '../escenario/utileria.js';
import { dialogo } from '../interfaz/dialogo.js';
import { icon } from '../interfaz/icons.js';
import { cartaMision, avisoMision, premioMision } from '../interfaz/misiones-ui.js';
import { rng } from '../nucleo/util.js';
import { aTono } from './zonas.js';
import { misionDe, avanza, nueva, pasoDe, ofrecibles, donDe, elige, favorDe } from './misiones.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const VOLABLES = new Set(['captura', 'tesoro', 'tienda', 'hoguera', 'altar', 'encuentro']);
const CALMA = ['tesoro', 'altar', 'hoguera'];
// Cada escena: salas donde puede salir, cuántas criaturas la acompañan, qué piezas pone, el rótulo y lo que pasa a cada momento. v: p, su sitio; c, el centro de lo que hace; act, crias, piezas y t, el tiempo. v.q es lo que se guarda en la sala
// preso: hay que vencer antes a los de la sala. ayuda: antes de hablar pide algo
const salta = (a, t, k = 1) => { a.y = Math.max(0, Math.sin(t)) * .35 * k; };
export const ESCENAS = {
  rescate: { salas: ['capitan'], preso: true, piezas: ['jaula'], rotulo: 'Hay alguien encerrado', grita: ['¡Socorro!', '¡Aquí, aquí!', '¡Sacadme!'], tick(g, v) { v.act.pos.copy(v.p).addScaledVector(RIGHT, Math.sin(v.t * 3) * .16); v.act.sy = 1 + Math.sin(v.t * 12) * .03; } },
  ataque: { salas: ['capitan'], preso: true, rotulo: 'Están atacando a alguien', grita: ['¡Dejadme en paz!', '¡Ayuda!', '¡Que me pegan!'], tick(g, v, dt) { v.act.pos.copy(v.p).addScaledVector(RIGHT, Math.sin(v.t * 38) * .035); if (Math.random() < dt * 1.6) { g.fx.star(v.act.mid.addScaledVector(RIGHT, Math.random() - .5), .7, 'luz', .18); g.fx.dust(v.p, 5, 1.4); v.act.squash(1.12, .88); } } },
  comida: { salas: CALMA, crias: 3, piezas: ['cuenco'], tick(g, v, dt) {
    v.crias.forEach((a, i) => { const w = i * 2.1 + .5, k = Math.max(0, Math.sin(v.t * 1.3 + i * 2)); a.pos.set(v.c.x + Math.cos(w) * (1.2 - k * .3), 0, v.c.z + Math.sin(w) * (1.2 - k * .3)); a.face(v.c.clone().sub(a.pos).dot(RIGHT)); salta(a, v.t * 9 + i, k); if (k > .7 && Math.random() < dt * 5) g.fx.burst(v.c.clone().setY(.4), 2, 'fuego', 1.2, { up: 1, l: .5 }); });
    if ((v.tira = (v.tira ?? 1) - dt) < 0) { v.tira = 3.2; v.act.pose('manda'); for (let i = 0; i < 10; i++) g.fx.p(v.act.pos.x, 1, v.act.pos.z, { to: v.c.clone().setY(.3), vy: 2 + Math.random(), l: .5, s: 3, s2: 2, ramp: 'fuego' }); }
  } },
  cocina: { salas: ['hoguera', 'tesoro', 'altar'], crias: 2, piezas: ['olla'], tick(g, v, dt) { if (Math.random() < dt * 9) g.fx.p(v.c.x + (Math.random() - .5) * .4, .95, v.c.z + (Math.random() - .5) * .4, { vy: .9, l: 1.2, s: 4, s2: 2, ramp: 'polvo', sw: 1.4 }); if (Math.random() < dt * 14) g.fx.flame({ x: v.c.x, y: .12, z: v.c.z }, .3, 1, 'fuego', .5); v.crias.forEach((a, i) => { a.pos.copy(v.c).addScaledVector(RIGHT, i ? 1.25 : -1.1).addScaledVector(BACK, -.55); a.face(i ? -1 : 1); salta(a, v.t * 5 + i * 2, .5); }); if ((v.tira = (v.tira ?? 2) - dt) < 0) { v.tira = 4; v.act.pose('manda'); } } },
  persigue: { salas: CALMA, crias: 1, corre: true, tick(g, v, dt) {
    if (v.para) return; const w = v.t * 1.7, a = v.crias[0], en = (q, d, r) => q.set(v.p.x + Math.cos(w - d) * r, 0, v.p.z + Math.sin(w - d) * r), lado = d => V(-Math.sin(w - d), 0, Math.cos(w - d)).dot(RIGHT);
    if (a) { en(a.pos, 0, 1.6); a.face(lado(0)); salta(a, v.t * 13); } en(v.act.pos, 1.15, 1.6); v.act.face(lado(1.15)); v.act.y = Math.abs(Math.sin(v.t * 9)) * .12; if (Math.random() < dt * 7) g.fx.dust(v.act.pos, 2, .8);
  } },
  excava: { salas: CALMA, piezas: ['monton'], tick(g, v, dt) { const k = Math.sin(v.t * 2.2); v.act.pos.copy(v.p); v.act.y = -.62 + Math.max(-.55, k * .42); if (k < .2 && Math.random() < dt * 16) g.fx.p(v.p.x + (Math.random() - .5) * .6, .3, v.p.z + (Math.random() - .5) * .6, { vx: (Math.random() - .5) * 3, vz: (Math.random() - .5) * 3, vy: 3 + Math.random() * 2, g: -9, l: .8, s: 4, s2: 2, add: 0, ramp: 'piedra' }); } },
  entreno: { salas: CALMA, crias: 2, tick(g, v) {
    const c = v.t % 1.8, quien = Math.floor(v.t / 1.8) % 2, k = c < .5 ? Math.sin(c / .5 * Math.PI) : 0; v.crias.forEach((a, i) => { const s = i ? 1 : -1; a.pos.copy(v.c).addScaledVector(RIGHT, s * (1.15 - (i === quien ? k * .8 : 0))); a.face(-s); a.y = i === quien ? k * .35 : 0; });
    if (k > .95 && v.golpe !== Math.floor(v.t / 1.8)) { v.golpe = Math.floor(v.t / 1.8); const b = v.crias[1 - quien]; if (b) { b.hit(.7); g.fx.star(b.mid, 1, 'luz'); } if (v.golpe % 3 === 0) v.act.pose('manda'); }
  } },
  retrato: { salas: CALMA, crias: 1, tick(g, v, dt) { const a = v.crias[0]; if (a) { a.pos.copy(v.c); a.face(-1); salta(a, v.t * 2.4, .4); } if ((v.tira = (v.tira ?? 1.5) - dt) < 0) { v.tira = 2.6; v.act.pose('manda'); g.fx.star(v.act.mid, 1.8, 'luz', .22); g.fx.light(v.act.mid, [1.6, 1.6, 1.8], 6, 2.6, .25); if (a) { a.flash = .8; a.squash(.85, 1.2); } } } },
  siesta: { salas: CALMA, crias: 1, duerme: true, tick(g, v, dt) { v.act.rot = v.para ? 0 : 1.45; v.act.y = v.para ? 0 : .28; v.act.sy = 1 + Math.sin(v.t * 1.8) * .04; const a = v.crias[0]; if (a) { a.pos.copy(v.c); a.sy = 1 + Math.sin(v.t * 1.8 + 1) * .05; } if (!v.para && (v.tira = (v.tira ?? .5) - dt) < 0) { v.tira = 1.9; g.ui.float(v.act.pos.clone().setY(1.1), 'z', '#c8b8f0'); } } },
  herido: { salas: CALMA, crias: 1, ayuda: true, tick(g, v, dt) { const a = v.crias[0]; if (!a) return; a.pos.copy(v.c); if (v.para) { a.rot = 0; salta(a, v.t * 6, .8); return; } a.rot = 1.35; a.y = .2; a.sy = 1 + Math.sin(v.t * 3) * .05; if (Math.random() < dt * 2) g.fx.p(a.pos.x, .9, a.pos.z, { vy: .4, l: .9, s: 3, s2: 1, ramp: 'agua' }); } },
  pesca: { salas: CALMA, piezas: ['charca'], ancho: 2.6, tick(g, v, dt) { v.act.pos.copy(v.p).addScaledVector(BACK, 2.1); if (Math.random() < dt * 5) { const a = v.t * .8; g.fx.p(v.p.x + Math.cos(a) * 1.1, .12, v.p.z + Math.sin(a) * .9, { vy: .5, l: .7, s: 4, s2: 1, ramp: 'agua' }); } if ((v.tira = (v.tira ?? 2) - dt) < 0) { v.tira = 3.4; g.fx.ring(v.p, 1.5, 'agua', .7); } } }
};

export const Vecinos = {
  // ---------- lo que llevas y lo que has ganado
  // Las que se pierden al acabar la partida van con ella; las demás, en lo que se guarda para siempre
  get misiones() { const M = this.meta.misiones ||= {}; M.activas ||= {}; M.hechas ||= {}; return M; },
  activasDe(m) { return m.plazo ? this.run ? this.run.misiones ||= {} : {} : this.misiones.activas; },
  get activas() { return { ...this.misiones.activas, ...(this.run?.misiones || {}) }; },
  // Cuánto vale un premio permanente de misiones.json; 0 si no lo tienes
  favor(efecto) { return favorDe(this.D.misiones, this.meta.misiones?.hechas, efecto); },
  // Lo que los premios ponen en la mochila al empezar una partida
  favoresSalida() {
    const R = this.run; for (let i = 0; i < this.favor('huevo'); i++) (R.huevos ||= []).push({ faltan: this.D.encuentros.huevo.combates, marca: this.D.marcas.lista[Math.floor(this.rnd() * this.D.marcas.lista.length)].id });
    const n = this.favor('bola'), b = this.D.bolas.filter(q => !q.segura)[1] ?? this.D.bolas[0]; if (n && b) R.bolas[b.id] = (R.bolas[b.id] || 0) + n; R.llaves += this.favor('llave'); if (this.favor('objeto')) { const id = this.menu.sortear('tesoro', this.rnd) ?? this.menu.sortear('tesoro', () => 0); if (id) this.menu.dar(id); }
  },
  // La primera cerradura de cada planta, con la ganzúa. gasta: usarla
  ganzua(gasta) { const R = this.run; if (!this.favor('ganzua') || R.ganzua === R.planta) return false; if (gasta) { R.ganzua = R.planta; this.ui.float(this.hero.position.clone().setY(2.4), 'Ganzúa', '#ffd45a'); } return true; },
  // ¿Se puede ir volando a esta sala? Una vez por planta, a una del mapa sin pisar
  vuela(id) { const R = this.run, m = R?.mapa; return !!m && this.favor('vuelo') > 0 && !R.first && R.vuelo !== R.planta && m.conocidas.includes(id) && !m.visitadas.includes(id) && VOLABLES.has(m.piso.salas.find(s => s.id === id)?.tipo) && this.pv.limpia(this.pv.actual); },

  // ---------- contar
  // Ha pasado algo (los sucesos están en la nota de misiones.json). Lo cumplido se guarda ya; se cuenta en pasaVecinos, cuando no corta nada
  suceso(que, dato = {}, n = 1) {
    if (!this.run || !this.D.misiones || !(n > 0)) return; let toca = false;
    for (const [id, e] of Object.entries(this.activas)) {
      const m = misionDe(this.D.misiones, id), A = m && this.activasDe(m); if (!m) continue; const antes = { paso: e.paso, van: e.van }, q = avanza(m, e, que, dato, n); if (!q) continue; toca = true; (this.run.misAntes ||= {})[id] ||= antes;
      if (q.rota) { avisoMision(this, m, pasoDe(m, e), 0, true); continue; } if (!q.pasa) { if (que !== 'ceniza' || Math.floor(e.van / 50) > Math.floor(antes.van / 50)) avisoMision(this, m, pasoDe(m, e), e.van); continue; }
      avisoMision(this, m, q.pasa, q.pasa.n); if (q.fin) { delete A[id]; this.misiones.hechas[id] = (this.misiones.hechas[id] || 0) + 1; const d = donDe(m, this.D.dones); if (d && !this.meta.dones?.includes(d.id)) (this.meta.dones ||= []).push(d.id); }
      (this.run.cumplidas ||= []).push([id, m.pasos.indexOf(q.pasa)]);
    } if (toca && !['ceniza', 'vasija'].includes(que)) this.save();
  },
  // Los sucesos de un combate ganado. r: lo que devuelve Battle
  sucesoCombate(r, { tr, cap, boss, lider }) {
    if (r.why === 'lose' || r.why === 'flee') return; for (const c of r.derrotadas) this.suceso('derrota', { tipo: c.tipos, salvaje: !tr && !boss });
    this.suceso('combate', { rival: lider ? 'lider' : boss ? 'jefe' : cap ? 'elite' : tr ? 'entrenador' : 'salvaje', caidas: this.huboCaidas });
  },
  // Avisos para el final de la partida: los encargos que solo valían para ella
  sinAcabar() { return Object.keys(this.run.misiones || {}).map(id => misionDe(this.D.misiones, id)).filter(Boolean).map(m => `«${m.nombre}» se queda sin acabar. ${this.T[m.vecino].nombre} volverá a pedírtelo otro día.`); },
  // Quien te hizo el encargo te habla y, si era el último paso, te da lo prometido
  async cuentaMisiones() {
    const R = this.run; while (R?.cumplidas?.length) {
      const [id, i] = R.cumplidas.shift(), m = misionDe(this.D.misiones, id); if (!m) continue; const p = m.pasos[i], fin = i === m.pasos.length - 1; snd(fin ? 'mejora' : 'reliquia'); this.heroCast = 1; this.fx.ring(this.hero.position, 2.4, 'luz'); await dialogo(this, m.vecino, p.cumple); this.heroCast = 0;
      if (fin) { const h = this.hero.position; this.fx.burst(h.clone().setY(1.2), 70, 'luz', 4, { up: 2 }); this.fx.ring(h, 3.2, 'luz'); snd('potenciar'); await premioMision(this, m, donDe(m, this.D.dones) ?? m.premio); } else avisoMision(this, m, m.pasos[i + 1], 0);
      this.ui.hud();
    }
  },

  // ---------- quién sale y dónde
  // Se sortea al generar la planta. El duelo de una misión a medias tiene sitio seguro
  ponVecinos(piso) {
    const K = this.D.misiones, R = this.run, r = rng(R.seed + R.planta * 131 + 7), libres = r.shuffle(piso.salas.filter(s => !s.sinVecino && s.prof > 1)), { i, n } = this.recorrido, hay = new Set(Object.values(this.censo).flatMap(q => q.tipos));
    for (const id of Object.keys(R.misiones || {})) if (this.misiones.hechas[id]) delete R.misiones[id]; // cumplida después de la última vez que se guardó la partida
    const pon = (m, escena) => { const s = libres.find(s => ESCENAS[escena].salas.includes(s.tipo)); if (!s) return false; libres.splice(libres.indexOf(s), 1); s.vecino = { id: m.id, escena }; return true; };
    for (const [id, e] of Object.entries(this.activas)) { const m = misionDe(K, id); if (m && pasoDe(m, e).que === 'duelo') pon(m, 'pesca'); }
    let L = ofrecibles(K, { activas: this.activas, hechas: this.misiones.hechas, quedan: n - i - 1, dones: this.D.dones }).filter(m => m.pasos.every(p => !p.si?.tipo || hay.has(p.si.tipo)));
    for (const prob of [K.prob, K.otro]) { if (r() >= prob) continue; const m = elige(L, r); if (!m) return; if (pon(m, m.escena)) L = L.filter(q => q !== m && q.escena !== m.escena); }
  },
  // Un hueco apartado de las puertas, del centro y de lo que ya haya. ancho: lo que ocupa
  huecoVecino(s, r, ancho) {
    const P = this.run.puntos[s.id] || [], F = [...(s.grupo || []).map(q => q.act), ...(this.foe ? [this.foe] : [])], R = rng(s.semilla + 41), h = this.hero.position; let p = null, m = -1e9;
    for (const a of [ancho, ancho * .75, ancho * .5]) { for (let k = 0; k < 260; k++) { const x = R.r(-s.w, s.w), z = R.r(-s.h, s.h); if (!r.free(x, z, .7) || !r.jars.every(j => Math.hypot(j.x - x, j.z - z) > a + .5) || ![0, 1, 2, 3, 4, 5].every(i => r.free(x + Math.cos(i * 1.047) * a, z + Math.sin(i * 1.047) * a, .3)) || !P.every(q => Math.hypot(q.p.x - x, q.p.z - z) > a + 1.6) || !F.every(f => Math.hypot(f.pos.x - x, f.pos.z - z) > a + 1.5)) continue; const d = Math.min(...r.doors.map(q => Math.hypot(q.pos.x - x, q.pos.z - z))); if (d < a + 1.4) continue; const v = Math.min(d, 5) + Math.min(4, Math.hypot(x, z)) * .5 + (x + z) * .12 + Math.min(3, Math.hypot(h.x - x, h.z - z)) * .4; if (v > m) { m = v; p = V(x, 0, z); } } if (p) return p; } return null;
  },
  // Al entrar en una sala, también al volver: despide() se lleva a todos los actores al salir
  ponVecino(s, r) {
    this.vecino = null; const q = s.vecino; if (!q || q.ido || this.D.misiones.lista.every(m => m.id !== q.id)) return; const m = misionDe(this.D.misiones, q.id), E = ESCENAS[q.escena], preso = E.preso && !this.clear; if (E.preso && !preso && !q.libre) q.libre = true;
    const p = q.p ||= this.huecoVecino(s, r, E.ancho || (E.preso ? 1 : 1.7)); if (!p) return; const base = V(p.x, 0, p.z), act = new Trainer(this, m.vecino); this.actors.add(act); act.pos.copy(base); this.aparece(act);
    const v = this.vecino = { s, r, m, q, E, act, p: base, t: s.semilla % 7, crias: [], piezas: q.piezas || [] }; v.c = base.clone().addScaledVector(RIGHT, E.crias && !E.corre ? .75 : 0); if (E.crias && !E.corre) act.pos.addScaledVector(RIGHT, -1.1); if (E.duerme) v.c.addScaledVector(RIGHT, .4);
    act.face(this.hero.position.clone().sub(act.pos).dot(RIGHT));
    if (!q.piezas) { q.piezas = []; for (const id of E.piezas || []) { const o = pieza(id); o.g.position.copy(id === 'cuenco' || id === 'olla' ? v.c : base); r.group.add(o.g); q.piezas.push(o); } v.piezas = q.piezas; if (!E.corre) { q.choque = { x: act.pos.x, z: act.pos.z, r: q.escena === 'rescate' ? 1.05 : q.escena === 'pesca' ? .1 : .45 }; r.colliders.push(q.choque); if (q.escena === 'pesca') r.colliders.push({ x: base.x, z: base.z, r: 1.95 }); } this.luz(r, base.clone().setY(1.8).add(V(.4, 0, .4)), [1, .82, .5], 4.2, .7, 2).slow = 1; }
    if (q.libre && q.escena === 'rescate') v.piezas.forEach(o => { o.v.position.y = 9; }); if (q.para) v.para = true; if (E.crias) this.criasDe(v);
    if (preso) { this.ui.tip(`${E.rotulo}. Vence a quien lo retiene`); v.grito = .8; } this.puntoVecino(v, !preso);
  },
  async criasDe(v) {
    const W = this.pesosSalvajes(), r = rng(v.s.semilla + 77), T = v.m.escena === 'persigue' && misionDe(this.D.misiones, v.m.id).cria, L = Object.keys(W).filter(id => !T || this.D.criaturas[id].tipos.includes(T)), todas = L.length ? L : T ? Object.keys(this.censo).filter(id => this.D.criaturas[id].tipos.includes(T) && this.D.criaturas[id].sale !== 'nunca' && this.D.criaturas[id].rareza !== 'jefe') : Object.keys(W), ids = r.shuffle(todas).slice(0, v.E.crias); await necesita(ids);
    if (this.vecino !== v || v.act.off) return; v.crias = ids.map((id, i) => { const a = this.spawnAct(id); a.pos.copy(v.c).addScaledVector(RIGHT, (i - 1) * .9); a.lit = .5; this.aparece(a); return a; });
  },
  puntoVecino(v, on) {
    const R = this.run, L = R.puntos[v.s.id] ||= [], k = L.findIndex(q => q.vecino); if (k >= 0) L.splice(k, 1); if (!on) return; const T = this.T[v.m.vecino], sabe = v.q.dicho || v.q.escena === 'pesca';
    L.push({ vecino: true, fijo: true, p: v.E.corre && !v.para ? v.act.pos : v.act.pos.clone(), y: 2.5, cerca: v.q.escena === 'pesca' ? 2.6 : 2.1, lejos: 8, html: c => `${icon(v.E.corre && !v.para ? 'cambio' : 'ojo', '#ffe08a', 2)}<b>${c ? v.E.corre && !v.para ? 'Echar una mano' : v.E.duerme && !v.para ? 'Despertar' : 'Hablar' : sabe ? T.nombre : T.oficio}</b>`, go: () => this.hablaVecino(v) }); if (this.vecino === v && this.sala === v.s) this.puntos = L;
  },
  // En cada fotograma: mueve la escena, suelta a quien ya está a salvo y cuenta lo cumplido
  pasaVecinos(dt) {
    const v = this.vecino; if (!this.run || !this.pv) { this.vecino = null; return; }
    if (v && !v.act.off && !v.sale) {
      v.t += dt; if (!v.q.libre) v.E.tick(this, v, dt); const b = this.battle, lejos = b?.center && Math.hypot(b.center.x - v.p.x, b.center.z - v.p.z) > 5.5, quiere = b && !lejos ? 1 : 0; if (!!v.tapa !== !!quiere) { v.tapa = quiere; for (const a of [v.act, ...v.crias]) { const d = a.dis; this.tween(.3, t => { a.dis = d + (quiere - d) * t; }); } for (const o of v.piezas) o.g.visible = !quiere; }
      if (v.E.preso && !v.q.libre && !b && this.mode === 'explore') { if (this.clear) return void this.liberaVecino(v); if ((v.grito -= dt) < 0) { v.grito = 2.6; this.ui.float(v.act.top, v.E.grita[Math.floor(Math.random() * v.E.grita.length)], '#ffb0a0'); v.act.squash(.88, 1.14); } }
    }
    if (this.mode === 'explore' && !this.battle && !this.pv.dentroDe && !this.ui.hasModal && this.run.cumplidas?.length && !this.foe?.alert) { this.mode = 'choice'; this.heroSpd = 0; this.sinEtiquetas(); this.cuentaMisiones().then(() => { if (this.run) this.mode = 'explore'; }); }
  },
  async liberaVecino(v) {
    v.q.libre = true; this.mode = 'choice'; this.heroSpd = 0; this.sinEtiquetas(); const a = v.act, h = this.hero.position;
    if (v.piezas.length) { snd('cofre'); this.gfx.shake = .15; this.fx.burst(v.p.clone().setY(1.2), 40, 'luz', 4, { up: 2 }); await this.tween(.7, t => { for (const o of v.piezas) o.v.position.y = t * t * 9; }); if (v.q.choque) v.q.choque.r = .1; } else snd('invocar');
    const de = a.pos.clone(), d = h.clone().sub(de).setY(0), l = d.length(), fin = de.clone().addScaledVector(d.normalize(), Math.max(0, l - 1.5)); a.face(d.dot(RIGHT)); if (l > 1.7) { await this.tween(Math.min(1, l * .16), t => { a.pos.lerpVectors(de, fin, t); a.y = Math.abs(Math.sin(t * l * 2.4)) * .18; }); a.y = 0; } a.pose('derrota'); this.fx.ring(a.pos, 1.6, 'luz'); // en su hoja, la pose de derrota son los brazos en alto
    await this.hablaVecino(v);
  },
  // Hablar: lo primero que dice, el encargo y si lo aceptas
  async hablaVecino(v) {
    const { m, q, act: a, E } = v, h = this.hero.position; this.mode = 'choice'; this.heroSpd = 0; this.sinEtiquetas(); this.destino = null;
    if (q.escena === 'pesca') { await this.dueloVecino(v); return; }
    if (E.ayuda && !v.para) { const ok = await this.ui.modal(`<h2>Está malherida</h2><p class="lan">Tu equipo puede prestarle fuerzas: cada una de tus criaturas pierde un 10% de su vida.</p><button class="go" data-v="si" data-k="1" data-enter>Ayudarla</button><button class="lnk" data-v="no" data-k="Escape">Ahora no</button>`, 0, 'enc'); if (ok !== 'si') { this.mode = 'explore'; return; } this.pagaVida(.1); await this.wait(.3); snd('curar'); const c = v.crias[0]; if (c) { this.fx.pillar(c.pos, .5, 'planta', 40); c.flash = 1; c.squash(.6, 1.5); } }
    if (E.corre && !v.para) { const c = v.crias[0]; if (c) { c.y = 0; c.squash(1.3, .7); this.ui.float(c.top, '!', '#ffe08a'); this.fx.ring(c.pos, 1.4, 'luz'); } a.y = 0; snd('atrapa', { gain: .6 }); } if (E.duerme && !v.para) { a.rot = 0; a.y = 0; a.squash(.6, 1.5); this.ui.float(a.top, '!', '#ffe08a'); }
    q.para = v.para = true; if (q.escena === 'excava') { a.y = 0; q.libre = true; } a.face(h.clone().sub(a.pos).dot(RIGHT)); a.pose('manda'); await this.wait(.35);
    await dialogo(this, m.vecino, q.dicho ? m.pide.slice(-1) : [...m.encuentro, ...m.pide]); q.dicho = true; const si = await cartaMision(this, m, donDe(m, this.D.dones) ?? m.premio); if (!si) { this.puntoVecino(v, true); this.mode = 'explore'; return; }
    this.activasDe(m)[m.id] = nueva(); this.save(); snd('mejora'); a.pose('derrota'); this.fx.ring(a.pos, 2, 'luz'); avisoMision(this, m, m.pasos[0], 0); this.ensenaAviso('misiones', 'Misión apuntada. La tienes en el Diario de misiones, en el menú o con la tecla N.'); await this.wait(.7); this.seVa(v); this.mode = 'explore';
  },
  seVa(v) { v.sale = true; v.q.ido = true; this.puntoVecino(v, false); this.sinEtiquetas(); if (v.q.choque) v.q.choque.r = -9; const A = [v.act, ...v.crias]; this.fx.dust(v.act.pos, 14, 1.8); this.tween(.8, t => { for (const a of A) { a.dis = t; a.y = t * .5; } }).then(() => { A.forEach(a => a.dispose()); if (this.vecino === v) this.vecino = null; }); },

  // ---------- el duelo de la misión grande: sale del agua la criatura más fuerte de su tipo que quepa en la planta
  async dueloVecino(v) {
    const { m, act: a } = v, R = this.run; await dialogo(this, m.vecino, ['Chsss. Ahí está. ¿Ves la sombra? No es una piedra. Las piedras no te miran.', 'Yo la llamo y tú la aguantas. ¿Lista tu gente?'].map(t => t.replace('¿Lista tu gente?', this.team.length > 1 ? '¿Estáis todos?' : '¿Estás?')));
    const ok = await this.ui.modal('<h2>La Abuela del Río</h2><p class="lan">Es bastante más dura que lo que ronda por esta planta. Si pierdes, se acaba la partida, como en cualquier combate.</p><button class="go" data-v="si" data-k="1">¡Que salga!</button><button class="lnk" data-v="no" data-k="Escape" data-enter>Me preparo antes</button>', 0, 'enc'); if (ok !== 'si') { this.mode = 'explore'; return; }
    const Q = this.censo, t = this.tramo, tipo = m.pasos.find(p => p.si?.tipo)?.si.tipo, L = Object.keys(Q).filter(id => Q[id].tipos.includes(tipo) && Q[id].rareza !== 'jefe' && this.cabe(id)), id = aTono(L, Q, t, 6).sort((x, y) => t.total(Q[y]) - t.total(Q[x]))[0]; if (!id) { this.mode = 'explore'; return; } await necesita([id]);
    const c = this.mk(id, this.nivelSala() + 2, { multVida: 2.1 * this.dureza(), multAtaque: 1.1 * this.brio(), marca: this.D.marcas.lista[0].id }); this.sorteaShiny([c]); await necesita([traje(c)]); this.mode = 'trans'; a.pose('manda'); for (let i = 0; i < 3; i++) { snd('derrumbe', { rate: 1.5 }); this.fx.ring(v.p, 1.4 + i * .5, 'agua', .5); this.fx.burst(v.p.clone().setY(.2), 26 + i * 16, 'agua', 3 + i, { up: 2 + i }); this.gfx.shake = .08 + i * .07; await this.wait(.45); }
    snd('encuentro'); this.gfx.flash = .4; this.gfx.flashC = [.6, .9, 1]; const f = this.foe = this.spawnAct(traje(c)); f.pos.copy(v.p); f.flash = 1; f.squash(.4, 1.8); f.home = f.pos.clone(); this.foes = [f]; this.foeT = [c]; this.fx.burst(v.p.clone().setY(1), 110, 'agua', 6, { up: 4, l: 1 }); this.ui.banner('La Abuela del Río', 'Cuarenta años esperando', tipo, true); await this.wait(1.5); this.visto(); this.nuevas = null; this.tr = null; this.clear = false; this.mode = 'explore';
    await this.fight(false); if (this.run !== R || this.lastRes?.why !== 'win' && !this.lastRes?.caught?.length) { if (this.run === R) this.clear = true; return; } this.suceso('duelo'); if (this.vecino === v && !v.act.off) this.seVa(v); else v.q.ido = true;
  },

  // ---------- la red de toperas: de la entrada a la tienda
  ponTunel(s, r) {
    const R = this.run, t = R.mapa.piso.salas.find(q => q.tipo === 'tienda'); if (!this.favor('tunel') || !t || R.planta === R.desde) return; const p = this.huecoVecino(s, r, 1.1); if (!p) return; const o = pieza('tunel'); o.g.position.copy(p); r.group.add(o.g); r.colliders.push({ x: p.x, z: p.z, r: .7 }); this.luz(r, p.clone().setY(1.2), [1.1, .8, .4], 3.4, .8, 2);
    (R.puntos[s.id] ||= []).push({ p, y: 2, cerca: 2, lejos: 7, fijo: true, html: c => `${icon('tierra', '#dcb468', 2)}<b>Túnel de toperas</b>${c ? '<span>sale en la tienda</span>' : ''}`, go: async () => { this.fx.dust(p, 20, 2); snd('derrumbe', { gain: .5 }); await this.viajar(t.id, true); this.fx.dust(this.hero.position, 24, 2.4); } });
  }
};
