// OJO, DESTRIPA los secretos del juego
import test from 'node:test';
import assert from 'node:assert/strict';
import { RAREZAS, descubre, completas, saludo, figura, oyente, delDia, bajadas } from '../roguelike/rarezas.js';
test('rarezas: se apuntan una vez y las de fecha no hacen falta para completar', () => {
  assert.equal(new Set(RAREZAS.map(r => r.id)).size, RAREZAS.length); const m = {}; assert.equal(descubre(m, 'mimos', 5), true); assert.equal(descubre(m, 'mimos', 9), false); assert.equal(m.rarezas.mimos, 5); assert.equal(descubre(m, 'nada'), false);
  assert.equal(completas(m), false); for (const r of RAREZAS) if (!r.fecha) descubre(m, r.id); assert.equal(completas(m), true);
});
test('rarezas: nombres y motes, con o sin tildes', () => {
  assert.ok(saludo('Ícaro')); assert.ok(saludo(' TESEO ').vista); assert.equal(saludo('constructor'), null); assert.equal(saludo(''), null); assert.equal(figura('Patas Arriba'), 'reves'); assert.equal(figura('Murciélago'), 'reves'); assert.equal(figura(undefined), null); assert.equal(figura('toString'), null);
});
test('rarezas: secuencias de teclas, también con teclas de más delante', () => {
  const o = oyente(), v = L => L.map(o).filter(Boolean); assert.deepEqual(v([...'axyzzy']), ['palabra']); assert.deepEqual(v([...'xyzy']), []);
  assert.deepEqual(v(['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']), ['clave']);
});
test('rarezas: días señalados y bajadas', () => {
  const D = (...a) => delDia(new Date(...a)); assert.deepEqual(D(2026, 11, 28, 12), ['nieve', 'inocentes']); assert.deepEqual(D(2026, 5, 10, 12), []); assert.deepEqual(D(2026, 9, 13, 12), ['martes']); assert.deepEqual(D(2026, 10, 1, 3), ['difuntos', 'madrugada']);
  assert.equal(bajadas(9), null); assert.equal(bajadas(12).n, 10); assert.equal(bajadas(24, 10), null); assert.equal(bajadas(60, 10).n, 50);
});
