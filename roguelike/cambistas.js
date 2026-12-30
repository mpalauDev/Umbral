// Los que cambian una de tus criaturas por otra de fuerza parecida: dónde esperan, qué dicen y el cambio.
// Son métodos de Game (se añaden a su prototipo en game.js). Textos y números, en trueques.json; las reglas, en trueques.js; las pantallas, en interfaz/trueque-ui.js.
import { traje } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT } from '../render/gfx.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { dialogo } from '../interfaz/dialogo.js';
import { icon } from '../interfaz/icons.js';
import { eligeTrueque, confirmaTrueque, resultadoTrueque } from '../interfaz/trueque-ui.js';
import { rng } from '../nucleo/util.js';
import { fuerza } from './equilibrio.js';
import { paradas, buscada, candidatas, elige, compensacion } from './trueques.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), CALMA = ['tesoro', 'altar', 'tienda'];

export const Cambistas = {
  // Al generar la planta. Espera en la hoguera, por la que se pasa siempre antes del líder; si allí no cabe, prueba en otra sala tranquila
  ponCambista(piso) {
    if (!this.lider) return; const q = paradas(this.D.trueques, this.run.seed).find(p => p.planta === this.recorrido.i); if (!q) return;
    const r = rng(this.run.seed + this.run.planta * 197 + 23), S = piso.salas.filter(s => !s.sinVecino && !s.vecino), L = [...S.filter(s => s.tipo === 'hoguera'), ...r.shuffle(S.filter(s => CALMA.includes(s.tipo) && s.prof > 1))]; if (!L.length) return;
    L[0].sinVecino = true; L[0].cambista = { id: q.id, resto: L.slice(1).map(s => s.id) };
  },
  // Al entrar en una sala, también al volver: despide() se lleva a todos los actores al salir
  ponCambistaEn(s, r) {
    this.cambista = null; const q = s.cambista, E = q && this.D.trueques.lista.find(e => e.id === q.id); if (!E) return; const p = q.p ||= this.huecoVecino(s, r, 1);
    if (!p) { const m = this.run.mapa, sig = m.piso.salas.find(t => q.resto.includes(t.id) && !m.visitadas.includes(t.id) && !t.vecino); delete s.cambista; if (sig) { sig.sinVecino = true; sig.cambista = { id: q.id, resto: q.resto.filter(i => i !== sig.id) }; } return; }
    const act = new Trainer(this, E.quien); this.actors.add(act); act.pos.copy(p); this.aparece(act); act.face(this.hero.position.clone().sub(p).dot(RIGHT)); const v = this.cambista = { s, r, q, E, act };
    if (!q.puesto) { q.puesto = true; r.colliders.push({ x: p.x, z: p.z, r: .45 }); this.luz(r, V(p.x + .4, 1.8, p.z + .4), [1, .82, .5], 4.2, .7, 2).slow = 1; const T = this.T[E.quien]; (this.run.puntos[s.id] ||= []).push({ p: V(p.x, 0, p.z), y: 2.5, cerca: 2.1, lejos: 8, fijo: true, html: c => `${icon('cambio', E.color, 2)}<b>${c ? 'Hablar' : q.dicho ? T.nombre : T.oficio}</b>`, go: () => this.hablaCambista(this.cambista) }); this.ensenaAviso('trueque', 'Aquí hay alguien que cambia criaturas. Te dará otra al azar, tan fuerte como la que entregues.'); }
    return v;
  },
  async hablaCambista(v) {
    if (!v) return; const { E, q, act: a } = v, h = this.hero.position, dice = L => dialogo(this, E.quien, L); this.mode = 'choice'; this.heroSpd = 0; this.sinEtiquetas(); this.destino = null; a.face(h.clone().sub(a.pos).dot(RIGHT)); a.pose('manda');
    if (q.hecho) { await dice(E.adios); this.mode = 'explore'; return; }
    await dice(q.dicho ? E.propone : [...E.saluda, ...E.propone]); q.dicho = true; let c = null;
    for (;;) { c = await eligeTrueque(this, E); if (!c || await confirmaTrueque(this, E, c, buscada(this.D.trueques, c, this.team))) break; }
    const n = c && this.truequeDe(c); if (!n) { await dice(E.rechaza); this.mode = 'explore'; return; }
    await Promise.all([necesita([traje(n)]), dice(E.entrega)]); const antes = { ...c }; await this.haceTrueque(v, c, n); q.hecho = true; await resultadoTrueque(this, E, antes, n); await this.bautiza(n); this.ui.hud(); this.suceso('trato'); a.pose('derrota'); await dice(E.hecho); a.pose(null); if (this.run) this.mode = 'explore';
  },
  // La criatura que toca a cambio de c. Sale de la semilla de la partida: continuar una partida guardada no da otra distinta por la misma
  truequeDe(c) {
    const K = this.D.trueques, D = this.D, R = this.run, r = rng(R.seed + R.planta * 977 + D.criaturas[c.id].num * 31), es = id => this.legendarias.has(D.criaturas[id].num), busca = buscada(K, c, this.team);
    const ids = candidatas({ D, prog: this.prog, c, equipo: this.team, cabe: id => this.cabe(id), legendaria: es, abierta: id => this.legendarioAbierto(id), mia: id => this.tengo(id) }), n = elige(K, ids.map(id => this.mio(id, c.nivel, { naturaleza: this.prog.naturalezaSalvaje(id, r) })), busca, r); if (!n) return null;
    const nivel = rep => { n.rep = rep; this.setLevel(n, n.nivel); return fuerza(n); }; if (!compensacion(K, busca, nivel)) delete n.rep;
    n.vida = Math.max(1, Math.round(c.vida / c.vidaMax * n.vidaMax)); if (c.exp) n.exp = c.exp; if (R.dos) n.j = c.j; return n; // llega igual de cansada: cambiar no cura
  },
  // Una luz se lleva a la tuya y otra trae a la nueva, que ocupa su sitio en el equipo
  async haceTrueque(v, c, n) {
    const i = this.team.indexOf(c), al = this.allies[i], a = v.act, h = this.hero.position, R = this.run, ramp = 'vinculo', sale = al && !al.off ? al.mid : h.clone().setY(1.2), mano = a.mid;
    const viaja = (de, hasta, rampa) => this.tween(.75, t => { const p = de.clone().lerp(hasta, t * t * (3 - 2 * t)); p.y += Math.sin(t * Math.PI) * 1.4; this.fx.burst(p, 3, rampa, .8, { l: .45 }); this.fx.glow(p, .8, rampa, .12); });
    this.mode = 'choice'; snd('cambio'); if (al && !al.off) { al.flash = 1; await this.tween(.4, t => { al.dis = t; al.y = t * .6; }); al.vis = false; } await viaja(sale, mano, ramp); a.squash(1.15, .85); this.fx.ring(a.pos, 1.6, ramp); snd('atrapa', { gain: .6 }); await this.wait(.45); a.pose('manda'); snd('invocar'); await viaja(mano, sale, 'luz');
    this.suelta(c); this.team[i] = n; const b = this.prog.base(n.id); if (!this.meta.seen.includes(b)) this.meta.seen.push(b); (R.nat[b] ||= []).push(n.naturaleza); this.save(); if (al && !al.off) { al.dispose(); this.allies[i] = undefined; } this.followers(); this.ui.hud();
    this.fx.burst(sale, 60, 'luz', 4, { up: 1.5 }); this.fx.ring(sale.clone().setY(0), 2.4, 'luz'); this.gfx.shake = .15; snd('mejora'); await this.wait(.7);
  }
};
