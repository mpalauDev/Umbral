// El guía de un mundo: quien te recibe en la primera sala, te dice a qué vas y te llama al ganar la primera medalla.
// Son métodos de Game (se añaden a su prototipo en game.js). Quién es y qué dice, en "guia" de mundos.json; su nombre, en entrenadores/fichas.json.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { Trainer } from '../criaturas/actor.js';
import { icon, TN } from '../interfaz/icons.js';
import { figura } from '../escenario/adornos.js';
import { dialogo } from '../interfaz/dialogo.js';
import { rellena, charla } from './lideres.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const Guia = {
  // El de esta planta, o null
  get guia() { return this.planta?.guia && this.T[this.mundo?.guia?.id] ? this.mundo.guia : null; },
  // Quien da las criaturas iniciales. Si se empieza más abajo no está delante, pero contesta por la bola de la vara
  get profesor() { const G = this.guia || this.D.mundos?.[0]?.guia; return G && this.T[G.id] ? G : null; },
  get cuantasMedallas() { const M = this.meta.medallas || {}; return this.D.gimnasios.lideres.lista.filter(l => M[l.id] && this.deAqui(l)).length; },
  // El líder de esta planta mientras no tengas su medalla: es lo que se enseña como objetivo
  get objetivo() { const l = this.run && this.lider; return l && !this.meta.medallas?.[l.id] ? l : null; },
  // Lo que se puede nombrar en sus frases
  huecos(l = this.lider) {
    const T = this.team.map(c => this.D.criaturas[c.id].nombre), G = this.profesor; return { nombre: this.run.nombres?.filter(Boolean).join(' y ') || 'joven', criatura: T.join(' y '), profesor: G ? this.T[G.id].nombre : '', lider: l ? this.T[l.id].nombre : '', medalla: l?.medalla.nombre ?? '', tipo: l ? TN[l.tipo].toLowerCase() : '', medallas: this.cuantasMedallas };
  },
  // En la sala de entrada, al fondo y junto a su mesa. nueva: la sala se acaba de construir
  ponGuia(s, r, nueva) {
    const G = this.guia; if (!G) return;
    if (nueva) {
      const L = r.doors.map(d => d.pos), libre = p => r.free(p.x, p.z, .75), lejos = p => Math.min(9, ...L.map(q => Math.hypot(q.x - p.x, q.z - p.z)));
      let mejor = null, nota = -1e9; for (const k of [3.8, 3.4, 4.2, 3, 2.6]) for (const u of [0, -1, 1, -1.8, 1.8]) for (const m of [1, -1]) { const p = BACK.clone().multiplyScalar(k).addScaledVector(RIGHT, u), q = p.clone().addScaledVector(RIGHT, 1.95 * m); if (!libre(p) || !libre(q)) continue; const v = Math.min(lejos(p), 3) + Math.min(lejos(q), 3.4) - Math.abs(u) * .2; if (v > nota) { nota = v; mejor = [p, q]; } }
      const [p, q] = mejor || [BACK.clone().multiplyScalar(3.4)]; s.guia = p; s.mesa = q; r.colliders.push({ x: p.x, z: p.z, r: .5 });
      if (q) { const f = figura('mesa'); f.g.position.copy(q); f.g.rotation.y = Math.PI / 4; r.group.add(f.g); for (const k of [-.7, 0, .7]) r.colliders.push({ x: q.x + RIGHT.x * k, z: q.z + RIGHT.z * k, r: .55 }); this.luz(r, q.clone().setY(1.7), [1, .85, .55], 3.6, .45, 2).slow = 1; }
      (this.run.puntos[s.id] ||= []).push({ p, y: 2.5, cerca: 2.1, lejos: 8, fijo: true, html: c => `${icon('ojo', '#ffe08a', 2)}<b>${c ? 'Hablar' : this.T[G.id].nombre}</b>`, go: async () => { this.mode = 'choice'; await this.habla(charla(G, this.cuantasMedallas, !!this.meta.mundos?.[this.mundo.id]?.fin)); this.mode = 'explore'; } });
    }
    this.mesaGuia = s.mesa; const a = this.actorGuia = new Trainer(this, G.id); this.actors.add(a); a.pos.copy(s.guia); this.aparece(a); a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT));
  },
  async habla(L, l) { const a = this.actorGuia; if (a && !a.off) { a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT)); a.pose('manda'); } await dialogo(this, this.profesor.id, L.map(t => rellena(t, this.huecos(l)))); },
  // Antes de elegir criatura. La primera vez de todas se presenta; las demás, una frase
  async recibeGuia() {
    const G = this.guia, P = this.profesor; if (!G) this.actorGuia = this.mesaGuia = null; else this.ui.room(this.lugar(), G.sitio);
    if (G && !this.guiaVisto && G.recibe?.length) return this.habla(G.recibe); const L = G ? P?.elige : P?.lejos; if (L?.length) await this.habla([L[this.run.seed % L.length]]);
  },
  // Ya con criatura. La primera vez, qué hay que hacer y la mejora de salida
  async despideGuia() { const G = this.guia; if (!G || this.guiaVisto) return; if (G.despide?.length) await this.habla(G.despide); this.guiaVisto = true; this.save(); this.ui.hud(); },
  // La primera medalla de todas: te llama por el farol y te dice quién tiene la siguiente
  async llamaGuia() {
    const G = this.mundo?.guia, R = this.recorrido, sig = R.plantas[R.i + 1], l = sig && this.D.gimnasios.lideres.lista.find(q => q.planta === sig.id); if (!G?.llama?.length || !l || !this.T[G.id] || this.cuantasMedallas !== 1) return;
    const ganada = this.lider.medalla.nombre; await this.habla(G.llama.map(t => t.replaceAll('{ganada}', ganada)), l);
  }
};
