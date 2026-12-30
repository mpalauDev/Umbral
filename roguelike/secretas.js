// Salas secretas, las que hay tras un muro hueco: qué esconde cada una y cómo se recoge. Los números, en "secreta" de partida.json (piso).
// eligeSecreto es una regla sin gráficos ni DOM; Secretas son métodos de Game (se añaden a su prototipo en game.js).
import { traje } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { Trainer } from '../criaturas/actor.js';
import { at, block, col, merge } from '../escenario/world.js';
import { icon } from '../interfaz/icons.js';
import { arte, dibujoDe } from '../interfaz/menu-arte.js';
import { dialogo } from '../interfaz/dialogo.js';
import { rng } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';
import { sortea } from './zonas.js';

export const SECRETOS = ['enfermera', 'cofre', 'objeto', 'revivir', 'competitivo', 'alijo', 'santuario', 'trato'];
// Cuál toca, por peso. ultimo: el de la secreta anterior, que no se repite mientras haya otro. hay(id): si se puede poner
export function eligeSecreto(K, R, ultimo = null, hay = () => true) {
  const L = SECRETOS.filter(k => K[k]?.peso > 0 && hay(k)), otros = L.filter(k => k !== ultimo), S = otros.length ? otros : L;
  return S.length ? sortea(S, Object.fromEntries(S.map(k => [k, K[k].peso])), R) : 'alijo';
}
const pieza = (material, L) => { const g = new THREE.Group(); g.add(new THREE.Mesh(merge(L), material.clone())); return g; };
// Un petate atado, con un farolillo y una llave encima
const petate = m => pieza(m, [
  col(at(new THREE.CylinderGeometry(.3, .3, 1, 10), 0, .3, 0, 0, 0, Math.PI / 2), 0xb0763e), ...[-.28, .28].map(x => col(at(new THREE.CylinderGeometry(.33, .33, .1, 10), x, .3, 0, 0, 0, Math.PI / 2), 0x5a3420)),
  col(at(new THREE.SphereGeometry(.3, 9, 7), .1, .26, .5), 0xd8b070), col(at(new THREE.ConeGeometry(.15, .2, 7), .1, .6, .5), 0xe8c890),
  col(at(new THREE.TorusGeometry(.12, .045, 6, 12), -.2, .74, 0), 0xffc84a, .6), col(at(block(.07, .07, .3, .01), -.2, .64, .16), 0xffc84a, .5)
]);
export const Secretas = {
  monta_secreta(s, r) {
    const K = this.D.piso.secreta, R = this.run, p = this.hero.position.clone(), doble = this.mecha('oido') >= 4 ? 2 : 1, O = this.objetosSecretos(K);
    const q = R.secreto = eligeSecreto(K, rng(s.semilla), R.secreto, k => k === 'enfermera' ? !!this.T[K.enfermera.id] : !(k in O) || !!O[k]);
    R.secretos++; this.hecha(s.id); this.fiesta(s, r); snd('cofre'); this.fx.burst(p.clone().setY(1), 60, 'luz', 4, { up: 2 });
    if (q === 'competitivo') R.competitivo = 1; if (q === 'alijo') return this.ponAlijo(s, r, K.alijo, doble);
    if (doble > 1) this.gana(K.alijo.ceniza, p); if (O[q]) return this.ponObjeto(s, r, O[q]);
    if (q === 'enfermera') return this.montaEnfermera(s, r, K.enfermera); if (q === 'cofre') return this.cofre(s, r, K.cofre.clase); if (q === 'santuario') return this.monta_altar(s, r);
    const v = K.trato.vida; this.ara(s, r, ['#ff4a6a'], () => `${icon('jefe', '#ff5a8a', 2)}<b>Un trato</b><span>una reliquia por el ${Math.round(v * 100)}% de tu vida</span>`, async () => { this.pagaVida(v); await this.wait(.3); await this.relic('Trato hecho'); return true; });
  },
  // Qué objeto saldría de cada clase, o null: uno de mochila, uno de revivir y uno de equipar de los buenos, que solo sale una vez por partida
  objetosSecretos(K) {
    const cabe = o => (this.menu.bolsa[o.id] || 0) < (this.menu.obj.max || 9), saca = f => this.menu.sortear('tesoro', this.rnd, o => cabe(o) && f(o)), v = this.objetoRevivir;
    return { objeto: saca(o => !o.equipa && !o.revive), revivir: v && cabe(v) ? v.id : null, competitivo: this.run.competitivo ? null : saca(o => o.equipa && (!o.rareza || K.competitivo?.rarezas.includes(o.rareza))) };
  },
  // Provisiones de alguien que pasó antes. Se ven en el suelo y se recogen al acercarse
  ponAlijo(s, r, K, doble) {
    const p = new THREE.Vector3(0, 0, 0), g = petate(this.hero.material); g.rotation.y = Math.PI / 4; r.group.add(g); r.colliders.push({ x: 0, z: 0, r: .6 }); const l = this.luz(r, p.clone().setY(1.2), [1.3, 1, .4], 4.5, 1.1, 1);
    this.run.puntos[s.id] = [{ p, y: 1.7, cerca: 1.6, lejos: 6, solo: true, html: () => `${icon('llave', '#ffd45a', 2)}<b>Provisiones</b><span>alguien las escondió aquí</span>`, go: () => {
      this.quita(s); r.group.remove(g); r.colliders = r.colliders.filter(c => c.x || c.z || c.r !== .6); l.base = 0; snd('recoger'); this.fx.burst(p.clone().setY(.6), 50, 'luz', 3.5, { up: 2 });
      const [id] = Object.keys(this.daBolas(K.bolas * doble, p) || {}); if (id) this.salta(this.bolaMesh(id), p); this.daLlaves(K.llaves * doble, p); this.gana(K.ceniza * doble, p);
    } }];
  },
  // Un objeto en un pedestal, para cogerlo
  ponObjeto(s, r, id) {
    const o = this.menu.def(id), rz = this.menu.rareza(o), c = rz ? parseInt(rz.color.slice(1), 16) : 0xc9ec74, p = new THREE.Vector3(0, 0, 0), m = this.hero.material;
    r.group.add(pieza(m, [col(at(block(1, .55, 1), 0, .27, 0), r.th.wall[1]), col(at(block(1.2, .14, 1.2), 0, .6, 0), r.th.wall[0])])); r.colliders.push({ x: 0, z: 0, r: .75 });
    const g = pieza(m, [col(new THREE.OctahedronGeometry(.27), c, .7), col(at(new THREE.TorusGeometry(.36, .035, 6, 18), 0, 0, 0, 0, Math.PI / 2), 0xffffff, .5)]); r.group.add(g); const l = this.luz(r, p.clone().setY(1.5), [1.1, .85, .45], 3.4, 1, 1);
    r.tick = dt => { g.rotation.y += dt * 1.2; g.position.y = 1.25 + Math.sin(this.time * 2) * .07; };
    this.run.puntos[s.id] = [{ p, y: 2.1, cerca: 1.9, lejos: 6, html: cerca => `${arte(dibujoDe(o), 1.5)}<b${rz ? ` style="color:${rz.color}"` : ''}>${o.nombre}</b>${cerca ? `<span>${o.texto}</span>` : ''}`, go: () => {
      if (!this.menu.dar(id)) { this.ui.float(p.clone().setY(1.8), 'No te caben más', '#ffb0a0'); snd('ui_error'); return; }
      this.quita(s); r.group.remove(g); l.base = 0; snd('recoger'); this.ui.float(p.clone().setY(1.8), `+1 ${o.nombre}`, rz?.color ?? '#c9ec74'); this.fx.burst(g.position.clone(), 40, 'luz', 3, { up: 1 }); this.ui.hud();
    } }];
  },
  // Una enfermera que levanta a una criatura caída, una sola vez. Si no hay ninguna, cura un poco al equipo o te espera
  montaEnfermera(s, r, K) {
    const p = s.enfermera = BACK.clone().multiplyScalar(.8); r.colliders.push({ x: p.x, z: p.z, r: .5 }); this.luz(r, p.clone().setY(1.8), [.8, 1.25, 1.1], 5, 1, 1);
    this.run.puntos[s.id] = [{ p, y: 2.5, cerca: 2.1, lejos: 8, html: () => `${icon('corazon', '#8cf0c8', 2)}<b>${this.T[K.id].nombre}</b><span>${this.caidas.length ? 'levanta a una criatura caída' : 'cura al equipo'}</span>`, go: async () => { this.mode = 'choice'; if (await this.atiende(K)) this.quita(s); this.ui.hud(); this.mode = 'explore'; } }];
    this.ponEnfermera(s);
  },
  // Al volver a su sala sigue ahí
  ponEnfermera(s) { const a = this.actorEnfermera = new Trainer(this, this.D.piso.secreta.enfermera.id); this.actors.add(a); a.pos.copy(s.enfermera); this.aparece(a); a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT)); },
  // Devuelve si ya ha hecho su trabajo
  async atiende(K) {
    const a = this.actorEnfermera, C = this.caidas, dice = L => dialogo(this, K.id, L), carta = (v, c, pie) => `<button class="card" data-v="${v}" data-k="${v + 1}" ${v ? '' : 'data-enter'}><kbd>${v + 1}</kbd>${this.ui.dibujo(traje(c))}<b>${c.nombre}</b><span>Nv ${c.nivel}</span><span>${pie}</span></button>`; if (a && !a.off) { a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT)); a.pose('manda'); }
    if (C.length) {
      await dice(K.dice.caida); const pie = `vuelve con ${Math.round(this.alLevantar(K.vida) * 100)}% de vida`, i = C.length > 1 ? +await this.ui.modal(`<h2>¿A quién levanta?</h2><p>Solo puede con una.</p><div class="cards el">${C.map((c, i) => carta(i, c, pie)).join('')}</div>`) : 0;
      const v = this.levanta(C[i], K.vida); this.followers(); snd('curar'); this.fx.ring(this.hero.position, 2.4, 'planta'); this.ui.float(this.hero.position.clone().setY(2.3), `${C[i].nombre} se levanta, +${v} de vida`, '#c9ec74'); await dice(K.dice.adios); return true;
    }
    if (this.team.every(c => c.vida >= c.vidaMax)) { await dice(K.dice.sanas); return false; }
    await dice(K.dice.heridas); if (await this.ui.modal(`<h2>Nadie ha caído</h2><p>Solo puede ayudarte una vez en esta sala.</p><button class="go" data-v="cura" data-k="1" data-enter>Que cure al equipo un ${Math.round(K.cura * 100)}%</button><button class="lnk" data-v="no" data-k="2">Volver cuando haga falta (2)</button>`) !== 'cura') return false;
    this.cura(K.cura); this.fx.ring(this.hero.position, 2.4, 'planta'); await dice(K.dice.adios); return true;
  }
};
