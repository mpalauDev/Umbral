// Salas de captura: varios sitios donde elegir, que quepan sin cortar el paso, y dos salvajes como máximo en cada uno
import test from 'node:test';
import assert from 'node:assert/strict';
import { abre, montar, resto, J, azar } from './util.js';
import { partida } from './partida-util.js';
import { sortearSitios, colocarSitios, pesosSitio } from '../roguelike/sitios.js';
import { encuentro } from '../roguelike/equilibrio.js';
import { tramoDe, avanceDe, cifrasDe } from '../roguelike/zonas.js';

const K = J('roguelike/partida.json').piso.captura.sitios, D = montar(await abre('umbral'), undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista }), INI = D.reparto.iniciales;
const Q = Object.fromEntries(Object.entries(D.criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, zonas: c.zonas, evolucionada: !!c.previa, tipos: c.tipos, raiz: c.raiz, cifras: cifrasDe(c) }]));

test('sitios: siempre hay dos hierbas o más, la primera es una hierba, y el agua pide una habilidad que existe', () => {
  const dones = J('roguelike/dones.json').lista, vistas = new Set(); for (let s = 1; s <= 200; s++) { const L = sortearSitios(K, azar(s)); assert.equal(L[0].forma, 'hierba'); const n = L.filter(c => c.forma === 'hierba').length; assert.ok(n >= K.hierbas[0] && n <= K.hierbas[1]); for (const c of L) vistas.add(c.id); }
  assert.equal(vistas.size, K.clases.length); for (const c of K.clases) if (c.forma !== 'hierba') assert.ok(dones.some(d => d.efecto === c.don), c.id);
});
test('sitios: no se pisan, no tapan la llegada desde las puertas y dejan paso entre ellas', () => {
  const lim = { x0: -9, z0: -7, x1: 9, z1: 7 }, free = (x, z, m) => Math.abs(x) < 9 - m - .2 && Math.abs(z) < 7 - m - .2, entradas = [{ x: -6, z: 0 }, { x: 6, z: 0 }, { x: 0, z: 4 }]; let total = 0;
  for (let s = 1; s <= 60; s++) {
    const r = azar(s), P = colocarSitios(sortearSitios(K, r), { lim, free, entradas }, r); total += P.length; assert.ok(P.length >= 2, `semilla ${s}`);
    P.forEach((a, i) => { assert.ok(free(a.x, a.z, a.clase.radio * .9)); for (const e of entradas) assert.ok(Math.hypot(a.x - e.x, a.z - e.z) > a.clase.radio + 1); for (const b of P.slice(0, i)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.clase.radio + b.clase.radio + .9 - 1e-9); });
  }
  assert.ok(total > 170, `${total} sitios en 60 salas`);
});
test('sitios: en todas las plantas salen dos salvajes, nunca más, y del tipo de su sitio', () => {
  for (let i = 0; i < D.plantas.length; i++) {
    const planta = D.plantas[i], g = partida(D, { pareja: INI.slice(0, 2), planta: i, nivel: 4 + i * 4 }), tramo = tramoDe(Q, planta, D.captura, avanceDe(D.plantas, i));
    for (const clase of K.clases) { const pesos = pesosSitio(g.pesosSalvajes(), Q, clase, { planta, K: D.captura, tramo }); assert.ok(Object.keys(pesos).length > 1, `${planta.id} ${clase.id}`); for (let k = 0; k < 4; k++) { const L = encuentro(g, { prof: 5 }, { i, pesos }); assert.equal(L.length, 2); assert.notEqual(g.prog.base(L[0].id), g.prog.base(L[1].id), `${planta.id} ${clase.id}: dos iguales`); if (clase.tipos) for (const c of L) assert.ok(D.criaturas[c.id].tipos.some(t => clase.tipos.includes(t)), `${planta.id} ${clase.id} ${c.id}`); } }
  }
});
