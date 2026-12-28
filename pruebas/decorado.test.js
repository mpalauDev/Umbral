// La decoración: que no corte el paso y que los estilos solo pidan adornos que existen
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { creaPaso } from '../escenario/paso.js';
import { PARED, SUELO } from '../escenario/adornos.js';
import { rng } from '../nucleo/util.js';
import { registraEstilos, THEMES } from '../escenario/estilos.js';

const lim = { x0: -5, z0: -2, x1: 5, z1: 2 }, suelo = (x, z) => Math.max(Math.abs(x) - 5, Math.abs(z) - 2), puertas = [{ x: -5, z: 0, lado: 'x-' }, { x: 5, z: 0, lado: 'x+' }];
test('un mueble que deja sitio cabe, y el que cierra el pasillo no', () => {
  const p = creaPaso({ lim, suelo, puertas }); assert.deepEqual(p.llega, [true, true]);
  assert.equal(p.cabe([{ x: 0, z: 1.4, r: .4 }]), true); assert.equal(p.cabe([{ x: 0, z: -.6, r: .9 }]), false, 'con el primero puesto ya no queda hueco'); assert.deepEqual(p.llega, [true, true]);
});
test('no se puede tapar una puerta', () => assert.equal(creaPaso({ lim, suelo, puertas }).cabe([{ x: 2.4, z: 0, r: 1.6 }]), false));

const dir = new URL('../escenario/estilos/', import.meta.url), estilos = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, dir), 'utf8'))]));
test('cada ambiente tiene adornos, y todos existen', () => {
  for (const [e, E] of Object.entries(estilos)) for (const [k, a] of Object.entries(E.ambientes)) { assert.ok(a.adornos?.length > 5, `${e}.${k} no tiene bastantes adornos`); for (const id of a.adornos) assert.ok(Object.hasOwn(PARED, id) || Object.hasOwn(SUELO, id) || ['cartel', 'vallas'].includes(id), `${e}.${k}: no existe el adorno ${id}`); }
});
test('todos los adornos se construyen con piezas completas', () => {
  registraEstilos(estilos); const th = THEMES['ruinas.aljibe'], sana = L => L.every(g => g.attributes.acol && g.attributes.position.array.every(Number.isFinite));
  for (let s = 1; s < 5; s++) { for (const [id, f] of Object.entries(PARED)) { const a = f(rng(s), th); assert.ok(sana([...a.M, ...a.G]) && a.ancho > 0 && a.fondo > 0, id); } for (const [id, q] of Object.entries(SUELO)) { const a = q.pon(rng(s), th, 1, 2); assert.ok(sana([...a.M, ...a.G]) && q.n > 0, id); } }
});
