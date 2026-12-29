// OJO, DESTRIPA: lo que pasa en las tres salas de las aves. Planos, reglas y textos, en aves.js; las salas y sus piezas, en escenario/santuarios.js. La grieta por la que se entra y la máquina de cápsulas son las de camara.js.
// Son métodos de Game (se añaden a su prototipo en game.js).
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import * as escena from '../escenario/santuarios.js';
import { easeOut } from '../nucleo/util.js';
import { SALAS, HIELO, RUMBOS, ORDEN, FUEGO, RAYO, saleHielo, patina, nuevoRayo, abiertosRayo, teDa, chorro, teQuema, enArmonia, pasivasAves } from './aves.js';
import { snd, callaMusica } from '../audio/audio.js';

const { deUV, aUV, enCelda, salaAve, ALTO } = escena, V = (x, y, z) => new THREE.Vector3(x, y, z), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), tactil = () => matchMedia('(pointer:coarse)').matches;
const PATINA = 9.5, EMPUJA = 7; // a qué velocidad se va por el hielo y a cuál va el bloque
const inicioAve = (id, semilla) => { if (id !== 'hielo') return deUV(...(id === 'rayo' ? RAYO : FUEGO).inicio, id === 'fuego' ? ALTO : 0); const e = saleHielo(HIELO[semilla % HIELO.length]); return deUV(...enCelda(e.x, e.y)); };

export const Santuarios = {
  // La criatura que hay en una sala. null si el juego o el mod no la tienen
  aveDe(id) { const n = this.D.piso.aves?.salas[id]?.numero; return Object.keys(this.D.criaturas).find(i => this.D.criaturas[i].num === n && !this.D.criaturas[i].formaDe) ?? null; },
  async entraAve(id, q = null) {
    const s = salaAve(id, this.run.seed); this.meteSalas([s], q); necesita([this.aveDe(id)]); callaMusica(); await this.pasaA(s.id, inicioAve(id, s.semilla)); if (!this.enCamara) return;
    const S = SALAS[id]; if (q?.leida) return; if (q) q.leida = true; this.mode = 'choice'; await this.ui.lee({ titulo: S.lee[0], texto: `${S.lee[1]}` }, { color: S.color }); this.mode = 'explore';
    if (id === 'hielo') this.ui.tip(tactil() ? 'Toca hacia un lado para patinar' : 'Una flecha, un patinazo. No paras hasta chocar');
  },
  monta_ave(s, r) {
    const id = s.ave, S = escena[id](r, s.semilla), bicho = this.aveDe(id); r.S = S; r.encuadre = [7.6, 8.6]; this.base = .85;
    this.run.puntos[s.id] = [{ p: S.sale.clone().addScaledVector(BACK, -1.3), y: 0, cerca: 2.9, lejos: 2.9, html: () => `${icon('escalera', '#e8e0d0', 2)}<b>Una cuerda</b><span>volver por donde has venido</span>`, go: () => this.dejaCamara(false) }];
    necesita([bicho]).then(() => { if (this.room !== r) return; const a = r.ave = this.spawnAct(bicho); a.pos.copy(S.ave); a.alza = S.alto; if (a.big) a.agranda(.6); a.face(-1); this.aparece(a); });
    let reloj = 0; const vive = dt => { const a = r.ave; if (!a || a.off || r.seVa) return; if (Math.random() < dt * 9) { const m = a.mid; this.fx.p(m.x + (Math.random() - .5) * 1.8, m.y + (Math.random() - .5) * 1.6, m.z + (Math.random() - .5) * 1.8, { vy: id === 'hielo' ? -.4 : .6, l: 1, s: 3, s2: 1, ramp: SALAS[id].rampa, sw: 1.5 }); } if ((reloj -= dt) < 0) { reloj = 3 + Math.random() * 3; a.squash(.9, 1.12); } };
    const paso = this['ave_' + id](s, r, S); r.tick = dt => { vive(dt); paso(dt); };
  },
  // Un paso en falso: fundido y otra vez al principio de la sala
  async otraVez(p, texto, alTaparse) {
    this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; const g = this.gfx, h = this.hero.position; g.wipeAt = h.clone().setY(1); await this.tween(.25, t => { g.wipe = 1 - t; }); alTaparse?.(); this.posa(p.clone()); this.hero.rotation.y = -Math.PI * .75; this.encuadra(g.target.copy(p)); await this.abreTelon(); if (texto) this.diceHeroe(texto, 2.4); this.mode = 'explore';
  },

  // ---------- I. Se patina en línea recta hasta chocar. Un toque, un patinazo
  ave_hielo(s, r, S) {
    const M = S.M, h = this.hero.position, ini = saleHielo(M); let e = { ...ini }, va = null, usado = null, ult = -9, eje = 'x', fin = false; const en = (x, y) => deUV(...enCelda(x, y)), reinicia = () => { e = { ...ini }; va = null; usado = null; S.ponBloque(e.bx, e.by); };
    const acaba = q => {
      va = null; if (q.sale) { snd('fallo', { rate: .6 }); return this.otraVez(S.inicio, 'Me he pasado de largo', reinicia); }
      snd(q.empuja ? 'golpe' : 'muro', { gain: .45, rate: 1.3 }); this.gfx.shake = .06; const p = q.empuja ? en(q.bx, q.by) : h; this.fx.burst(p.clone().setY(.3), 10, 'hielo', 2, { up: .6 }); if (q.llega) { fin = true; this.hero.rotation.y = -Math.PI * .75; this.ganaAve(s, r, S); }
    };
    r.pasea = (d, dt) => {
      if (fin) return; if (va) {
        this.destino = null; va.t += dt; const k = Math.min(1, va.t / va.T), a = va.a, b = va.b; if (va.q.empuja) S.ponBloque(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); else { h.copy(en(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)); this.hero.rotation.y = va.giro; } const p = va.q.empuja ? S.bloque.getWorldPosition(V(0, 0, 0)) : h; if (Math.random() < .8) this.fx.p(p.x, .12, p.z, { vx: Math.random() - .5, vz: Math.random() - .5, vy: .5, l: .5, s: 3, s2: 1, ramp: 'hielo', g: -1 });
        if (k === 1) { e = { x: va.q.x, y: va.q.y, bx: va.q.bx, by: va.q.by }; acaba(va.q); } return;
      }
      if (!d) { usado = null; return; } const dedo = !!this.ptr, toque = !!this.destino && !dedo; this.destino = null; if (toque && this.time - ult < .5) return; // el toque que acaba de empezar un patinazo no vale por dos
      const a = d.dot(RIGHT), b = d.dot(BACK), igual = Math.abs(Math.abs(a) - Math.abs(b)) < .02, x = igual ? eje === 'y' : Math.abs(a) > Math.abs(b), que = x ? a > 0 ? 'derecha' : 'izquierda' : b > 0 ? 'arriba' : 'abajo'; if (usado && (dedo || usado === que)) return; usado = toque ? null : que; eje = x ? 'x' : 'y'; ult = this.time;
      const [rx, ry] = RUMBOS[que], ve = en(e.x + rx, e.y + ry).sub(en(e.x, e.y)), giro = this.hero.rotation.y = Math.atan2(ve.x, ve.z), q = patina(M, e, RUMBOS[que]); if (!q) { snd('ui_error', { gain: .3 }); return; } snd(q.empuja ? 'muro' : 'fallo', { rate: q.empuja ? .8 : 1.7, gain: .5 }); va = { q, t: 0, giro, T: q.n * escena.CELDA / (q.empuja ? EMPUJA : PATINA), a: q.empuja ? [e.bx, e.by] : [e.x, e.y], b: q.empuja ? [q.bx, q.by] : [q.x, q.y] };
    };
    return () => { };
  },

  // ---------- II. Dos generadores, dos botones y cables con chispas
  ave_rayo(s, r, S) {
    const h = this.hero.position, e = nuevoRayo(), G = RAYO.suelo; let ab = abiertosRayo(e), pisado = -1, fin = false; const suelo = () => { ab = abiertosRayo(e); S.pisa([...Object.values(G), ...Object.keys(RAYO.arcos).filter(k => ab[k]).map(k => RAYO.arcos[k])]); }; suelo(); r.e = e;
    const enciende = k => { e[k] = true; suelo(); const q = S.gen[k]; snd('potenciar'); snd('chispazo', { delay: .15 }); this.gfx.shake = .2; this.gfx.flash = .3; this.gfx.flashC = k === 'A' ? [.4, .85, 1] : [1, .85, .3]; this.fx.burst(q.p.clone().setY(1.4), 40, 'electrico', 3.5, { up: 1 }); this.diceHeroe(k === 'A' ? 'Uno. Algo se ha abierto a la derecha' : 'Y dos. ¡La jaula!', 3); if (ab.C) { snd('puerta', { delay: .5 }); this.fx.dust(deUV(0, 1.5), 20, 2); } };
    this.run.puntos[s.id].push(...['A', 'B'].map(k => ({ p: S.gen[k].p.clone(), solo: true, cerca: 1.35, vale: () => !e[k], go: () => enciende(k) })));
    const pilla = async () => { this.mode = 'trans'; this.heroSpd = 0; this.dash = null; snd('chispazo'); snd('golpe', { gain: .5 }); const o = h.clone(); this.gfx.shake = .3; this.gfx.flash = .5; this.gfx.flashC = [1, .95, .4]; await this.tween(.9, t => { h.x = o.x + Math.sin(t * 90) * .05; if (Math.random() < .6) this.fx.p(o.x + (Math.random() - .5) * .8, .3 + Math.random() * 1.6, o.z + (Math.random() - .5) * .8, { l: .25, s: 4, s2: 1, ramp: 'electrico' }); }); return this.otraVez(S.inicio, '¡Ay! Hay que esperar a que pase'); };
    return dt => {
      S.tick(dt, this.time, e, ab, r.apagada); const [u, v] = aUV(h); let n = -1; S.botones.forEach((b, i) => { const on = this.mode === 'explore' && Math.abs(u - b.u) < .95 && Math.abs(v - b.v) < .5; if (on) n = i; b.k += ((on ? 1 : 0) - b.k) * Math.min(1, dt * 14); });
      if (fin || this.mode !== 'explore') return; if (n >= 0 && n !== pisado) { e.polo = 1 - e.polo; suelo(); snd('ui_confirmar', { rate: .7 }); snd('chispazo', { gain: .5 }); this.gfx.shake = .1; } pisado = n;
      if (!this.dash && teDa(u, v, this.time)) return pilla(); if (ab.C && v > 2.6 && Math.abs(u) < 1.95) { fin = true; this.ganaAve(s, r, S); }
    };
  },

  // ---------- III. Pasarelas sobre la lava, con fuego que sale a compás. En cada isla, una losa enciende un brasero
  ave_fuego(s, r, S) {
    const h = this.hero.position, on = [false, false, false]; let k = 0, sube = false, isla = -1, fin = false, compas = -1; r.on = on;
    const quema = async c => {
      this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; snd('quemadura'); this.gfx.shake = .3; this.gfx.flash = .4; this.gfx.flashC = [1, .5, .15]; this.fx.burst(h.clone().setY(1.2), 40, 'fuego', 4, { up: 2 }); const a = h.clone(), b = c.tramo ? deUV(...FUEGO.islas[c.tramo - 1], ALTO) : S.inicio.clone().setY(ALTO);
      await this.tween(.75, t => { h.lerpVectors(a, b, t); h.y = ALTO + Math.sin(t * Math.PI) * 2.2; this.hero.rotation.y += .35; if (Math.random() < .7) this.fx.p(h.x, h.y + .8, h.z, { l: .4, s: 4, s2: 1, ramp: 'fuego', vy: .5 }); }); this.posa(b); this.fx.dust(b, 12, 1.8); snd('golpe', { gain: .5 }); this.hero.rotation.y = -Math.PI * .75; this.mode = 'explore';
    };
    return dt => {
      const calla = !!r.seVa; if (sube) k = Math.min(1, k + dt * .8); S.tick(dt, this.time, on, easeOut(k), calla); on.forEach((si, i) => { if (si && Math.random() < dt * 30) this.fx.flame(S.braseros[i].p, .3, 1, 'fuego', .7); });
      for (const q of S.chorros) if (q.es === 'fuego' && Math.random() < dt * 40) this.fx.flame(q.p, .5, 1, 'fuego', 1.5);
      if (fin || this.mode !== 'explore') return; const T = Math.floor(this.time / FUEGO.tiempo); if (T !== compas) { compas = T; snd('ui_mover', { gain: .5, rate: [.7, .85, 1][T % 3] }); }
      const [u, v] = aUV(h), c = !this.dash && teQuema(u, v, this.time); if (c) return quema(c); const i = FUEGO.islas.findIndex(([a, b]) => Math.abs(a - u) < .85 && Math.abs(b - v) < .85);
      if (i >= 0 && !on[i]) { on[i] = true; snd('llamarada', { gain: .6 }); this.fx.burst(S.braseros[i].p.clone(), 40, 'fuego', 3, { up: 2 }); this.gfx.shake = .15; const n = on.filter(Boolean).length; this.diceHeroe(['Uno', 'Dos', 'Y tres'][n - 1], 1.6); if (n === 3) { sube = true; S.abrePuente(); snd('derrumbe', { gain: .6, rate: .8 }); this.gfx.shake = .35; this.fx.dust(deUV(2.7, -.6), 30, 2.6); } }
      if (sube && k > .95 && u < 1.7 && Math.abs(v + .35) < 2 && Math.abs(u) < 1.95) { fin = true; this.ganaAve(s, r, S); }
    };
  },

  // ---------- resuelta: el ave se va, deja su cápsula y queda desbloqueada
  async ganaAve(s, r, S) {
    const id = s.ave, K = this.D.piso.aves, W = K.salas[id], o = this.run.aves, g = this.gfx, h = this.hero.position, bicho = this.aveDe(id), D = this.D.criaturas[bicho]; this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; this.sinEtiquetas(); this.ui.tip(''); await necesita([bicho]); if (!r.ave) { await this.wait(.1); }
    const a = r.ave, p = S.ave.clone(), t0 = g.target.clone(), m = p.clone().addScaledVector(BACK, -4).setY(1); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); await this.tween(.7, t => { g.target.lerpVectors(t0, m, easeOut(t)); }); a?.squash(1.25, .8); snd('jefe_carga', { gain: .5 }); this.ui.banner(esc(D.nombre), 'Te ha visto llegar', D.tipos[0], true); await this.wait(1.6); r.seVa = true;
    const ra = SALAS[id].rampa, sube = async (d, f) => { if (!a) return; const y0 = a.alza; snd('huida', { rate: .8 }); await this.tween(d, t => { a.alza = y0 + t * t * 9; a.dis = Math.max(0, t * 1.6 - .6); f(t); }); a.dispose(); };
    if (id === 'hielo') {
      a?.squash(.75, 1.3); snd('sacudida', { gain: .5 }); this.tween(2.6, t => { g.flash = .16 * Math.sin(t * Math.PI); g.flashC = [.8, .95, 1]; for (let i = 0; i < 5; i++) this.fx.p(p.x + (Math.random() - .5) * 13, .3 + Math.random() * 4, p.z + (Math.random() - .5) * 13, { vx: 4 * RIGHT.x, vz: 4 * RIGHT.z, vy: -.4, l: 1.1, s: 3, s2: 1, ramp: 'hielo', sw: 2 }); }); await this.wait(.9); await sube(1.5, () => { this.fx.burst(a.mid, 2, 'hielo', 1.4, { l: .9 }); });
    } else if (id === 'rayo') {
      a?.squash(.7, 1.35); snd('jefe_carga'); await this.tween(.8, () => { if (a && Math.random() < .8) this.fx.burst(a.mid, 3, 'electrico', 2.6); }); snd('chispazo'); snd('derrumbe_fuerte', { gain: .5 }); g.flash = 1; g.flashC = [1, 1, .8]; g.shake = .6; this.fx.burst(p.clone().setY(4), 90, 'electrico', 7); await this.wait(.12); r.apagada = true; const L = r.lights.map(l => [l, l.base]); for (const [l] of L) l.base = 0; this.base = .06; g.dim = .06; if (a) { a.vis = false; a.lit = 0; } await this.wait(1.1);
      a?.dispose(); snd('potenciar', { gain: .4, rate: .6 }); for (const [l, b] of L) { l.base = b * .7; l.c = [1.3, .4, .3]; } this.base = .8; g.dim = .5; await this.wait(.6);
    } else {
      a?.squash(.7, 1.35); snd('llamarada'); snd('critico', { rate: 1.5, gain: .6 }); this.tween(3, () => { for (let i = 0; i < 2; i++) this.fx.p(p.x + (Math.random() - .5) * 9, 5 + Math.random() * 2, p.z + (Math.random() - .5) * 9, { vy: -1.6, l: 2.4, s: 3, s2: 1, ramp: 'fuego', sw: 2.4, dr: .1 }); }); await this.wait(1); await sube(1.5, () => { this.fx.burst(a.mid, 3, 'fuego', 1.8, { l: .9 }); });
    }
    r.ave = null; // lo que deja: un brillo donde estaba
    const l = this.luz(r, p.clone().setY(S.alto + .8), id === 'hielo' ? [.5, 1, 1.5] : id === 'rayo' ? [1.5, 1.3, .4] : [1.6, .7, .25], 5, 2, 1); snd('reliquia', { gain: .6 }); await this.tween(1.6, t => { const y = S.alto + .7 + Math.sin(t * 7) * .12; this.fx.p(p.x + (Math.random() - .5) * .25, y + (Math.random() - .5) * .25, p.z + (Math.random() - .5) * .25, { l: .35, s: 6, s2: 2, ramp: ra }); if (Math.random() < .3) this.fx.ring(p, 1.1, ra, .5); });
    // Se apunta todo antes de enseñar nada
    if (!o.hechas.includes(id)) o.hechas.push(id); const arm = !o.armonia && enArmonia(o.hechas); if (arm) o.armonia = true; const estrena = this.abreLegendario(bicho), T = W.tipos; l.base = 0;
    await this.maquina({ pasiva: () => { const q = pasivasAves(o)[o.hechas.indexOf(id)]; return arm ? { ...q, texto: `${q.texto}. Y las otras dos también mejoran` } : q; }, ivs: arm ? K.armonia.ivs : K.ivs, extra: arm ? K.armonia.extra : K.extra, prefiere: i => this.D.criaturas[i].tipos.some(t => T.includes(t)) ? K.preferencia : 1 });
    await this.dejaCamara(); this.ui.hud();
    if (estrena) { this.mode = 'choice'; snd('mejora'); await this.ui.modal(`<h2>Has desbloqueado a ${esc(D.nombre)}</h2><div class="nace">${this.ui.dibujo(bicho)}</div><p>Desde ahora puede salir en las máquinas de cápsulas y, con muchísima suerte, en la hierba alta. En esta partida y en todas las que vengan.</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`); }
    if (arm) await this.celebraArmonia(); this.open();
  },
  // Las tres en orden: se encienden I, II y III en el suelo de la sala a la que vuelves
  async celebraArmonia() {
    this.mode = 'trans'; const r = this.room, h = this.hero.position, q = escena.marcas(r, h.clone().addScaledVector(BACK, -1.3)), g = this.gfx; for (const [i, m] of q.M.entries()) { m.visible = true; const p = m.getWorldPosition(V(0, 0, 0)).copy(h).addScaledVector(BACK, -1.3).addScaledVector(RIGHT, (i - 1) * 1.9); snd('curar', { rate: .7 + i * .2 }); this.fx.ring(p, 1.4, SALAS[ORDEN[i]].rampa, .8); this.fx.burst(p.setY(.4), 26, SALAS[ORDEN[i]].rampa, 2.4, { up: 1.6 }); await this.wait(.55); }
    g.flash = .5; g.flashC = [1, 1, .95]; snd('juramento'); this.ui.banner('La armonía del clima se ha restablecido', 'I · II · III', 'hielo', true); this.halla('clima'); await this.wait(2.6); q.quita();
  }
};
