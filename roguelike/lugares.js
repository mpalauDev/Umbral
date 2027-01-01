// OJO, DESTRIPA: los lugares legendarios de la segunda región y la sombra del Hardcore. Si quieres descubrirlos jugando, no sigas leyendo.
// Reglas y textos, sin DOM ni gráficos. Lo que pasa en pantalla, en roguelike/parajes.js; las salas, en escenario/parajes.js; los números, en 'lugares' de partida.json.
// Todo lo de una partida vive en run.lugares:
//   { hechos: [id] los ya vencidos, perdidos: [id] los que te han ganado, libres: si has soltado a las errantes, errantes: { especie: { vida: 0 a 1, fuera } }, vista: id de la última planta en la que te has cruzado con una, ganadas: [pasivas que han dejado las errantes vencidas] }
import { rng } from '../nucleo/util.js';
import { porGancho } from '../motor/habilidades.js';
import { isla } from './aves.js';

// salas: los temas de sus salas, en orden; en la última se pelea. oculto: no se ve la entrada, solo una grieta. fases: horas a las que cede. tras: medallas de la región con las que se entra solo, sin buscarlo, nada más bajar a la planta siguiente
export const LUGARES = {
  pagoda: { nombre: 'La pagoda dorada', rampa: 'fuego', color: '#ffd06a', icono: 'fuego', salas: ['akari.palacio', 'akari.palacio', 'akari.palacio', 'akari.palacio'], entrada: 'Tres pisos de campanas y, arriba, el cielo', lee: ['La primera campana', 'Cada piso guarda una melodía. Escúchala y mira qué campanas brillan; luego tócalas en el mismo orden. Con cada nota buena se enciende un fuego, y con todos encendidos se abre la escalera. Si te equivocas, los fuegos se apagan y vuelve a sonar. El gong del centro la repite cuantas veces quieras.'], salida: 'Se aleja dejando un arcoíris sobre los tejados', pasiva: 'ascua' },
  remolino: { nombre: 'Las cuevas del remolino', rampa: 'agua', color: '#6ad0ff', icono: 'agua', salas: ['akari.remolino', 'akari.remolino'], entrada: 'El mar entra, da vueltas y no vuelve a salir', lee: ['Una tablilla mojada', 'Aquí no se nada: se elige corriente. Acércate al borde de una roca y el agua te llevará a la siguiente, siempre hacia donde empuja. Las caracolas dan la vuelta a las corrientes de su color; las blancas no cambian nunca. El remolino del fondo es la única salida hacia abajo.'], salida: 'El mar se abre para dejarle paso', pasiva: 'marea' },
  torre: { nombre: 'La torre incendiada', rampa: 'fuego', color: '#ff8a5a', icono: 'quemado', salas: ['akari.espiritus'], tras: 1, entrada: 'Ardió hace mucho y todavía está caliente', lee: ['Lo que queda de la torre', 'Dicen que aquí murieron tres criaturas la noche del incendio, y que nadie se atrevió a retirar las cenizas. Hay tres montones. Los tres siguen tibios.'] },
  santuario: { nombre: 'El santuario del tiempo', rampa: 'planta', color: '#a8f08a', icono: 'planta', salas: ['akari.bambu', 'akari.bambu'], oculto: true, fases: ['amanecer', 'atardecer'], pista: 'El musgo de este muro crece hacia atrás', cerrado: 'El muro solo cede cuando el día cambia de manos: al amanecer o al atardecer', entrada: 'Aquí las hojas caen hacia arriba', lee: ['Cuatro faroles sin hora', 'Cada farol guarda un momento del día, y en su peana está grabado cuál le toca. Al girar uno avanza su hora, pero arrastra también a la del siguiente. Cuando los cuatro digan la verdad, el bosque recordará en qué momento estaba.'], salida: 'Se marcha a un día que aún no ha llegado', pasiva: 'hora' }
};
export const ORDEN = Object.keys(LUGARES);
export const PASIVAS = {
  ascua: { nombre: 'Ascua dorada', icono: 'fuego', color: '#ffd06a', texto: 'Una vez por combate, cuando a una criatura tuya le queda poca vida, recupera un 20%', efectos: [{ hook: 'low_hp', when: { 'self.hp': { lt: .34 } }, heal_fraction: .2, uses: 1 }] },
  marea: { nombre: 'Marea en calma', icono: 'agua', color: '#6ad0ff', texto: 'Tus criaturas recuperan un 3% de su vida al acabar cada ronda', efectos: [{ hook: 'round_end', heal_fraction: .03 }] },
  hora: { nombre: 'Hora prestada', icono: 'planta', color: '#a8f08a', texto: 'Tu equipo es un 10% más rápido y tiene un 5% más de golpes críticos', efectos: [{ hook: 'stat', stat: 'speed', multiply: 1.1 }, { hook: 'crit_chance', add: .05 }] },
  trueno: { nombre: 'Paso del trueno', icono: 'electrico', color: '#ffe05a', texto: 'Tu equipo tiene un 8% más de golpes críticos', efectos: [{ hook: 'crit_chance', add: .08 }] },
  volcan: { nombre: 'Corazón de volcán', icono: 'fuego', color: '#ff7a3c', texto: 'Tus criaturas hacen un 8% más de daño', efectos: [{ hook: 'damage_dealt', multiply: 1.08 }] },
  manantial: { nombre: 'Agua clara', icono: 'agua', color: '#6ac8ff', texto: 'Tus criaturas reciben un 8% menos de daño', efectos: [{ hook: 'damage_taken', multiply: .92 }] }
};
// La que deja cada errante al vencerla, en el orden de sus números en partida.json
export const DE_ERRANTES = ['trueno', 'volcan', 'manantial'];
export const nuevo = () => ({ hechos: [], perdidos: [], libres: false, errantes: {} });
export const pasivasLugares = o => [...(o?.hechos ?? []).map(id => LUGARES[id]?.pasiva), ...(o?.ganadas ?? [])].filter(p => PASIVAS[p]).map(p => ({ id: p, ...PASIVAS[p] }));
export function ganchosLugares(o) { const G = {}; for (const p of pasivasLugares(o)) for (const [h, L] of Object.entries(porGancho('lugares.' + p.id, p.efectos.map(e => ({ ...e, fuente: 'pasiva.' + p.id }))))) (G[h] ??= []).push(...L); return G; }
// Los que se pueden encontrar en una planta. K: piso.lugares
export const enPlanta = (K, o, planta) => !K ? [] : ORDEN.filter(id => !LUGARES[id].tras && K.salas[id]?.plantas.includes(planta) && !o?.hechos.includes(id) && !o?.perdidos.includes(id));

// El que empieza solo: el que pide medallas que ya llevas (puesto: el de la planta en su región, desde 0) y aún no has hecho. Si se cierra el juego a medias, vuelve a empezar
export const empiezaSolo = (K, o, puesto) => ORDEN.find(id => K?.salas[id] && LUGARES[id].tras <= puesto && !o?.hechos.includes(id)) ?? null;

// ---------- la pagoda: campanas y fuego
export const PISOS = [{ campanas: 3, notas: 3 }, { campanas: 4, notas: 4 }, { campanas: 5, notas: 5 }];
// Qué campanas suenan en un piso. Nunca la misma dos veces seguidas, para que se distingan de una mirada
export function melodia(semilla, piso) { const { campanas, notas } = PISOS[piso], r = rng(semilla + piso * 101 + 3), L = []; while (L.length < notas) { const q = Math.floor(r() * campanas); if (q !== L.at(-1)) L.push(q); } return L; }
// Tras tocar una: van son las que llevabas bien. 'mal', 'sigue' o 'abre'
export const nota = (M, van, i) => M[van] !== i ? 'mal' : van + 1 === M.length ? 'abre' : 'sigue';

// ---------- las cuevas: rocas y corrientes
// Doce rocas, cuatro por fila, de delante atrás (las posiciones son las de aves.js). Una corriente es [de, a, color]: 'f' nunca cambia; 'a' y 'b' se dan la vuelta con la caracola de su color
export const RED = { inicio: 1, meta: 10 };
export const nuevoMar = () => ({ en: RED.inicio, a: false, b: false });
export const sentido = ([de, a, c], e) => c !== 'f' && e[c] ? [a, de] : [de, a];
// A qué rocas te lleva el agua desde donde estás: [{ k: corriente, a: roca }]
export const salidas = (P, e) => P.corrientes.flatMap((q, k) => { const [de, a] = sentido(q, e); return de === e.en ? [{ k, a }] : []; });
export const giraCaracola = (P, e) => { const c = ['a', 'b'].find(c => P.caracolas[c] === e.en); return c ? { ...e, [c]: !e[c] } : e; };
const clave = e => e.en * 4 + (e.a ? 2 : 0) + (e.b ? 1 : 0);
// Todo lo que se puede llegar a hacer. Devuelve { solucion: pasos de la más corta, giros: cuántas caracolas usa, perdido: si hay sitios desde los que ya no se llega }
export function estudia(P) {
  const V = new Map(), ini = nuevoMar(), Q = [ini], atras = new Map(); V.set(clave(ini), { n: 0, g: 0 }); let fin = null;
  while (Q.length) {
    const e = Q.shift(), v = V.get(clave(e)); if (e.en === RED.meta) { fin ??= v; continue; }
    const g = giraCaracola(P, e), L = [...salidas(P, e).map(s => ({ ...e, en: s.a })), ...(g !== e ? [g] : [])];
    for (const q of L) { const k = clave(q); if (!atras.has(k)) atras.set(k, []); atras.get(k).push(clave(e)); if (!V.has(k)) { V.set(k, { n: v.n + 1, g: v.g + (q.en === e.en) }); Q.push(q); } }
  }
  if (!fin) return { solucion: Infinity, giros: 0, perdido: true };
  const B = new Set(), M = [0, 1, 2, 3].map(i => RED.meta * 4 + i).filter(k => V.has(k)); while (M.length) { const k = M.pop(); if (B.has(k)) continue; B.add(k); M.push(...atras.get(k) ?? []); }
  return { solucion: fin.n, giros: fin.g, perdido: [...V.keys()].some(k => !B.has(k)) };
}
const VECINAS = [...Array(12).keys()].flatMap(i => [...(i % 4 < 3 ? [[i, i + 1]] : []), ...(i < 8 ? [[i, i + 4]] : [])]);
// Un plano de cuevas para una semilla: siempre tiene salida, hay que usar alguna caracola y nunca te quedas encerrado. Sale uno de cada mil y pico, así que se prueban muchos: son milisegundos
export function cuevas(semilla) {
  const r = rng(semilla + 271); for (let t = 0; t < 60000; t++) {
    const corrientes = VECINAS.map(([a, b]) => [...(r() < .5 ? [a, b] : [b, a]), r() < .36 ? 'f' : r() < .5 ? 'a' : 'b']), libres = r.shuffle([...Array(12).keys()].filter(i => i !== RED.inicio && i !== RED.meta)), P = { corrientes, caracolas: { a: libres[0], b: libres[1] } }, q = estudia(P);
    if (!q.perdido && q.giros >= 1 && q.solucion >= 8 && q.solucion <= 15) return P;
  } return null;
}
export { isla };

// ---------- el santuario: cuatro faroles y cuatro momentos. Girar uno avanza el suyo y el del siguiente
export const HORAS = ['amanecer', 'dia', 'atardecer', 'noche'], BIEN = [0, 1, 2, 3];
export const gira = (e, i, n = 1) => e.map((v, k) => k === i || k === (i + 1) % 4 ? (v + n) % 4 : v);
export const enHora = e => e.every((v, i) => v === BIEN[i]);
// La sombra solo espera en Hardcore, en la última planta de la región y si no la has vencido ya en esta partida
export const esperaSombra = (K, o, region, planta, hardcore) => !!K?.sombra && !!hardcore && !!region?.hasta && region.hasta === planta && !o?.sombra;
// Los menos giros con los que se arregla
export function giros(e) { let m = Infinity; for (let q = 0; q < 256; q++) { const c = [q & 3, q >> 2 & 3, q >> 4 & 3, q >> 6 & 3], n = c[0] + c[1] + c[2] + c[3]; if (n < m && enHora(c.reduce((s, k, i) => gira(s, i, k), e))) m = n; } return m; }
// Se descoloca girando hacia atrás desde la solución: así siempre se puede arreglar
export function faroles(semilla) { const r = rng(semilla + 607); for (;;) { const e = [0, 1, 2, 3].reduce((s, i) => gira(s, i, Math.floor(r() * 4)), BIEN), n = giros(e); if (n >= 4 && n <= 7) return e; } }

// ---------- las errantes
// Las suelta la torre. Vagan por el resto de la región con la vida que les quedaba la última vez que las viste
export const sueltas = (o, ids) => { o.libres = true; for (const id of ids) o.errantes[id] ??= { vida: 1 }; return o; };
export const libres = o => !o?.libres ? [] : Object.keys(o.errantes).filter(id => !o.errantes[id].fuera);
// Cuál te asalta en esta planta: la más herida, para poder acabar con ella, y si empatan, al azar. null si ya te has cruzado con una aquí o no queda ninguna
export function erranteDe(o, semilla, planta) { const L = libres(o); if (!L.length || o.vista === planta) return null; const m = Math.min(...L.map(id => o.errantes[id].vida)), M = L.filter(id => o.errantes[id].vida === m); return M[Math.floor(rng((semilla ^ 0x2f6e2b1) + 13)() * M.length)]; }
// Cómo aparece: en una planta asalta tras un entrenador y en la siguiente espera en la hoguera. puesto: el de la planta en su región, desde 0
export const asalta = puesto => puesto % 2 === 1;
// Lo que puede salir en la máquina que deja una errante: { rangos } como los de premios() (origen.js), pero a la medida de tu equipo, para no romper la partida. K: errantes.premio; C: las del juego; equipo: ids de los tuyos
// Un rango con de y a coge a quien tenga esa parte de las estadísticas que suma, de media, tu equipo; con minimo, si faltan, las más cercanas. num: la que lo deja. vale(id): forma que toca a ese nivel. Una legendaria, solo en su rango y si abierta(id)
export function premiosErrante(K, C, { equipo, raiz, num, legendaria, abierta, vale }) {
  const suma = id => ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].reduce((n, k) => n + C[id][k], 0), media = equipo.reduce((n, id) => n + suma(id), 0) / equipo.length, mias = new Set(equipo.map(raiz)), F = Object.keys(C).filter(id => { const c = C[id]; return c.rareza !== 'jefe' && c.sale !== 'nunca' && !c.formaDe && !c.varianteDe && c.num !== num && !mias.has(raiz(id)); }), N = F.filter(id => !legendaria(id) && vale(id)).map(id => [id, suma(id) / media]);
  return K.rangos.map(r => { let ids = r.legendarios ? F.filter(id => legendaria(id) && abierta(id)) : N.filter(q => q[1] >= r.de && q[1] <= r.a).map(q => q[0]); if (r.minimo && ids.length < r.minimo) ids = [...N].sort((a, b) => Math.abs(a[1] - 1) - Math.abs(b[1] - 1)).slice(0, r.minimo).map(q => q[0]); return { ...r, ids }; }).filter(r => r.ids.length);
}
// Al acabar un combate con una. fuera: capturada o vencida; si no, se guarda la vida que le queda
export function apunta(o, id, { vida, vidaMax }, capturada) { const q = o.errantes[id]; if (!q) return; if (capturada || vida <= 0) q.fuera = capturada ? 'capturada' : 'vencida'; else q.vida = Math.max(.01, vida / vidaMax); }

// ---------- la sombra: quien espera al final de cada región en Hardcore
// Las más fuertes de la región, de familias distintas, y la última la mejor. C: criaturas; base: especie raíz; fuera: ids que no puede llevar
export function equipoSombra(C, numeros, base, fuera, n, r) {
  const suma = q => q.vida + q.ataque + q.defensa + q.ataqueEsp + q.defensaEsp + q.velocidad, F = new Set(), L = Object.keys(C).filter(id => { const q = C[id]; return q.num >= numeros[0] && q.num <= numeros[1] && q.rareza !== 'jefe' && !q.formaDe && !q.varianteDe && !fuera.has(q.num); }).sort((a, b) => suma(C[b]) - suma(C[a]) || C[a].num - C[b].num).filter(id => !F.has(base(id)) && F.add(base(id))).slice(0, n * 3);
  return r.shuffle(L).slice(0, n).sort((a, b) => suma(C[a]) - suma(C[b]));
}
