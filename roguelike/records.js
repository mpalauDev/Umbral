// Tabla de récords: las diez mejores partidas, con el nombre del personaje y el equipo que llevaban. Sin DOM ni gráficos. Vive en meta.records y se guarda con la partida.
export const CUANTAS = 10;
// Qué partida es mejor: la que acaba el juego, luego la que llega más abajo, la que gana más combates y, a igualdad, la más rápida
export const compara = (a, b) => (b.fin ? 1 : 0) - (a.fin ? 1 : 0) || (b.puesto ?? b.planta) - (a.puesto ?? a.planta) || b.wins - a.wins || a.seg - b.seg;
// donde: { region, puesto } si no es la primera región; ahí el puesto es el de la planta dentro de la suya
export const resumen = (run, equipo, fin, fecha = Date.now(), donde = null) => ({ fin: !!fin, planta: run.planta + 1, wins: run.wins, seg: Math.round(run.seg || 0), capturas: run.caught || 0, sombra: run.sombra || 0, dos: !!run.dos, fecha, ...(donde || {}), ...(run.hardcore ? { hardcore: true } : {}), ...(run.nombres?.length ? { nombres: [...run.nombres] } : {}), equipo: equipo.map(c => ({ id: c.id, nivel: c.nivel, ...(c.variante ? { variante: c.variante } : {}), ...(c.mote ? { mote: c.mote } : {}) })) });
// Añade una partida y devuelve el puesto en el que queda (1 es el mejor), o 0 si no entra en la tabla
export function apunta(meta, r) {
  if (!r.wins) return 0; const L = [...Array.isArray(meta.records) ? meta.records : [], r].sort(compara).slice(0, CUANTAS); meta.records = L; return L.indexOf(r) + 1;
}
