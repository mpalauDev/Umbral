// Shiny: el otro color de una criatura. Solo cambia el dibujo. Sin gráficos ni DOM: aquí están el sorteo y qué dibujo toca.
// Los dibujos son de los mods (sprites/shiny/N.gif). Una criatura sin el suyo no sale nunca shiny y se ve siempre normal.
// Una criatura shiny lleva variante: 'shiny'. Lo desbloqueado y lo elegido es de la familia: shiny() y ponTraje(), en progreso.js.
export const SHINY = 'shiny', MARCA = '*';
// La clave de su dibujo: "id" o, si va de shiny, "id*". Con ella se piden el retrato, la hoja y las medidas (actor.js)
const hay = new Set();
export const conShiny = ids => { hay.clear(); for (const id of ids) hay.add(id); };
export const tieneShiny = id => hay.has(id);
export const cuantasShiny = () => hay.size;
export const vestida = (id, variante) => variante === SHINY && hay.has(id) ? id + MARCA : id;
export const traje = c => vestida(c.id, c.variante);
export const sinTraje = clave => clave.endsWith(MARCA) ? clave.slice(0, -1) : clave;
// Sortea quién sale shiny en un grupo de salvajes recién creado. suerte: de 0 a 1, para cada una
export function sorteaShiny(L, suerte = 0, rnd = Math.random) { for (const c of L) if (!c.variante && hay.has(c.id) && rnd() < suerte) c.variante = SHINY; return L; }
