// Reglas de los tributos, que aquí se llaman clases de entrenador. Sin gráficos ni DOM. K es entrenador.json; tengo, { id: nivel } de la partida; cuenta, { combates, criticos, especies, planta, partidas }.
import { GANCHOS, REACCIONA, ACCIONES, porGancho } from '../motor/habilidades.js';
import { REGLAS } from '../motor/clases.js';
import { revisaCondicion } from '../motor/condiciones.js';

const PIDE = { combates: n => `Gana ${n} combates`, criticos: n => `Da ${n} golpes críticos`, especies: n => `Captura ${n} especies distintas`, planta: n => `Llega a la planta ${n}`, partidas: n => `Termina ${n} partidas` };
export const abierta = (m, cuenta) => !m.pide || (cuenta[m.pide.que] || 0) >= m.pide.n;
export const pideTexto = m => PIDE[m.pide.que](m.pide.n);
export const llevas = (m, cuenta) => Math.min(m.pide.n, cuenta[m.pide.que] || 0);
export const maximo = m => m.niveles.length;
export const nivelDe = (m, tengo) => Math.min(maximo(m), Math.max(0, tengo?.[m.id] || 0));
export const dice = (m, nivel) => m.niveles[Math.max(1, Math.min(nivel, maximo(m))) - 1].texto;
// Las que llevas en esta partida
export const mias = (K, tengo) => K.lista.filter(m => nivelDe(m, tengo));
export const caben = (K, tengo) => mias(K, tengo).length < K.maxClases;
// Efectos de una clase a un nivel: los de todos hasta ahí, y el que repite "id" sustituye al de antes
export function efectosDe(m, nivel) { const L = new Map(); m.niveles.slice(0, nivel).forEach((q, i) => (q.efectos ?? []).forEach((e, j) => L.set(e.id ?? `${i}.${j}`, e))); return [...L.values()]; }
// Los textos de los niveles que llevas, sin los que ya ha sustituido otro más alto
const pisado = (q, i, L) => !!q.efectos?.length && q.efectos.every(e => e.id && L.slice(i + 1).some(o => o.efectos?.some(f => f.id === e.id)));
export const textosDe = (m, nivel) => m.niveles.slice(0, nivel).filter((q, i, L) => !pisado(q, i, L)).map(q => q.texto);
// Todos los niveles de una clase, para enseñarla entera: [{ n, texto, estado }]. estado: tiene, pisado (lo tienes, pero lo sustituye otro más alto), sube (el que ganas al elegirla, si «sube») o falta
export const sendaDe = (m, nivel, sube = false) => m.niveles.map((q, i) => ({ n: i + 1, texto: q.texto, estado: i < nivel ? pisado(q, i, m.niveles.slice(0, nivel)) ? 'pisado' : 'tiene' : sube && i === nivel ? 'sube' : 'falta' }));
// Todos los de la partida que van con "rule" (motor/clases.js), agrupados: { regla: [efecto] }
export function reglasDe(K, tengo) { const G = {}; for (const m of mias(K, tengo)) for (const e of efectosDe(m, nivelDe(m, tengo))) if (e.rule) (G[e.rule] ??= []).push({ ...e, fuente: 'clase.' + m.id }); return G; }
// Y los que van con "hook", agrupados como los de una habilidad: { gancho: [efecto] }
export function pasivasDe(K, tengo) { const G = {}; for (const m of mias(K, tengo)) for (const [h, L] of Object.entries(porGancho('clase.' + m.id, efectosDe(m, nivelDe(m, tengo)).filter(e => e.hook).map(e => ({ ...e, fuente: 'clase.' + m.id }))))) (G[h] ??= []).push(...L); return G; }

// Las que se pueden ofrecer: abiertas y sin llegar a su máximo; con todas las clases que caben, solo las tuyas
export const posibles = (K, tengo, cuenta) => { const sitio = caben(K, tengo); return K.lista.filter(m => nivelDe(m, tengo) ? nivelDe(m, tengo) < maximo(m) : sitio && abierta(m, cuenta)); };
// mas: opciones de más. Si llevas alguna que pueda subir, siempre sale una de ellas: así nadie se queda sin seguir lo que ha empezado
export function ofreceMejoras(K, tengo, cuenta, rnd, mas = 0) {
  const L = posibles(K, tengo, cuenta), n = K.opciones + mas; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  const mia = L.findIndex(m => nivelDe(m, tengo)); if (mia >= n) [L[n - 1], L[mia]] = [L[mia], L[n - 1]]; return L.slice(0, n);
}
// Una renovación evita repetir opciones siempre que existan otras disponibles.
export const puedeRenovar = (K, tengo, cuenta, L) => posibles(K, tengo, cuenta).some(m => !L.some(q => q.id === m.id));
export function renuevaMejoras(K, tengo, cuenta, rnd, L) {
  const antes = new Set(L.map(q => q.id));
  const todas = ofreceMejoras({ ...K, opciones: K.lista.length }, tengo, cuenta, rnd);
  return todas.sort((a, b) => Number(antes.has(a.id)) - Number(antes.has(b.id))).slice(0, L.length);
}
// La que está más cerca de abrirse, o null si ya están todas
export const proxima = (K, cuenta) => K.lista.filter(m => !abierta(m, cuenta)).sort((a, b) => llevas(b, cuenta) / b.pide.n - llevas(a, cuenta) / a.pide.n)[0] ?? null;
// Una partida guardada con mejoras que ya no existen (las de antes de las clases, o las de un mod quitado). Las quita y devuelve cuántas elecciones hay que repetir
export function alDia(K, run) {
  let n = 0; for (const [id, v] of Object.entries(run.ent ??= {})) { const m = K.lista.find(q => q.id === id), vale = m ? nivelDe(m, run.ent) : 0; n += Math.max(0, (Math.floor(v) || 0) - vale); if (vale) run.ent[id] = vale; else delete run.ent[id]; }
  while (mias(K, run.ent).length > K.maxClases) { const m = mias(K, run.ent).at(-1); n += run.ent[m.id]; delete run.ent[m.id]; }
  return n;
}

// ---------- comprobar los datos (un mod puede cambiarlos)
const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v), texto = v => typeof v === 'string' && !!v.trim(), ids = v => Array.isArray(v) && v.length > 0 && v.every(texto);
const TIPO = { num: [v => Number.isFinite(v) && v >= 0, 'un número, 0 o más'], id: [texto, 'un id'], ids: [ids, 'una lista de ids'] }, NUM = ['multiply', 'fraction', 'chance', 'add', 'tick', 'skip', 'cure', 'count', 'rounds', 'uses', 'heal_fraction', 'hp_fraction', 'stages', 'multiply_speed', 'per_repeat'];
function revisaEfecto(e) {
  if (!objeto(e)) return ['un efecto tiene que ser { … }']; const L = [];
  if (!!e.hook === !!e.rule) return ['cada efecto lleva "hook" o "rule", uno de los dos'];
  if (e.rule) { if (!Object.hasOwn(REGLAS, e.rule)) return [`no existe la regla "${e.rule}"`]; for (const [k, t] of Object.entries(REGLAS[e.rule])) if (!TIPO[t][0](e[k])) L.push(`a "${e.rule}" le falta "${k}": ${TIPO[t][1]}`); }
  else { if (!Object.hasOwn(GANCHOS, e.hook)) return [`no existe el gancho "${e.hook}"`]; for (const k of GANCHOS[e.hook]) if (e[k] === undefined) L.push(`a "${e.hook}" le falta "${k}"`); if (REACCIONA.includes(e.hook) && !ACCIONES.some(k => e[k] !== undefined)) L.push(`a "${e.hook}" le falta qué hace`); }
  for (const k of NUM) if (e[k] !== undefined && e[k] !== true && !Number.isFinite(e[k])) L.push(`"${k}" tiene que ser un número`);
  if (e.when !== undefined) L.push(...revisaCondicion(e.when)); return L;
}
// lista: la de entrenador.json, ya con los cambios del mod. Devuelve los errores, en texto; vacía si vale
export function revisaClases(lista) {
  if (!Array.isArray(lista) || !lista.length) return ['tiene que haber al menos un tributo']; const L = [], vistos = new Set();
  for (const m of lista) {
    if (!objeto(m) || !texto(m.id)) { L.push('hay un tributo sin "id"'); continue; } const mal = t => L.push(`tributo "${m.id}": ${t}`); if (vistos.has(m.id)) mal('está repetido'); vistos.add(m.id);
    for (const k of ['nombre', 'icono', 'texto']) if (!texto(m[k])) mal(`le falta "${k}"`); if (!/^#[0-9a-f]{6}$/i.test(m.color)) mal('"color" tiene que ser como #ffd45a');
    if (m.lore !== undefined && !texto(m.lore)) mal('"lore" tiene que ser un texto');
    if (m.pide !== undefined && !(objeto(m.pide) && Object.hasOwn(PIDE, m.pide.que) && Number.isFinite(m.pide.n))) mal(`"pide" tiene que ser { "que": ${Object.keys(PIDE).join(' | ')}, "n": número }`);
    if (!Array.isArray(m.niveles) || !m.niveles.length) { mal('necesita "niveles", con uno al menos'); continue; }
    m.niveles.forEach((q, i) => { if (!objeto(q) || !texto(q.texto)) return mal(`al nivel ${i + 1} le falta "texto"`); if (!Array.isArray(q.efectos) || !q.efectos.length) return mal(`al nivel ${i + 1} le faltan "efectos"`); for (const e of q.efectos) for (const t of revisaEfecto(e)) mal(`nivel ${i + 1}: ${t}`); });
  }
  return L;
}
