// Lo que cambia en una criatura al usar una mecánica de los objetos clave (roguelike/claves.json). Sin gráficos y sin nombres propios.
// clase 'forma': otras características, tipos o habilidad hasta que acaba el combate. 'unico': su próximo movimiento de un tipo pega más. 'grande': más vida y más fuerza durante unas rondas.
// Lo que tenía antes se guarda en c.despierto.de y duerme() lo devuelve tal cual, así que nada de esto sale del combate.
const CIFRA = { ataque: 'atk', defensa: 'def', ataqueEsp: 'ate', defensaEsp: 'dfe', velocidad: 'vel' }, GUARDA = ['tipos', 'habilidad', 'vidaMax', 'atk', 'def', 'ate', 'dfe', 'vel', 'defBase', 'base'];
// k: fila de claves.json. pieza: la de bazar.json que gasta, o null. tipos: los de los cristales, para 'unico'. false si ya está despierta o ha caído
export function despierta(c, k, { pieza = null, tipos = [] } = {}) {
  if (c.despierto || c.vida <= 0) return false; const de = Object.fromEntries(GUARDA.map(p => [p, c[p]])); c.despierto = { id: k.id, clase: k.clase, de, dano: k.dano ?? 1, seguro: !!k.seguro, tipos, quedan: k.rondas ?? null, escala: k.escala ?? 1, aspecto: pieza?.aspecto ?? null };
  if (k.clase === 'forma' && pieza) {
    const n = { ...c.base }; for (const [s, m] of Object.entries(pieza.mejora ?? {})) if (CIFRA[s]) n[CIFRA[s]] *= m; Object.assign(c, n, { base: n, defBase: n.def });
    if (pieza.tipos?.length) c.tipos = pieza.tipos; if (pieza.habilidad) c.habilidad = pieza.habilidad;
  }
  if (k.vida) { const p = c.vida / c.vidaMax; c.vidaMax = Math.round(c.vidaMax * k.vida); c.vida = Math.max(1, Math.round(p * c.vidaMax)); }
  return true;
}
// Vuelve a ser como era y conserva la proporción de vida
export function duerme(c) {
  const d = c.despierto; if (!d) return false; const p = c.vida / c.vidaMax, igual = c.vidaMax === d.de.vidaMax; Object.assign(c, d.de); if (!igual) c.vida = c.vida > 0 ? Math.max(1, Math.min(c.vidaMax, Math.round(p * c.vidaMax))) : 0; delete c.despierto; return true;
}
// Mira qué pasaría estando despierta y lo deja todo como estaba, hasta la última cifra
export function comoSi(c, k, x, f) { if (!k || c.despierto) return f(); const vida = c.vida; if (!despierta(c, k, x)) return f(); try { return f(); } finally { duerme(c); c.vida = vida; } }
const cuadra = (d, tipo) => d.clase !== 'unico' || d.tipos.includes(tipo);
// Por cuánto multiplica el daño de un movimiento de ese tipo, y si no puede fallar. Los pregunta motor.js
export const danoDespierto = (c, tipo) => c.despierto && cuadra(c.despierto, tipo) ? c.despierto.dano : 1;
export const aciertaDespierto = (c, tipo) => !!c.despierto?.seguro && cuadra(c.despierto, tipo);
// Pasa una ronda. true si se le acaba ahora
export const pasaRonda = c => c.despierto?.quedan > 0 && --c.despierto.quedan === 0;
