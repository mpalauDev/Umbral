// La guarida de los bandidos: una sala apartada, tras una cerradura o una barrera, donde guardan una criatura en una jaula tapada. Al vencerlos a todos, es tuya.
// Son métodos de Game (se añaden a su prototipo en game.js). Los números, en 'guarida' de partida.json.
import * as THREE from '../vendor/three.module.min.js';
import { necesita } from '../criaturas/actor.js';
import { jaula } from '../escenario/zona.js';
import { rng, easeOut } from '../nucleo/util.js';
import { sortea } from './zonas.js';
import { sorteaMarca } from './lances.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const Guarida = {
  // Qué cierra la guarida de esta planta; '' si no hay
  barreraGuarida() { const K = this.D.piso.guarida, r = rng(this.run.seed + this.run.planta * 97 + 13); if (r() >= K.prob) return ''; const L = ['cerradura', ...new Set(this.planta.barreras || ['rocas'])]; return sortea(L, Object.fromEntries(L.map(b => [b, b === 'cerradura' ? K.cerradura : 1])), r); },
  monta_guarida(s, r) {
    let p = V(0, 0, 0), m = -1e9; for (let x = -s.w; x <= s.w; x++) for (let z = -s.h; z <= s.h; z++) if (r.free(x, z, 1.35)) { const d = -x - z - Math.abs(x - z) * .4 + Math.min(4, ...r.doors.filter(q => !q.tapa).map(q => Math.hypot(q.pos.x - x, q.pos.z - z))) * 2; if (d > m) { m = d; p = V(x, 0, z); } }
    const J = s.jaula = { ...jaula(r), p }; J.g.position.copy(p); r.colliders.push(J.c = { x: p.x, z: p.z, r: 1.5 }); J.luz = this.luz(r, p.clone().setY(1.6), [1.1, .5, 1.3], 5, 1, 4); let t = 2;
    // Lo que hay dentro se mueve, y a veces asoman los ojos por debajo de la tela
    r.tick = dt => { if (J.abierta) return; t -= dt; J.g.rotation.z = t < .5 ? Math.sin(t * 50) * .035 * Math.max(0, t) * 2 : 0; J.g.rotation.y = t < .5 ? Math.sin(t * 37) * .03 * Math.max(0, t) * 2 : 0; if (t < 0) { t = 1.6 + Math.random() * 2.4; if (this.mode === 'explore') { snd('golpe', { gain: .22, rate: 1.4 }); this.fx.dust(p, 6, 1.6); if (Math.random() < .5) this.ui.float(p.clone().setY(3), '?', '#e0a0ff'); } } if (t > .8 && t < 1.5) for (const q of [-.13, .13]) this.fx.p(p.x + .9 + q, .42, p.z + 1.28 - q, { l: .06, s: 3, s2: 3, ramp: 'luz' }); };
    this.ensenaAviso('guarida', 'Bandidos. Tienen algo vivo en esa jaula y no se ve qué es. Véncelos a todos y te lo quedas.');
  },
  rivales_guarida(s, r) { return this.rivales_grupo(s, r); },
  // Al caer el último: se levanta la tela, se abre la jaula y la criatura se une al equipo
  async abreJaula() {
    const s = this.sala, J = s.jaula, K = this.D.piso.guarida, P = this.pesosSalvajes(), mias = this.team.map(c => this.prog.base(c.id)), nuevas = Object.keys(P).filter(i => !mias.includes(this.prog.base(i))), L = nuevas.length ? nuevas : Object.keys(P), lv = this.nivelSala() + K.nivel, id = sortea(L, Object.fromEntries(L.map(i => [i, P[i] * (this.D.criaturas[i].rareza === 'rara' ? K.rara : 1)])), this.rnd), g = this.gfx, h = this.hero.position;
    this.mode = 'trans'; this.heroSpd = 0; if (!J) return this.open(); await necesita([id]); for (const a of [...this.actors]) if (a.trainer) { this.fx.dust(a.pos, 14, 2); this.tween(.35, t => { a.dis = t; }).then(() => a.dispose()); } this.foe = this.tr = null;
    const t0 = g.target.clone(), p = J.p.clone().setY(.8); await this.tween(.6, t => { g.target.lerpVectors(t0, p, t * t * (3 - 2 * t)); }); J.abierta = true; for (let k = 0; k < 3; k++) { snd('golpe', { gain: .35, rate: 1 + k * .2 }); await this.tween(.16, t => { J.g.rotation.z = Math.sin(t * 12) * .05 * (1 - t); }); await this.wait(.14); }
    snd('fallo', { rate: .7 }); await this.tween(.45, t => { J.tela.position.set(-1.6 * easeOut(t), 3 * easeOut(t), -1.6 * easeOut(t)); J.tela.rotation.z = t * .9; }); J.tela.visible = false; const c = this.mk(id, lv, { marca: sorteaMarca(this.D.marcas, this.rnd), ...this.M.tirarGenes(K.ivs, false) }); c.extra = K.extra;
    const a = this.spawnAct(id); a.pos.copy(J.p); a.y = .2; a.flash = 1; a.face(1); snd('reliquia'); this.fx.star(a.mid, 2, 'luz', .3); await this.wait(.55); snd('puerta'); await this.tween(.4, t => { J.reja.position.y = -2.7 * t * t; }); J.reja.visible = false; this.room.colliders = this.room.colliders.filter(q => q !== J.c); J.luz.base = 0; this.fx.burst(J.p.clone().setY(1), 70, 'luz', 4.5, { up: 2 }); this.gfx.shake = .2;
    const b = this.room.free(h.x + 1, h.z, .3) ? h.clone().add(V(1, 0, 0)) : h.clone(), o = a.pos.clone(); await this.tween(.5, t => { a.pos.lerpVectors(o, b, easeOut(t)); a.y = Math.sin(t * Math.PI) * 1.2; }); this.ui.banner(this.D.criaturas[id].nombre, 'Está libre y quiere ir contigo', this.D.criaturas[id].tipos[0], true); await this.wait(1.1); a.dispose(); this.mode = 'choice'; await this.join(c); this.followers(); this.open();
  }
};
