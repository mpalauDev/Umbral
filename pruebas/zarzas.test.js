// Las zarzas: solo las quema una criatura de tipo fuego, no se saltan, y nunca cierran el único camino
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Farol } from '../roguelike/farol.js';
import { FLUJOS, generarPiso } from '../roguelike/pisos.js';

const lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), K = lee('roguelike/partida.json').piso;
const juego = (tipos, { dones = [], paso = 0 } = {}) => Object.create(Farol, Object.getOwnPropertyDescriptors({ team: tipos.map(t => ({ tipos: t, vida: 1 })), run: { llaves: 0, bolas: {} }, D: { piso: K, bolas: [] }, don: e => dones.includes(e) ? { valor: 20 } : null, mecha: e => e === 'paso' ? paso : 0, ganzua: () => false }));

test('zarzas: hace falta una criatura de tipo fuego, y ningún objeto ni mecha la sustituye', () => {
  assert.equal(juego([['agua'], ['normal', 'fuego']]).puedeAbrir('zarzas').ok, true);
  assert.equal(juego([]).puedeAbrir('zarzas').ok, false); assert.equal(juego([['agua'], ['planta']], { dones: ['quema_zarzas'], paso: 4 }).puedeAbrir('zarzas').ok, false);
});
test('la mecha de los pasos abre algo nuevo en cada nivel', () => {
  const abre = n => ['rocas', 'reja', 'sello', 'cerradura'].filter(t => juego([['agua']], { paso: n }).puedeAbrir(t).ok).length; assert.deepEqual([0, 1, 2, 3, 4].map(abre), [0, 1, 2, 3, 4]);
});
test('zarzas: sin quemar ninguna se llega a todas las salas del camino, jefe incluido', () => {
  for (const [flujo] of FLUJOS.entries()) for (let s = 1; s <= 6; s++) {
    const p = generarPiso({ semilla: s * 211, flujo, guardian: s % 2 > 0, guarida: 'zarzas', barreras: ['zarzas', 'zarzas'], criaturas: ['a', 'b', 'c', 'd'], secretos: [.95, .35] }), ve = new Set([p.inicio]); assert.ok(p.enlaces.some(e => e.barrera === 'zarzas'));
    for (let n = 0; n !== ve.size;) { n = ve.size; for (const e of p.enlaces) if (!e.secreto && e.barrera !== 'zarzas') { if (ve.has(e.a)) ve.add(e.b); if (ve.has(e.b)) ve.add(e.a); } }
    assert.deepEqual(p.salas.filter(q => !['guarida', 'secreta'].includes(q.tipo) && !ve.has(q.id)).map(q => q.tipo), []);
  }
});
test('zonas: unas rocas o unas zarzas cierran el paso también a media esquiva', () => {
  const t = readFileSync(new URL('../escenario/zona.js', import.meta.url), 'utf8'); assert.match(t, /Q\.cerrado = .*Q\.estorbos/); assert.match(t, /if \(Q\.cerrado\(i, j\)\) return 99;/);
});
