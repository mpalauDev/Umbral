// OJO, DESTRIPA: las tres salas de las aves. Si quieres descubrirlas jugando, no sigas leyendo.
// Reglas, planos y textos, sin DOM ni gráficos. Lo que pasa en pantalla, en roguelike/santuarios.js; las salas, en escenario/santuarios.js; los números, en 'aves' de partida.json.
// Cada sala es un acertijo, y al resolverlo se pelea contra su ave. Al vencerla se va, queda desbloqueada para siempre (meta.legendarios) y deja una cápsula y una pasiva para esta partida. Si te gana, no vuelve hasta la siguiente. Todo lo demás vive en run.aves:
//   { hechas: [id, id, id] en el orden en que se han resuelto, armonia: si ese orden ha sido I, II, III, perdidas: [id] las que te han ganado }
import { porGancho } from '../motor/habilidades.js';

// Las coordenadas de los planos van como se ven en pantalla: u, a la derecha; v, hacia el fondo. Un rectángulo es [u0, v0, u1, v1]
export const MARGEN = .42; // lo que se queda el personaje del borde
export const SALAS = {
  hielo: { nombre: 'El laberinto de escarcha', tema: 'ruinas.escarcha', cifra: 1, rampa: 'hielo', color: '#98e4e8', pista: 'Por esta grieta sale frío', entrada: 'Un solo bloque. Una sola losa. Un solo camino.', lee: ['Una losa helada', 'Sobre el hielo no se anda: se patina hasta dar con algo. De todas estas piedras, solo una se deja empujar. Déjala quieta sobre la losa hundida y la verja se derretirá; luego la volverás a necesitar. Quien pasa de largo vuelve a la puerta.'], pasiva: 'escarcha' },
  rayo: { nombre: 'La sala de los interruptores', tema: 'ruinas.sotano', cifra: 2, rampa: 'electrico', color: '#ffd83c', pista: 'Dentro de esta grieta algo chisporrotea', entrada: 'Dos generadores y dos corrientes. Lo que apagas aquí se enciende allí.', lee: ['Un cartel chamuscado', 'Hay dos corrientes, la azul y la dorada. Un botón cambia todos los arcos de su color: los encendidos se apagan y los apagados se encienden. El generador de dos rayas no arranca sin el de una, y ojo: al arrancar el primero, los azules cambian solos. Mire la sala entera antes de pisar nada.'], pasiva: 'circuito' },
  fuego: { nombre: 'El cráter de las corrientes', tema: 'ruinas.crater', cifra: 3, rampa: 'fuego', color: '#ff8a3c', pista: 'De esta grieta sale aire caliente', entrada: 'Tres braseros, en su orden. Y puentes que no aguantan siempre.', lee: ['Una piedra tibia', 'Enciende el uno, el dos y el tres, en ese orden, y sube al nido. Cada puente aguanta tantas pasadas como brasas le quedan, y luego se hunde. Cuando la grieta brilla, espera. Si te quedas sin camino, la lava lo devolverá todo a su sitio.'], pasiva: 'ceniza' }
};
export const ORDEN = Object.keys(SALAS);
// Las pasivas valen hasta que acaba la partida. mas: la que se tiene con las tres salas hechas en orden. Los efectos, con los ganchos de motor/habilidades.js
export const PASIVAS = {
  escarcha: { nombre: 'Escarcha guardiana', icono: 'escudo', color: '#98e4e8', texto: 'El primer golpe que recibe cada criatura tuya en un combate hace un 30% menos', efectos: [{ hook: 'damage_taken', multiply: .7, uses: 1 }], mas: { texto: 'El primer golpe que recibe cada criatura tuya en un combate hace un 40% menos', efectos: [{ hook: 'damage_taken', multiply: .6, uses: 1 }] } },
  circuito: { nombre: 'Circuito de reserva', icono: 'electrico', color: '#ffd83c', texto: 'Tu equipo es un 8% más rápido, y una de cada diez veces actúa antes que nadie', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.08 }, { hook: 'priority', add: .5, chance: .1 }], mas: { texto: 'Tu equipo es un 12% más rápido, y una de cada siete veces actúa antes que nadie', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.12 }, { hook: 'priority', add: .5, chance: .15 }] } },
  ceniza: { nombre: 'Ceniza latente', icono: 'fuego', color: '#ff8a3c', texto: 'Al derrotar a un rival, tu criatura recupera un 8% de su vida', efectos: [{ hook: 'on_ko', heal_fraction: .08 }], mas: { texto: 'Al derrotar a un rival, tu criatura recupera un 12% de su vida', efectos: [{ hook: 'on_ko', heal_fraction: .12 }] } }
};
export const nuevo = () => ({ hechas: [], armonia: false, perdidas: [] });
// Las que llevas en esta partida, ya con su texto y sus efectos: [{ id, nombre, icono, color, texto, efectos }]
export const pasivasAves = o => (o?.hechas ?? []).filter(id => SALAS[id]).map(id => { const p = SALAS[id].pasiva, { mas, ...P } = PASIVAS[p]; return { id: p, ...P, ...(o.armonia ? mas : {}) }; });
export function ganchosAves(o) { const G = {}; for (const p of pasivasAves(o)) for (const [h, L] of Object.entries(porGancho('aves.' + p.id, p.efectos.map(e => ({ ...e, fuente: 'pasiva.' + p.id }))))) (G[h] ??= []).push(...L); return G; }
// Salas que se pueden encontrar en la planta i (desde 0): cada una desde la suya, y si se te pasa, espera en las siguientes
export const tocan = (K, o, i, hayLider) => !K || !hayLider || i >= K.plantas ? [] : ORDEN.filter(id => K.salas[id] && i >= K.salas[id].desde && !o?.hechas.includes(id) && !o?.perdidas?.includes(id));
export const enArmonia = hechas => hechas.length === ORDEN.length && hechas.every((id, k) => id === ORDEN[k]);

// ---------- I. El hielo
// # piedra, P pedestal, B el bloque que se empuja, S salida que devuelve al principio, E entrada (nieve: ahí no se patina), X losa hundida, V verja de hielo.
// La verja se abre, y ya se queda abierta, cuando el bloque se para encima de la losa; pasar por encima no vale, ni pisarla tú. Se gana al frenar justo delante (debajo) del pedestal.
// Cada plano tiene una única solución más corta, pide la losa y no deja sin salida: lo comprueba pruebas/aves.test.js
export const HIELO = [
  ['.P......X', 'S...V....', '#...V....', '##.....#.', '.......##', '.B..#..#.', '....#V...', '.....#..S', '#..E.....'],
  ['.#...#...', '..#P.....', '.........', '.#.V##...', '.#....#..', '.#..B....', 'S.X....#.', '..V.....S', '..V..E...'],
  ['.P.......', '.......##', '..#..#B..', '........S', '........#', '.#X.....#', 'S..V..##.', '.#....#..', '.#.#..E..']
];
export const RUMBOS = { arriba: [0, -1], derecha: [1, 0], abajo: [0, 1], izquierda: [-1, 0] };
const celda = (M, x, y) => M[y]?.[x] ?? '#', busca = (M, c) => { for (let y = 0; y < M.length; y++) { const x = M[y].indexOf(c); if (x >= 0) return [x, y]; } return null; };
export const saleHielo = M => { const [x, y] = busca(M, 'E'), [bx, by] = busca(M, 'B'); return { x, y, bx, by, abierta: false }; };
export const metaHielo = M => { const [x, y] = busca(M, 'P'); return [x, y + 1]; };
// Lo que pasa al ir hacia un lado desde s: { x, y, bx, by, abierta }. Devuelve el estado nuevo, con n (losetas que patina), empuja, abre, sale o llega; null si no se mueve nada
export function patina(M, s, [dx, dy]) {
  let { x, y, bx, by, abierta } = s, n = 0; const B = (a, b) => a === bx && b === by, duro = (a, b) => { const c = celda(M, a, b); return c === '#' || c === 'P' || c === 'V' && !abierta; };
  if (B(x + dx, y + dy)) { while (!duro(bx + dx, by + dy) && !'SE'.includes(celda(M, bx + dx, by + dy))) { bx += dx; by += dy; n++; } const abre = n > 0 && !abierta && celda(M, bx, by) === 'X'; return n ? { x, y, bx, by, abierta: abierta || abre, n, empuja: true, abre } : null; }
  while (!duro(x + dx, y + dy) && !B(x + dx, y + dy)) { x += dx; y += dy; n++; const c = celda(M, x, y); if (c === 'S') return { x, y, bx, by, abierta, n, sale: true }; if (c === 'E') break; }
  const [px, py] = metaHielo(M); return n ? { x, y, bx, by, abierta, n, llega: x === px && y === py } : null;
}

// ---------- II. Los interruptores
// Nueve cuartos en tres filas; el de en medio del fondo es la jaula. Se numeran de izquierda a derecha y de delante atrás: 0 1 2, 3 4 5, 6 7 8. Se empieza en el 1
const LADO2 = 4.35, MEDIO = 1.95, HUECO = .95;
export const PASOS = [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5], [3, 6], [5, 8]], JAULA = 7;
export const cuarto = i => [(i % 3 - 1) * LADO2, (Math.floor(i / 3) - 1) * LADO2];
// arcos: uno por cada paso de PASOS. a, azul encendido; A, azul apagado; o y O, lo mismo en dorado; '.', sin arco. botones: { cuarto: a | o | x }, x cambia los dos colores. A y B, los cuartos de los generadores: el segundo no arranca sin el primero, y al arrancar el primero cambian solos los azules
export const RAYO = {
  planos: [
    { arcos: '.AAOoOaoo', botones: { 0: 'o', 1: 'a', 2: 'o' }, A: 6, B: 8 },
    { arcos: 'AoaAAao.O', botones: { 2: 'a', 4: 'a', 6: 'o', 8: 'o' }, A: 2, B: 8 },
    { arcos: 'oaOoo.A.O', botones: { 2: 'o', 3: 'a', 6: 'a', 8: 'a' }, A: 0, B: 8 }
  ],
  inicio: [0, -4.35], ave: [0, 4.7],
  // Cables por los que corren chispas. sep: lo que hay entre una y otra; v: a qué velocidad, con su sentido
  cables: [{ v: -3.15, de: -6.3, a: 6.3, vel: 3.2, sep: 4.6 }, { v: 1.2, de: -6.3, a: 6.3, vel: -3.4, sep: 4.4 }, { v: 4.55, de: -6.3, a: -2.4, vel: 3, sep: 3.8 }, { v: 4.55, de: 2.4, a: 6.3, vel: -3.6, sep: 3.9 }]
};
export const botonRayo = i => { const [u, v] = cuarto(i); return [u - 1.2, v - 1.2]; }, generadorRayo = i => { const [u, v] = cuarto(i); return i > 5 ? [u, v + 1.25] : [u + 1.25, v - 1.25]; };
const caben = (i, m = MEDIO) => { const [u, v] = cuarto(i); return [u - m, v - m, u + m, v + m]; }, une = (i, j) => { const [a, b] = cuarto(i), [c, d] = cuarto(j); return a === c ? [a - HUECO, b + 1, a + HUECO, d - 1] : [a + 1, b - HUECO, c - 1, b + HUECO]; };
export const pasoRayo = k => k < 0 ? une(4, JAULA) : une(...PASOS[k]);
export const nuevoRayo = () => ({ a: false, o: false, A: false, B: false });
// Qué arcos dejan pasar: uno por paso, y al final la puerta de la jaula
export const abiertosRayo = (P, e) => [...[...P.arcos].map(c => c === '.' || (c === 'A' || c === 'O') !== (c.toLowerCase() === 'a' ? e.a : e.o)), e.A && e.B];
export const pisaBoton = (e, c) => ({ ...e, a: c === 'o' ? e.a : !e.a, o: c === 'a' ? e.o : !e.o });
export const arranca = (e, k) => k === 'A' && !e.A ? { ...e, A: true, a: !e.a } : k === 'B' && e.A && !e.B ? { ...e, B: true } : e;
export const sueloRayo = ab => [...Array.from({ length: 9 }, (_, i) => caben(i)), ...ab.map((si, k) => si ? pasoRayo(k < PASOS.length ? k : -1) : null).filter(Boolean)];
export const chispas = (c, t) => { const L = [], f = ((c.vel * t) % c.sep + c.sep) % c.sep; for (let u = c.de + f; u <= c.a; u += c.sep) L.push(u); return L; };
const TOCA = [.55, .42]; // a cuánto te alcanza una chispa, a lo largo y a lo ancho del cable
export const teDa = (u, v, t) => RAYO.cables.some(c => Math.abs(v - c.v) < TOCA[1] && chispas(c, t).some(q => Math.abs(q - u) < TOCA[0]));

// ---------- III. El cráter
// Doce islas, cuatro por fila, de delante atrás: 0 1 2 3, 4 5 6 7, 8 9 10 11, y el nido al fondo. Cada puente aguanta de una a tres pasadas y se hunde
export const FUEGO = {
  // puentes: [isla, isla, pasadas, chorro], y chorro es en qué tiempo sale el fuego en medio, 1, 2 o 3, o 0. braseros: las islas I, II y III, que solo prenden en ese orden. nido: la isla (9 o 10) desde la que se sube al final
  planos: [
    { inicio: 1, nido: 10, braseros: [7, 0, 3], puentes: [[0, 1, 1, 0], [0, 4, 1, 1], [1, 2, 1, 0], [1, 5, 3, 0], [2, 3, 2, 3], [2, 6, 1, 0], [3, 7, 2, 0], [4, 5, 1, 2], [4, 8, 1, 0], [5, 6, 2, 1], [5, 9, 1, 3], [6, 7, 2, 0], [6, 10, 1, 2], [8, 9, 1, 0], [9, 10, 1, 0]] },
    { inicio: 1, nido: 10, braseros: [9, 11, 4], puentes: [[0, 1, 1, 2], [0, 4, 1, 0], [1, 2, 2, 0], [2, 3, 1, 1], [2, 6, 1, 3], [3, 7, 1, 0], [4, 5, 1, 0], [5, 6, 2, 0], [5, 9, 1, 2], [6, 7, 2, 0], [6, 10, 1, 1], [7, 11, 1, 3], [9, 10, 1, 0], [10, 11, 1, 0]] },
    { inicio: 2, nido: 9, braseros: [7, 5, 3], puentes: [[0, 1, 2, 0], [0, 4, 2, 1], [1, 2, 2, 0], [1, 5, 1, 0], [2, 3, 1, 3], [3, 7, 1, 0], [4, 8, 2, 2], [5, 6, 1, 0], [5, 9, 1, 3], [6, 7, 1, 1], [7, 11, 2, 2], [8, 9, 2, 0], [9, 10, 2, 0], [10, 11, 2, 3]] }
  ],
  ave: [0, 6], nido: [-2.6, 4.5, 2.6, 7.3], teas: [[-2.1, 6.9], [0, 7.15], [2.1, 6.9]], tiempo: 1, arde: .72, avisa: .45, radio: .72
};
export const isla = i => [(i % 4 - 1.5) * 3.7, Math.floor(i / 4) * 3.65 - 5.6];
export const nuevoFuego = P => ({ en: P.inicio, quedan: P.puentes.map(q => q[2]), van: 0 });
// Pasar a una isla vecina: el estado nuevo, con prende si enciende su brasero; null si no hay puente
export function cruza(P, e, a) {
  const k = P.puentes.findIndex(([x, y], i) => e.quedan[i] > 0 && (x === e.en && y === a || y === e.en && x === a)); if (k < 0) return null;
  const prende = P.braseros[e.van] === a; return { en: a, quedan: e.quedan.map((n, i) => i === k ? n - 1 : n), van: e.van + prende, prende, k };
}
export const destinoFuego = (P, e) => P.braseros[e.van] ?? P.nido;
// Si por los puentes que quedan ya no hay forma de llegar a lo que toca: entonces la lava lo devuelve todo a su sitio
export function cortado(P, e) {
  const m = destinoFuego(P, e), V = new Set([e.en]), Q = [e.en]; while (Q.length) { const i = Q.pop(); if (i === m) return false; P.puentes.forEach(([a, b], k) => { const j = a === i ? b : b === i ? a : -1; if (j >= 0 && e.quedan[k] > 0 && !V.has(j)) { V.add(j); Q.push(j); } }); } return true;
}
const ISLA = 1, ANCHO = .8;
// mete: cuánto se solapa con las islas, para que se pueda pasar de una cosa a la otra
export const puente = (a, b, mete = .9) => { const [u, v] = isla(Math.min(a, b)), [x, y] = isla(Math.max(a, b)); return u === x ? [u - ANCHO, v + ISLA - mete, u + ANCHO, y - ISLA + mete] : [u + ISLA - mete, v - ANCHO, x - ISLA + mete, v + ANCHO]; };
export const subida = (P, mete = .9) => { const [u, v] = isla(P.nido); return [u - ANCHO, v + ISLA - mete, u + ANCHO, FUEGO.nido[1] + mete]; };
export const sueloFuego = (P, e) => [...Array.from({ length: 12 }, (_, i) => { const [u, v] = isla(i); return [u - ISLA, v - (i === P.inicio ? 1.7 : ISLA), u + ISLA, v + ISLA]; }), FUEGO.nido, ...P.puentes.filter((q, k) => e.quedan[k] > 0).map(([a, b]) => puente(a, b)), ...(e.van === 3 ? [subida(P)] : [])];
export const chorrosDe = P => P.puentes.flatMap(([a, b, , n], k) => { if (!n) return []; const [u0, v0, u1, v1] = puente(a, b); return [{ u: (u0 + u1) / 2, v: (v0 + v1) / 2, n, k }]; });
// Cómo está un chorro en el momento t: 'fuego', 'aviso' o ''
export function chorro(c, t) { const F = FUEGO, T = F.tiempo * 3, f = ((t - (c.n - 1) * F.tiempo) % T + T) % T; return f < F.arde ? 'fuego' : f > T - F.avisa ? 'aviso' : ''; }
export const teQuema = (C, u, v, t) => C.find(c => Math.hypot(c.u - u, c.v - v) < FUEGO.radio && chorro(c, t) === 'fuego') ?? null;

// ---------- el combate
// Un ataque que te deja sin actuar (confundir, dormir, congelar...) a menudo: ninguna los lleva, porque con poco equipo no hay respuesta
export const estorba = a => (a.efectos ?? []).some(e => e.effect === 'apply_status' && e.target === 'target' && (e.chance ?? 1) > .3);
// Con qué empieza el ensayo: cuánta vida y cuánto ataque lleva el ave según cómo llegas, en multiplicadores sobre lo que ya tiene. C: piso.aves.combate; ave: { vida }; equipo: [{ vida, vidaMax, da, recibe }], con lo que cada criatura le quita al ave y el ave a ella de un golpe
// Tu equipo aguantaría unas 'rondas' y el ave, 'margen' veces lo que le quitas en ellas con golpes normales.
export function mide(C, ave, equipo) {
  const n = equipo.length, media = k => equipo.reduce((s, c) => s + c[k], 0) / n, da = media('da') * Math.min(2, n), recibe = media('recibe'); if (!n || !(da > 0) || !(recibe > 0) || !(ave.vida > 0)) return { vida: 1, ataque: 1 };
  const [fijas, cada] = C.rondas, R = fijas + cada * n, aguante = equipo.reduce((s, c) => s + Math.max(c.vida, c.vidaMax / 2), 0), solas = n > 1 ? 1 - .5 / n : 1; // al final te queda una sola en pie
  return { vida: da * R * solas * C.margen / ave.vida, ataque: aguante / (recibe * R) };
}

// Distancia al borde de una lista de rectángulos: negativa dentro. Es lo que las salas usan de suelo
export const bordeDe = L => (u, v) => { let m = 1e9; for (const [a, b, c, d] of L) { const x = Math.max(a - u, u - c), y = Math.max(b - v, v - d); m = Math.min(m, x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y)); } return m; };
