// Puestos y miradas: que cada sala haga lo que promete (rodeo, atajo con habilidad o combate obligado) entres por donde entres
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUESTOS } from '../roguelike/puestos-mapas.js';
import { ZONAS } from '../roguelike/zonas-mapas.js';
import { Terreno, MACIZO, VACIO } from '../roguelike/terreno.js';
import { franja, leeMirada, traspuesta, RUMBOS } from '../roguelike/miradas.js';
import { FLUJOS, generarPiso } from '../roguelike/pisos.js';

const lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), K = lee('roguelike/partida.json').piso, VE = K.zona.vista, SABE = ['surf', 'trepa', 'gancho', 'cascada', 'buceo', 'rocas', 'zarzas'], VEC = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const crea = z => new Terreno({ mapa: z.filas, alturas: z.alturas, miradas: z.miradas, ci: (z.filas[0].length - 1) >> 1, cj: (z.filas.length - 1) >> 1 }), id = (i, j) => `${i},${j}`;
const puertas = T => { const L = []; for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const [i, j] of T.busca('#')) { const [ux, uz] = dx ? [0, 1] : [1, 0]; if ([-1, 0, 1].every(k => T.suelo(i + ux * k, j + uz * k) && !T.n(i + ux * k, j + uz * k) && T.t(i + ux * k + dx, j + uz * k + dz) === '.') && T.t(i - dx, j - dz) === '#' && !(dx < 0 && i || dx > 0 && i < T.w - 1 || dz < 0 && j || dz > 0 && j < T.h - 1)) L.push({ i, j, dentro: [i - dx, j - dz], lado: [dx, dz].join() }); } return L; };
const fijos = T => T.busca('kl').map(([i, j]) => ({ i, j, ...leeMirada(T.miradas[T.t(i, j)]) }));
// Losetas que se miran siempre, con la suya. algunas: las que se miran en algún momento
const miradas = (T, algunas, tapa) => { const S = new Set(); for (const q of fijos(T)) { const G = [...new Set(q.giros)]; S.add(id(q.i, q.j)); if (algunas || G.length === 1) for (const r of G) for (const l of franja(T, q.i, q.j, r, q.casillas || VE.casillas, tapa)) S.add(id(...l)); } if (algunas) for (const [i, j] of T.busca('g')) { const L = T.tramo(i, j, ';'), [a, b] = L; for (const r of a[0] === b[0] ? 'NS' : 'EO') for (const [x, y] of [a, b]) for (const l of [[x, y], ...franja(T, x, y, r, 99)]) S.add(id(...l)); } return S; };
const llega = (T, ve, [i, j]) => VEC.some(([a, b]) => ve.has(id(i + a, j + b)));

// Con el tiempo: ¿se llega andando a la palanca sin que nadie mire en ese momento? Un paso, una loseta; bloques incluidos. Se pide margen: ni al pisar ni un instante después
const PASO = .45, giro = Math.floor(VE.giro / PASO);
function burla(T, desde) {
  const F = fijos(T), G = T.busca('g').map(([i, j]) => { const [a, b] = T.tramo(i, j, ';'), l = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), e = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], k0 = Math.abs(i - a[0]) + Math.abs(j - a[1]), va = 2 / K.zona.ronda / PASO, para = Math.ceil(1.1 / PASO); return { a, e, l, k0, va, para }; });
  const dir = e => Object.keys(RUMBOS).find(r => RUMBOS[r].join() === e.join()), P = 240, B0 = T.busca('Q').map(q => q.join()), libre = (B, i, j) => T.suelo(i, j) && (!MACIZO.includes(T.t(i, j)) || T.t(i, j) === 'Q') && !B.includes(id(i, j)) || T.t(i, j) === '%' && !B.includes(id(i, j));
  const ve = (B, t) => { const S = new Set(), tapa = (i, j) => B.includes(id(i, j)); for (const q of F) { S.add(id(q.i, q.j)); for (const l of franja(T, q.i, q.j, q.giros[Math.floor(t / giro) % q.giros.length], q.casillas || VE.casillas, tapa)) S.add(id(...l)); }
    for (const q of G) { const ida = q.l * q.va, ciclo = 2 * (ida + q.para); let u = (t + q.k0 * q.va) % ciclo, k, s; if (u < ida + q.para) { k = Math.min(q.l, u / q.va); s = 1; } else { k = Math.max(0, q.l - (u - ida - q.para) / q.va); s = -1; } for (const n of [Math.floor(k), Math.ceil(k)]) { const p = [q.a[0] + q.e[0] * n, q.a[1] + q.e[1] * n]; S.add(id(...p)); for (const l of franja(T, ...p, dir(q.e.map(v => v * s)), VE.casillas, tapa)) S.add(id(...l)); } } return S; };
  const memo = {}, visto = (B, t) => memo[B.join('|') + t] ||= ve(B, t); const cola = [[desde, B0, 0]], ya = new Set(), meta = T.busca('V')[0];
  while (cola.length) { const [[i, j], B, t] = cola.shift(); if (Math.abs(i - meta[0]) + Math.abs(j - meta[1]) === 1) return t; if (t > P) continue; for (const [a, b] of [...VEC, [0, 0]]) { const p = [i + a, j + b]; let C = B, dt = 1; if (B.includes(id(...p))) { const q = [p[0] + a, p[1] + b]; if (!libre(B, ...q) || T.n(...q) !== T.n(...p) || T.t(...q) === '%') continue; C = B.map(s => s === id(...p) ? id(...q) : s); dt = 2; } if (!libre(C, ...p) || T.n(...p) > T.n(i, j)) continue; const u = t + dt, k = `${p}@${C}@${u}`; if (ya.has(k)) continue; ya.add(k); if ([t, u, u + 1].some(x => visto(x === t ? B : C, x).has(id(...p)))) continue; cola.push([p, C, u]); } }
  return -1;
}

test('miradas: la franja se corta en un muro, un bloque o un piso más alto, y pasa por encima de un foso', () => {
  const T = new Terreno({ mapa: ['#########', '###__##O#', '###Q#####', '#########'], alturas: ['', '', '', '000010000'], ci: 0, cj: 0 });
  assert.equal(franja(T, 0, 0, 'E', 6).length, 6); assert.deepEqual(franja(T, 0, 1, 'E', 9).at(-1), [6, 1]); assert.equal(franja(T, 0, 2, 'E', 9).length, 2); assert.equal(franja(T, 0, 2, 'E', 9, () => false).length, 8); assert.equal(franja(T, 0, 3, 'E', 9).length, 3); assert.equal(traspuesta(traspuesta('NESO:3')), 'NESO:3'); assert.equal(traspuesta('S:3'), 'E:3');
});
test('puestos: bien dibujados, con sitio para el combate y puertas en tres lados', () => {
  assert.equal(new Set(PUESTOS.map(p => p.nombre)).size, PUESTOS.length);
  for (const z of PUESTOS) {
    const T = crea(z), n = z.nombre; assert.ok(z.filas.every(l => l.length === T.w && /^[-#,._~RBGQV$^%klg;]+$/.test(l)), n); assert.equal(T.busca('V').length, 1, n); assert.ok(['', 'libre', ...SABE].includes(z.paso), n); assert.ok(z.pista, n);
    assert.deepEqual([...new Set(T.busca('kl').map(q => T.t(...q)))].sort(), Object.keys(z.miradas).sort(), n); assert.equal(T.busca('kl').length, Object.keys(z.miradas).length, n); assert.ok(T.busca('klg').length, n); for (const m of Object.values(z.miradas)) assert.match(m, /^[NESO]+(:\d+)?$/, n);
    assert.equal(new Set(puertas(T).map(p => p.lado)).size, 3, n + ': puertas');
    const libre = (i, j) => T.suelo(i, j) && !MACIZO.includes(T.t(i, j)); for (const [i, j] of T.busca('klg')) { let m = 99; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { let k = 0; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (!libre(i + a + x, j + b + y)) k++; m = Math.min(m, k); } assert.ok(m <= 1, `${n}: el combate de ${i},${j} no cabe`); }
  }
});
test('puestos: nadie te ve nada más entrar, ni en las zonas', () => {
  const mal = []; for (const z of [...PUESTOS, ...ZONAS]) { const T = crea(z), S = miradas(T, true); for (const p of puertas(T)) for (const q of [[p.i, p.j], p.dentro]) if (S.has(id(...q))) mal.push(`${z.nombre}: la puerta ${p.i},${p.j} está a la vista`); } assert.deepEqual(mal, []);
});
test('puestos: vencidos todos, se llega a la palanca y se vuelve desde cualquier puerta', () => {
  for (const z of PUESTOS) { const T = crea(z), P = puertas(T), V = T.busca('V')[0]; for (const p of P) { const ve = T.alcanza([p.i, p.j]); assert.ok(llega(T, ve, V), z.nombre); for (const q of P) assert.ok(ve.has(id(q.i, q.j)), z.nombre); } const s = T.junto(...V, P[0].i, P[0].j); assert.ok(P.every(q => T.alcanza(s).has(id(q.i, q.j))), z.nombre); }
});
test('puestos: sin pelear se pasa solo como dice cada uno', () => {
  for (const z of PUESTOS) {
    const T = crea(z), V = T.busca('V')[0], S = miradas(T, false), veda = (i, j) => S.has(id(i, j)); for (const p of puertas(T)) {
      const d = [p.i, p.j], pasa = sabe => llega(T, T.alcanza(d, sabe, veda), V);
      if (z.paso === 'libre') { assert.ok(burla(T, d) > 0, `${z.nombre}: no se puede burlar desde ${d}`); continue; }
      assert.ok(!pasa({}), `${z.nombre}: se pasa sin habilidad desde ${d}`); assert.equal(burla(T, d), -1, z.nombre); for (const h of SABE) assert.equal(pasa({ [h]: 1 }), h === z.paso, `${z.nombre}: con ${h} desde ${d}`);
      if (z.paso) { const A = miradas(T, true); assert.ok(llega(T, T.alcanza(d, { [z.paso]: 1 }, (i, j) => A.has(id(i, j))), V), `${z.nombre}: el atajo está a la vista desde ${d}`); }
    }
  }
});
test('puestos: hay de las tres clases, y cada premio se alcanza', () => {
  const C = p => p.paso === '' ? 'obligado' : p.paso === 'libre' ? 'libre' : 'habilidad'; assert.equal(new Set(PUESTOS.map(C)).size, 3); for (const z of PUESTOS) { const T = crea(z), p = puertas(T)[0]; for (const q of T.busca('$')) assert.ok(llega(T, T.alcanza([p.i, p.j]), q), z.nombre); }
});
test('pisos: con puestos se colocan sin atascarse, sin repetir, y el resto de tipos no cambia', () => {
  let peor = 0, n = 0; const R = K.ritmo; for (const [flujo, F] of FLUJOS.entries()) for (let s = 1; s <= 8; s++) {
    const p = generarPiso({ semilla: s * 77, flujo, guardian: s % 2 > 0, guarida: s % 3 ? 'zarzas' : '', criaturas: ['a', 'b', 'c', 'd'], barreras: ['rocas', 'sello'], secretos: [.95, .35], peleas: R.entrenadores, puestos: R.puestos, hierbas: R.zonasConHierba }), E = p.salas.filter(q => q.tipo === 'entrenador'), M = E.filter(q => q.mapa); peor = Math.max(peor, p.intentos); n += M.length;
    assert.equal(E.length, R.entrenadores, F.nombre); assert.ok(M.length >= 1); assert.equal(new Set(M.map(q => q.nombre)).size, M.length);
    for (const q of M) { const T = new Terreno(q), S = miradas(T, true), V = T.busca('V')[0]; for (const d of q.puertas) { const [dx, dz] = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] }[d.lado], a = T.loseta(d.x - dx, d.z - dz); assert.ok(!S.has(id(...a)) && !S.has(id(a[0] - dx, a[1] - dz)), q.nombre + ': girada, la puerta está a la vista'); if (q.paso === '') { const X = miradas(T, false); assert.ok(!llega(T, T.alcanza(a, {}, (i, j) => X.has(id(i, j))), V), q.nombre); } } }
  }
  assert.ok(peor < 2500, `intentos: ${peor}`); assert.ok(n > 60);
});
