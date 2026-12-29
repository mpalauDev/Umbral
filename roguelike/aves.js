// OJO, DESTRIPA: las tres salas de las aves. Si quieres descubrirlas jugando, no sigas leyendo.
// Reglas, planos y textos, sin DOM ni gráficos. Lo que pasa en pantalla, en roguelike/santuarios.js; las salas, en escenario/santuarios.js; los números, en 'aves' de partida.json.
// Cada sala es un acertijo sin combate. Al resolverlo, su ave se va, queda desbloqueada para siempre (meta.legendarios) y deja una cápsula y una pasiva para esta partida. Todo lo demás vive en run.aves:
//   { hechas: [id, id, id] en el orden en que se han resuelto, armonia: si ese orden ha sido I, II, III }
import { porGancho } from '../motor/habilidades.js';

// Las coordenadas de los planos van como se ven en pantalla: u, a la derecha; v, hacia el fondo. Un rectángulo es [u0, v0, u1, v1]
export const MARGEN = .42; // lo que se queda el personaje del borde
export const SALAS = {
  hielo: { nombre: 'El laberinto de escarcha', tema: 'ruinas.escarcha', cifra: 1, rampa: 'hielo', color: '#98e4e8', pista: 'Por esta grieta sale frío', entrada: 'Un solo bloque se mueve. Un solo camino llega.', lee: ['Una losa helada', 'Sobre el hielo no se anda: se patina hasta dar con algo. De todas estas piedras, solo una se deja empujar. Quien pasa de largo vuelve a la puerta.'], pasiva: 'escarcha' },
  rayo: { nombre: 'La sala de los interruptores', tema: 'ruinas.sotano', cifra: 2, rampa: 'electrico', color: '#ffd83c', pista: 'Dentro de esta grieta algo chisporrotea', entrada: 'Dos generadores y dos botones. Lo que uno apaga, el otro lo enciende.', lee: ['Un cartel chamuscado', 'Primero el generador de la izquierda; luego, el de la derecha. Cada botón apaga un arco y enciende el otro. Y no pise los cables cuando pase una chispa.'], pasiva: 'circuito' },
  fuego: { nombre: 'El cráter de las corrientes', tema: 'ruinas.crater', cifra: 3, rampa: 'fuego', color: '#ff8a3c', pista: 'De esta grieta sale aire caliente', entrada: 'Tres islas, tres braseros. El fuego lleva el ritmo: uno, dos, tres.', lee: ['Una piedra tibia', 'El fuego sale siempre en el mismo orden: uno, dos, tres. Cuando la grieta brilla, espera. Cuando se apaga, cruza.'], pasiva: 'ceniza' }
};
export const ORDEN = Object.keys(SALAS);
// Las pasivas valen hasta que acaba la partida. mas: la que se tiene con las tres salas hechas en orden. Los efectos, con los ganchos de motor/habilidades.js
export const PASIVAS = {
  escarcha: { nombre: 'Escarcha guardiana', icono: 'escudo', color: '#98e4e8', texto: 'El primer golpe que recibe cada criatura tuya en un combate hace un 30% menos', efectos: [{ hook: 'damage_taken', multiply: .7, uses: 1 }], mas: { texto: 'El primer golpe que recibe cada criatura tuya en un combate hace un 40% menos', efectos: [{ hook: 'damage_taken', multiply: .6, uses: 1 }] } },
  circuito: { nombre: 'Circuito de reserva', icono: 'electrico', color: '#ffd83c', texto: 'Tu equipo es un 8% más rápido, y una de cada diez veces actúa antes que nadie', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.08 }, { hook: 'priority', add: .5, chance: .1 }], mas: { texto: 'Tu equipo es un 12% más rápido, y una de cada siete veces actúa antes que nadie', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.12 }, { hook: 'priority', add: .5, chance: .15 }] } },
  ceniza: { nombre: 'Ceniza latente', icono: 'fuego', color: '#ff8a3c', texto: 'Al derrotar a un rival, tu criatura recupera un 8% de su vida', efectos: [{ hook: 'on_ko', heal_fraction: .08 }], mas: { texto: 'Al derrotar a un rival, tu criatura recupera un 12% de su vida', efectos: [{ hook: 'on_ko', heal_fraction: .12 }] } }
};
export const nuevo = () => ({ hechas: [], armonia: false });
// Las que llevas en esta partida, ya con su texto y sus efectos: [{ id, nombre, icono, color, texto, efectos }]
export const pasivasAves = o => (o?.hechas ?? []).filter(id => SALAS[id]).map(id => { const p = SALAS[id].pasiva, { mas, ...P } = PASIVAS[p]; return { id: p, ...P, ...(o.armonia ? mas : {}) }; });
export function ganchosAves(o) { const G = {}; for (const p of pasivasAves(o)) for (const [h, L] of Object.entries(porGancho('aves.' + p.id, p.efectos))) (G[h] ??= []).push(...L); return G; }
// Salas que se pueden encontrar en la planta i (desde 0): cada una desde la suya, y si se te pasa, espera en las siguientes
export const tocan = (K, o, i, hayLider) => !K || !hayLider || i >= K.plantas ? [] : ORDEN.filter(id => K.salas[id] && i >= K.salas[id].desde && !o?.hechas.includes(id));
export const enArmonia = hechas => hechas.length === ORDEN.length && hechas.every((id, k) => id === ORDEN[k]);

// ---------- I. El hielo
// # piedra, P pedestal, B el bloque que se empuja, S salida que devuelve al principio, E entrada (nieve: ahí no se patina). Se gana al frenar justo delante (debajo) del pedestal.
// Cada plano tiene una única solución más corta, necesita empujar el bloque y nunca deja sin salida: lo comprueba pruebas/aves.test.js
export const HIELO = [
  ['#..#..#.#', '##...P#..', '.B.....#S', '.........', '.........', '.........', 'S.#...#..', '.........', '.##.E#.#.'],
  ['#........', '.##P#.#..', '....#....', '#...B..#S', '.....#...', 'S........', '..#.#....', '.........', '....E..#.'],
  ['.........', '....P..#.', '.#.....##', 'S.#......', '...#.....', '.......B.', '...##...S', '.........', '.#..E.#..']
];
export const RUMBOS = { arriba: [0, -1], derecha: [1, 0], abajo: [0, 1], izquierda: [-1, 0] };
const celda = (M, x, y) => M[y]?.[x] ?? '#', busca = (M, c) => { for (let y = 0; y < M.length; y++) { const x = M[y].indexOf(c); if (x >= 0) return [x, y]; } return null; };
export const saleHielo = M => { const [x, y] = busca(M, 'E'), [bx, by] = busca(M, 'B'); return { x, y, bx, by }; };
export const metaHielo = M => { const [x, y] = busca(M, 'P'); return [x, y + 1]; };
// Lo que pasa al ir hacia un lado desde s: { x, y, bx, by }. Devuelve el estado nuevo, con n (losetas que patina), empuja, sale o llega; null si no se mueve nada
export function patina(M, s, [dx, dy]) {
  let { x, y, bx, by } = s, n = 0; const B = (a, b) => a === bx && b === by, duro = (a, b) => '#P'.includes(celda(M, a, b));
  if (B(x + dx, y + dy)) { while (!duro(bx + dx, by + dy) && !'SE'.includes(celda(M, bx + dx, by + dy))) { bx += dx; by += dy; n++; } return n ? { x, y, bx, by, n, empuja: true } : null; }
  while (!duro(x + dx, y + dy) && !B(x + dx, y + dy)) { x += dx; y += dy; n++; const c = celda(M, x, y); if (c === 'S') return { x, y, bx, by, n, sale: true }; if (c === 'E') break; }
  const [px, py] = metaHielo(M); return n ? { x, y, bx, by, n, llega: x === px && y === py } : null;
}

// ---------- II. Los interruptores
// polo: 0, el arco de la izquierda está encendido; 1, el de la derecha. A y B: los generadores
export const RAYO = {
  suelo: { patio: [-6.5, -6.7, 6.5, 0], pasoA: [-5.2, -1, -3.4, 1], pasoB: [3.4, -1, 5.2, 1], pasoC: [-1, -1, 1, 1], camaraA: [-6.5, 2, -2.7, 6.5], camaraB: [2.7, 2, 6.5, 6.5], jaula: [-1.95, 2, 1.95, 6.5] },
  // Los tramos que se abren y se cierran
  arcos: { A: [-5.2, 0, -3.4, 3.4], B: [3.4, 0, 5.2, 3.4], C: [-1, 0, 1, 3.4] },
  inicio: [0, -5.8], botones: [[-4.3, .3], [4.3, .3]], generadores: { A: [-4.6, 5.6], B: [4.6, 5.6] }, ave: [0, 4.6],
  // Cables por los que corren chispas. sep: lo que hay entre una y otra; v: a qué velocidad, con su sentido
  cables: [{ v: -3.9, de: -6.5, a: 6.5, vel: 3.2, sep: 4.6 }, { v: -2, de: -6.5, a: 6.5, vel: -3.2, sep: 4.6 }, { v: 3.6, de: -6.5, a: -2.7, vel: 3, sep: 3.8 }, { v: 3.6, de: 2.7, a: 6.5, vel: -3.8, sep: 4 }]
};
export const nuevoRayo = () => ({ polo: 0, A: false, B: false });
export const abiertosRayo = e => ({ A: e.polo === 1, B: e.polo === 0 && e.A, C: e.A && e.B });
export const chispas = (c, t) => { const L = [], f = ((c.vel * t) % c.sep + c.sep) % c.sep; for (let u = c.de + f; u <= c.a; u += c.sep) L.push(u); return L; };
const TOCA = [.55, .42]; // a cuánto te alcanza una chispa, a lo largo y a lo ancho del cable
export const teDa = (u, v, t) => RAYO.cables.some(c => Math.abs(v - c.v) < TOCA[1] && chispas(c, t).some(q => Math.abs(q - u) < TOCA[0]));

// ---------- III. El cráter
export const FUEGO = {
  suelo: { inicio: [-1.7, -7.3, 1.7, -5], a1: [-6, -7, 0, -5.3], a2: [-6, -7, -4.3, 0], isla1: [-6.9, -2.4, -3.4, 1], b1: [-6, 0, -4.3, 6.4], b2: [-6, 4.7, 0, 6.4], isla2: [-1.8, 3.9, 1.8, 7.2], c1: [0, 4.7, 6, 6.4], c2: [4.3, 0, 6, 6.4], isla3: [3.4, -2.4, 6.9, 1], nido: [-1.95, -2.3, 1.95, 1.6] },
  puente: [1, -1.45, 4.4, .25], inicio: [0, -6.3], islas: [[-5.15, -.7], [0, 5.55], [5.15, -.7]], ave: [0, .2], braseros: [[-1.45, 1.1], [1.45, 1.1], [-1.45, -1.8]],
  // Grietas por las que sale fuego. n: en qué tiempo, 1, 2 o 3. tramo: de qué parte del camino, que dice a dónde te devuelven
  chorros: [[-2.6, -6.15, 1], [-5.15, -5.1, 2], [-5.15, -3.2, 3], [-5.15, 1.9, 3], [-5.15, 3.9, 2], [-3, 5.55, 1], [3, 5.55, 1], [5.15, 3.9, 3], [5.15, 1.9, 2]].map(([u, v, n], i) => ({ u, v, n, tramo: Math.floor(i / 3) })),
  tiempo: 1, arde: .72, avisa: .45, radio: .72
};
// Cómo está un chorro en el momento t: 'fuego', 'aviso' o ''
export function chorro(c, t) { const F = FUEGO, T = F.tiempo * 3, f = ((t - (c.n - 1) * F.tiempo) % T + T) % T; return f < F.arde ? 'fuego' : f > T - F.avisa ? 'aviso' : ''; }
export const teQuema = (u, v, t) => FUEGO.chorros.find(c => Math.hypot(c.u - u, c.v - v) < FUEGO.radio && chorro(c, t) === 'fuego') ?? null;

// Distancia al borde de una lista de rectángulos: negativa dentro. Es lo que las salas usan de suelo
export const bordeDe = L => (u, v) => { let m = 1e9; for (const [a, b, c, d] of L) { const x = Math.max(a - u, u - c), y = Math.max(b - v, v - d); m = Math.min(m, x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y)); } return m; };
