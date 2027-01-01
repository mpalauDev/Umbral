// Reglas de las islas de un archipiélago: cómo se monta una a partir de su dibujo (islas.json), la marea, y qué se recuerda de cada una para volver y encontrarla como la dejaste.
// Sin gráficos ni DOM. Devuelve lo mismo que generarPiso (pisos.js), así que el resto del juego no nota la diferencia.
import { CAJON, LADOS, OPUESTO, LOSETA, azar, variante, cuerpo, reparteSalvajes } from './pisos.js';

export const MAREAS = ['baja', 'alta'];
export const otraMarea = m => m === 'baja' ? 'alta' : 'baja';
const lee = une => { const [a, la, b, lb] = une.split(' '); return { a, la, b, lb }; };
const signo = Math.sign;

// La variante de una sala, y su puerta en cada lado que le hace falta: la más centrada. null si le falta alguno
function conPuertas(v, lados) {
  const P = {}; for (const l of lados) { const x = LADOS[l][0], medio = x ? (v.h - 1) >> 1 : (v.w - 1) >> 1, L = v.puertas.filter(p => p.lado === l).sort((p, q) => Math.abs((x ? p.j : p.i) - medio) - Math.abs((x ? q.j : q.i) - medio)); if (!L.length) return null; P[l] = L[0]; }
  return P;
}
const deZona = (marea, m, nombre) => ({ ...variante({ nombre, filas: marea[m].mapa, alturas: marea.alturas }, 0), pista: marea[m].pista });
// Las losetas de un pasillo entre dos puertas: recto, en zeta si no están alineadas, o con un codo si salen de lados que se cruzan
export function camino(s, la, f, lb) {
  const T = (a, b) => { const L = [], dx = signo(b[0] - a[0]), dz = signo(b[1] - a[1]); let [i, j] = a; while (i !== b[0] || j !== b[1]) { L.push([i, j]); i += dx; j += dz; } return L; };
  const ex = !!LADOS[la][0], cruza = ex !== !!LADOS[lb][0], P = [s]; if (cruza) P.push(ex ? [f[0], s[1]] : [s[0], f[1]]); else if (ex ? s[1] !== f[1] : s[0] !== f[0]) { const m = Math.round((ex ? s[0] + f[0] : s[1] + f[1]) / 2); P.push(ex ? [m, s[1]] : [s[0], m], ex ? [m, f[1]] : [f[0], m]); } P.push(f);
  return [...P.slice(1).flatMap((q, k) => T(P[k], q)), f];
}

// def: su ficha en islas.json. marea: cómo está el mar. criaturas, pesos: los salvajes de aquí
export function pisoIsla({ semilla = 1, def, marea = def.inicioMarea, criaturas = [], pesos = {} }) {
  const R = azar(semilla), ocultas = R.baraja(def.grietas?.sitios || []).slice(0, def.grietas?.cuantas), E = [...def.enlaces, ...ocultas.map(q => ({ une: q.une, secreto: true }))].map(e => ({ ...e, ...lee(e.une) })), T = LOSETA, sueltas = new Map();
  const V = {}, salas = [...def.salas, ...ocultas.map(q => ({ ...q, tipo: 'secreta', de: 'secreta' }))].map(q => {
    const lados = E.flatMap(e => e.a === q.id ? [e.la] : e.b === q.id ? [e.lb] : []), sorteo = 100 + R.i(9000); let v, P;
    if (q.marea) { v = deZona(q.marea, marea, q.nombre); P = conPuertas(v, lados); }
    else { // de un cajón, sin repetir mientras haya; cada una con los espejos en que le salen las puertas que hacen falta
      const L = q.filas ? [{ nombre: q.nombre, filas: q.filas, ...(q.alturas ? { alturas: q.alturas } : {}) }] : R.baraja(CAJON[q.de]).sort((a, b) => sueltas.has(a) - sueltas.has(b)); for (const p of L) { for (const g of q.filas ? [0] : R.baraja(p.alturas ? [0, 2] : [0, 1, 2, 3])) { const w = variante(p, g), d = conPuertas(w, lados); if (d) { v = w; P = d; break; } } if (P) { sueltas.set(p, 1); break; } }
    }
    if (!P) throw new Error(`${q.id}: le falta una puerta`); V[q.id] = { v, P };
    return { id: q.id, tipo: q.tipo, x: q.x, z: q.z, ...cuerpo(v), nombre: q.nombre, ...(v.pista ? { pista: v.pista } : {}), tema: q.tema, ...(q.lugar ? { lugar: q.lugar, sinAdornos: true } : {}), ...(q.marea ? { mareas: q.marea } : {}), puertas: [], semilla: sorteo, grande: !!v.alturas };
  });
  const de = Object.fromEntries(salas.map(s => [s.id, s])), loseta = (s, p) => [s.x / T + p.i - s.ci, s.z / T + p.j - s.cj], mundo = ([i, j]) => [i * T, j * T];
  const enlaces = E.map((e, k) => {
    const barrera = e.marea ? { marea: e.marea, barrera: 'marea_' + e.marea } : e.corriente ? { corriente: e.corriente, barrera: 'corriente' } : e.medallas ? { medallas: e.medallas, barrera: 'medallas' } : e.barrera ? { barrera: e.barrera } : {}, pon = (id, lado, otro) => { const s = de[id], p = V[id].P[lado], [dx, dz] = LADOS[lado], q = { enlace: k, destino: otro, lado, x: (p.i - s.ci) * T + dx * T / 2, z: (p.j - s.cj) * T + dz * T / 2, secreta: !!e.secreto, ...(barrera.barrera ? { barrera: barrera.barrera } : {}) }; s.puertas.push(q); const [i, j] = loseta(s, p); return { q, s, fuera: [i + dx, j + dz] }; };
    const A = pon(e.a, e.la, e.b), B = pon(e.b, e.lb, e.a), L = camino(A.fuera, e.la, B.fuera, e.lb), giro = L.filter((c, i) => !i || i === L.length - 1 || L[i + 1][0] - c[0] !== c[0] - L[i - 1][0] || L[i + 1][1] - c[1] !== c[1] - L[i - 1][1]).map(mundo);
    return { id: k, a: e.a, b: e.b, camino: [[A.s.x + A.q.x, A.s.z + A.q.z], ...giro, [B.s.x + B.q.x, B.s.z + B.q.z]], secreto: !!e.secreto, atajo: e.atajo || null, ...barrera, tema: de[e.a].tema, celdas: L };
  });
  // distancia a la entrada, sin contar secretos, atajos ni lo que depende de la marea
  const inicio = salas.find(s => s.tipo === 'inicio').id, cola = [inicio]; let orden = 0; de[inicio].prof = 0; const sigue = abre => { while (cola.length) { const n = cola.shift(); de[n].orden ??= orden++; for (const e of enlaces) if (abre(e)) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) if (a === n && de[b].prof === undefined) { de[b].prof = de[n].prof + 1; cola.push(b); } } };
  sigue(e => !e.secreto && !e.atajo && (!e.barrera || e.medallas)); cola.push(...salas.filter(s => s.prof !== undefined).map(s => s.id)); sigue(() => true);
  // Un sitio libre de una sala: una loseta firme, que no dé al borde, sin muebles y apartada de puertas, del centro (que es donde va lo de cada sala) y de lo que ya se ha puesto
  const hueco = s => { const L = s.filas.flatMap((l, j) => [...l].map((c, i) => c === '#' && [-1, 0, 1].every(a => [-1, 0, 1].every(b => (s.filas[j + a]?.[i + b] ?? '.') !== '.')) ? [(i - s.ci) * T, (j - s.cj) * T] : null)).filter(c => c && Math.hypot(...c) > 2.9 && !s.props.some(p => Math.hypot(p.x - c[0], p.z - c[1]) < 2.5) && !s.puertas.some(d => Math.hypot(d.x - c[0], d.z - c[1]) < 4) && !(s.ocupado || []).some(p => Math.hypot(p.x - c[0], p.z - c[1]) < 2.6)); if (!L.length) return null; const [x, z] = R.uno(L), p = { x, z }; (s.ocupado ||= []).push(p); return p; };
  const huertos = Object.fromEntries((def.huertos || []).map(id => [id, hueco(de[id])]).filter(q => q[1]));
  // cofres enterrados
  let quedan = def.enterrados?.cuantos ?? 0; for (const id of R.baraja(def.enterrados?.salas || [])) { const p = quedan && hueco(de[id]); if (p) { de[id].enterrado = p; quedan--; } }
  // lo que trae cada marea: tantos restos como diga, cada uno de un tipo y en una sala distinta mientras haya
  const trae = MAREAS.flatMap(m => { const q = def.trae?.[m]; if (!q) return []; const L = R.baraja(q.salas); return q.tipos.flatMap((tipo, k) => { for (let i = 0; i < L.length; i++) { const s = de[L[(k + i) % L.length]], p = hueco(s); if (p) return [{ id: m + k, tipo, sala: s.id, marea: m, ...p }]; } return []; }); }); for (const s of salas) delete s.ocupado;
  reparteSalvajes(salas, R, { criaturas, pesos });
  const esq = salas.map(s => [s.x / T - s.ci, s.z / T - s.cj]), todas = [...esq, ...enlaces.flatMap(e => e.celdas)], mi = Math.min(...todas.map(c => c[0])), mj = Math.min(...todas.map(c => c[1]));
  salas.forEach((s, k) => { s.rejilla = { x: esq[k][0] - mi, y: esq[k][1] - mj, w: s.w, h: s.h }; }); for (const e of enlaces) e.celdas = e.celdas.map(([i, j]) => [i - mi, j - mj]);
  const fin = [...salas.map(s => [s.rejilla.x + s.w, s.rejilla.y + s.h]), ...enlaces.flatMap(e => e.celdas.map(c => [c[0] + 1, c[1] + 1]))];
  return { semilla, rejilla: { w: Math.max(...fin.map(c => c[0])), h: Math.max(...fin.map(c => c[1])) }, flujo: 'isla', temas: [...new Set(salas.map(s => s.tema))].slice(0, 2), salas, enlaces, inicio, jefe: salas.find(s => s.tipo === 'jefe')?.id ?? null, intentos: 1, isla: true, marea, faro: def.faro, escena: def.escena, trae, huertos, ...(def.corriente ? { corriente: def.corriente.inicio, cuadros: def.corriente.salas } : {}) };
}

// El mar cambia: se abren unos pasos, se cierran otros, y las salas con dos mapas toman el suyo. Devuelve los id de las que hay que volver a construir
export function cambiaMarea(piso, marea) {
  piso.marea = marea; const L = piso.salas.filter(s => s.mareas); for (const s of L) { const { nombre, ...q } = cuerpo(deZona(s.mareas, marea, s.nombre)); Object.assign(s, q, { pista: s.mareas[marea].pista }); } return L.map(s => s.id);
}
// Los pasos que se abren y se cierran solos: con la marea o con la corriente de la isla
export const movil = e => !!(e.marea || e.corriente);
export const pasaMarea = (piso, e) => (!e.marea || e.marea === piso.marea) && (!e.corriente || e.corriente === piso.corriente);

// ---------- a cuáles se puede ir
// Lo que le falta a una isla para abrirse, en texto, o '' si está abierta. def.pide: { medallas, carrera }; def.por: la isla desde la que se llega la primera vez
export function falta(def, { medallas = 0, carrera = false, pisada = false } = {}) {
  const P = def?.pide ?? {}; if (pisada) return ''; if (medallas < (P.medallas || 0)) return `Hacen falta ${P.medallas} medallas`; if (P.carrera && !carrera) return 'La tormenta no deja pasar el barco'; return def?.por ? 'El barco no encuentra por dónde entrar' : '';
}
// Cuántas criaturas lleva un líder de isla, según las medallas que ya tienes: los rivales crecen contigo, vayas por donde vayas
export const equipoIsla = ganadas => Math.min(6, 3 + Math.floor(ganadas * 3 / 7));

// ---------- volver a una isla
// Lo que se guarda de cada sala, tal cual
const SUYO = ['resuelta', 'vencidos', 'rivales', 'trs', 'tr', 'fuego', 'sinHierba', 'gastos', 'vendidos', 'grieta', 'voz', 'lance', 'usada', 'peleadas', 'huerto', 'prendida', 'espejo', 'casa', 'dicho'];
// mapa: run.mapa. abiertos: los id de los pasos que has abierto. hecho, puntos: los de la partida
export function resumen(mapa, abiertos, hecho, puntos) {
  const S = {}; for (const s of mapa.piso.salas) { const q = {}; for (const k of SUYO) if (s[k] !== undefined) q[k] = s[k]; const P = puntos[s.id]; if (P) { if (P.some(p => !p.fijo)) delete q.usada; else q.usada = true; } if (Object.keys(q).length) S[s.id] = q; }
  return JSON.parse(JSON.stringify({ marea: mapa.piso.marea, corriente: mapa.piso.corriente, visitadas: mapa.visitadas, conocidas: mapa.conocidas, limpias: mapa.limpias, abiertos, hecho, salas: S }));
}
// Deja un piso recién hecho como estaba. Devuelve lo que va a run.mapa
export function repone(piso, r) {
  const hay = new Set(piso.salas.map(s => s.id)), L = k => (r[k] || []).filter(id => hay.has(id)); for (const s of piso.salas) Object.assign(s, structuredClone(r.salas?.[s.id] || {})); if (r.corriente) piso.corriente = r.corriente;
  return { visitadas: L('visitadas'), conocidas: L('conocidas'), limpias: L('limpias'), abiertos: new Set(r.abiertos || []), hecho: { ...r.hecho } };
}

// ---------- comprobaciones
// A qué salas se llega desde la entrada con una marea, sin secretos ni pasos cerrados. libre: abriéndolo todo, y moviendo la marea en el faro
// La corriente se cambia siempre que se llegue a un cuadro. Se cuenta estado a estado: lo que está detrás de dos pasos contrarios no vale
export function alcanza(piso, marea, libre = false) {
  const ve = new Set(), ini = [piso.inicio, marea, piso.corriente ?? ''], ya = new Set([ini.join()]), cola = [ini], otros = piso.corriente ? [...new Set(piso.enlaces.map(e => e.corriente).filter(Boolean))] : [];
  while (cola.length) { const [id, m, c] = cola.shift(), va = q => { const k = q.join(); if (!ya.has(k)) { ya.add(k); cola.push(q); } }; ve.add(id); for (const e of piso.enlaces) { if (e.a !== id && e.b !== id || !pasaMarea({ marea: m, corriente: c }, e) || !libre && !movil(e) && !e.medallas && (e.secreto || e.atajo || e.barrera)) continue; va([e.a === id ? e.b : e.a, m, c]); } if (libre && id === piso.faro) va([id, otraMarea(m), c]); if (piso.cuadros?.includes(id)) for (const o of otros) va([id, m, o]); }
  return ve;
}
// Salas o pasillos que se pisan. Devuelve los fallos en texto
export function choques(piso) {
  const L = [], caja = (s, m) => [s.rejilla.x - m, s.rejilla.y - m, s.rejilla.x + s.w + m, s.rejilla.y + s.h + m], S = piso.salas; S.forEach((a, i) => { for (const b of S.slice(i + 1)) { const p = caja(a, 1), q = caja(b, 1); if (p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]) L.push(`${a.id} y ${b.id}`); } });
  const de = new Map(); for (const e of piso.enlaces) { if (e.celdas.length < 2) L.push(`${e.a}-${e.b}: demasiado corto`); e.celdas.forEach(([i, j], k) => { for (const s of S) { const m = (s.id === e.a && !k) || (s.id === e.b && k === e.celdas.length - 1) ? 0 : 1, [x0, y0, x1, y1] = caja(s, m); if (i >= x0 && i < x1 && j >= y0 && j < y1) L.push(`${e.a}-${e.b} pisa ${s.id}`); } for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const o = de.get(`${i + a},${j + b}`); if (o !== undefined && o !== e.id) L.push(`${e.a}-${e.b} toca el pasillo ${o}`); } }); for (const c of e.celdas) de.set(c.join(), e.id); }
  return [...new Set(L)];
}
export { OPUESTO };
