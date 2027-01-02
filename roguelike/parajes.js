// OJO, DESTRIPA: lo que pasa en los lugares legendarios de Akari, las criaturas errantes y la sombra del Hardcore. Reglas y textos, en lugares.js; las salas, en escenario/parajes.js.
// La grieta, el paso de una sala a otra y la máquina de cápsulas son las de camara.js; el combate a la medida, el de santuarios.js.
// Son métodos de Game (se añaden a su prototipo en game.js).
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { encuentro } from './equilibrio.js';
import { traje } from '../criaturas/trajes.js';
import { deSuNivel } from './trueques.js';
import { icon } from '../interfaz/icons.js';
import * as escena from '../escenario/parajes.js';
import { deUV, aUV } from '../escenario/santuarios.js';
import { easeOut, rng } from '../nucleo/util.js';
import { LUGARES, PASIVAS, DE_ERRANTES, RED, nuevo, enPlanta, empiezaSolo, melodia, nota, cuevas, isla, nuevoMar, salidas, sentido, giraCaracola, faroles, gira, enHora, HORAS, sueltas, erranteDe, asalta, premiosErrante, apunta, equipoSombra, esperaSombra } from './lugares.js';
import { LEYENDAS, PASIVAS as DE_LEYENDAS, pasaPorAqui, seTira } from './leyendas.js';
import { snd, callaMusica } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const SOMBRA = 'sombra';

export const Parajes = {
  // ---------- qué hay en cada planta
  // La criatura con un número, sin contar formas. null si el juego o el mod no la tienen
  conNumero(n) { return Object.keys(this.D.criaturas).find(i => this.D.criaturas[i].num === n && !this.D.criaturas[i].formaDe && !this.D.criaturas[i].varianteDe) ?? null; },
  bestias() { return (this.D.piso.lugares?.salas.torre.numeros ?? []).map(n => this.conNumero(n)); },
  hayLugar(id) { return id === 'torre' ? this.bestias().every(Boolean) : !!this.aveDe(id); },
  // Lo que se esconde en esta planta, para ponOrigen (camara.js)
  lugaresAqui() { const o = this.run.lugares ??= nuevo(), K = this.D.piso.lugares, L = enPlanta(K, o, this.planta.id).filter(id => this.hayLugar(id)).map(id => ({ que: 'lugar', lugar: id })); if (esperaSombra(K, o, this.region, this.planta.id, this.enHardcore)) L.push({ que: SOMBRA }); return L; },
  // Al llegar a una planta. Con la primera medalla de la región se despierta a las errantes sin tener que buscar nada; en las siguientes, se avisa de que hay una cerca
  async llegaLugares() {
    const o = this.run.lugares, K = this.D.piso.lugares; if (!K || !o || this.enPrimera) return; const R = this.run, id = this.archipielago ? null : empiezaSolo(K, o, this.puesto);
    if (id && this.hayLugar(id)) { this.mode = 'trans'; snd('sacudida', { gain: .6 }); this.gfx.shake = .25; this.diceHeroe('El suelo tiembla. ¡Algo arde ahí al lado!', 2); await this.wait(2); return this.run === R && this.entraLugar(id); }
    if (this.errante) this.diceHeroe(this.tocaAsalto ? 'Se oye un rugido lejano. Una de las errantes me sigue la pista' : 'Huele a tormenta. Una de las errantes descansa junto a la hoguera', 3.5);
  },
  // Si esa grieta tiene que esperar a otra hora, lo que dice
  grietaCerrada(q) { const f = q.lugar && LUGARES[q.lugar].fases; return f && this.fase && !f.includes(this.fase.id) ? LUGARES[q.lugar].cerrado : ''; },
  // Los que se ven tienen un arco en medio de la sala. Al fondo, para que no tape nada
  ponPortal(q, s, r) {
    const L = this.run.puntos[s.id] ??= []; let p = null, m = -1e9; const R = rng(s.semilla + 77); for (let i = 0; i < 400; i++) { const x = R.r(-s.w, s.w), z = R.r(-s.h, s.h); if (!r.free(x, z, 1.35) || r.doors.some(d => Math.hypot(d.pos.x - x, d.pos.z - z) < 3.2) || L.some(c => Math.hypot(c.p.x - x, c.p.z - z) < 3) || Math.hypot(this.hero.position.x - x, this.hero.position.z - z) < 2.5) continue; const d = -(x + z) - Math.abs(x - z) * .25; if (d > m) { m = d; p = V(x, 0, z); } }
    if (!p) return false; const Q = LUGARES[q.lugar]; q.en = s.id; q.p = p; q.portal = escena.portal(r, p, q.lugar); L.push({ p: p.clone(), y: 3.2, cerca: 1.7, lejos: 7, fijo: true, vale: () => !q.hecha, html: () => `${icon(Q.icono, Q.color, 2)}<b>${Q.nombre}</b><span>entrar</span>`, go: () => { if (this.mode === 'explore') { this.vieneDe = q; this.entraLugar(q.lugar, q); } } }); this.puntos = L; return true;
  },

  // ---------- entrar y salir
  async entraLugar(id, q = null) {
    const Q = LUGARES[id], S = Q.salas.map((_, i) => escena.salaLugar(id, i, this.run.seed)); this.meteSalas(S, q); if (id === 'torre') necesita(this.bestias()); else necesita([this.aveDe(id)]); callaMusica(); await this.pasaA(S[0].id, deUV(0, -3.6)); if (!this.enCamara) return;
    if (id === 'remolino') this.posa(deUV(...isla(RED.inicio))); this.ui.banner(Q.nombre, Q.entrada, Q.rampa, true); await this.wait(1.4); if (q?.leida || !this.enCamara) return; if (q) q.leida = true; this.mode = 'choice'; await this.ui.lee({ titulo: Q.lee[0], texto: Q.lee[1] }, { color: Q.color }); this.mode = 'explore';
  },
  cuerdaLugar(s, S) { return { p: S.sale.clone().addScaledVector(BACK, -1.6), y: 0, cerca: 3.4, lejos: 3.4, vale: h => lejos(h, S.sale) < 1.4, mudo: true, html: () => `${icon('escalera', '#e8e0d0', 2)}<b>Una cuerda</b><span>volver por donde has venido</span>`, go: () => this.dejaCamara(false) }; },
  monta_lugar(s, r) { r.encuadre = [7.2, 7.4]; this.base = .9; if (s.ultima && s.lugar !== 'torre') return this.montaArena(s, r, s.lugar); this['lugar_' + s.lugar](s, r); },

  // ---------- la pagoda: escuchar y repetir
  lugar_pagoda(s, r) {
    const S = r.S = escena.pagoda(r, s), M = melodia(this.run.seed, s.piso), T = [.75, .9, 1, 1.2, 1.35]; let van = 0, sonando = false, fin = false, empieza = 1.1; r.e = () => ({ M, van });
    const suena = (i, g = .8) => { const q = S.campanas[i]; q.k = 1; snd('curar', { gain: g, rate: T[i] * .7 }); snd('reliquia', { gain: g * .25, rate: T[i] }); this.fx.ring(q.p, 1, 'luz', .7); };
    const toca = async () => { if (sonando || fin) return; sonando = true; van = 0; await this.wait(.4); for (const i of M) { if (this.room !== r) return; suena(i); await this.wait(.75); } sonando = false; };
    this.run.puntos[s.id] = [this.cuerdaLugar(s, S), { p: S.gong, y: 2.2, cerca: 1.5, lejos: 4, vale: () => !sonando && !fin, html: () => `${icon('duda', '#ffd06a', 2)}<b>Gong</b><span>volver a oírla</span>`, go: () => { snd('golpe', { gain: .5, rate: .5 }); this.fx.ring(S.gong, 2.4, 'luz', .8); toca(); } },
      this.cruce(S.sube, () => fin && r.subible, () => this.pasaA(`origen_pagoda_${s.piso + 1}`, deUV(0, -3.6))),
      ...S.campanas.map((q, i) => ({ p: q.p, y: 2.7, cerca: 1.45, lejos: 0, vale: () => !sonando && !fin, html: () => `<b>Campana ${i + 1}</b><span>tocar</span>`, go: () => {
        suena(i, 1); this.gfx.shake = .04; const x = nota(M, van, i); if (x === 'mal') { if (van) snd('quemadura', { gain: .4 }); van = 0; sonando = true; snd('ui_error', { delay: .3 }); this.diceHeroe('No era esa. A escuchar otra vez', 1.8); return this.wait(1.3).then(() => { sonando = false; if (this.room === r) toca(); }); }
        const f = S.fuegos[van++]; snd('llamarada', { gain: .45, delay: .1 }); this.fx.burst(f.p.clone(), 24, 'fuego', 2.4, { up: 1.8 }); if (x !== 'abre') return; fin = true; snd('puerta', { delay: .5 }); this.gfx.shake = .2; this.wait(.5).then(() => { S.abierta = true; return this.wait(1); }).then(() => { r.subible = true; if (this.room === r) { snd('golpe', { rate: .7 }); this.fx.dust(S.sube, 24, 2.2); this.diceHeroe(s.piso < 2 ? 'Ha bajado una escalera' : 'Se oye un batir de alas arriba', 2.4); } });
      } }))];
    r.tick = dt => { S.tick(dt, van); S.fuegos.forEach((q, i) => { if (i < van && Math.random() < dt * 26) this.fx.flame(q.p, .24, 1, 'fuego', .55); }); if (empieza > 0 && this.mode === 'explore' && (empieza -= dt) <= 0) toca(); };
  },

  // ---------- las cuevas: el agua decide
  lugar_remolino(s, r) {
    const P = cuevas(this.run.seed), S = r.S = escena.remolino(r, s, P), h = this.hero.position; let e = nuevoMar(), queja = -9, fin = false; r.e = () => e; r.P = P; r.encuadre = [7.8, 7.6]; r.recto = true; // con el dedo se va derecho a donde se toca, aunque haya agua en medio: es la corriente quien cruza
    this.run.puntos[s.id] = [this.cuerdaLugar(s, S), ...['a', 'b'].map(k => ({ p: S.caracolas[k].p, y: 1.8, cerca: 2, lejos: 0, vale: () => P.caracolas[k] === e.en && !fin, html: () => `${icon('agua', k === 'a' ? '#ff8a6a' : '#ffd84a', 2)}<b>Caracola ${k === 'a' ? 'coral' : 'dorada'}</b><span>dar la vuelta a sus corrientes</span>`, go: () => { e = giraCaracola(P, e); S.caracolas[k].t = 1; snd('potenciar', { gain: .5, rate: .7 }); snd('sacudida', { gain: .3 }); this.gfx.shake = .1; this.fx.ring(S.caracolas[k].p, 3, 'agua', .8); } }))];
    const lleva = async ({ k, a }) => {
      this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; const o = h.clone(), m = deUV(...isla(a)), giro = this.hero.rotation.y; snd('fallo', { rate: .6, gain: .6 }); this.fx.burst(o.clone().setY(.3), 18, 'agua', 2.4, { up: 1.2 }); let n = 0;
      await this.tween(.85, t => { h.lerpVectors(o, m, t * t * (3 - 2 * t)); h.y = -.25 * Math.sin(t * Math.PI); this.hero.rotation.y = giro + Math.sin(t * Math.PI) * .7; if (t * 14 > n) { n++; this.fx.p(h.x, .25, h.z, { vx: Math.random() - .5, vz: Math.random() - .5, vy: 1, l: .5, s: 4, s2: 1, ramp: 'agua', g: -3 }); } }); h.y = 0; this.hero.rotation.y = giro; e = { ...e, en: a }; this.posa(m); r.van = k;
      if (a !== RED.meta) { const c = ['a', 'b'].find(c => P.caracolas[c] === a), q = c && S.caracolas[c].p; if (q) this.hero.rotation.y = Math.atan2(q.x - m.x, q.z - m.z); snd('golpe', { gain: .3, rate: 1.3 }); this.mode = 'explore'; return; }
      fin = true; snd('huida', { rate: .5 }); this.diceHeroe('¡Esto tira hacia abajo!', 1.4); await this.tween(1.3, t => { const w = t * t * 14, l = 1.1 * (1 - t); h.set(m.x + Math.cos(w) * l, -1.6 * t * t, m.z + Math.sin(w) * l); this.hero.rotation.y = -w; if (Math.random() < .7) this.fx.p(m.x + Math.cos(-w) * 1.2, .2, m.z + Math.sin(-w) * 1.2, { vy: 1.4, l: .5, s: 4, s2: 1, ramp: 'agua', g: -3 }); }); await this.pasaA('origen_remolino_1', deUV(-3.2, -1.2), [.3, .8, 1.2]);
    };
    r.tick = dt => {
      S.tick(dt, this.time, e); if (this.destino?.p && lejos(this.destino.p, h) < .3) this.destino = null; if (fin || this.mode !== 'explore' || this.heroSpd < .2) return; const [cu, cv] = isla(e.en), [u, v] = aUV(h), du = u - cu, dv = v - cv, alto = Math.abs(dv) > Math.abs(du), d = alto ? dv : du, borde = escena.ROCA - .5; if (Math.abs(d) < borde || Math.abs(alto ? du : dv) > escena.ROCA - .2) return;
      const f = V(Math.sin(this.hero.rotation.y), 0, Math.cos(this.hero.rotation.y)), hacia = f.dot(alto ? BACK : RIGHT) * Math.sign(d); if (hacia < .6) return; const va = q => { const [x, y] = isla(q); return alto ? x === cu && Math.sign(y - cv) === Math.sign(d) : y === cv && Math.sign(x - cu) === Math.sign(d); }, sale = salidas(P, e).find(q => va(q.a)); if (sale) return lleva(sale);
      if (P.corrientes.some(q => { const [de, a] = sentido(q, e); return a === e.en && va(de); }) && this.time - queja > 2.5) { queja = this.time; this.destino = null; snd('ui_error', { gain: .3 }); this.diceHeroe('La corriente viene en contra', 1.6); this.fx.burst(h.clone().setY(.3), 10, 'agua', 1.6, { up: 1 }); }
    };
  },

  // ---------- la torre: tres montones de ceniza
  lugar_torre(s, r) {
    const S = r.S = escena.torre(r, s), leidos = new Set(), T = ['Al apartar la ceniza saltan chispas. Algo late debajo, muy deprisa.', 'Quema. No como quema un fuego viejo: como si alguien respirara.', 'Está fría y húmeda, en mitad de una torre quemada. El agua sube en vez de caer.'];
    this.run.puntos[s.id] = [{ ...this.cuerdaLugar(s, S), go: () => this.diceHeroe('Algo late bajo la ceniza. No me voy sin saber qué es', 2.5) }, ...S.montones.map((q, i) => ({ p: q.p, y: 1.5, cerca: 1.7, lejos: 5, vale: () => !leidos.has(i), html: () => `${icon('quemado', '#ff8a5a', 2)}<b>Un montón de ceniza</b><span>apartarla</span>`, go: async () => {
      this.mode = 'choice'; await this.ui.lee({ titulo: 'Un montón de ceniza', texto: T[i] }, { color: ['#ffe05a', '#ff7a3c', '#6ac8ff'][i] }); leidos.add(i); q.on.visible = true; snd('llamarada', { gain: .5 }); this.fx.burst(q.p.clone().setY(.4), 40, escena.BESTIAS[i].r, 3, { up: 2 }); this.gfx.shake = .1 * leidos.size; this.mode = 'explore'; if (leidos.size === 3) this.sueltaBestias(s, r, S);
    } }))];
    r.tick = dt => { S.tick(dt); if (Math.random() < dt * 12) this.fx.p((Math.random() - .5) * 11, .2, (Math.random() - .5) * 11, { vy: 1, l: 2.4, s: 3, s2: 1, ramp: 'fuego', sw: 2 }); S.montones.forEach((q, i) => { if (q.on.visible && Math.random() < dt * 16) this.fx.flame(q.p.clone().setY(.5), .4, 1, escena.BESTIAS[i].r, .7); }); };
  },
  async sueltaBestias(s, r, S) {
    const g = this.gfx, h = this.hero.position, ids = this.bestias(), D = this.D.criaturas, o = this.run.lugares; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null; this.sinEtiquetas(); this.ui.tip(''); await necesita(ids); await this.wait(.6); snd('sacudida', { gain: .7 }); this.tween(1.6, t => { g.shake = .1 + t * .25; }); this.diceHeroe('La torre entera está temblando', 1.6); const t0 = g.target.clone(), m = deUV(0, .6, .5); await this.tween(1.5, t => { g.target.lerpVectors(t0, m, easeOut(t)); });
    const A = []; for (const [i, id] of ids.entries()) { const q = S.montones[i], b = escena.BESTIAS[i], a = this.spawnAct(id); a.pos.copy(q.p); a.dis = 1; if (a.big) a.agranda(.6); a.face(i === 2 ? -1 : 1); A.push(a); snd(['chispazo', 'llamarada', 'huida'][i]); g.flash = .7; g.flashC = [[1, .95, .5], [1, .55, .2], [.45, .8, 1]][i]; this.fx.burst(q.p.clone().setY(.8), 70, b.r, 5, { up: 2 }); q.g.visible = false; await this.tween(.5, t => { a.dis = 1 - t; a.alza = Math.sin(t * Math.PI) * 1.2; }); a.alza = 0; a.squash(1.3, .7); await this.wait(.35); }
    this.ui.banner('Las tres han despertado', ids.map(i => D[i].nombre).join(' · '), 'fuego', true); await this.wait(1.6); for (const a of A) a.squash(.8, 1.25); snd('jefe_carga', { gain: .6 }); await this.wait(.8);
    // Se marchan cada una por un lado. Se apunta antes de verlo, por si se cierra el juego
    sueltas(o, ids); if (!o.hechos.includes('torre')) o.hechos.push('torre'); const va = [deUV(-13, 5), deUV(1, 15), deUV(13, 5)]; await Promise.all(A.map(async (a, i) => { await this.wait(i * .28); const p = a.pos.clone(); snd('huida', { rate: 1 + i * .1 }); await this.tween(.8, t => { a.pos.lerpVectors(p, va[i], t * t); a.alza = Math.sin(t * Math.PI) * 3; if (Math.random() < .7) a.ghost([0xffe05a, 0xff7a3c, 0x6ac8ff][i]); }); a.dispose(); }));
    g.shake = 0; await this.wait(.4); this.mode = 'choice'; await this.ui.modal(`<h2>Tres criaturas errantes</h2><p>${ids.map(i => esc(D[i].nombre)).join(', ').replace(/, ([^,]*)$/, ' y $1')} vagan ahora por las islas.</p><p>En cada planta que te quede aparecerá una: en unas te asalta tras vencer a un entrenador, y en otras espera junto a la hoguera. Escapan a las pocas rondas, pero conservan las heridas: si vuelves a cruzarte con una, tendrá la vida que le dejaste. Si vences a una, reconocerá tu fuerza y te dejará una cápsula. También se pueden capturar.</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`);
    await this.dejaCamara(); this.save(); this.open();
  },

  // ---------- el santuario: cuatro faroles que se arrastran unos a otros
  lugar_santuario(s, r) {
    const S = r.S = escena.santuario(r, s); let e = faroles(this.run.seed), fin = false, hora = -1; r.e = () => e; const K = this.D.regiones, F = K.ciclo.fases;
    // La luz de la sala es la del último farol que has girado
    const luz = i => { hora = i; const f = F.find(q => q.id === HORAS[i]); if (this.pv && f) this.pv.tinte = { sunC: f.sol, aT: f.arriba, aB: f.abajo, s1: f.abajo, s2: f.arriba }; }; r.alSalir = () => this.ponFase();
    this.run.puntos[s.id] = [this.cuerdaLugar(s, S), ...S.faroles.map((q, i) => ({ p: q.p, y: 2.9, cerca: 1.7, lejos: 0, vale: () => !fin, html: () => `${icon(F.find(f => f.id === HORAS[e[i]])?.icono ?? 'luz', F.find(f => f.id === HORAS[e[i]])?.color ?? '#ffffff', 2)}<b>${F.find(f => f.id === HORAS[e[i]])?.nombre ?? HORAS[e[i]]}</b><span>girar</span>`, go: () => {
      e = gira(e, i); q.k = 1; S.faroles[(i + 1) % 4].k = .8; luz(e[i]); snd('ui_confirmar', { rate: .6 + e[i] * .15 }); snd('muro', { gain: .3 }); this.fx.ring(q.p, 1.4, 'luz', .6); if (!enHora(e)) return; fin = true; this.mode = 'trans'; this.heroSpd = 0; (async () => {
        await this.wait(.7); for (let k = 0; k < 4; k++) { luz(k); snd('curar', { rate: .7 + k * .18 }); this.fx.burst(S.faroles[k].p.clone().setY(1.8), 30, 'luz', 3, { up: 1.5 }); await this.wait(.5); } snd('juramento'); this.diceHeroe('Son las cuatro horas a la vez', 1.8); this.gfx.shake = .15; await this.tween(1.4, t => { this.gfx.flash = t * .7; this.gfx.flashC = [.85, 1, .7]; if (Math.random() < .8) this.fx.p((Math.random() - .5) * 9, .2, (Math.random() - .5) * 9, { vy: 2.4, l: 1.4, s: 4, s2: 1, ramp: 'planta', sw: 2 }); }); await this.pasaA('origen_santuario_1', deUV(-3.2, -1.2), [.8, 1, .7]);
      })();
    } }))]; r.tick = dt => { S.tick(dt, e); if (Math.random() < dt * 9) this.fx.p((Math.random() - .5) * 13, .1, (Math.random() - .5) * 13, { vy: .8, l: 3, s: 3, s2: 1, ramp: 'planta', sw: 2.5 }); }; luz(e[0]);
  },

  // ---------- el encuentro
  montaArena(s, r, id) {
    const S = r.S = escena.arena(r, s, id), Q = LUGARES[id], ra = Q.rampa, bicho = this.aveDe(id); this.base = 1; delete r.encuadre; this.run.puntos[s.id] = []; let empieza = false;
    r.tick = dt => { if (Math.random() < dt * 12) this.fx.p((Math.random() - .5) * 13, .2, (Math.random() - .5) * 13, { vy: id === 'remolino' ? 1.6 : 1, l: 2.4, s: 3, s2: 1, ramp: ra, sw: 2 }); if (!empieza && this.mode === 'explore' && r.quien) { empieza = true; this.presentaLugar(s, r, S); } };
    necesita([bicho]).then(() => { if (this.room !== r) return; const a = r.quien = this.spawnAct(bicho); a.pos.copy(S.ave); a.alza = 3.4; a.face(-1); if (a.big) a.agranda(.75); this.aparece(a); });
  },
  async presentaLugar(s, r, S) {
    const id = s.lugar, Q = LUGARES[id], a = r.quien, g = this.gfx, h = this.hero.position, D = this.D.criaturas[a.id]; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null; s.paso = 3; const suyo = this.equipoAve(id), t0 = g.target.clone(), t1 = deUV(0, .8, .6); this.posa(deUV(-3.2, -1.2)); this.hero.rotation.y = Math.atan2(RIGHT.x, RIGHT.z); snd('jefe_carga', { gain: .5 });
    this.ui.banner(esc(D.nombre), Q.entrada, D.tipos[0], true); await this.tween(1.5, t => { g.target.lerpVectors(t0, t1, easeOut(t)); a.alza = 3.4 + (S.alto - 3.4) * easeOut(t); if (Math.random() < .6) this.fx.burst(a.mid, 2, Q.rampa, 2); }); a.squash(1.3, .7); snd('derrumbe_fuerte', { gain: .5 }); g.shake = .35; g.flash = .5; g.flashC = [1, 1, .9]; this.fx.ring(a.pos, 3, Q.rampa); this.fx.dust(a.pos, 30, 4);
    const T = this.foeT = await suyo; await this.wait(.9); this.entraEnCombate(r, a); return this.fight(false);
  },
  entraEnCombate(r, a) { this.foe = a; this.foes = [a]; this.tr = null; this.visto(); this.nuevas = null; this.clear = false; r.quien = null; for (const q of this.allies) { q.vis = true; q.flash = 1; this.fx.burst(q.mid, 24, 'luz', 2.4); } this.mode = 'explore'; },
  // Vencida: se marcha, queda desbloqueada para siempre y deja una cápsula y una pasiva
  async premiaLugar(s, r) {
    const id = s.lugar, K = this.D.piso.lugares, W = K.salas[id], Q = LUGARES[id], o = this.run.lugares, g = this.gfx, h = this.hero.position, S = r.S, bicho = this.aveDe(id), D = this.D.criaturas[bicho], p = S.ave.clone(); this.mode = 'trans'; this.heroSpd = 0; if (!o.hechos.includes(id)) o.hechos.push(id); const estrena = this.abreLegendario(bicho);
    const a = this.spawnAct(bicho); a.pos.copy(p); a.alza = S.alto; if (a.big) a.agranda(.75); a.face(-1); this.aparece(a); const t0 = g.target.clone(), m = p.clone().lerp(h, .4).setY(1.4); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); await this.tween(.7, t => { g.target.lerpVectors(t0, m, easeOut(t)); }); a.squash(1.2, .85); this.ui.banner(esc(D.nombre), 'Reconoce tu fuerza', D.tipos[0], true); await this.wait(1.6);
    this.ui.banner(esc(D.nombre), Q.salida, D.tipos[0], true); snd('huida', { rate: .8 }); snd('reliquia', { gain: .6 }); const y0 = a.alza, RA = id === 'pagoda' ? ['fuego', 'electrico', 'planta', 'agua', 'psiquico'] : [Q.rampa]; let k = 0; await this.tween(2, t => { a.alza = y0 + t * t * 9; a.dis = Math.max(0, t * 1.8 - .8); this.fx.burst(a.mid, 2, RA[k++ % RA.length], 2, { l: 1.1 }); }); a.dispose();
    await this.maquina({ menos: W.numero, pasiva: () => ({ id: Q.pasiva, ...PASIVAS[Q.pasiva] }), ivs: K.ivs, extra: K.extra, prefiere: i => this.D.criaturas[i].tipos.some(t => W.tipos.includes(t)) ? K.preferencia : 1 });
    await this.dejaCamara(); this.ui.hud(); if (estrena) { this.mode = 'choice'; snd('mejora'); await this.ui.modal(`<h2>Has desbloqueado a ${esc(D.nombre)}</h2><div class="nace">${this.ui.dibujo(bicho)}</div><p>Desde ahora puede salir en las máquinas de cápsulas, en esta partida y en todas las que vengan. No aparece en la hierba ni se hereda.</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`); } this.save(); this.open();
  },
  // Perder no acaba la partida, salvo en Hardcore: despiertas en la entrada y en esta partida ya no se abre
  async caeLugar() {
    const id = this.sala.lugar, Q = LUGARES[id], n = esc(this.D.criaturas[this.aveDe(id)].nombre); this.run.lugares.perdidos.push(id); this.mode = 'trans'; this.gfx.sat = .3; await this.wait(.6); this.ui.banner(`${n} ha podido contigo`, 'Se marcha sin mirar atrás', Q.rampa, true); await this.wait(1.4); this.reponVivas(this.D.piso.aves.combate.derrota); this.clearActors(); this.foeT = this.nuevas = null; this.antes = null; this.lampMul = 1; this.gfx.dim = this.base = 1; this.followers(); await this.dejaCamara(); this.gfx.sat = 1.08; this.mode = 'choice';
    await this.ui.modal(`<h2>Despiertas en la entrada</h2><p>${Q.nombre} se ha cerrado. En esta partida ya no se va a volver a abrir; en la próxima, te estará esperando.</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`); this.ui.hud(); this.open();
  },

  // ---------- las errantes
  // Una por planta y no más, para que no se haga pesado: en una te asalta tras un entrenador y en la siguiente espera en la hoguera (esperaHoguera). No sale en la hierba: no quita ninguna captura
  // Dónde estás para ellas: la planta y, entre islas, también la visita
  get aquiErrante() { return this.archipielago ? `${this.planta.id}:${this.run.viajes || 0}` : this.planta.id; },
  get tocaAsalto() { return this.archipielago ? seTira(this.run.viajes || 0) : asalta(this.puesto); },
  get errante() { const R = this.run, o = R?.lugares; if (!o || !this.D.piso.lugares || this.enPrimera || this.enCamara || this.planta.torre) return null; if (this.archipielago && !pasaPorAqui(R.seed, R.viajes || 0)) return null; const id = erranteDe(o, R.seed + R.planta * 101 + (R.viajes || 0) * 7, this.aquiErrante); return id && this.D.criaturas[id] ? id : null; },
  equipoErrante(id) { const T = encuentro(this, { prof: 99 }, { i: this.recorrido.i, nivelExtra: this.riesgo('nivel_rival'), dureza: this.dureza(), brio: this.brio(), cuantos: 1, legendaria: id }); if (T[0].id !== id) return null; this.marcaErrante(T[0]); this.sorteaShiny(T); return T; },
  comoSigue(id) { const v = this.run.lugares.errantes[id].vida; return v < 1 ? `Sigue herida: le queda un ${Math.max(1, Math.round(v * 100))}% de vida` : ''; },
  retaErrante(a, T) { this.foeT = T; this.foes = [a]; this.foe = a; this.tr = null; this.visto(); this.mode = 'explore'; return this.fight(false); },
  // En la hoguera, a la vista: vas a por ella cuando quieras, o la dejas. También espera aquí si en una planta de asalto has esquivado a todos los entrenadores. Por la hoguera se pasa siempre
  async ponErrante(s, r) {
    const L = this.run.puntos[s.id] ||= []; for (let i = L.length - 1; i >= 0; i--) if (L[i].errante) L.splice(i, 1); const id = s.tipo === 'hoguera' && this.errante; if (!id) return; const R = this.run, T = this.equipoErrante(id); if (!T) return; await necesita(T.map(traje)); if (this.run !== R || this.room !== r || this.errante !== id || L.some(q => q.errante)) return;
    const h = this.hero.position; let p = null, m = -1e9; const az = rng(s.semilla + 53); for (let k = 0; k < 200; k++) { const x = az.r(-s.w, s.w), z = az.r(-s.h, s.h); if (!r.free(x, z, .7) || r.doors.some(d => Math.hypot(d.pos.x - x, d.pos.z - z) < 2) || L.some(c => Math.hypot(c.p.x - x, c.p.z - z) < 2.4)) continue; const d = Math.min(4, Math.hypot(h.x - x, h.z - z)) - Math.hypot(x, z) * .2; if (d > m) { m = d; p = V(x, 0, z); } } if (!p) p = this.enfrente(r, 2.4);
    const D = this.D.criaturas[id], ra = D.tipos[0], a = this.spawnAct(traje(T[0])); a.pos.copy(p); a.face(h.clone().sub(p).dot(RIGHT)); this.aparece(a); snd('jefe_carga', { gain: .35 }); this.fx.ring(p, 2, ra);
    L.push({ errante: true, p, y: 2.4, cerca: 1.9, lejos: 8, vale: () => !a.off && this.errante === id, html: () => `${icon(ra, '#ffd06a', 2)}<b>${esc(D.nombre)}</b><span>${this.comoSigue(id) || 'pelear'}</span>`, go: () => { if (this.mode === 'explore') return this.retaErrante(a, T); } }); this.puntos = L;
  },
  // Al vencer a un entrenador
  async asaltoErrante() {
    const R = this.run, s = this.sala, id = this.mode === 'explore' && this.tocaAsalto && this.errante; if (!id) return; const T = this.equipoErrante(id); if (!T) return;
    this.mode = 'trans'; this.heroSpd = 0; this.destino = this.dash = this.ptr = null; this.hero.visible = true; this.sinEtiquetas(); this.ui.tip(''); const vivo = () => this.run === R && this.sala === s, D = this.D.criaturas[id], ra = D.tipos[0], g = this.gfx; await necesita(T.map(traje)); if (!vivo()) return;
    snd('sacudida', { gain: .6 }); this.diceHeroe('¿Qué ha sido eso?', 1.2); await this.tween(1.1, t => { g.shake = .06 + t * .14; }); if (!vivo()) return;
    // Cae de un salto a un lado de tu personaje, donde haya suelo
    const h = this.hero.position, p = this.junto(h), a = this.spawnAct(traje(T[0])), lado = p.clone().sub(h).dot(RIGHT) < 0 ? -1 : 1, de = p.clone().addScaledVector(RIGHT, lado * 7); this.aparta(null, true); a.face(-lado); a.pos.copy(de); snd('huida', { rate: .8 });
    await this.tween(.55, t => { a.pos.lerpVectors(de, p, t); a.alza = Math.sin(t * Math.PI) * 2.6; if (Math.random() < .6) this.fx.burst(a.mid, 2, ra, 1.5); }); if (!vivo()) return; a.alza = 0; a.home = p.clone(); a.squash(1.3, .7); g.flash = .5; g.flashC = [1, 1, .9]; g.shake = .35; snd('derrumbe_fuerte', { gain: .5 }); this.fx.ring(p, 3, ra); this.fx.burst(a.mid, 50, ra, 4, { up: 2 }); this.fx.dust(p, 20, 3);
    this.ui.banner(esc(D.nombre), `¡Te asalta! ${this.comoSigue(id)}`, ra, true); await this.wait(1.3); if (!vivo()) return;
    return this.retaErrante(a, T);
  },
  marcaErrante(c) { const K = this.D.piso.lugares.errantes; c.errante = true; c.huyeEn = K.huye; if (this.archipielago) c.sinCaptura = true; for (const [k, m] of [['vidaMax', K.vida], ['atk', K.ataque], ['ate', K.ataque]]) c[k] = Math.round(c[k] * m); c.vida = c.vidaMax; return c; },
  // Al empezar el combate, con la vida que le quedaba
  heridas(T) { for (const c of T) if (c.errante) { const q = this.run.lugares.errantes[c.id]; if (q && !q.fuera) c.vida = Math.max(1, Math.round(c.vidaMax * q.vida)); } },
  apuntaErrantes(T, r) { for (const c of T) if (c.errante) { if (r.why !== 'lose') this.run.lugares.vista = this.aquiErrante; /* si pierdes y te levantas, sigue ahí */ const cogida = r.caught.includes(c), n = this.D.criaturas[c.id].nombre; apunta(this.run.lugares, c.id, r.why === 'lose' ? { vida: Math.max(1, c.vida), vidaMax: c.vidaMax } /* si caéis a la vez, no se va sin su premio */ : c, cogida); if (cogida) this.abreLegendario(c.id); else if (r.why !== 'lose' && c.vida > 0) this.ui.banner(esc(n), `Se ha escapado con un ${Math.max(1, Math.round(c.vida / c.vidaMax * 100))}% de vida`, this.D.criaturas[c.id].tipos[0], true); } },
  // Vencida, como las aves: vuelve en pie, reconoce tu fuerza y se marcha. Queda desbloqueada para siempre y deja una cápsula y su pasiva
  async premiaErrante(c) {
    const K = this.D.piso.lugares, o = this.run.lugares, D = this.D.criaturas[c.id], ra = D.tipos[0], g = this.gfx, h = this.hero.position, cual = DE_ERRANTES[K.salas.torre.numeros.indexOf(D.num)] ?? DE_ERRANTES[0], p = this.junto(h); this.mode = 'trans'; this.heroSpd = 0; this.destino = this.ptr = null;
    // Se apunta todo antes de enseñar nada
    const ley = this.archipielago ? this.mitos.vuela : null; if (ley) { if (!this.mitos.hechos.includes(ley)) this.mitos.hechos.push(ley); this.apuntaVisto(ley); } else if (!(o.ganadas ??= []).includes(cual)) o.ganadas.push(cual); const estrena = this.abreLegendario(c.id), a = this.spawnAct(traje(c)); a.pos.copy(p); a.face(p.clone().sub(h).dot(RIGHT) < 0 ? 1 : -1); this.aparece(a); const t0 = g.target.clone(), m = p.clone().lerp(h, .4).setY(1.2); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); await this.tween(.7, t => { g.target.lerpVectors(t0, m, easeOut(t)); }); a.squash(1.2, .85); snd('jefe_carga', { gain: .4 }); this.ui.banner(esc(D.nombre), 'Reconoce tu fuerza', ra, true); await this.wait(1.6);
    this.ui.banner(esc(D.nombre), 'Se marcha corriendo y deja algo en el suelo', ra, true); snd('huida', { rate: .8 }); snd('reliquia', { gain: .6 }); const lado = p.clone().sub(h).dot(RIGHT) < 0 ? -1 : 1; await this.tween(1.1, t => { a.pos.copy(p).addScaledVector(RIGHT, lado * t * t * 8); a.alza = Math.abs(Math.sin(t * Math.PI * 2)) * 1.4; a.dis = Math.max(0, t * 1.8 - .8); this.fx.burst(a.mid, 2, ra, 2, { l: .9 }); }); a.dispose();
    // La criatura, a la altura del equipo que llevas y a su nivel medio
    const nivel = Math.round(this.team.reduce((n, t) => n + t.nivel, 0) / this.team.length), P = K.errantes.premio, rangos = P && premiosErrante(P, this.D.criaturas, { equipo: this.team.map(t => t.id), raiz: i => this.prog.base(i), num: D.num, legendaria: i => this.legendarias.has(this.D.criaturas[i].num), abierta: i => this.legendarioAbierto(i), vale: i => deSuNivel(this.D, this.prog, i, nivel) });
    await this.maquina({ ...(rangos?.length ? { rangos, nivel } : {}), menos: D.num, pasiva: () => ley ? { id: LEYENDAS[ley].pasiva, ...DE_LEYENDAS[LEYENDAS[ley].pasiva] } : { id: cual, ...PASIVAS[cual] }, ivs: K.ivs, extra: K.extra, prefiere: i => this.D.criaturas[i].tipos.some(t => D.tipos.includes(t)) ? K.preferencia : 1 });
    this.ui.hud(); if (estrena) { this.mode = 'choice'; snd('mejora'); await this.ui.modal(`<h2>Has desbloqueado a ${esc(D.nombre)}</h2><div class="nace">${this.ui.dibujo(c.id)}</div><p>Desde ahora puede salir en las máquinas de cápsulas, en esta partida y en todas las que vengan.</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`); } this.save();
  },
  // Un sitio con suelo al lado de h, mejor hacia la derecha de la pantalla
  junto(h) { return [2.6, 2, 1.5].flatMap(d => Array.from({ length: 12 }, (_, k) => V(h.x + Math.cos(k * Math.PI / 6) * d, 0, h.z + Math.sin(k * Math.PI / 6) * d))).filter(q => this.room.free(q.x, q.z, .5)).sort((a, b) => b.dot(RIGHT) - a.dot(RIGHT))[0] ?? V(h.x, 0, h.z).addScaledVector(RIGHT, 2); },

  // ---------- la sombra: solo en Hardcore, en la última planta de cada región
  async entraSombra(q = null) { const s = escena.salaSombra(this.run.seed); this.meteSalas([s], q); callaMusica(); await this.pasaA(s.id, deUV(-3.2, -1.2)); },
  monta_sombra(s, r) {
    const S = r.S = escena.arena(r, s, SOMBRA), T = this.equipoDeSombra(); this.base = .7; r.spec.tr = SOMBRA; s.paso = 3; this.run.puntos[s.id] = []; const ids = necesita(T.map(c => c.id)); let empieza = false; r.tick = dt => { if (Math.random() < dt * 10) this.fx.p((Math.random() - .5) * 11, .2, (Math.random() - .5) * 11, { vy: .7, l: 2.4, s: 3, s2: 1, ramp: 'fantasma', sw: 2 }); if (empieza || this.mode !== 'explore') return; empieza = true; (async () => {
      this.mode = 'trans'; this.heroSpd = 0; await this.wait(.9); const f = this.tr = this.foe = new Trainer(this, SOMBRA); this.actors.add(f); f.pos.copy(S.ave); f.face(-1); snd('fallo', { rate: .4 }); this.fx.burst(f.pos.clone().setY(1), 60, 'fantasma', 3, { up: 1 }); this.aparece(f); this.ui.banner(esc(this.T[SOMBRA].nombre), this.T[SOMBRA].oficio, 'fantasma', true); await this.wait(1.7); await ids; this.foeT = T; this.visto(); this.nuevas = null; this.clear = false; for (const q of this.allies) { q.vis = true; q.flash = 1; } this.mode = 'explore'; return this.fight(false);
    })(); };
  },
  equipoDeSombra() {
    const K = this.D.piso.lugares.sombra, r = rng(this.run.seed + 4001), ids = equipoSombra(this.D.criaturas, this.region.numeros, i => this.prog.base(i), this.legendarias, K.equipo, r), lv = this.nivelSala() + K.nivel, v = this.dureza('lider') * (1 + this.riesgo('vida_jefe') / 100) * K.vida, b = this.brio('lider') * K.ataque, G = this.D.gimnasios.lideres; return ids.map((id, i) => { const as = i === ids.length - 1, q = as ? G.as : G.normal; return this.mk(id, lv + q.nivelExtra, { multVida: q.multVida * v, multAtaque: q.multAtaque * b, entrenador: true, elite: as, ...this.M.tirarGenes(q.ivsPerfectos, false) }); });
  },
  async premiaSombra() {
    const K = this.D.piso.lugares.sombra, m = (this.meta.regiones ||= {}).sombras ||= {}, nueva = !m[this.region.id]; this.run.lugares.sombra = 1; m[this.region.id] ??= Date.now(); if (nueva) this.meta.ceniza += K.ceniza; this.save(); this.mode = 'trans'; await this.wait(.4); await this.relic('Lo que la sombra no pudo llevarse'); this.mode = 'choice'; snd('mejora');
    await this.ui.modal(`<h2>La sombra se deshace</h2><p>Debajo de la capa no había nadie. En el suelo queda un farol apagado, igual que el tuyo.</p>${nueva ? `<p>El Farol sin dueño de ${this.region.nombre} ya está en tu vitrina de trofeos, y ganas ${K.ceniza} de ceniza para las mejoras permanentes.</p>` : ''}<button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`); await this.dejaCamara(); this.ui.hud(); this.open();
  }
};
