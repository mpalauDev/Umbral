// OJO, DESTRIPA: los legendarios de las islas. Si quieres descubrirlos jugando, no sigas leyendo.
// Reglas y textos, sin DOM ni gráficos. Lo que pasa en pantalla, en roguelike/mitos.js y roguelike/diluvio.js; las salas, en escenario/leyendas.js; los números, en «leyendas» de partida.json.
// Todo lo de una partida vive en run.leyendas:
//   { hechos: [id] los vencidos, perdidos: [id] los que te han ganado o se han ido, vuela: la que va suelta por las islas, abierto: si la tierra ha temblado, estrellas: [plantas de las que has cogido trozo], cae: { planta, sala, n } el trozo que brilla ahora, apagada: la sala del día en que se apagó el último }
// Y lo que se recuerda de una partida a otra, en meta.leyendas: los que has llegado a ver.
import { rng } from '../nucleo/util.js';
import { porGancho } from '../motor/habilidades.js';

// pide: medallas. pasiva: la que deja al vencerla. rasgos: con qué pelea, siempre puesto; lo que cambia a media pelea está en ronda()
export const LEYENDAS = {
  roja: { nombre: 'Un islote sin nombre', rampa: 'fuego', color: '#ff8a7a', pide: 2, entrada: 'Te estaba esperando', salida: 'Da una vuelta sobre el agua y se pierde entre las nubes', pasiva: 'ala_roja' },
  azul: { nombre: 'Un islote sin nombre', rampa: 'agua', color: '#7ab8ff', pide: 2, entrada: 'Te estaba esperando', salida: 'Da una vuelta sobre el agua y se pierde entre las nubes', pasiva: 'ala_azul' },
  piedra: { nombre: 'La cámara de roca', rampa: 'piedra', color: '#e0a878', isla: 'bajamar_fuego', marea: 'baja', nota: 'pared_piedra', entrada: 'Siete puntos se encienden en la pared', salida: 'Vuelve a ser una pared, pero ahora sonríe un poco', pasiva: 'muralla', rasgos: [{ hook: 'damage_taken', multiply: .8 }, { hook: 'stat', stat: 'speed', multiply: .7 }] },
  escarcha: { nombre: 'La cámara de hielo', rampa: 'hielo', color: '#a8ecff', isla: 'bajamar_psiquico', marea: 'alta', nota: 'pared_escarcha', entrada: 'El frío tiene forma y te está mirando', salida: 'Se deshace en escarcha y el aire se queda quieto', pasiva: 'escudo_frio', rasgos: [{ hook: 'damage_taken', when: { 'move.category': 'special' }, multiply: .5 }] },
  metal: { nombre: 'La cámara de acero', rampa: 'acero', color: '#c8d4e4', isla: 'bajamar_volador', nota: 'pared_metal', entrada: 'Suena a campana por dentro', salida: 'Se cierra como una caja y el eco tarda en irse', pasiva: 'placa' },
  deseo: { nombre: 'La sala de las estrellas', rampa: 'hada', color: '#ffe89a', pide: 5 },
  tierra: { nombre: 'La Brecha', rampa: 'fuego', color: '#ff7a4a', entrada: 'El sol cae a plomo y el mar retrocede', salida: 'Se hunde en la roca, despacio, y el suelo deja de temblar', pasiva: 'pulso', clima: 'baja', rasgos: [{ hook: 'damage_dealt', multiply: 1 }] },
  mar: { nombre: 'La Brecha', rampa: 'agua', color: '#4a9aff', entrada: 'El cielo se rompe y el mar sube a buscarte', salida: 'Se deja caer al fondo y la lluvia afloja', pasiva: 'abismo', clima: 'alta', rasgos: [{ hook: 'damage_dealt', multiply: 1 }] },
  cielo: { nombre: 'Lo alto de la torre hundida', rampa: 'planta', color: '#7ae8a0', entrada: 'El viento se calla. La lluvia también', salida: 'Da tres vueltas sobre las islas y se lleva las nubes', pasiva: 'calma' },
  forastera: { nombre: 'El islote del cráter', rampa: 'psiquico', color: '#ff8ac0', pide: 6, entrada: 'Cambia de forma cada vez que parpadeas', salida: 'Se dobla sobre sí misma hasta que no queda nada', pasiva: 'mutacion' }
};
export const ORDEN = Object.keys(LEYENDAS);
export const PASIVAS = {
  ala_roja: { nombre: 'Estela roja', icono: 'volador', color: '#ff8a7a', texto: 'Tu equipo es un 8% más rápido y recibe un 4% menos de daño', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.08 }, { hook: 'damage_taken', multiply: .96 }] },
  ala_azul: { nombre: 'Estela azul', icono: 'volador', color: '#7ab8ff', texto: 'Tu equipo es un 8% más rápido y hace un 4% más de daño', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.08 }, { hook: 'damage_dealt', multiply: 1.04 }] },
  muralla: { nombre: 'Pecho de roca', icono: 'piedra', color: '#e0a878', texto: 'Tu equipo recibe un 10% menos de daño de los golpes físicos', efectos: [{ hook: 'damage_taken', when: { 'move.category': 'physical' }, multiply: .9 }] },
  escudo_frio: { nombre: 'Aliento quieto', icono: 'hielo', color: '#a8ecff', texto: 'Tu equipo recibe un 10% menos de daño de los golpes especiales', efectos: [{ hook: 'damage_taken', when: { 'move.category': 'special' }, multiply: .9 }] },
  placa: { nombre: 'Última placa', icono: 'acero', color: '#c8d4e4', texto: 'Una vez por combate, cuando a una criatura tuya le queda poca vida, recupera un 15%', efectos: [{ hook: 'low_hp', when: { 'self.hp': { lt: .34 } }, heal_fraction: .15, uses: 1 }] },
  pulso: { nombre: 'Pulso de la tierra', icono: 'fuego', color: '#ff7a4a', texto: 'Tus criaturas hacen un 10% más de daño', efectos: [{ hook: 'damage_dealt', multiply: 1.1 }] },
  abismo: { nombre: 'Calma del abismo', icono: 'agua', color: '#4a9aff', texto: 'Tus criaturas reciben un 10% menos de daño', efectos: [{ hook: 'damage_taken', multiply: .9 }] },
  calma: { nombre: 'Ojo de la tormenta', icono: 'dragon', color: '#7ae8a0', texto: 'Tus criaturas hacen un 6% más de daño, reciben un 6% menos y recuperan un 2% de su vida cada ronda', efectos: [{ hook: 'damage_dealt', multiply: 1.06 }, { hook: 'damage_taken', multiply: .94 }, { hook: 'round_end', heal_fraction: .02 }] },
  mutacion: { nombre: 'Forma prestada', icono: 'psiquico', color: '#ff8ac0', texto: 'Tu equipo tiene un 8% más de golpes críticos y es un 5% más rápido', efectos: [{ hook: 'crit_chance', add: .08 }, { hook: 'stat', stat: 'speed', multiply: 1.05 }] }
};
export const nuevo = () => ({ hechos: [], perdidos: [], vuela: null, abierto: false, estrellas: [], cae: null });
export const acabada = (L, id) => !!L && (L.hechos.includes(id) || L.perdidos.includes(id));
export const pasivasLeyendas = L => (L?.hechos ?? []).map(id => LEYENDAS[id]?.pasiva).filter(p => PASIVAS[p]).map(p => ({ id: p, ...PASIVAS[p] }));
export const ganchos = (id, efectos) => porGancho('leyendas.' + id, efectos.map(e => ({ ...e, fuente: 'pasiva.' + id })));
export function ganchosLeyendas(L) { const G = {}; for (const p of pasivasLeyendas(L)) for (const [h, E] of Object.entries(ganchos(p.id, p.efectos))) (G[h] ??= []).push(...E); return G; }

// ---------- la que vuela y la que espera
export const laOtra = id => id === 'roja' ? 'azul' : 'roja';
// Está en esta isla en esta visita (viajes: cuántas veces has navegado), y cómo aparece: a veces asalta y a veces espera en la hoguera
export const pasaPorAqui = (semilla, viajes) => rng((semilla ^ 0x51f15) + viajes * 977)() < .6;
export const seTira = viajes => viajes % 2 === 0;
// La isla que a veces está: lo decide el mar cada vez que se mueve (giros). Nunca más de tres veces seguidas sin verse
export function seVe(semilla, giros) { const si = n => rng((semilla ^ 0x2b7e1) + n * 613)() < .4; if (si(giros)) return true; for (let k = 1; k <= 3; k++) if (giros - k < 0 || si(giros - k)) return false; return true; }

// ---------- las tres paredes
// La del fondo: quién va delante y quién cierra el equipo. equipo: lista de listas de tipos
export const abrePared = equipo => equipo.length > 1 && equipo[0].includes('roca') && equipo.at(-1).includes('agua');
// La de roca. Vale contar las losas por los ejes del suelo o tal y como se ven en pantalla. d: [x, z] desde la pared; [u, v] en pantalla, con v hacia abajo
export const LOSA = 1.3;
export const dosYDos = ([x, z], [u, v]) => Math.hypot(x - 2 * LOSA, z - 2 * LOSA) < .95 || Math.hypot(u - 2 * LOSA, v - 2 * LOSA) < .95;
export const ESCUCHA = 8; // los segundos que hay que estar quieto ante la de hielo

// ---------- las estrellas: una por noche, cada una en una isla distinta
export const faltanEstrellas = (L, vista) => Math.max(0, (vista ? 1 : 3) - L.estrellas.length);
// En qué sala cae. salas: ids en los que puede
export const dondeCae = (semilla, n, salas) => salas.length ? salas[Math.floor(rng((semilla ^ 0x7a11) + n * 131)() * salas.length)] : null;

// ---------- el combate. vida: de 0 a 1. Devuelve { fase, avisa, golpea, rasgos, campo } para esta ronda
// Las dos grandes: su terreno, luego el choque con la otra y al final el último aliento. golpea: la otra da a todo el mundo en esta ronda; avisa: lo hará en la siguiente
export function ronda(id, n, vida, estado = {}) {
  if (id === 'metal') return { rasgos: n % 3 === 0 ? [{ hook: 'damage_taken', multiply: .3 }] : [], cubre: n % 3 === 0, avisa: n % 3 === 2 };
  if (id === 'forastera') { const f = ['ataque', 'defensa', 'velocidad'][(Math.ceil(n / 2) - 1) % 3]; return { forma: f, cambia: n % 2 === 1, rasgos: { ataque: [{ hook: 'damage_dealt', multiply: 1.3 }, { hook: 'damage_taken', multiply: 1.25 }], defensa: [{ hook: 'damage_dealt', multiply: .8 }, { hook: 'damage_taken', multiply: .6 }], velocidad: [{ hook: 'stat', stat: 'speed', multiply: 1.8 }] }[f] }; }
  if (id === 'cielo') return { campo: '', rasgos: [] };
  if (id !== 'tierra' && id !== 'mar') return null;
  const fase = vida > .66 ? 1 : vida > .33 ? 2 : 3, k = fase === 2 ? (estado.choque ?? 0) + 1 : 0;
  return { fase, choque: k, campo: fase === 1 ? LEYENDAS[id].clima : fase === 3 ? '' : k % 2 ? LEYENDAS[id].clima : LEYENDAS[id === 'tierra' ? 'mar' : 'tierra'].clima, avisa: fase === 2 && k % 2 === 1, golpea: fase === 2 && k % 2 === 0, rasgos: fase === 3 ? [{ hook: 'damage_dealt', multiply: 1.25 }, { hook: 'damage_taken', multiply: 1.25 }] : [] };
}
export const CHOQUE = .12; // parte de la vida que quita el golpe de la otra, sin tumbar a nadie

// ---------- el triángulo del cráter: diez veces, y siempre por el camino recto
export const SALTOS = 10;
export function triangulo(semilla) { const r = rng(semilla + 3861), L = [[0, 2.6]]; while (L.length < SALTOS + 1) { const a = r() * Math.PI * 2, d = r.r(0, 4.1), p = [Math.cos(a) * d, Math.sin(a) * d], q = L.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.6) L.push(p); } L[SALTOS] = [0, 0]; if (Math.hypot(...L[SALTOS - 1]) < 2.6) L[SALTOS - 1] = [3.4, -.6]; return L; }
export const recto = (andado, distancia) => andado <= distancia * 1.3 + 1.2;

// ---------- la torre hundida: cada losa aguanta una pisada y se rompe a la segunda; hay que pisarlas todas para que baje la escalera
export const PISOS = [[4, 3], [4, 4], [5, 4]];
// Un piso para una semilla: se hace andando, así que siempre se puede. { n: [columnas, filas], hay: Set de losas, camino, inicio }
export function losas(semilla, piso) {
  const [w, h] = PISOS[piso], quiero = Math.round(w * h * .85); for (let t = 0; ; t++) {
    const r = rng(semilla + piso * 77 + t * 1009 + 15), L = [Math.floor(w / 2)]; while (true) { const q = L.at(-1), x = q % w, y = Math.floor(q / w), N = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !L.includes(b * w + a)).map(([a, b]) => b * w + a); if (!N.length) break; L.push(r.pick(N)); }
    if (L.length >= quiero || t > 3000) return { n: [w, h], hay: new Set(L), camino: L, inicio: L[0] };
  }
}
// Pisar una losa: 'rota' si ya estaba pisada, 'abre' si era la última que quedaba
export function pisaLosa(P, pisadas, q) { if (pisadas.has(q)) return 'rota'; pisadas.add(q); return pisadas.size === P.hay.size ? 'abre' : 'sigue'; }

// ---------- la carrera del diluvio: tres tramos. Nada cuenta el tiempo: lo que viene detrás avanza
export const CELDA = 1.6, ANCHO = 7, FRENTE = { espera: 3.4, v: 3.15, lejos: 15, ayuda: 9 };
export const TRAMOS = [
  { id: 'calles', nombre: 'Las calles de Ciudad Dinamo', texto: 'El agua baja por la avenida. No mires atrás', frente: 'agua', tema: 'bajamar.dinamo_calle', quien: 'electrico', largo: 52, pilla: 'Te ha alcanzado la riada' },
  { id: 'bosque', nombre: 'Los puentes de Las Copas', texto: 'Los árboles arden y las tablas no aguantan dos veces', frente: 'fuego', tema: 'bajamar.copas_suelo', quien: 'volador', largo: 52, pilla: 'Te ha alcanzado el fuego' },
  { id: 'costa', nombre: 'La costa de Puerto Musgo', texto: 'Ya no hay playa. Arriba, alguien mueve la luz del faro', frente: 'agua', tema: 'bajamar.ruinas', quien: 'roca', largo: 56, pilla: 'Te ha alcanzado la ola' }
];
// Un tramo para una semilla, fila a fila de delante atrás. «.» se pisa; «#» no; «=» tabla que se cae después de pisarla; «g» muro agrietado, que se rompe de un golpe; «P» alguien a quien echar una mano; «s» la salida
// Entre barrera y barrera siempre queda una fila entera libre, así que siempre se pasa. El muro agrietado está donde menos hay que rodear
export function tramo(semilla, n) {
  const T = TRAMOS[n], r = rng(semilla + n * 191 + 44), F = []; let hueco = 3, barreras = 0, gente = 0; const fila = f => F.push(f.join('')); for (let k = 0; k < 4; k++) fila(Array(ANCHO).fill('.'));
  while (F.length < T.largo - 5) {
    let q; do q = Math.floor(r() * ANCHO); while (Math.abs(q - hueco) < 2); const b = Array(ANCHO).fill('#'); b[q] = '.'; if (r() < .5) b[q + (q < ANCHO - 1 ? 1 : -1)] = '.'; if (++barreras % 3 === 0 && b[hueco] === '#') b[hueco] = 'g'; fila(b);
    if (n === 1 && barreras % 2 === 0) { const c = Math.max(1, q); for (let k = 0; k < 3; k++) { const f = Array(ANCHO).fill('#'); f[c] = f[c - 1] = '='; if (k === 1 && c < ANCHO - 1) f[c + 1] = '='; fila(f); } hueco = c; } else hueco = q;
    for (let k = 0; k < 3; k++) { const f = Array(ANCHO).fill('.'); if (k === 1) { const c = Math.floor(r() * ANCHO); if (c !== hueco) f[c] = '#'; if (barreras % 5 === 2 && gente < 2) { const p = hueco > 3 ? 0 : ANCHO - 1; f[p] = 'P'; gente++; } } fila(f); }
  }
  for (let k = 0; k < 3; k++) fila(Array(ANCHO).fill('.')); fila([...'###s###']); return F;
}
// ¿Se llega de la primera fila a la salida? Sin romper muros
export function sePasa(F) { const V = new Set(['3,0']), Q = [[3, 0]]; while (Q.length) { const [x, y] = Q.pop(); if (F[y][x] === 's') return true; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const c = F[b]?.[a]; if (!c || '#gP'.includes(c) || V.has(a + ',' + b)) continue; V.add(a + ',' + b); Q.push([a, b]); } } return false; }
// Por dónde va lo que viene detrás: más deprisa si te has ido muy lejos, para que siempre se note
export const avanza = (frente, tu, dt) => Math.max(frente + FRENTE.v * dt, tu - FRENTE.lejos);
// Lo que se puede elegir en La Brecha: la torre hundida, solo si has visto las tres pinturas
export const MURALES = ['mural_1', 'mural_2', 'mural_3'];
