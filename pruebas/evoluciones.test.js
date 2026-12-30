// Las evoluciones del juego base y cómo se cumplen y se desbloquean durante la partida
import test from 'node:test';
import assert from 'node:assert/strict';
import { abre, montar, resto, J } from './util.js';
import { Progreso } from '../criaturas/progreso.js';
import { Crecer } from '../roguelike/crecer.js';

const D = montar(await abre('umbral'), undefined, resto()); D.progreso = J('criaturas/progreso.json');
const jugador = meta => new Progreso(D, meta);

test('las iniciales del juego base evolucionan dos veces, sin mods', () => {
  const P = jugador({});
  for (const id of D.reparto.iniciales) {
    assert.equal(P.forma(id, 1), id); const media = P.forma(id, 16), alta = P.forma(id, 36);
    assert.equal(P.forma(id, 15), id); assert.ok(new Set([id, media, alta]).size === 3, id); assert.equal(P.base(alta), id);
  }
});

test('en el juego base todas evolucionan por nivel, cada una más tarde que la anterior, y las ramas de una misma criatura a la vez', () => {
  const nivel = e => e.condiciones.find(q => q.kind === 'level')?.value, T = J('herramientas/base-151.json').evoluciones, entra = {};
  for (const [id, c] of Object.entries(D.criaturas)) for (const e of c.evoluciones) { assert.ok(nivel(e) > 0, id); if (c.previa) assert.ok(nivel(e) > nivel(D.criaturas[c.previa].evoluciones.find(q => q.a === id)), id); }
  for (const [k, n] of Object.entries(T)) { assert.ok(Number.isInteger(n), k); const [a, b] = k.split('>'); entra[b] = n; (entra['de' + a] ??= new Set()).add(n); }
  for (const [k, n] of Object.entries(T)) { const a = k.split('>')[0]; assert.ok(!(entra[a] >= n), k); if (Object.keys(T).filter(q => q.startsWith(a + '>')).length > 1 && a !== '265') assert.equal(entra['de' + a].size, 1, k); }
});

test('ninguna evolución deja a la criatura más débil, ni es la segunda del equipo', () => {
  const suma = c => ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].reduce((s, k) => s + c[k], 0);
  for (const [id, c] of Object.entries(D.criaturas)) for (const e of c.evoluciones) assert.ok(suma(D.criaturas[e.a]) > suma(c), id);
  for (const L of Object.values(D.reparto.primeras)) { assert.ok(L.length); for (const id of L) assert.ok(!D.criaturas[id].previa, id); }
});

test('alcanzar una evolución la desbloquea para siempre, y solo se avisa la primera vez', () => {
  const meta = { seen: [] }, P = jugador(meta), id = D.reparto.iniciales[0], e = P.evoluciona(id, 16), suyo = P.nodos(id).find(n => !n.formas.includes(id) && n.formas.includes(e)), g = { ...Crecer, meta };
  if (suyo) assert.equal(P.cerrado(id, suyo.k), e);
  assert.ok(g.alcanza(e)); assert.ok(!g.alcanza(e)); assert.deepEqual(meta.seen, [e]); if (suyo) assert.equal(P.cerrado(id, suyo.k), null);
});
test('lo guardado de una criatura que ahora es una evolución pasa a su familia, una sola vez', () => {
  const id = D.reparto.iniciales[0], e = jugador({}).evoluciona(id, 16), meta = { seen: [e], veces: { [e]: 2 }, especies: { [id]: { c: 1 }, [e]: { c: 4, gasto: 3, nat: ['osada'] } } };
  for (let i = 0; i < 2; i++) { const P = jugador(meta); assert.equal(P.caramelos(e), 8); assert.deepEqual(P.naturalezas(id), ['osada']); assert.equal(meta.especies[e], undefined); assert.equal(meta.veces[id], 2); assert.ok(meta.seen.includes(id)); }
});
