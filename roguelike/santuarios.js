// OJO, DESTRIPA: lo que pasa en las tres salas de las aves. Planos, reglas y textos, en aves.js; las salas y sus piezas, en escenario/santuarios.js. La grieta por la que se entra y la máquina de cápsulas son las de camara.js.
// Son métodos de Game (se añaden a su prototipo en game.js).
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import * as escena from '../escenario/santuarios.js';
import { easeOut } from '../nucleo/util.js';
import { SALAS, HIELO, RUMBOS, ORDEN, FUEGO, RAYO, saleHielo, patina, nuevoRayo, abiertosRayo, sueloRayo, pisaBoton, arranca, teDa, isla, nuevoFuego, cruza, cortado, sueloFuego, chorrosDe, teQuema, enArmonia, pasivasAves, mide, estorba } from './aves.js';
import { movimientos } from './origen.js';
import { avance } from './talentos.js';
import { ensaya, elegibles } from './ensayo.js';
import { LEYENDAS, ganchos } from './leyendas.js';
import { snd, callaMusica } from '../audio/audio.js';

const { deUV, aUV, enCelda, salaAve, ALTO } = escena, V = (x, y, z) => new THREE.Vector3(x, y, z), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), tactil = () => matchMedia('(pointer:coarse)').matches;
const PATINA = 9.5, EMPUJA = 7; // a qué velocidad se va por el hielo y a cuál va el bloque
const inicioAve = (id, semilla) => { if (id === 'rayo') return deUV(...RAYO.inicio); if (id === 'fuego') { const [u, v] = isla(FUEGO.planos[semilla % FUEGO.planos.length].inicio); return deUV(u, v - .9, ALTO); } const e = saleHielo(HIELO[semilla % HIELO.length]); return deUV(...enCelda(e.x, e.y)); };

export const Santuarios = {
  // La criatura que hay en una sala. null si el juego o el mod no la tienen
  aveDe(id) { const n = (this.D.piso.aves?.salas[id] ?? this.D.piso.lugares?.salas[id] ?? this.D.piso.leyendas?.salas[id])?.numero; return Object.keys(this.D.criaturas).find(i => this.D.criaturas[i].num === n && !this.D.criaturas[i].formaDe) ?? null; },
  async entraAve(id, q = null) {
    const s = salaAve(id, this.run.seed); this.meteSalas([s], q); necesita([this.aveDe(id)]); callaMusica(); await this.pasaA(s.id, inicioAve(id, s.semilla)); if (!this.enCamara) return;
    const S = SALAS[id]; if (q?.leida) return; if (q) q.leida = true; this.mode = 'choice'; await this.ui.lee({ titulo: S.lee[0], texto: `${S.lee[1]}` }, { color: S.color }); this.mode = 'explore';
    if (id === 'hielo') this.ui.tip(tactil() ? 'Toca hacia un lado para patinar' : 'Una flecha, un patinazo. No paras hasta chocar');
  },
  monta_ave(s, r) {
    const id = s.ave, S = escena.sala(id, r, s.semilla), bicho = this.aveDe(id); r.S = S; r.encuadre = [7.6, 8.6]; this.base = id === 'rayo' ? 1 : .85;
    this.run.puntos[s.id] = [{ p: S.sale.clone().addScaledVector(BACK, -2.4), y: 0, cerca: 4.5, lejos: 4.5, vale: h => Math.hypot(h.x - S.sale.x, h.z - S.sale.z) < 1.52, mudo: true, // con el dedo, el letrero no se toca: taparía la sala. Se sale con el botón de usar
      html: () => `${icon('escalera', '#e8e0d0', 2)}<b>Una cuerda</b><span>volver por donde has venido</span>`, go: () => this.dejaCamara(false) }];
    necesita([bicho]).then(() => { if (this.room !== r) return; const a = r.ave = this.spawnAct(bicho); a.pos.copy(S.ave); a.alza = S.alto; if (a.big) a.agranda(.6); a.face(-1); this.aparece(a); });
    let reloj = 0; const vive = dt => { const a = r.ave; if (!a || a.off || r.seVa) return; if (Math.random() < dt * 9) { const m = a.mid; this.fx.p(m.x + (Math.random() - .5) * 1.8, m.y + (Math.random() - .5) * 1.6, m.z + (Math.random() - .5) * 1.8, { vy: id === 'hielo' ? -.4 : .6, l: 1, s: 3, s2: 1, ramp: SALAS[id].rampa, sw: 1.5 }); } if ((reloj -= dt) < 0) { reloj = 3 + Math.random() * 3; a.squash(.9, 1.12); } };
    const paso = this['ave_' + id](s, r, S); r.tick = dt => { vive(dt); paso(dt); };
  },
  // Un paso en falso: fundido y otra vez al principio de la sala
  async otraVez(p, texto, alTaparse) {
    this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; const g = this.gfx, h = this.hero.position; g.wipeAt = h.clone().setY(1); await this.tween(.25, t => { g.wipe = 1 - t; }); alTaparse?.(); this.posa(p.clone()); this.hero.rotation.y = -Math.PI * .75; g.target.copy(p); if (this.room.encuadre) this.encuadra(g.target); else g.target.addScaledVector(BACK, 1.3); await this.abreTelon(); if (texto) this.diceHeroe(texto, 2.4); this.mode = 'explore';
  },

  // ---------- I. Se patina en línea recta hasta chocar. Un toque, un patinazo
  ave_hielo(s, r, S) {
    const M = S.M, h = this.hero.position, ini = saleHielo(M); let e = { ...ini }, va = null, usado = null, ult = -9, eje = 'x', fin = false; const en = (x, y) => deUV(...enCelda(x, y)), reinicia = () => { e = { ...ini }; va = null; usado = null; S.abierta = false; S.ponBloque(e.bx, e.by); }; r.e = () => e;
    const acaba = q => {
      va = null; if (q.sale) { snd('fallo', { rate: .6 }); return this.otraVez(S.inicio, 'Me he pasado de largo', reinicia); }
      snd(q.empuja ? 'golpe' : 'muro', { gain: .45, rate: 1.3 }); this.gfx.shake = .06; const p = q.empuja ? en(q.bx, q.by) : h; this.fx.burst(p.clone().setY(.3), 10, 'hielo', 2, { up: .6 }); if (q.abre) { S.abierta = true; snd('puerta'); snd('sacudida', { gain: .5 }); this.gfx.shake = .25; for (const w of S.verjas) this.fx.burst(w.clone().setY(.6), 30, 'hielo', 3, { up: 1 }); this.diceHeroe('Se ha derretido la verja', 2.4); } if (q.llega) { fin = true; this.hero.rotation.y = -Math.PI * .75; this.ganaAve(s, r, S); }
    };
    r.pasea = (d, dt) => {
      if (fin) return; if (va) {
        this.destino = null; va.t += dt; const k = Math.min(1, va.t / va.T), a = va.a, b = va.b; if (va.q.empuja) S.ponBloque(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); else { h.copy(en(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)); this.hero.rotation.y = va.giro; } const p = va.q.empuja ? S.bloque.getWorldPosition(V(0, 0, 0)) : h; if (Math.random() < .8) this.fx.p(p.x, .12, p.z, { vx: Math.random() - .5, vz: Math.random() - .5, vy: .5, l: .5, s: 3, s2: 1, ramp: 'hielo', g: -1 });
        if (k === 1) { e = { x: va.q.x, y: va.q.y, bx: va.q.bx, by: va.q.by, abierta: va.q.abierta }; acaba(va.q); } return;
      }
      if (!d) { usado = null; return; } const dedo = !!this.ptr, toque = !!this.destino && !dedo; this.destino = null; if (toque && this.time - ult < .5) return; // el toque que acaba de empezar un patinazo no vale por dos
      const a = d.dot(RIGHT), b = d.dot(BACK), igual = Math.abs(Math.abs(a) - Math.abs(b)) < .02, x = igual ? eje === 'y' : Math.abs(a) > Math.abs(b), que = x ? a > 0 ? 'derecha' : 'izquierda' : b > 0 ? 'arriba' : 'abajo'; if (usado && (dedo || usado === que)) return; usado = toque ? null : que; eje = x ? 'x' : 'y'; ult = this.time;
      const [rx, ry] = RUMBOS[que], ve = en(e.x + rx, e.y + ry).sub(en(e.x, e.y)), giro = this.hero.rotation.y = Math.atan2(ve.x, ve.z), q = patina(M, e, RUMBOS[que]); if (!q) { snd('ui_error', { gain: .3 }); return; } snd(q.empuja ? 'muro' : 'fallo', { rate: q.empuja ? .8 : 1.7, gain: .5 }); va = { q, t: 0, giro, T: q.n * escena.CELDA / (q.empuja ? EMPUJA : PATINA), a: q.empuja ? [e.bx, e.by] : [e.x, e.y], b: q.empuja ? [q.bx, q.by] : [q.x, q.y] };
    };
    return dt => S.tick(dt);
  },

  // ---------- II. Nueve cuartos, dos corrientes y dos generadores
  ave_rayo(s, r, S) {
    const h = this.hero.position, P = S.P; let e = nuevoRayo(), ab, pisado = -1, fin = false, queja = -9; const suelo = () => { ab = abiertosRayo(P, e); S.pisa(sueloRayo(ab)); }; suelo(); r.e = () => e;
    const enciende = k => {
      const q = S.gen[k], n = arranca(e, k); if (n === e) { if (this.time - queja > 4) { queja = this.time; snd('ui_error'); this.diceHeroe('Dos rayas. No arranca sin el de una', 2.6); } return; } e = n; suelo(); snd('potenciar'); snd('chispazo', { delay: .15 }); this.gfx.shake = .2; this.gfx.flash = .3; this.gfx.flashC = k === 'A' ? [.4, .85, 1] : [1, .85, .3]; this.fx.burst(q.p.clone().setY(1.4), 40, 'electrico', 3.5, { up: 1 });
      this.diceHeroe(k === 'A' ? 'Uno. Y los arcos azules han cambiado solos' : 'Y dos. ¡La jaula!', 3); if (k === 'B') { snd('puerta', { delay: .5 }); this.fx.dust(deUV(0, 2.2), 20, 2); }
    };
    this.run.puntos[s.id].push(...['A', 'B'].map(k => ({ p: S.gen[k].p.clone(), solo: true, cerca: 1.24, vale: () => !e[k], go: () => enciende(k) })));
    const pilla = async () => { this.mode = 'trans'; this.heroSpd = 0; this.dash = null; snd('chispazo'); snd('golpe', { gain: .5 }); const o = h.clone(); this.gfx.shake = .3; this.gfx.flash = .5; this.gfx.flashC = [1, .95, .4]; await this.tween(.9, t => { h.x = o.x + Math.sin(t * 90) * .05; if (Math.random() < .6) this.fx.p(o.x + (Math.random() - .5) * .8, .3 + Math.random() * 1.6, o.z + (Math.random() - .5) * .8, { l: .25, s: 4, s2: 1, ramp: 'electrico' }); }); return this.otraVez(S.inicio, '¡Ay! Hay que esperar a que pase'); };
    return dt => {
      S.tick(dt, this.time, e, ab, r.apagada); const [u, v] = aUV(h); let n = -1; S.botones.forEach((b, i) => { const on = this.mode === 'explore' && Math.abs(u - b.u) < .56 && Math.abs(v - b.v) < .56; if (on) n = i; b.k += ((on ? 1 : 0) - b.k) * Math.min(1, dt * 14); });
      if (fin || this.mode !== 'explore') return; if (n >= 0 && n !== pisado) { e = pisaBoton(e, S.botones[n].c); suelo(); snd('ui_confirmar', { rate: .7 }); snd('chispazo', { gain: .5 }); this.gfx.shake = .1; } pisado = n;
      if (!this.dash && teDa(u, v, this.time)) return pilla(); if (ab[9] && v > 2.9 && Math.abs(u) < 1.95) { fin = true; this.ganaAve(s, r, S); }
    };
  },

  // ---------- III. Islas sobre la lava, puentes con las pasadas contadas y fuego que sale a compás
  ave_fuego(s, r, S) {
    const h = this.hero.position, P = S.P, C = chorrosDe(P); let e = nuevoFuego(P), k = 0, fin = false, compas = -1; r.e = () => e; const suelo = () => S.pisa(sueloFuego(P, e)), vuelve = () => { e = nuevoFuego(P); k = 0; suelo(); };
    const quema = async () => {
      this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; snd('quemadura'); this.gfx.shake = .3; this.gfx.flash = .4; this.gfx.flashC = [1, .5, .15]; this.fx.burst(h.clone().setY(1.2), 40, 'fuego', 4, { up: 2 }); const a = h.clone(), b = deUV(...isla(e.en), ALTO);
      await this.tween(.75, t => { h.lerpVectors(a, b, t); h.y = ALTO + Math.sin(t * Math.PI) * 2.2; this.hero.rotation.y += .35; if (Math.random() < .7) this.fx.p(h.x, h.y + .8, h.z, { l: .4, s: 4, s2: 1, ramp: 'fuego', vy: .5 }); }); this.posa(b); this.fx.dust(b, 12, 1.8); snd('golpe', { gain: .5 }); this.hero.rotation.y = -Math.PI * .75; this.mode = 'explore';
    };
    // Al pisar otra isla se gasta una pasada del puente que queda atrás
    const llega = i => {
      const q = cruza(P, e, i); if (!q) return; e = q; suelo(); const b = S.puentes[q.k]; if (!e.quedan[q.k]) { snd('derrumbe', { gain: .45, rate: 1.3 }); this.gfx.shake = .12; this.fx.burst(b.p.clone(), 26, 'fuego', 2.4, { up: 1.5 }); } else snd('ui_mover', { gain: .5, rate: .6 });
      const n = P.braseros.indexOf(i); if (q.prende) { const l = S.losas[n]; snd('llamarada', { gain: .6 }); this.fx.burst(l.p.clone(), 40, 'fuego', 3, { up: 2 }); this.gfx.shake = .15; this.diceHeroe(['Uno', 'Dos', 'Y tres. Ahora, al nido'][n], 1.8); if (e.van === 3) { snd('derrumbe', { gain: .6, rate: .8 }); this.gfx.shake = .35; this.fx.dust(S.pSube, 30, 2.6); } } else if (n >= e.van) { snd('ui_error', { gain: .3 }); this.diceHeroe('Este todavía no prende', 1.6); }
      if (cortado(P, e)) { this.mode = 'trans'; this.heroSpd = 0; snd('derrumbe_fuerte', { gain: .5 }); this.gfx.shake = .4; this.diceHeroe('Me he quedado sin camino', 1.4); return this.wait(1.3).then(() => this.otraVez(S.inicio, 'La lava lo ha devuelto todo a su sitio', vuelve)); }
    };
    return dt => {
      if (e.van === 3) k = Math.min(1, k + dt * .9); S.tick(dt, this.time, e, easeOut(k), !!r.seVa); S.losas.forEach((l, i) => { if (i < e.van && Math.random() < dt * 14) this.fx.flame(l.p, .3, 1, 'fuego', .5); }); S.braseros.forEach((q, i) => { if (i < e.van && Math.random() < dt * 24) this.fx.flame(q.p, .3, 1, 'fuego', .7); });
      for (const q of S.chorros) if (q.es === 'fuego' && Math.random() < dt * 40) this.fx.flame(q.p, .5, 1, 'fuego', 1.5);
      if (fin || this.mode !== 'explore') return; const T = Math.floor(this.time / FUEGO.tiempo); if (T !== compas) { compas = T; snd('ui_mover', { gain: .5, rate: [.7, .85, 1][T % 3] }); }
      const [u, v] = aUV(h); if (!this.dash && teQuema(C.filter(c => e.quedan[c.k] > 0), u, v, this.time)) return quema(); if (e.van === 3 && v > FUEGO.nido[1] + .4) { fin = true; return this.ganaAve(s, r, S); }
      for (let i = 0; i < 12; i++) { const [a, b] = isla(i); if (i !== e.en && Math.abs(a - u) < .56 && Math.abs(b - v) < .56) return llega(i); }
    };
  },

  // ---------- resuelta: el ave te planta cara. La sala se queda en un claro para pelear
  async ganaAve(s, r, S) {
    const id = s.ave, g = this.gfx, h = this.hero.position, bicho = this.aveDe(id), D = this.D.criaturas[bicho], ra = SALAS[id].rampa, C = { hielo: [.8, .95, 1], rayo: [1, 1, .7], fuego: [1, .6, .25] }[id]; this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.destino = this.ptr = null; this.sinEtiquetas(); this.ui.tip(''); const suEquipo = this.equipoAve(id); await necesita([bicho]); if (!r.ave) await this.wait(.1);
    const a = r.ave ?? (r.ave = this.spawnAct(bicho)), p = S.ave.clone(), t0 = g.target.clone(), m = p.clone().addScaledVector(BACK, -4).setY(1); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); await this.tween(.7, t => { g.target.lerpVectors(t0, m, easeOut(t)); }); a.squash(1.25, .8); snd('jefe_carga', { gain: .5 }); this.ui.banner(esc(D.nombre), 'Te ha visto llegar', D.tipos[0], true); await this.wait(1.6);
    a.squash(.7, 1.35); snd(id === 'hielo' ? 'sacudida' : id === 'rayo' ? 'chispazo' : 'llamarada'); await this.tween(.9, t => { a.alza = S.alto + t * t * 2.5; g.shake = .1 + t * .3; this.fx.burst(a.mid, 3, ra, 3 + t * 3); }); snd('derrumbe_fuerte', { gain: .6 }); g.flash = 1; g.flashC = C; r.seVa = true;
    // Detrás del fogonazo desaparece el acertijo
    S.arena(); r.tick = dt => { if (Math.random() < dt * 14) this.fx.p((Math.random() - .5) * 13, id === 'hielo' ? 5 : .2, (Math.random() - .5) * 13, { vy: id === 'hielo' ? -1.4 : 1, l: 2.4, s: 3, s2: 1, ramp: ra, sw: 2 }); }; delete r.pasea; delete r.encuadre; s.paso = 3; this.run.puntos[s.id] = []; this.posa(deUV(-3.2, -1.2)); S.ave = deUV(2.2, .4); S.alto = .3; a.pos.copy(S.ave); a.face(-1); const o0 = g.target.clone(), o1 = deUV(0, .8, .6), y0 = a.alza; this.hero.rotation.y = Math.atan2(RIGHT.x, RIGHT.z); this.fx.dust(deUV(0, 0), 50, 6);
    await this.tween(.8, t => { a.alza = y0 + (S.alto - y0) * easeOut(t); g.target.lerpVectors(o0, o1, easeOut(t)); }); a.squash(1.3, .7); g.shake = .35; this.fx.ring(a.pos, 3, ra); const T = this.foeT = await suEquipo; this.ui.banner(esc(D.nombre), 'No piensa ponértelo fácil', D.tipos[0], true); await this.wait(1.3);
    this.foe = a; this.foes = [a]; this.tr = null; this.visto(); this.nuevas = null; this.clear = false; r.ave = null; for (const q of this.allies) { q.vis = true; q.flash = 1; this.fx.burst(q.mid, 24, 'luz', 2.4); } this.mode = 'explore'; return this.fight(false);
  },
  // El ave, sola contra tu pareja, y a la medida de cómo llegas. Números en piso.aves: 'combate'. Empieza por una cuenta rápida (mide, en aves.js) y la afina ensayando el combate (ensayo.js), a ratos cortos para que no se note
  async equipoAve(id) {
    const K = [this.D.piso.leyendas, this.D.piso.lugares].find(k => k?.salas[id]) ?? this.D.piso.aves, rasgos = LEYENDAS[id]?.rasgos, C = this.D.piso.aves.combate, E = this.D.ataques, M = this.M, mias = this.team.filter(c => c.vida > 0), bicho = this.aveDe(id), lv = Math.max(this.nivelSala(), Math.round(mias.slice(0, 3).reduce((n, c) => n + c.nivel, 0) / Math.min(3, mias.length)) - C.distancia) + C.nivel, genes = M.tirarGenes(C.ivs, false);
    const haz = (v = 1, a = 1, suyos) => { const c = this.mk(bicho, lv, { multVida: v, multAtaque: a, jefe: true, elite: true, ...genes, ...(rasgos ? { mods: { 'entrenador.pasivas': ganchos(id, rasgos) } } : {}) }); if (suyos) { c.ataques = suyos; M.descansa(c); } return c; }, c = haz(), campo = M.campo(), suyo = [...K.salas[id].tipos, 'normal'], L = movimientos(C, Object.fromEntries(Object.entries(E).filter(([, q]) => suyo.includes(q.tipo) && !estorba(q))), this.D.basico, mias.slice(0, 3), c.tipos, (t, q) => M.dano(c, t, q, campo, { azar: false }) / t.vidaMax), suyos = L.length > 1 ? L : c.ataques; c.ataques = suyos;
    const golpe = (a, b) => { const B = M.batalla([a, null], [b, null]); return Math.max(1, ...(a === c ? a.ataques : elegibles(M, this.D, a)).filter(q => !E[q].retraso).map(q => (M.prever(B, { lado: 0, hueco: 0, ataque: q, objetivo: 0 })[0]?.dano ?? 0) * (E[q].precision ?? 100) / 100)); }, m = mide(C, { vida: c.vidaMax }, mias.map(t => ({ vida: t.vida, vidaMax: t.vidaMax, da: golpe(t, c), recibe: golpe(c, t) })));
    // k: su fuerza. Se reparte entre la vida y el ataque
    const con = (k, mas = 1) => haz(m.vida * k ** .6 * mas, m.ataque * k ** .4, suyos), it = ensaya(M, this.D, mias, k => con(k), { meta: C.ganas[0] + C.ganas[1] * avance(this.D.talentos, this.meta.talentos), veces: C.ensayos, azar: C.descuido }); let t = performance.now(), q; while (!(q = it.next()).done) if (performance.now() - t > 7) { await new Promise(ok => setTimeout(ok)); t = performance.now(); }
    return [con(q.value, 1 + this.riesgo('vida_jefe') / 100)];
  },

  // ---------- vencida: el ave se va, deja su cápsula y queda desbloqueada
  async premiaAve(s, r, S) {
    const id = s.ave, K = this.D.piso.aves, W = K.salas[id], o = this.run.aves, g = this.gfx, h = this.hero.position, bicho = this.aveDe(id), D = this.D.criaturas[bicho], p = S.ave.clone(); this.mode = 'trans'; this.heroSpd = 0; const a = this.spawnAct(bicho); a.pos.copy(p); a.alza = S.alto; if (a.big) a.agranda(.6); a.face(-1); this.aparece(a); const t0 = g.target.clone(), m = p.clone().lerp(h, .4).setY(1.4); this.hero.rotation.y = Math.atan2(p.x - h.x, p.z - h.z); await this.tween(.7, t => { g.target.lerpVectors(t0, m, easeOut(t)); }); a.squash(1.2, .85); this.ui.banner(esc(D.nombre), 'Reconoce tu fuerza', D.tipos[0], true); await this.wait(1.5);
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
    await this.maquina({ menos: W.numero /* la que acabas de vencer no sale en su propia máquina */, pasiva: () => { const q = pasivasAves(o)[o.hechas.indexOf(id)]; return arm ? { ...q, texto: `${q.texto}. Y las otras dos también mejoran` } : q; }, ivs: arm ? K.armonia.ivs : K.ivs, extra: arm ? K.armonia.extra : K.extra, prefiere: i => this.D.criaturas[i].tipos.some(t => T.includes(t)) ? K.preferencia : 1 });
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
