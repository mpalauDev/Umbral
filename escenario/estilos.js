// Estilos visuales del escenario. Cada uno es una ficha en escenario/estilos/<id>.json con sus ambientes;
// roguelike/plantas.json dice qué estilo lleva cada planta. Aquí solo se traducen a lo que usan los constructores de salas.
// Un ambiente se nombra "estilo.ambiente", por ejemplo "ruinas.aljibe".
export const THEMES = {}, MAPAS = {};
const n = h => parseInt(h.slice(1), 16), clave = (e, a) => `${e}.${a}`;
export function registraEstilos(estilos) {
  for (const [e, E] of Object.entries(estilos)) for (const [k, a] of Object.entries(E.ambientes)) {
    THEMES[clave(e, k)] = { name: a.nombre, f: [...a.hierba, ...a.losa, a.junta, a.canto].map(n), m1: n(a.musgo), m2: n(a.brillo), wall: a.muro.map(n), leaf: a.hojas.map(n), tronco: n(a.tronco), sunC: a.luz.sol, aT: a.luz.arriba, aB: a.luz.abajo, torch: a.luz.antorcha, ray: a.luz.rayos, s1: a.abismo[0], s2: a.abismo[1], over: a.vegetacion, pools: a.charcos, ramp: a.llama, motas: a.motas, calderos: a.calderos, telas: a.telas, adornos: a.adornos || [], techo: !!a.techo, lava: !!a.lava };
    MAPAS[clave(e, k)] = a.mapa;
  }
}
// Los de una planta: los suyos si los dice (temas y temaJefe, ya con su estilo), o los de su estilo
export const temasDe = (planta, E) => ({ temas: planta.temas ?? E.salas.map(k => clave(planta.estilo, k)), temaJefe: planta.temaJefe ?? clave(planta.estilo, E.jefe), ...(planta.temaInicio && { temaInicio: planta.temaInicio }), ...(planta.enOrden && { enOrden: true }) });
// Los estilos que hay que cargar para una lista de plantas
export const estilosDe = plantas => [...new Set(['ruinas', ...plantas.flatMap(p => [p.estilo, ...[...(p.temas ?? []), p.temaJefe, p.temaInicio].filter(Boolean).map(t => t.split('.')[0])])])];
