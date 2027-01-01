// Clases de entrenador durante la partida: elegirlas, subirlas, aplicarlas y desbloquear nuevas entre partidas.
// Son métodos de Game (se añaden a su prototipo en game.js). Los datos están en entrenador.json; las reglas, en lecciones.js.
import { abierta, dice, ofreceMejoras, puedeRenovar, renuevaMejoras, proxima, pideTexto, llevas, maximo, nivelDe, mias, caben, textosDe, reglasDe, pasivasDe } from './lecciones.js';
import { disponible, activa } from './rasgos.js';
import { valeTalento, sumaMods, pasivas } from './talentos.js';
import { pasiva } from './personajes.js';
import { sumaOrigen } from './origen.js';
import { snd } from '../audio/audio.js';

export const Entrenador = {
  // Cuánto suman para un efecto el talento permanente, la pasiva del personaje y los premios de las misiones; 0 si nada. Las clases van aparte, en ponMejoras
  entrena(efecto) { return this.run ? this.talento(efecto) + pasiva(this.run.entrenador, efecto) + this.favor('entrena:' + efecto) + sumaOrigen(this.run.origen, efecto) : 0; },
  // Cuánto vale un talento de la Fragua (talentos.json)
  talento(efecto) { return valeTalento(this.D.talentos, this.meta.talentos, efecto); },
  // Lo conseguido entre todas las partidas, que es lo que abre mejoras nuevas
  cuenta() { const m = this.meta, H = m.hitos || {}; return { combates: Math.max(H.combates || 0, m.marca?.wins || 0), criticos: H.criticos || 0, partidas: H.partidas || 0, especies: Object.keys(m.veces || {}).length, planta: Math.max(m.marca?.planta || 0, this.run ? this.puesto + 1 : 0) }; },
  anota(que, n = 1) { const H = this.meta.hitos ||= { combates: this.meta.marca?.wins || 0 }; H[que] = (H[que] || 0) + n; },
  // Mejoras que se acaban de abrir y aún no se han anunciado
  abreMejoras() { const Y = this.meta.lecciones ||= [], C = this.cuenta(), L = this.D.entrenador.lista.filter(m => m.pide && !Y.includes(m.id) && abierta(m, C)); if (L.length) { Y.push(...L.map(m => m.id)); this.save(); } return L; },
  avisaMejoras() { for (const m of this.abreMejoras()) (this.run.abiertas ||= []).push(m.id), snd('mejora'), this.ui.banner(m.nombre, 'Nueva clase de entrenador', 'luz', true); },
  // Todas, para el menú: { ...clase, nivel, max, dice, textos, abierta, cabe, pideTexto, llevas }
  lecciones() { const K = this.D.entrenador, C = this.cuenta(), T = this.run?.ent, sitio = caben(K, T); return K.lista.map(m => { const n = nivelDe(m, T), a = !!n || abierta(m, C); return { ...m, nivel: n, max: maximo(m), dice: n ? textosDe(m, n).join('. ') : m.texto, textos: textosDe(m, n), cabe: !!n || sitio, abierta: a, ...(a ? {} : { falta: pideTexto(m), llevas: llevas(m, C) }) }; }); },
  ponMejoras() {
    const M = this.run.mods, K = this.D.entrenador, T = this.run.ent; for (const k in M) if (k.startsWith('entrenador.')) delete M[k];
    sumaMods(M, this.D.talentos, this.meta.talentos, K.combate); const P = pasivas(this.D.talentos, this.meta.talentos, this.D.estadosAlterados) ?? {}, R = reglasDe(K, T);
    for (const G of [pasivasDe(K, T), this.ganchosOrigen()]) for (const [h, L] of Object.entries(G)) P[h] = [...P[h] ?? [], ...L]; if (Object.keys(P).length) M['entrenador.pasivas'] = P; if (Object.keys(R).length) M['entrenador.clases'] = R; this.ponTrucos();
  },
  // Parte de la vida que recupera todo el equipo al ganar a un entrenador
  curaVictoria(gana) { return gana ? (reglasDe(this.D.entrenador, this.run.ent).win_heal ?? []).reduce((s, e) => s + e.fraction, 0) : 0; },
  // De qué mejora sale esa cura, para encenderla
  fuenteVictoria() { return reglasDe(this.D.entrenador, this.run.ent).win_heal?.[0]?.fuente; },
  // Elegir una de tres: una clase nueva, si caben más, o subir una de las tuyas. Con todo al máximo no pregunta
  async eligeMejora(titulo = 'Elige una clase de entrenador') {
    const K = this.D.entrenador, R = this.run, C = this.cuenta(); let L = ofreceMejoras(K, R.ent, C, this.rnd, this.talento('opciones')); if (!L.length) return false; const q = proxima(K, C), llevo = mias(K, R.ent); snd('reliquia', { gain: .5 });
    const pista = `Llevas ${llevo.length} de ${K.maxClases} clases${llevo.length ? `: ${llevo.map(m => `${m.nombre} ${nivelDe(m, R.ent)}`).join(', ')}` : ''}${q && caben(K, R.ent) ? `. ${pideTexto(q)} para desbloquear «${q.nombre}» (${llevas(q, C)} de ${q.pide.n})` : ''}`;
    let id; for (;;) { id = await this.ui.lecciones(L.map(m => { const n = nivelDe(m, R.ent); return { ...m, tengo: n, max: maximo(m), dice: dice(m, n + 1) }; }), titulo, pista, !!disponible(R, 'baraja') && puedeRenovar(K, R.ent, C, L)); if (id !== 'baraja_rasgo') break; if (puedeRenovar(K, R.ent, C, L) && activa(this, 'baraja')) { L = renuevaMejoras(K, R.ent, C, this.rnd, L); snd('cambio'); } }
    R.ent[id] = (R.ent[id] || 0) + 1; this.ponMejoras(); snd('mejora'); const p = this.hero.position; this.fx.burst(p.clone().setY(1.2), 45, 'luz', 3.5, { up: 2 }); this.fx.ring(p, 2, 'luz'); this.ui.hud(); return true;
  }
};
