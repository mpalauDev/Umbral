// Mejoras de entrenador durante la partida: elegirlas, aplicarlas y desbloquear nuevas entre partidas.
// Son métodos de Game (se añaden a su prototipo en game.js). Los datos están en entrenador.json; las reglas, en lecciones.js.
import { abierta, vale, dice, modsEntrenador, ofreceMejoras, puedeRenovar, renuevaMejoras, proxima, pideTexto, llevas } from './lecciones.js';
import { disponible, activa } from './rasgos.js';
import { valeTalento, sumaMods, pasivas } from './talentos.js';
import { pasiva } from './personajes.js';
import { snd } from '../audio/audio.js';

export const Entrenador = {
  // Cuánto vale un efecto de entrenador.json: lo elegido en esta partida y el talento permanente que haga lo mismo; 0 si nada
  entrena(efecto) { return this.run ? vale(this.D.entrenador, this.run.ent, efecto) + this.talento(efecto) + pasiva(this.run.entrenador, efecto) + this.favor('entrena:' + efecto) : 0; },
  // Cuánto vale un talento de la Fragua (talentos.json)
  talento(efecto) { return valeTalento(this.D.talentos, this.meta.talentos, efecto); },
  // Lo conseguido entre todas las partidas, que es lo que abre mejoras nuevas
  cuenta() { const m = this.meta, H = m.hitos || {}; return { combates: Math.max(H.combates || 0, m.marca?.wins || 0), criticos: H.criticos || 0, partidas: H.partidas || 0, especies: Object.keys(m.veces || {}).length, planta: Math.max(m.marca?.planta || 0, (this.run?.planta ?? -1) + 1) }; },
  anota(que, n = 1) { const H = this.meta.hitos ||= { combates: this.meta.marca?.wins || 0 }; H[que] = (H[que] || 0) + n; },
  // Mejoras que se acaban de abrir y aún no se han anunciado
  abreMejoras() { const Y = this.meta.lecciones ||= [], C = this.cuenta(), L = this.D.entrenador.lista.filter(m => m.pide && !Y.includes(m.id) && abierta(m, C)); if (L.length) { Y.push(...L.map(m => m.id)); this.save(); } return L; },
  avisaMejoras() { for (const m of this.abreMejoras()) (this.run.abiertas ||= []).push(m.id), snd('mejora'), this.ui.banner(m.nombre, 'Nueva mejora de entrenador', 'luz', true); },
  // Todas, para el menú: { ...mejora, nivel, dice, abierta, pideTexto, llevas }
  lecciones() { const K = this.D.entrenador, C = this.cuenta(); return K.lista.map(m => { const n = this.run?.ent?.[m.id] || 0, a = abierta(m, C); return { ...m, nivel: n, max: K.max, dice: dice(m, n || 1), abierta: a, ...(a ? {} : { falta: pideTexto(m), llevas: llevas(m, C) }) }; }); },
  ponMejoras() { const M = this.run.mods; for (const k in M) if (k.startsWith('entrenador.')) delete M[k]; Object.assign(M, sumaMods(modsEntrenador(this.D.entrenador, this.run.ent), this.D.talentos, this.meta.talentos, this.D.entrenador.combate)); const P = pasivas(this.D.talentos, this.meta.talentos, this.D.estadosAlterados); if (P) M['entrenador.pasivas'] = P; this.ponTrucos(); },
  // Elegir una de tres. Con todo al máximo no pregunta
  async eligeMejora(titulo = 'Elige una mejora de entrenador') {
    const K = this.D.entrenador, R = this.run, C = this.cuenta(); let L = ofreceMejoras(K, R.ent, C, this.rnd, this.talento('opciones')); if (!L.length) return false; const q = proxima(K, C); snd('reliquia', { gain: .5 });
    let id; for (;;) { id = await this.ui.lecciones(L.map(m => { const n = R.ent[m.id] || 0; return { ...m, tengo: n, max: K.max, antes: n ? dice(m, n) : '', dice: dice(m, n + 1) }; }), titulo, q && `${pideTexto(q)} para desbloquear «${q.nombre}» (${llevas(q, C)} de ${q.pide.n})`, !!disponible(R, 'baraja') && puedeRenovar(K, R.ent, C, L)); if (id !== 'baraja_rasgo') break; if (puedeRenovar(K, R.ent, C, L) && activa(this, 'baraja')) { L = renuevaMejoras(K, R.ent, C, this.rnd, L); snd('cambio'); } }
    R.ent[id] = (R.ent[id] || 0) + 1; this.ponMejoras(); snd('mejora'); const p = this.hero.position; this.fx.burst(p.clone().setY(1.2), 45, 'luz', 3.5, { up: 2 }); this.fx.ring(p, 2, 'luz'); this.ui.hud(); return true;
  }
};
