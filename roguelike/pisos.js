// Generador de pisos al estilo Enter the Gungeon. Sin DOM ni Three.js: la misma semilla da siempre el mismo piso.
//
// Igual que en ese juego:
//  1. Un "flujo" escrito a mano dice qué salas hay y cómo se conectan, no dónde están.
//  2. Se inyectan salas especiales (aquí, la secreta).
//  3. Cada nodo recibe una sala diseñada a mano, sin repetir plantilla mientras se pueda.
//  4. Primero se colocan los bucles, que son lo difícil, y luego las ramas.
//  5. Los bucles se cierran con un pasillo que busca camino.
import { PLANTILLAS } from './plantillas.js';
import { ZONAS } from './zonas-mapas.js';
import { PUESTOS } from './puestos-mapas.js';
import { traspuesta } from './miradas.js';
import { VACIO, AGUA } from './terreno.js';
import { sortea } from './zonas.js';

export const CAJON = { ...PLANTILLAS, entrenador: PLANTILLAS.combate, zona: ZONAS, guardian: PLANTILLAS.capitan, guarida: PLANTILLAS.capitan, puesto: PUESTOS };

export const LOSETA = 2;                       // unidades de mundo por loseta
export const LADOS = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] };
export const OPUESTO = { 'x-': 'x+', 'x+': 'x-', 'z-': 'z+', 'z+': 'z-' };

// Cada enlace es 'a-b'. 'a=b' cierra un bucle. 'a<b' también lo cierra, pero es un atajo que solo se abre desde b. 'a#b' es una puerta con cerradura:
// b tiene que ser una sala final a la que no haga falta entrar.
// 'a%b' es la entrada de la guarida de los bandidos: la cierra una barrera distinta cada vez, que pide una llave o una habilidad.
// c1 es la sala de captura del principio. z1 a z3 son las zonas: salas grandes con recorrido, trampas y enemigos que se pueden evitar (zonas-mapas.js).
// El capitán va siempre detrás de la segunda zona: es una condición del equilibrio.
// p1 a p3, salas de entrenador: no están escritas en los flujos, las mete conPeleas en el camino obligado.
// e entrenador capitán, g guardián y k guarida (solo en algunas plantas), t1 y t2 tesoros, s tienda, a altar, v cámara sellada, q encuentro, h hoguera, j jefe, i inicio.
export const FLUJOS = [
  { nombre: 'El gran bucle', enlaces: 'i-c1 c1-z1 z1-s z1-z2 z2-e e-t1 z1<t1 z2-z3 z3-h h-j z3-t2 z2-a1 s#v1 c1-q1 s-g1 z2%k1' },
  { nombre: 'Dos caminos', enlaces: 'i-c1 c1-z1 c1-s s=z1 z1-z2 z2-e e-t1 z2-z3 z3-h h-j z3-t2 z2-a1 s#v1 z1-q1 z3-g1 s%k1' },
  { nombre: 'El mercado', enlaces: 'i-c1 c1-s s-z1 z1-t1 s<t1 s-z2 z2-z3 z3-h h-j z2-e e-t2 z3-a1 c1#v1 z1-q1 e-g1 z2%k1' },
  { nombre: 'La encrucijada', enlaces: 'i-c1 c1-z1 z1-z2 z1-s z2-e e-t1 z2-t2 c1<s z2-z3 z3-h h-j z3-a1 s#v1 c1-q1 t2-g1 z3%k1' },
  { nombre: 'La espiral', enlaces: 'i-c1 c1-z1 z1-s z1-z2 z2-e e-t1 s<t1 z2-z3 z3-h h-j z3-a1 s-t2 s#v1 z2-q1 a1-g1 z3%k1' },
  { nombre: 'Las tres ramas', enlaces: 'i-c1 c1-z1 z1-z2 c1-s s-t2 z2-e e-t1 z2-z3 z3-h h-j z1<t2 z3-a1 s#v1 z3-q1 z2-g1 z1%k1' },
  { nombre: 'El camino largo', enlaces: 'i-c1 c1-z1 z1-q1 q1-z2 z2-s z2-e e-t1 s-z3 z3-h h-j z3-a1 z1-t2 s#v1 t2-g1 z2%k1' }
];
// Mete n salas de entrenador (de 0 a 3) donde hay que pasar por fuerza: antes de la hoguera, de la segunda zona y de la tercera, por ese orden
export function conPeleas(enlaces, n) {
  return [/(\w+)-(h)(?= |$)/, /(\w+)-(z2)(?= |$)/, /(\w+)-(z3)(?= |$)/].slice(0, n).reduce((t, r, i) => t.replace(r, `$1-p${i + 1} p${i + 1}-$2`), enlaces);
}
const TIPO = n => ({ i: 'inicio', p: 'entrenador', c: 'combate', z: 'zona', k: 'guarida', g: 'guardian', e: 'capitan', t: 'tesoro', s: 'tienda', h: 'hoguera', j: 'jefe', a: 'altar', v: 'boveda', x: 'secreta', q: 'encuentro' })[n[0]];

export function azar(semilla) {
  let s = semilla >>> 0;
  const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.i = n => Math.floor(f() * n); f.uno = a => a[f.i(a.length)];
  f.baraja = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.i(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
}

// --- Plantillas: espejos y puertas posibles
export function variante(p, giro) {
  let f = p.filas.map(l => [...l]), alt = p.alturas?.length ? f.map((l, j) => l.map((_, i) => p.alturas[j]?.[i] ?? '0')) : null;
  if (giro & 1) f = f.map(l => l.slice().reverse());
  if (giro & 2) { const vuelta = m => m[0].map((_, i) => m.map(l => l[i])); f = vuelta(f); if (alt) alt = vuelta(alt); }
  // Lo alto va al fondo para no tapar al jugador: una columna alta en la mitad delantera pasa a ser rota.
  const h = f.length, w = f[0].length;
  if (!p.alturas) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((f[j][i] === 'O' || f[j][i] === 'a') && i > w / 2 - 1 && j > h / 2 - 1) f[j][i] = 'o';
  const suelo = (i, j) => j >= 0 && j < h && i >= 0 && i < w && f[j][i] !== '.', limpio = (i, j) => suelo(i, j) && f[j][i] === '#', firme = (i, j) => suelo(i, j) && !(p.alturas && (VACIO + AGUA).includes(f[j][i])) && !+(alt?.[j][i] ?? 0);
  const puertas = [];
  for (const lado in LADOS) {
    const [dx, dz] = LADOS[lado], [ux, uz] = dx ? [0, 1] : [1, 0];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let ok = true;
      for (let k = -1; k <= 1 && ok; k++) { const a = i + ux * k, b = j + uz * k; ok = firme(a, b) && !suelo(a + dx, b + dz); }
      if (!ok || !limpio(i, j) || !limpio(i - dx, j - dz)) continue;
      // la salida debe quedar en el borde de la caja de la sala; si no, el pasillo la rozaría
      if ((dx < 0 && i) || (dx > 0 && i < w - 1) || (dz < 0 && j) || (dz > 0 && j < h - 1)) continue;
      puertas.push({ lado, i, j });
    }
  }
  return { nombre: p.nombre, ...(p.miradas ? { paso: p.paso, pista: p.pista } : {}), miradas: p.miradas && Object.fromEntries(Object.entries(p.miradas).map(([k, m]) => [k, giro & 2 ? traspuesta(m) : m])), filas: f.map(l => l.join('')), alturas: p.alturas && (alt ?? []).map(l => l.join('')), w, h, puertas };
}

// Lo que una variante aporta a su sala: medidas, mapa si es una zona, losetas con suelo y muebles
export function cuerpo(v) {
  const ci = (v.w - 1) >> 1, cj = (v.h - 1) >> 1, T = LOSETA, props = [];
  v.filas.forEach((l, j) => [...l].forEach((ch, i) => { if (v.alturas ? 'Ooafjrs'.includes(ch) : ch !== '#' && ch !== '.') props.push({ t: ch, x: (i - ci) * T, z: (j - cj) * T }); }));
  return { nombre: v.nombre, ci, cj, w: v.w, h: v.h, ...(v.alturas ? { mapa: v.filas, alturas: v.alturas, ...(v.miradas ? { miradas: v.miradas, pista: v.pista, paso: v.paso } : {}) } : {}), filas: v.filas.map(l => [...l].map(q => q === '.' || v.alturas && (VACIO + AGUA).includes(q) ? '.' : '#').join('')), props };
}

// --- Colocación sobre la rejilla de losetas
class Plano {
  constructor(R) { this.R = R; this.cajas = []; this.pasos = new Map(); }
  libreCaja(c, m = 2, salvo) {
    for (const o of this.cajas) if (o !== salvo && c.i < o.i + o.w + m && o.i < c.i + c.w + m && c.j < o.j + o.h + m && o.j < c.j + c.h + m) return false;
    for (const k of this.pasos.keys()) { const [i, j] = k.split(',').map(Number); if (i >= c.i - 1 && i <= c.i + c.w && j >= c.j - 1 && j <= c.j + c.h) return false; }
    return true;
  }
  // El pasillo no roza ninguna sala, salvo en su primera y última loseta, ni pasa pegado a otro pasillo.
  librePaso(L, extra = []) {
    const n = L.length;
    return L.every(([i, j], k) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (this.pasos.has(`${i + a},${j + b}`)) return false;
      for (const c of [...this.cajas, ...extra]) {
        const m = k === 0 || k === n - 1 ? 0 : 1;
        if (i >= c.i - m && i < c.i + c.w + m && j >= c.j - m && j < c.j + c.h + m) return false;
      }
      return true;
    });
  }
  poner(c) { this.cajas.push(c); } paso(L) { for (const [i, j] of L) this.pasos.set(`${i},${j}`, 1); }
}
const fuera = (c, p) => { const [dx, dz] = LADOS[p.lado]; return [c.i + p.i + dx, c.j + p.j + dz]; };
const libres = c => c.v.puertas.filter(p => !c.usadas.some(u => u.lado === p.lado && Math.abs(u.i - p.i) + Math.abs(u.j - p.j) < 4));
const recta = (a, b) => { const L = [a], dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]); let [i, j] = a; while (i !== b[0] || j !== b[1]) { i += dx; j += dz; L.push([i, j]); } return L; };

// Todas las formas de colgar la sala v del hueco p de la sala c: recto o con un codo
function candidatos(R, plano, c, v, { cortos = false, lados = null } = {}) {
  const out = [];
  for (const p of libres(c)) {
    if (lados && !lados.includes(p.lado)) continue;
    const [dx, dz] = LADOS[p.lado], s = fuera(c, p);
    for (const q of v.puertas) {
      const [ex, ez] = LADOS[q.lado]; if (cortos && q.lado !== OPUESTO[p.lado]) continue;
      if (q.lado === p.lado) continue;
      const largo = cortos ? 3 : 3 + R.i(3); let fin, L;
      if (q.lado === OPUESTO[p.lado]) { fin = [s[0] + dx * (largo - 1), s[1] + dz * (largo - 1)]; L = recta(s, fin); }
      else { const a = 2 + R.i(2), b = 2 + R.i(2), codo = [s[0] + dx * a, s[1] + dz * a]; fin = [codo[0] - ex * b, codo[1] - ez * b]; L = [...recta(s, codo), ...recta(codo, fin).slice(1)]; }
      const n = { i: fin[0] - ex - q.i, j: fin[1] - ez - q.j, w: v.w, h: v.h, v, usadas: [] };
      if (plano.libreCaja(n) && plano.librePaso(L, [n])) out.push({ n, p, q, L });
    }
  }
  return out;
}
// Camino para cerrar un bucle: A* que penaliza los giros
function caminar(plano, a, b, max = 18) {
  const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]], K = (i, j, d) => `${i},${j},${d}`, H = (i, j) => Math.abs(i - b[0]) + Math.abs(j - b[1]);
  const pasa = (i, j) => { const ext = (i === a[0] && j === a[1]) || (i === b[0] && j === b[1]); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) if (plano.pasos.has(`${i + x},${j + y}`)) return false; return !plano.cajas.some(c => { const m = ext ? 0 : 1; return i >= c.i - m && i < c.i + c.w + m && j >= c.j - m && j < c.j + c.h + m; }); };
  if (!pasa(...a) || !pasa(...b)) return null;
  const abiertos = [{ i: a[0], j: a[1], d: -1, g: 0, f: H(...a), pa: null }], visto = new Map();
  while (abiertos.length) {
    let m = 0; for (let k = 1; k < abiertos.length; k++) if (abiertos[k].f < abiertos[m].f) m = k;
    const n = abiertos.splice(m, 1)[0]; if (n.i === b[0] && n.j === b[1]) { const L = []; for (let q = n; q; q = q.pa) L.unshift([q.i, q.j]); return L; }
    const k0 = K(n.i, n.j, n.d); if (visto.has(k0)) continue; visto.set(k0, 1);
    dir.forEach(([x, y], d) => { const i = n.i + x, j = n.j + y, g = n.g + 1 + (n.d >= 0 && n.d !== d ? 2.5 : 0); if (g + H(i, j) > max || !pasa(i, j) || visto.has(K(i, j, d))) return; abiertos.push({ i, j, d, g, f: g + H(i, j), pa: n }); });
  }
  return null;
}

// guardian: si esta planta lleva esa sala. guarida: qué cierra la de los bandidos, o '' si no hay
function intentar(R, flujo, barreras, secretos, guardian, guarida, peleas = 0, puestos = []) {
  const E = conPeleas(flujo.enlaces, peleas).split(' ').filter(t => (guardian || !t.includes('g1')) && (guarida || !t.includes('k1'))).map(t => { const m = t.match(/^(\w+)([-=<#%])(\w+)$/); return { a: m[1], b: m[3], cierre: '=<'.includes(m[2]), atajo: m[2] === '<' ? m[3] : null, ...(m[2] === '#' ? { barrera: 'cerradura' } : m[2] === '%' ? { barrera: guarida } : {}) }; });
  const nodos = [...new Set(E.flatMap(e => [e.a, e.b]))], grado = n => E.filter(e => e.a === n || e.b === n).length;
  // 3. plantilla para cada nodo, sin repetir
  const mazo = {}, saca = k => { if (!mazo[k]?.length) mazo[k] = R.baraja(CAJON[k]); return mazo[k].pop(); };
  const V = {}; for (const n of nodos) { const p = saca(puestos.includes(n) ? 'puesto' : TIPO(n)); V[n] = (p.alturas ? [0, 2] : [0, 1, 2, 3]).map(g => variante(p, g)).filter(v => new Set(v.puertas.map(q => q.lado)).size >= Math.min(2, grado(n))); if (!V[n].length) return null; }
  // 4. orden: el bucle más largo primero, luego los otros bucles y al final las ramas
  const arbol = E.filter(e => !e.cierre), camino = (a, b) => { const pa = { [a]: null }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const e of arbol) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (x === n && !(y in pa)) { pa[y] = n; q.push(y); } } const L = []; for (let n = b; n; n = pa[n]) L.unshift(n); return L; };
  const bucles = E.filter(e => e.cierre).map(e => ({ e, L: camino(e.a, e.b) })).sort((x, y) => y.L.length - x.L.length);
  const plano = new Plano(R), S = {}, enl = [];
  const poner = (n, c) => { c.nodo = n; S[n] = c; plano.poner(c); };
  const colgar = (n, de, meta) => {
    let C = R.baraja(V[n]).flatMap(v => candidatos(R, plano, S[de], v)); if (!C.length) return false;
    const cen = c => [c.i + c.w / 2, c.j + c.h / 2], nota = q => { const [x, z] = cen(q.n); let k = R() * 7; if (meta) { const [a, b] = cen(S[meta.hacia]); const d = Math.hypot(x - a, z - b); k += meta.volver ? d * 1.6 : -d * .25; } else { const [a, b] = cen(S[de]); k += plano.cajas.reduce((s, o) => s + 14 / Math.max(6, Math.hypot(o.i + o.w / 2 - x, o.j + o.h / 2 - z)), 0) * .8 + Math.hypot(x - a, z - b) * .15; } return k; };
    C = C.map(q => [nota(q), q]).sort((x, y) => x[0] - y[0]); const { n: c, p, q, L } = C[0][1];
    S[de].usadas.push(p); c.usadas.push(q); poner(n, c); plano.paso(L); const e = arbol.find(e => (e.a === n && e.b === de) || (e.b === n && e.a === de)); enl.push({ ...e, de, p, a2: n, q, L }); return true;
  };
  const raiz = bucles.length ? bucles[0].L[0] : 'i'; { const v = R.uno(V[raiz]); poner(raiz, { i: 0, j: 0, w: v.w, h: v.h, v, usadas: [] }); }
  const crecer = (n, de) => { for (const e of arbol) { const m = e.a === n ? e.b : e.b === n ? e.a : null; if (!m || m === de || S[m]) continue; if (enBucle(m)) continue; if (!colgar(m, n)) return false; } return true; };
  const enBucle = m => bucles.some(b => b.L.includes(m));
  for (const b of bucles) {
    // el bucle puede colgar de salas aún sin colocar: se llega a él desde lo ya puesto
    if (!S[b.L[0]]) { const cam = camino(raiz, b.L[0]); for (let k = 1; k < cam.length; k++) if (!S[cam[k]] && !colgar(cam[k], cam[k - 1])) return null; }
    for (let k = 1; k < b.L.length; k++) if (!S[b.L[k]] && !colgar(b.L[k], b.L[k - 1], { hacia: b.L[0], volver: k >= b.L.length / 2 })) return null;
    // 5. cierre
    const A = S[b.e.a], B = S[b.e.b]; let mejor = null;
    for (const p of libres(A)) for (const q of libres(B)) { const s = fuera(A, p), f = fuera(B, q); if (Math.abs(s[0] - f[0]) + Math.abs(s[1] - f[1]) > 14) continue; const L = caminar(plano, s, f); if (L && L.length >= 3 && (!mejor || L.length < mejor.L.length)) mejor = { p, q, L }; }
    if (!mejor) return null; A.usadas.push(mejor.p); B.usadas.push(mejor.q); plano.paso(mejor.L); enl.push({ ...b.e, de: b.e.a, a2: b.e.b, ...mejor });
  }
  for (let vuelta = 0; vuelta < 12; vuelta++) for (const n of Object.keys(S)) if (!crecer(n)) return null;
  if (nodos.some(n => !S[n])) return null;
  // 2. salas secretas: secretos trae la probabilidad de cada una; casi siempre en un callejón sin salida, 1 de cada 5 en cualquier sitio.
  // Solo detrás de un muro del fondo, que es donde se puede ver la grieta.
  secretos.forEach((prob, k) => {
    if (R() >= prob) return; const x = k ? `x${k + 1}` : 'x', con = n => !enl.some(e => e.secreto && e.a === n);
    const fin = nodos.filter(n => grado(n) === 1 && con(n) && !'ijvxgk'.includes(n[0])), otras = nodos.filter(n => !fin.includes(n) && con(n) && !'ijvxgk'.includes(n[0]));
    for (const n of R() < .8 ? [...R.baraja(fin), ...R.baraja(otras)] : R.baraja([...fin, ...otras])) {
      const C = R.baraja(PLANTILLAS.secreta).flatMap(p => candidatos(R, plano, S[n], variante(p, 0), { cortos: true, lados: ['x-', 'z-'] })); if (!C.length) continue;
      const { n: c, p, q, L } = R.uno(C); S[n].usadas.push(p); c.usadas.push(q); poner(x, c); plano.paso(L); enl.push({ a: n, b: x, de: n, a2: x, p, q, L, secreto: true }); nodos.push(x); break;
    }
  });
  // Atajos cerrados: cada uno une dos salas que por el camino normal quedan lejos y lleva una barrera (rocas, zarzas, sello...). Son un extra: si no caben, el piso vale igual
  const dist = { i: 0 }, cola = ['i']; while (cola.length) { const n = cola.shift(); for (const e of E) if (!e.atajo && !e.barrera) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) if (a === n && dist[b] === undefined) { dist[b] = dist[n] + 1; cola.push(b); } }
  const P = nodos.filter(n => !'ijhxvgk'.includes(n[0])), pares = P.flatMap(a => P.filter(b => dist[b] - dist[a] >= 2 && !E.some(e => e.a === a && e.b === b || e.a === b && e.b === a)).map(b => [a, b])).sort((x, y) => (dist[y[1]] - dist[y[0]]) - (dist[x[1]] - dist[x[0]]));
  let puestas = 0; const con = new Set();
  for (const [a, b] of pares) {
    if (puestas >= barreras.length) break; if (con.has(a) || con.has(b)) continue;
    let m = null; for (const p of libres(S[a])) for (const q of libres(S[b])) { const s = fuera(S[a], p), f = fuera(S[b], q); if (Math.abs(s[0] - f[0]) + Math.abs(s[1] - f[1]) > 26) continue; const L = caminar(plano, s, f, 32); if (L && L.length >= 3 && (!m || L.length < m.L.length)) m = { p, q, L }; }
    if (m) { S[a].usadas.push(m.p); S[b].usadas.push(m.q); plano.paso(m.L); enl.push({ a, b, de: a, a2: b, ...m, barrera: barreras[puestas++] }); con.add(a).add(b); }
  }
  return { S, enl, nodos };
}
// Enemigos de más a la altura k del piso (0 la entrada, 1 el jefe). tramos: [[desde, cuántos]], en orden
export const refuerzoEn = (tramos = [], k) => tramos.reduce((n, [desde, v]) => k >= desde ? v : n, 0);

// bichos salvajes: siempre dos por sala, distintos. En la primera, uno de cada lista de 'primeras'; en las demás, por peso. Lo usan también las islas (islas.js)
export function reparteSalvajes(salas, R, { criaturas = [], primeras = [], pesos }) {
  if (!criaturas.length) return;
  // cada hueco es un sorteo aparte: la probabilidad es la del peso, sin repetir dentro de la misma sala
  const saca = (L, no) => { const M = L.filter(c => !no.includes(c)); return M.length ? sortea(M, pesos, R) : null; };
  for (const s of salas.filter(s => s.tipo === 'captura' || s.mapa?.some(l => l.includes('h'))).sort((a, b) => a.orden - b.orden)) {
    s.criaturas = []; for (const L of s.prof === 1 ? primeras : []) { const c = saca(L, s.criaturas); if (c) s.criaturas.push(c); }
    while (s.criaturas.length < 2) s.criaturas.push(saca(criaturas, s.criaturas) ?? criaturas[0]);
  }
}

// criaturas: ids que pueden salir en las salas de captura. primeras: listas de ids para la primera sala, una por starter.
// barreras: qué cierra los atajos de más, uno por cada una que quepa. secretos: probabilidad de cada sala secreta.
// guardian: si hay sala de guardián. guarida: la barrera que cierra la guarida de los bandidos ('cerradura', 'rocas'...), o '' si no hay.
// peleas: salas de entrenador en el camino obligado, de 0 a 3. hierbas: en cuántas zonas hay salvajes; las demás llevan sinSalvajes.
// puestos: probabilidad de que cada una de esas salas sea un puesto (puestos-mapas.js), en vez de una sala abierta.
// pesos: { id: peso } para que unas salgan más que otras (1 si falta). jefes: ids posibles; el elegido queda en la sala del jefe.
export function generarPiso({ semilla = 1, flujo = null, temas = [''], temaJefe = temas[0], temaInicio = null, enOrden = false, criaturas = [], primeras = [], pesos: P = {}, jefes = [], barreras = ['rocas'], secretos = [.9], guardian = true, guarida = 'cerradura', peleas = 0, puestos = [], hierbas = Infinity } = {}) {
  const pesos = Object.fromEntries([...criaturas, ...primeras.flat()].map(c => [c, P[c] ?? 1]));
  const rp = azar(semilla ^ 0x1b56c4e9), LP = rp.baraja(['p1', 'p2', 'p3'].slice(0, peleas)).filter((_, k) => rp() < (puestos[k] ?? 0)); // aparte, para que el resto del piso salga igual
  const R = azar(semilla), F = flujo != null ? FLUJOS[flujo] : R.uno(FLUJOS); let r = null, intentos = 0;
  while (!r) { if (++intentos > 4000) throw new Error('No se pudo colocar el piso ' + semilla); r = intentar(R, F, barreras, secretos, guardian, guarida, peleas, LP); }
  const { S, enl, nodos } = r, T = LOSETA;
  const origen = S.i, ox = origen.i + (origen.v.w - 1) / 2, oz = origen.j + (origen.v.h - 1) / 2;
  const mundo = (i, j) => [Math.round((i - Math.round(ox)) * T), Math.round((j - Math.round(oz)) * T)];
  const azarosos = R.baraja(temas), [t1, t2 = t1] = enOrden ? temas : azarosos; // se baraja siempre, para que el resto del piso salga igual
  const salas = nodos.map(n => {
    const c = S[n], q = cuerpo(c.v), [x, z] = mundo(c.i + q.ci, c.j + q.cj); c.ci = q.ci; c.cj = q.cj; const { nombre, props, ...resto } = q;
    return { id: n, tipo: TIPO(n) === 'combate' ? 'captura' : TIPO(n), nombre, x, z, ...resto, props, puertas: [], semilla: 100 + R.i(9000), grande: TIPO(n) === 'zona' };
  });
  const de = Object.fromEntries(salas.map(s => [s.id, s]));
  const enlaces = enl.map((e, k) => {
    const pon = (n, p, otro) => { const c = S[n], [dx, dz] = LADOS[p.lado], q = { enlace: k, destino: otro, lado: p.lado, x: (p.i - c.ci) * T + dx * T / 2, z: (p.j - c.cj) * T + dz * T / 2, secreta: !!e.secreto, ...(e.barrera ? { barrera: e.barrera } : {}) }; de[n].puertas.push(q); return q; };
    pon(e.de, e.p, e.a2); pon(e.a2, e.q, e.de);
    const giro = e.L.filter((c, i) => i === 0 || i === e.L.length - 1 || (e.L[i + 1][0] - c[0] !== c[0] - e.L[i - 1][0]) || (e.L[i + 1][1] - c[1] !== c[1] - e.L[i - 1][1])).map(c => mundo(...c));
    const pa = de[e.de].puertas.at(-1), pb = de[e.a2].puertas.at(-1);
    return { id: k, a: e.de, b: e.a2, camino: [[de[e.de].x + pa.x, de[e.de].z + pa.z], ...giro, [de[e.a2].x + pb.x, de[e.a2].z + pb.z]], secreto: !!e.secreto, atajo: e.atajo || null, ...(e.barrera ? { barrera: e.barrera } : {}) };
  });
  // distancia a la entrada, sin contar secretos ni atajos cerrados
  const q = ['i']; de.i.prof = 0; let orden = 0; while (q.length) { const n = q.shift(); de[n].orden = orden++; for (const e of enlaces) if (!e.secreto && !e.atajo && !e.barrera) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) if (a === n && de[b].prof === undefined) { de[b].prof = de[n].prof + 1; q.push(b); } }
  for (const e of enlaces) if ((e.secreto || e.barrera) && de[e.b].prof === undefined) { de[e.b].prof = de[e.a].prof + 1; de[e.b].orden = orden++; }
  const lejos = de.j.prof;
  for (const s of salas) s.tema = s.tipo === 'jefe' ? temaJefe : s.prof > lejos / 2 ? t2 : t1;
  for (const e of enlaces) e.tema = de[e.a].tipo === 'jefe' ? de[e.b].tema : de[e.a].tema;
  if (temaInicio) de.i.tema = temaInicio;
  reparteSalvajes(salas, R, { criaturas, primeras, pesos });
  { const r = azar(semilla ^ 0x2c1b3c6d), Z = r.baraja(salas.filter(s => s.mapa?.some(l => /[hy]/.test(l)))).sort((a, b) => b.mapa.some(l => l.includes('h')) - a.mapa.some(l => l.includes('h'))); for (const s of Z.slice(hierbas)) s.sinSalvajes = true; }
  if (jefes.length) de.j.criatura = azar(semilla ^ 0x5f3759df).uno(jefes);
  // rejilla del piso, para dibujar mapas: casillas enteras desde la esquina superior izquierda
  const pasos = enl.map(e => e.L), mi = Math.min(...nodos.map(n => S[n].i), ...pasos.flat().map(c => c[0])), mj = Math.min(...nodos.map(n => S[n].j), ...pasos.flat().map(c => c[1]));
  for (const s of salas) s.rejilla = { x: S[s.id].i - mi, y: S[s.id].j - mj, w: s.w, h: s.h };
  enlaces.forEach((e, k) => { e.celdas = pasos[k].map(([i, j]) => [i - mi, j - mj]); });
  const todo = [...salas.map(s => [s.rejilla.x + s.w, s.rejilla.y + s.h]), ...enlaces.flatMap(e => e.celdas.map(c => [c[0] + 1, c[1] + 1]))];
  return { semilla, rejilla: { w: Math.max(...todo.map(c => c[0])), h: Math.max(...todo.map(c => c[1])) }, flujo: F.nombre, temas: [t1, t2], salas, enlaces, inicio: 'i', jefe: 'j', intentos };
}
