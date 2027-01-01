// OJO, DESTRIPA: la misión secreta de los ocho gimnasios. Si quieres descubrirla jugando, no sigas leyendo.
// Reglas y textos, sin DOM ni gráficos. Lo que pasa en pantalla, en roguelike/camara.js; las salas, en escenario/camara.js; los números, en 'origen' de partida.json.
// Va de tres azulejos escondidos tras muros agrietados, repartidos por las plantas. Con los tres, otra grieta lleva a una cámara que no sale en el mapa. Todo vive en run.origen y se olvida al acabar la partida:
//   { orden: [marca, marca, marca], n: cuántos azulejos llevas, fin: '' | 'ganada' | 'perdida', pasiva: id de la que te ha tocado }
import { porGancho } from '../motor/habilidades.js';
import { medidor, sortea } from './zonas.js';

// Las tres marcas de los azulejos. icono: el de interfaz/icons.js
export const MARCAS = [{ id: 'gota', nombre: 'una gota', icono: 'agua', color: '#7cc4e8' }, { id: 'hoja', nombre: 'una hoja', icono: 'planta', color: '#9ccc84' }, { id: 'llama', nombre: 'una llama', icono: 'fuego', color: '#e8a078' }];
export const NOTAS = [
  'Día 1. La encontramos dormida en la selva, donde el mapa no pone nada. Abrió un ojo, nos copió la sonrisa y se volvió a dormir.',
  'Día 40. Repite todo lo que ve. Si corres, corre. Si atacas, ataca. Solo se acerca a quien se queda quieto delante de ella.',
  'Último día. Copiar un fantasma salió mal, y lo que salió mal está encerrado en el laboratorio. Ella se fue por donde vino: deshizo el camino, del último paso al primero.'
];
export const ARCHIVO = [
  { titulo: 'Informe sin firma', texto: 'Nos pidieron copiar un fantasma. Lo hicimos nueve veces. La novena abrió los ojos y preguntó de quién eran.' },
  { titulo: 'Hoja arrancada', texto: 'No es peligrosa. Está jugando. El problema es que nosotros no sabemos jugar.' },
  { titulo: 'Turno de noche', texto: 'El espejo del pasillo enseña una sombra de más. Quien corre, vuelve al principio. Quien se para en el centro a esperar no ha vuelto a fichar.' }
];

// Lo que puede salir en la segunda cápsula. entrena: puntos de más de ese efecto (como un talento); efectos: pasivas de combate (motor/habilidades.js). Solo valen hasta que acaba la partida
export const PASIVAS = [
  { id: 'memoria', nombre: 'Memoria infinita', icono: 'sube', color: '#8af0dc', texto: 'Tu equipo gana un 40% más de experiencia', entrena: { experiencia: 40 } },
  { id: 'piel', nombre: 'Piel prestada', icono: 'escudo', color: '#9ad0ff', texto: 'Tus criaturas reciben un 15% menos de daño', efectos: [{ hook: 'damage_taken', multiply: .85 }] },
  { id: 'imitacion', nombre: 'Imitación perfecta', icono: 'combate', color: '#ff9a6a', texto: 'Tus criaturas hacen un 15% más de daño', efectos: [{ hook: 'damage_dealt', multiply: 1.15 }] },
  { id: 'latido', nombre: 'Latido antiguo', icono: 'corazon', color: '#ff8ab0', texto: 'Tus criaturas recuperan un 6% de su vida al final de cada ronda', efectos: [{ hook: 'round_end', heal_fraction: .06 }] },
  { id: 'truco', nombre: 'Siete vidas', icono: 'luz', color: '#ffe08a', texto: 'Una vez por combate, cada una de tus criaturas aguanta con 1 de vida un golpe que la derrotaría', efectos: [{ hook: 'survive_ko', uses: 1 }] },
  { id: 'eco', nombre: 'Eco sin fin', icono: 'cambio', color: '#d8a0ff', texto: 'Recuperas 4 PP de cada movimiento al ganar un combate', pp: 4 },
  { id: 'olfato', nombre: 'Buen ojo', icono: 'ojo', color: '#c9ec74', texto: 'Tus bolas capturan con 20 puntos más de probabilidad y tus golpes críticos suben un 10%', entrena: { captura: 20 }, efectos: [{ hook: 'crit_chance', add: .1 }] }
];
export const pasivaDe = id => PASIVAS.find(p => p.id === id) ?? null;
// Cuánto suma la pasiva de esta partida a un efecto de entrenador, y sus ganchos de combate
export const sumaOrigen = (o, efecto) => pasivaDe(o?.pasiva)?.entrena?.[efecto] ?? 0;
export const ganchosOrigen = o => { const p = pasivaDe(o?.pasiva); return p?.efectos ? porGancho('origen.' + p.id, p.efectos.map(e => ({ ...e, fuente: 'pasiva.' + p.id }))) : {}; };

export const nuevo = rnd => ({ orden: rnd.shuffle(MARCAS.map((_, i) => i)), n: 0, fin: '', pasiva: '' });
// Qué grieta hay en la planta i (desde 0): 'marca', 'camara' o ''. Los azulejos salen de dos en dos plantas; el que se te pase espera en la siguiente
export function toca(K, o, i, hayLider) {
  if (!K || !o || o.fin || !hayLider || i >= K.plantas) return '';
  return o.n < MARCAS.length ? o.n <= Math.floor(i / K.cada) ? 'marca' : '' : i >= K.desde ? 'camara' : '';
}
// Salas donde puede estar la grieta, por orden de preferencia: tranquilas y a las que se llega sin romper nada
export function salasDe(K, piso, rnd) {
  const van = new Set([piso.inicio]), cola = [piso.inicio]; while (cola.length) { const id = cola.shift(); for (const e of piso.enlaces) if (!e.secreto && !e.barrera && !e.atajo && (e.a === id || e.b === id)) { const o = e.a === id ? e.b : e.a; if (!van.has(o)) { van.add(o); cola.push(o); } } }
  return rnd.shuffle(piso.salas.filter(s => K.salas.includes(s.tipo) && van.has(s.id) && !s.mapa)).map(s => s.id);
}
// Las baldosas de la antesala se pisan del último azulejo al primero. pisadas: las marcas pisadas hasta ahora. Devuelve 'bien', 'mal' o 'abre'
export function pisa(orden, pisadas) { const D = [...orden].reverse(); return pisadas.some((m, i) => m !== D[i]) ? 'mal' : pisadas.length === D.length ? 'abre' : 'bien'; }

// ---------- el combate
// Los movimientos de quien guarda la cámara: aprende lo que más te duele. ataques: los del juego; dano(rival, id): lo que le quita a uno de los tuyos, en tanto por uno
export function movimientos(K, ataques, basico, rivales, tipos, dano) {
  // Cada mod mide la potencia a su manera: se pide por su puesto entre todos los de golpe limpio
  const F = Object.entries(ataques).filter(([id, a]) => id !== basico && a.danos?.length && !a.danos.some(d => d.terms) && a.alcance === 'uno' && !a.prioridad && !a.retraso && a.tipo !== 'propio' && a.potencia > 0 && (a.precision ?? 100) >= 90), P = F.map(([, a]) => a.potencia).sort((a, b) => a - b), [min, max] = K.potencia.map(k => P[Math.round(k * (P.length - 1))]), vale = F.filter(([, a]) => a.potencia >= min && a.potencia <= max), L = [], T = new Set();
  const mete = (lista, f) => { const q = lista.filter(([id, a]) => !L.includes(id) && !T.has(a.tipo)).map(([id, a]) => [id, f(id), a.tipo]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]; if (q) { L.push(q[0]); T.add(q[2]); } };
  mete(vale.filter(([, a]) => tipos.includes(a.tipo)), id => Math.max(...rivales.map(r => dano(r, id)))); for (const r of rivales) if (L.length < K.movimientos) mete(vale, id => dano(r, id)); while (L.length < K.movimientos && L.length < vale.length) { const n = L.length; mete(vale, id => Math.max(...rivales.map(r => dano(r, id)))); if (L.length === n) break; }
  return [basico, ...L];
}

// ---------- la primera cápsula
// Los rangos que entran en el sorteo, cada uno con sus criaturas (ids): ya evolucionadas del todo y, mientras queden, de familias que no llevas. K: piso.origen.premio; C: las del juego; mias: tus especies raíz; num: el número de quien guarda la cámara
// legendarios: números de las que lo son, que solo salen en su rango y si abierto(id)
export function premios(K, C, mias, num, legendarios, abierto) {
  const L = new Set(legendarios), F = Object.entries(C).filter(([, c]) => c.rareza !== 'jefe' && c.sale !== 'nunca' && !c.formaDe && !c.varianteDe && c.num !== num && !c.evoluciones?.length), cifras = ([, c]) => ({ cifras: ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].map(s => c[s]) });
  const N = F.filter(([, c]) => !L.has(c.num)), total = medidor(N.map(cifras)), T = N.map(x => [x[0], total(cifras(x))]).sort((a, b) => a[1] - b[1]).map(x => x[0]), leg = F.filter(([id, c]) => L.has(c.num) && abierto(id)).map(x => x[0]);
  return K.rangos.map(r => { const ids = r.legendarios ? leg : T.slice(Math.floor(T.length * r.desde), Math.ceil(T.length * r.hasta)), nuevas = ids.filter(id => !mias.includes(C[id].raiz ?? id)); return { ...r, ids: nuevas.length || r.legendarios ? nuevas : ids }; }).filter(r => r.ids.length);
}
// Primero el rango y luego la criatura. R: lo que da premios()
// prefiere(id): cuántas veces más sale dentro de su rango
export function sorteaPremio(R, rnd, prefiere = () => 1) { const r = R[+sortea(R.map((_, i) => i), R.map(r => r.peso), rnd)]; return { rango: r, id: sortea(r.ids, Object.fromEntries(r.ids.map(id => [id, prefiere(id)])), rnd) }; }
export const sorteaPasiva = rnd => PASIVAS[Math.floor(rnd() * PASIVAS.length)].id;
