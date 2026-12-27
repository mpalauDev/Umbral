// Estadísticas: IV, naturalezas, niveles y etapas de combate. No sabe nada de ninguna especie.
export const STATS = ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'];
// Nombre de cada estadística en los paquetes -> propiedad de la criatura en combate
export const CAMPO = { attack: 'atk', defense: 'def', sp_attack: 'ate', sp_defense: 'dfe', speed: 'vel', accuracy: 'precision', evasion: 'evasion' };
const TOPE = 6;
// Multiplicador de una etapa de -6 a +6: las de combate van en medios y la precisión y la evasión, en tercios
export const deEtapa = (n, campo) => { const b = campo === 'precision' || campo === 'evasion' ? 3 : 2; return n >= 0 ? (b + n) / b : b / (b - n); };
export const etapa = (c, campo) => c.etapas[campo] ? deEtapa(c.etapas[campo], campo) : 1;
export const sumaEtapa = (c, campo, n) => { const v = Math.max(-TOPE, Math.min(TOPE, (c.etapas[campo] || 0) + n)), d = v - (c.etapas[campo] || 0); c.etapas[campo] = v; return d; };

export function crearEstadisticas(D, rnd) {
  // Genes de los rivales. Los de tus criaturas salen de lo desbloqueado en su especie (criaturas/progreso.js).
  const tirarGenes = (perfectos = 0, resto = true) => { // resto = false: los que no son perfectos se quedan a 0
    const ivs = Object.fromEntries(STATS.map(s => [s, resto ? Math.floor(rnd() * (D.genes.ivMax + 1)) : 0]));
    const libres = [...STATS];
    for (let i = 0; i < perfectos; i++) ivs[libres.splice(Math.floor(rnd() * libres.length), 1)[0]] = D.genes.ivMax;
    const N = Object.keys(D.naturalezas);
    return { ivs, naturaleza: N[Math.floor(rnd() * N.length)] };
  };
  // IV de 0 a 31: cada estadística sale de (2 x base + IV), así que un IV suma IV / (2 x base).
  // genes.equivale pasa las estadísticas de aquí a la escala de base (0 a 255) en la que se mide ese peso. IV 0 no resta nada: es la especie tal cual.
  // La naturaleza sube un 10% una estadística y baja otra (nunca la vida).
  const factorGenes = (s, base, ivs, naturaleza) => {
    const n = D.naturalezas[naturaleza], p = D.genes.naturalezaPct;
    const iv = ivs ? 1 + ivs[s] / (2 * base * D.genes.equivale[s]) : 1;
    return iv * (n?.sube === s ? 1 + p : n?.baja === s ? 1 - p : 1);
  };
  // Valores finales de una especie o forma a un nivel
  const calcula = (id, nivel, { ivs = null, naturaleza = null, multVida = 1, multAtaque = 1, multVelocidad = 1 }) => {
    const b = D.criaturas[id], k = 1 + D.combate.nivelBonus * (nivel - 1), st = s => b[s] * factorGenes(s, b[s], ivs, naturaleza);
    return { vidaMax: Math.round(st('vida') * k * multVida), atk: st('ataque') * k * multAtaque, def: st('defensa'), ate: st('ataqueEsp') * k * multAtaque, dfe: st('defensaEsp'), vel: st('velocidad') * multVelocidad };
  };
  return { tirarGenes, factorGenes, calcula };
}
