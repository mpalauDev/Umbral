// Los sistemas de la partida que un mod puede cambiar: talentos, mejoras de entrenador, medallas, misiones, mechas, tienda… Cada uno es un JSON del juego.
// En el mod van en sistemas/<nombre>.json, con la misma forma que aquí, y solo hace falta escribir lo que cambia. Contado para quien hace mods, en MODS.md.
// Para que un JSON nuevo se pueda cambiar, basta con añadirlo a SISTEMAS: el juego lo carga desde aquí (nucleo/datos.js) y la plantilla lo incluye sola (herramientas/plantilla-mod.mjs).
import { premios } from '../roguelike/cofres.js';
import { PERSONAJES } from '../roguelike/personajes.js';
import { RASGOS } from '../roguelike/rasgos.js';
import { revisaTorre } from '../roguelike/torre-reglas.js';
import { revisaClases } from '../roguelike/lecciones.js';

// nombre: ruta sin .json
export const SISTEMAS = {
  partida: 'roguelike/partida', plantas: 'roguelike/plantas', mundos: 'roguelike/mundos', gimnasios: 'roguelike/gimnasios', regiones: 'roguelike/regiones', dones: 'roguelike/dones',
  entrenador: 'roguelike/entrenador', talentos: 'roguelike/talentos', mejoras: 'roguelike/mejoras', poderes: 'roguelike/poderes', objetos: 'roguelike/objetos', discos: 'roguelike/discos', claves: 'roguelike/claves', bazar: 'roguelike/bazar',
  misiones: 'roguelike/misiones', encuentros: 'roguelike/encuentros', trueques: 'roguelike/trueques', torre: 'roguelike/torre', marcas: 'roguelike/marcas', lazos: 'roguelike/lazos', riesgos: 'roguelike/riesgos',
  linaje: 'criaturas/linaje', equipos: 'entrenadores/equipos'
};
// Los que viven en el código: se cambian en su sitio
export const DE_CODIGO = { cofres: { lista: premios }, personajes: { lista: PERSONAJES, rasgos: RASGOS } };
export const NOMBRES = [...Object.keys(SISTEMAS), ...Object.keys(DE_CODIGO)];
// Listas a las que no se les puede añadir ni quitar filas: el juego cuenta con las que hay
const FIJAS = new Set(['plantas.lista', 'mundos.lista', 'gimnasios.lideres.lista', 'personajes.lista', 'regiones.lista', 'torre.pisos']);
// Campos que el juego entiende aunque ninguna de sus filas los lleve: escribirlos no avisa
const OPCIONALES = { 'gimnasios.lideres.lista': ['companera', 'criaturas', 'fuerza'], 'bazar.lista': ['nombre', 'texto', 'tipos', 'habilidad', 'aspecto', 'icono', 'color'] };
// Comprobaciones propias de un sistema: { nombre: datos => [errores en texto] }. Si alguna falla, ese archivo del mod no se aplica
export const REVISA = { torre: revisaTorre, entrenador: datos => revisaClases(datos.lista), gimnasios: datos => datos.lideres.lista.filter(l => l.fuerza !== undefined && !(Array.isArray(l.fuerza) && l.fuerza.length === 2 && l.fuerza.every(n => n >= .1 && n <= 10))).map(l => `${l.id}: "fuerza" lleva dos números de 0.1 a 10, la vida y el ataque`) };

const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v), clase = v => v === null ? 'null' : Array.isArray(v) ? 'lista' : typeof v, J = JSON.stringify;
const DICE = { lista: 'una lista [ … ]', object: 'un grupo { … }', string: 'un texto', number: 'un número', boolean: 'true o false' };
const conId = L => L.length > 0 && L.every(r => objeto(r) && typeof r.id === 'string'), esNota = k => k === 'note' || /^nota/.test(k), mala = k => k === '__proto__' || k === 'constructor' || k === 'prototype';
const ID = /^[a-z0-9_]{1,60}$/, COLOR = /^#[0-9a-f]{6}$/i;
// Los textos acaban en HTML: se cambian los signos con los que se podría escribir una etiqueta o salir de un atributo
export const textoSeguro = t => t.replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');
function limpio(v) { if (typeof v === 'string') return textoSeguro(v); if (Array.isArray(v)) return v.map(limpio); if (objeto(v)) return Object.fromEntries(Object.entries(v).filter(([k]) => !mala(k) && !esNota(k)).map(([k, q]) => [k, limpio(q)])); return v; }
const infinito = v => typeof v === 'number' ? !Number.isFinite(v) : v && typeof v === 'object' ? Object.values(v).some(infinito) : false;
// Un valor suelto, comparado con el que hay. Devuelve por qué no vale, o ''
function pega(k, v, era) {
  if (infinito(v)) return 'lleva un número que no se puede usar'; if (k === 'color' && !(typeof v === 'string' && COLOR.test(v))) return 'tiene que ser un color como "#ffd45a"'; if (k === 'icono' && !(typeof v === 'string' && ID.test(v))) return 'tiene que ser el nombre de un icono';
  if (era !== undefined && era !== null && v !== null && clase(v) !== clase(era)) return `tiene que ser ${DICE[clase(era)]}`;
  if (Array.isArray(v) && Array.isArray(era) && era.length && v.length && new Set(era.map(clase)).size === 1 && v.some(q => clase(q) !== clase(era[0]))) return `cada elemento tiene que ser ${DICE[clase(era[0])]}`; return '';
}
// base con lo de m encima. No cambia base. libre: se admiten claves que no estaban (dentro de una fila, cada una lleva las suyas)
function grupo(base, m, avisa, ruta, libre) {
  const N = { ...base }; for (const [k, v] of Object.entries(m)) {
    if (esNota(k) || mala(k)) continue; const r = ruta + '.' + k, era = base[k];
    if (!Object.hasOwn(base, k) && !libre) { avisa(`${r} no existe y no se usa`); continue; }
    if (v === null) { if (libre && k !== 'id') delete N[k]; else if (era !== null) avisa(`${r} no se puede dejar vacío`); continue; }
    if (k === 'id' && libre && era !== undefined) continue; const mal = pega(k, v, era); if (mal) { avisa(`${r}: ${mal}. Se queda como estaba`); continue; }
    N[k] = objeto(era) ? grupo(era, v, avisa, r, libre) : Array.isArray(era) && conId(era) && v.length && v.every(q => objeto(q) && typeof q.id === 'string') ? filas(era, v, avisa, r) : limpio(v);
  } return N;
}
// Listas de filas con id: la que ya está se cambia campo a campo, una nueva se añade al final y "quita": true la saca
function filas(L, M, avisa, ruta) {
  const fija = FIJAS.has(ruta), N = L.slice(), claves = new Set(L.flatMap(Object.keys)), siempre = [...claves].filter(k => k !== 'id' && L.every(f => Object.hasOwn(f, k))), muestra = k => L.find(f => f[k] !== undefined && f[k] !== null)?.[k];
  for (const m of M) {
    const r = `${ruta}.${m.id}`, i = N.findIndex(f => f.id === m.id), { quita, ...q } = m;
    if (quita === true) { if (i < 0) avisa(`${r} no existe: no hay nada que quitar`); else if (fija) avisa(`${r}: de esta lista no se puede quitar nada`); else N.splice(i, 1); continue; }
    for (const k of Object.keys(q)) if (!claves.has(k) && !OPCIONALES[ruta]?.includes(k) && !esNota(k) && !mala(k)) avisa(`${r}.${k}: ninguna otra fila lleva ese campo. Mira si está bien escrito`);
    if (i >= 0) { N[i] = grupo(N[i], q, avisa, r, true); continue; }
    if (!ID.test(m.id)) { avisa(`${ruta}: el id "${textoSeguro(m.id).slice(0, 40)}" solo puede llevar minúsculas, números y guion bajo`); continue; } if (fija) { avisa(`${r}: a esta lista no se le pueden añadir filas`); continue; }
    const falta = siempre.filter(k => q[k] === undefined || q[k] === null), mal = Object.entries(q).filter(([k]) => k !== 'id' && !esNota(k)).map(([k, v]) => [k, pega(k, v, muestra(k))]).find(([, t]) => t);
    if (falta.length) avisa(`${r} no se añade: le falta ${falta.map(k => `"${k}"`).join(', ')}`); else if (mal) avisa(`${r} no se añade: "${mal[0]}" ${mal[1]}`); else N.push(limpio(q));
  } return N;
}
// Un sistema con lo que cambia el mod. base no se toca
export function fundeSistema(nombre, base, m, avisa = () => { }) { return grupo(base, m, avisa, nombre, false); }
// Pone sobre los datos del juego lo de cada mod, en orden. S: { nombre: datos }. capas: [{ sistemas: { nombre: json }, avisa }]
export function aplicaSistemas(S, capas) {
  const N = { ...S }; for (const { sistemas, avisa } of capas) for (const [n, m] of Object.entries(sistemas)) {
    if (!Object.hasOwn(N, n)) { avisa(`sistemas/${n}.json: este juego no tiene ese sistema`); continue; }
    try { const v = fundeSistema(n, N[n], m, t => avisa(`sistemas: ${t}`)), E = REVISA[n]?.(v) ?? []; if (E.length) avisa(`sistemas/${n}.json no se usa. ${E.slice(0, 3).join('. ')}`); else N[n] = v; } catch (e) { avisa(`sistemas/${n}.json no se usa: ${e.message}`); }
  } return N;
}
// Los del código se cambian donde están, porque otros archivos ya los tienen cogidos
export function ponDeCodigo(N) {
  for (const [n, D] of Object.entries(DE_CODIGO)) { const V = N[n]; if (!V || V === D) continue; for (const [k, v] of Object.entries(V)) if (Array.isArray(v)) { const L = v.slice(); D[k].splice(0, D[k].length, ...L); } else for (const [i, q] of Object.entries(v)) D[k][i] = q; }
}

// ---------- la plantilla
// Un mod hecho con la plantilla trae todos los datos y, en original/, una copia de cómo venían. Solo cuenta lo que ha cambiado, así que una versión nueva del juego sigue trayendo lo suyo.
export function cambiado(v, era) {
  if (J(v) === J(era)) return undefined; if (objeto(v) && objeto(era)) { const N = {}; for (const [k, q] of Object.entries(v)) { const c = cambiado(q, era[k]); if (c !== undefined) N[k] = c; } return Object.keys(N).length ? N : undefined; }
  if (Array.isArray(v) && Array.isArray(era) && conId(v) && conId(era)) { const de = new Map(era.map(f => [f.id, f])), L = v.map(f => { const o = de.get(f.id); if (!o) return f; const c = cambiado(f, o); return c && { id: f.id, ...c }; }).filter(Boolean); return L.length ? L : undefined; } return v;
}

// ---------- iconos
// iconos/<id>.png vale para cualquier fila con dibujo. Si dos sistemas usan el mismo id, iconos/<sistema>_<id>.png es solo para el suyo, y vale aunque la fila no lleve dibujo. Devuelve { nombre de icono: dirección } y se lo apunta a cada fila
export function iconosDe(S, iconos) {
  const P = {}; const mira = (n, v) => { if (Array.isArray(v)) v.forEach(q => mira(n, q)); else if (objeto(v)) { if (typeof v.id === 'string') { const k = [`${n}_${v.id}`, ...(typeof v.icono === 'string' ? [v.id] : [])].find(k => Object.hasOwn(iconos, k)); if (k) { v.icono = 'mod_' + k; P[v.icono] = iconos[k]; } } Object.values(v).forEach(q => q && typeof q === 'object' && mira(n, q)); } };
  for (const [n, v] of Object.entries(S)) mira(n, v); for (const [k, u] of Object.entries(iconos)) if (k.startsWith('ui_')) P[k.slice(3)] = u; return P;
}
