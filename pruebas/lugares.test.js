// Los lugares legendarios de la segunda región: que todos los acertijos tengan solución con cualquier semilla, y las errantes. Destripa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rng } from '../nucleo/util.js';
import { LUGARES, ORDEN, PASIVAS, DE_ERRANTES, PISOS, HORAS, nuevo, enPlanta, empiezaSolo, melodia, nota, cuevas, estudia, nuevoMar, salidas, giraCaracola, RED, faroles, gira, giros, enHora, sueltas, libres, erranteDe, asalta, premiosErrante, apunta, ganchosLugares, equipoSombra, esperaSombra } from '../roguelike/lugares.js';

const lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), piso = lee('roguelike/partida.json').piso, K = piso.lugares, plantas = lee('roguelike/plantas.json').lista, N = 200;

test('cada lugar está en plantas que existen y guarda a una legendaria de la segunda región', () => {
  const ids = new Set(plantas.map(p => p.id)); for (const id of ORDEN) {
    const q = K.salas[id]; assert.ok((q.plantas.length || LUGARES[id].tras) && q.plantas.every(p => ids.has(p)), id); for (const n of q.numeros ?? [q.numero]) { assert.ok(n > 151 && n < 252, id); assert.ok(piso.legendarios.numeros.includes(n), `${n} se podría heredar o salir como una cualquiera`); }
    if (LUGARES[id].pasiva) assert.ok(PASIVAS[LUGARES[id].pasiva]); for (const f of LUGARES[id].fases ?? []) assert.ok(HORAS.includes(f));
  }
});
test('un lugar vencido, o que te ha vencido, no vuelve a salir en esa partida', () => {
  const o = nuevo(), p = K.salas.pagoda.plantas[0]; assert.deepEqual(enPlanta(K, o, p), ['pagoda']); o.hechos.push('pagoda'); assert.deepEqual(enPlanta(K, o, p), []); o.hechos = []; o.perdidos.push('pagoda'); assert.deepEqual(enPlanta(K, o, p), []); assert.deepEqual(enPlanta(K, nuevo(), 'planta_1'), []);
});
test('la pagoda: cada piso tiene su melodía, y tocarla entera abre la escalera', () => {
  for (let s = 0; s < N; s++) PISOS.forEach(({ campanas, notas }, p) => { const M = melodia(s, p); assert.equal(M.length, notas); assert.ok(M.every((q, i) => q >= 0 && q < campanas && q !== M[i - 1])); M.forEach((q, i) => { assert.equal(nota(M, i, q), i === notas - 1 ? 'abre' : 'sigue'); assert.equal(nota(M, i, (q + 1) % campanas), 'mal'); }); assert.deepEqual(M, melodia(s, p)); });
});
test(`las cuevas: ${N} semillas, siempre con salida, con alguna caracola y sin sitios donde quedarse encerrado`, () => {
  for (let s = 0; s < N; s++) {
    const P = cuevas(s * 7919); assert.ok(P, `semilla ${s}`); const q = estudia(P); assert.equal(q.perdido, false); assert.ok(q.solucion >= 8 && q.giros >= 1);
    // Andando al azar tampoco se sale nadie del mapa, y siempre hay por dónde seguir
    const r = rng(s); let e = nuevoMar(); for (let i = 0; i < 300 && e.en !== RED.meta; i++) { const L = salidas(P, e), g = giraCaracola(P, e); assert.ok(L.length || g !== e); if (g !== e && r() < .4 || !L.length) e = g; else e = { ...e, en: L[Math.floor(r() * L.length)].a }; assert.ok(e.en >= 0 && e.en < 12); }
  }
});
test('el santuario: siempre se puede poner en hora, y no viene ya resuelto', () => {
  for (let s = 0; s < N; s++) { const e = faroles(s), n = giros(e); assert.ok(!enHora(e) && n >= 4 && n <= 7); }
  assert.deepEqual(gira([0, 0, 0, 0], 3), [1, 0, 0, 1]); assert.ok(enHora([0, 1, 2, 3])); for (let i = 0; i < 4; i++) { let e = faroles(5); const a = [...e]; for (let k = 0; k < 4; k++) e = gira(e, i); assert.deepEqual(e, a); } // cuatro vueltas, como estaba
});
test('las errantes solo salen tras la torre, guardan la vida que les quedaba y no vuelven si caen', () => {
  const o = nuevo(); assert.equal(erranteDe(o, 5, 'p'), null); sueltas(o, ['a', 'b', 'c']); assert.equal(libres(o).length, 3); assert.equal(erranteDe(o, 31, 'p'), erranteDe(o, 31, 'p'));
  apunta(o, 'a', { vida: 30, vidaMax: 120 }, false); assert.equal(o.errantes.a.vida, .25); sueltas(o, ['a', 'b', 'c']); assert.equal(o.errantes.a.vida, .25, 'volver a la torre no la cura');
  apunta(o, 'a', { vida: 0, vidaMax: 120 }, false); apunta(o, 'b', { vida: 50, vidaMax: 100 }, true); assert.deepEqual(libres(o), ['c']); assert.equal(JSON.parse(JSON.stringify(o)).errantes.a.fuera, 'vencida');
});
test('la torre empieza sola desde la primera medalla, también en partidas ya empezadas, y una sola vez', () => {
  const o = nuevo(); assert.equal(empiezaSolo(K, o, 0), null); for (let p = 1; p < 9; p++) assert.equal(empiezaSolo(K, o, p), 'torre'); for (const p of plantas) assert.ok(!enPlanta(K, o, p.id).includes('torre'));
  o.hechos.push('torre'); assert.equal(empiezaSolo(K, o, 1), null); assert.equal(empiezaSolo(null, nuevo(), 1), null);
});
test('en cada planta asalta una errante, la más herida, y una sola vez', () => {
  const o = sueltas(nuevo(), ['a', 'b', 'c']); assert.deepEqual(new Set(Array.from({ length: 300 }, (_, s) => erranteDe(o, s * 31, 'p1'))), new Set(['a', 'b', 'c']));
  apunta(o, 'b', { vida: 40, vidaMax: 100 }, false); o.vista = 'p1'; assert.equal(erranteDe(o, 31, 'p1'), null); for (let s = 0; s < 300; s++) assert.equal(erranteDe(o, s * 31, 'p2'), 'b');
  for (const id of ['a', 'b', 'c']) apunta(o, id, { vida: 0, vidaMax: 100 }, false); assert.equal(erranteDe(o, 31, 'p3'), null);
});
test('las errantes alternan: tras la primera medalla asaltan, y en la planta siguiente esperan en la hoguera', () => { assert.deepEqual([1, 2, 3, 4].map(asalta), [true, false, true, false]); });
test('lo que dejan los lugares llega al combate, y sin ninguno no hay nada', () => { assert.deepEqual(ganchosLugares(nuevo()), {}); const G = ganchosLugares({ ...nuevo(), hechos: ['pagoda', 'torre', 'remolino', 'santuario'] }); assert.ok(G.low_hp && G.round_end && G.stat && G.crit_chance); });
test('cada errante vencida deja su pasiva, que llega al combate y sobrevive a guardar', () => {
  assert.equal(DE_ERRANTES.length, K.salas.torre.numeros.length); assert.equal(new Set(DE_ERRANTES).size, 3); for (const p of DE_ERRANTES) { assert.ok(PASIVAS[p]); assert.equal(Object.keys(ganchosLugares({ ...nuevo(), ganadas: [p] })).length, 1); }
  const G = ganchosLugares(JSON.parse(JSON.stringify({ ...nuevo(), hechos: ['torre', 'santuario'], ganadas: [...DE_ERRANTES] }))); assert.equal(G.crit_chance.length, 2); assert.ok(G.damage_dealt && G.damage_taken && G.stat);
});
test('la máquina de una errante da algo a la altura del equipo, y casi nunca algo muy bueno o una legendaria', () => {
  const C = Object.fromEntries(Array.from({ length: 100 }, (_, i) => ['x' + i, { num: i, vida: 30 + i, ataque: 30 + i, defensa: 30 + i, ataqueEsp: 30 + i, defensaEsp: 30 + i, velocidad: 30 + i, rareza: 'comun' }])), P = K.errantes.premio, con = (equipo, mas = {}) => premiosErrante(P, C, { equipo, raiz: i => i, num: 99, legendaria: i => C[i].num > 94, abierta: () => true, vale: i => i !== 'x41', ...mas }), v = i => C[i].vida;
  for (const n of [10, 40, 70]) { const R = con(['x' + n, 'x' + (n + 2)]), m = 31 + n, [a, b] = R; assert.equal(a.id, 'altura'); assert.ok(a.ids.length >= P.rangos[0].minimo); assert.ok(a.ids.every(i => v(i) < m * 1.2), 'floja con floja, fuerte con fuerte'); assert.ok(!a.ids.includes('x' + n) && !a.ids.includes('x41')); if (b.id === 'muy_bueno') assert.ok(b.ids.every(i => v(i) >= m * 1.15 && v(i) <= m * 1.4)); }
  const L = con(['x40']).find(r => r.legendarios); assert.deepEqual(L.ids, ['x95', 'x96', 'x97', 'x98']); assert.ok(!con(['x40'], { abierta: () => false }).some(r => r.legendarios)); assert.ok(P.rangos.filter(r => r.id !== 'altura').reduce((n, r) => n + r.peso, 0) / P.rangos.reduce((n, r) => n + r.peso, 0) < .05);
});
test('la sombra lleva criaturas fuertes de su región, sin repetir familia ni legendarias', () => {
  const C = Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['x' + i, { num: 150 + i, vida: 50 + i, ataque: 50, defensa: 50, ataqueEsp: 50, defensaEsp: 50, velocidad: 50, rareza: 'comun' }])), base = id => 'x' + (Math.floor(id.slice(1) / 2) * 2), E = equipoSombra(C, [152, 251], base, new Set([209, 208]), 6, rng(3));
  assert.equal(E.length, 6); assert.equal(new Set(E.map(base)).size, 6); assert.ok(E.every(id => C[id].num >= 152 && C[id].num < 208)); assert.ok(C[E[5]].vida >= C[E[0]].vida);
});
test('la sombra espera en la última planta de cada región que ya se puede jugar, solo en Hardcore y una vez por partida', () => {
  const K = JSON.parse(readFileSync(new URL('../roguelike/partida.json', import.meta.url), 'utf8')), lugares = K.piso?.lugares ?? K.lugares, R = [{ id: 'region_1', hasta: 'planta_2' }, { id: 'region_2', hasta: 'akari_palacio' }];
  for (const r of R) { assert.ok(esperaSombra(lugares, nuevo(), r, r.hasta, true), r.id); assert.ok(!esperaSombra(lugares, nuevo(), r, r.hasta, false)); assert.ok(!esperaSombra(lugares, { ...nuevo(), sombra: 1 }, r, r.hasta, true)); assert.ok(!esperaSombra(lugares, nuevo(), r, 'otra', true)); }
  assert.ok(!esperaSombra(null, null, R[0], 'planta_2', true)); assert.ok(!esperaSombra(lugares, nuevo(), { id: 'region_3' }, undefined, true));
});
