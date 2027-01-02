// La gente de las islas: no pelea ni encarga nada, habla. Lo que cuentan cambia con tus medallas, con la marea y con lo que ya has hecho; unas cosas son verdad y otras no.
// Y el cuaderno, donde se apunta solo lo que te dicen, lo que lees en las paredes y lo que ves pintado. Se abre desde el mapa.
// Son métodos de Game (se añaden a su prototipo en game.js). Quién es cada uno, qué dice y los textos del cuaderno, en costa.json. Lo apuntado va en meta.cuaderno, así que dura de una partida a otra.
import { RIGHT } from '../render/gfx.js';
import { Trainer } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import { dialogo } from '../interfaz/dialogo.js';
import { snd } from '../audio/audio.js';

// Cada condición de «si»
const SI = { aveces: g => g.seVeLaIsla?.(), abierto: g => !!g.run.leyendas?.abierto, medalla: g => !!g.run.medallas?.includes(g.planta.id) };
// Lo que dice ahora: el último bloque que se cumple
export const loQueDice = (g, L) => [...L].reverse().find(q => g.cuantasGanadas >= (q.medallas || 0) && (!q.marea || q.marea === g.marea) && (!q.si || SI[q.si](g)))?.frases ?? L[0].frases;

export const Lugarenos = {
  // Se ponen cada vez que se entra, porque al salir se recogen todos los muñecos
  gente(s, r, monta) {
    const P = this.run.puntos[s.id] ||= [], L = (this.D.costa?.gente[this.planta.id] ?? []).filter(q => q.sala === s.id && this.T[q.quien]); if (!L.length || this.pv.hostil(s.id) && !this.pv.limpia(s.id)) return; for (let i = P.length - 1; i >= 0; i--) if (P[i].vecindario) P.splice(i, 1);
    L.forEach((q, k) => {
      const p = (r.gente ||= {})[q.id] ||= this.sitioEn(s, r, 71 + k, { entre: 2.8 }); if (!p) return; const a = new Trainer(this, q.quien); this.actors.add(a); a.pos.copy(p); this.aparece(a); const mira = () => a.face(this.hero.position.clone().sub(p).dot(RIGHT)); mira(); if (!r.genteChoca?.[q.id]) { (r.genteChoca ||= {})[q.id] = true; r.colliders.push({ x: p.x, z: p.z, r: .42 }); }
      P.push({ vecindario: true, fijo: true, p, y: 2.4, cerca: 1.9, lejos: 7, html: c => `${icon('ojo', '#ffe0a0', 2)}<b>${c ? 'Hablar' : this.T[q.quien].nombre}</b>`, go: () => this.mode === 'explore' && this.charlaCon(q, a, mira) });
    }); if (this.pv.actual === s.id) this.puntos = P;
  },
  async charlaCon(q, a, mira) { const R = this.run; this.mode = 'choice'; mira?.(); if (a && !a.off) a.pose('manda'); await dialogo(this, q.quien, loQueDice(this, q.dice).map(t => t.replaceAll('{medallas}', this.cuantasGanadas))); if (this.run !== R) return; await this.trasCharla?.(q); if (q.nota) this.anotaCuaderno(q.nota); this.mode = 'explore'; },

  // ---------- el cuaderno
  enCuaderno(id) { return !!this.meta.cuaderno?.includes(id); },
  // Apunta algo la primera vez que se sabe. Devuelve si era nuevo
  anotaCuaderno(id) { if (this.enCuaderno(id) || !this.D.costa?.cuaderno[id]) return false; (this.meta.cuaderno ||= []).push(id); this.save(); snd('ui_confirmar', { gain: .5, rate: .8 }); this.ui.float(this.hero.position.clone().setY(2.5), 'Apuntado en el cuaderno', '#ffe8b0'); this.ensenaAviso('cuaderno', 'Lo que te cuentan y lo que encuentras se apunta en el cuaderno. Está en el mapa.'); return true; },
  get cuaderno() { const K = this.D.costa?.cuaderno ?? {}; return (this.meta.cuaderno ?? []).filter(id => K[id]).map(id => ({ id, ...K[id] })); }
};
