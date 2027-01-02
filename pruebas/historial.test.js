// El historial de «Buscar actualizaciones»: que cada novedad tenga su entrada, que las fotos existan y que nada pese de más
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { J } from './util.js';

const R = new URL('../', import.meta.url), FOTOS = new URL('interfaz/historial/fotos/', R), { entradas: E } = J('interfaz/historial/entradas.json');
const TITULOS = [...readFileSync(new URL('NOVEDADES.txt', R), 'utf8').matchAll(/^UMBRAL · (.+?)\s*$/gm)].map(m => m[1]), archivos = readdirSync(FOTOS);
const CLASES = ['h', 'foto', 'fotos', 'lista', 'pasos', 'tabla', 'tarjetas', 'secreto', 'diapos'];
const aplana = L => L.flatMap(b => b.dentro ? [b, ...aplana(b.dentro)] : [b]);
const fotosDe = e => aplana(e.bloques).flatMap(b => [b.foto, ...(b.fotos ?? []).map(f => f[0]), ...(b.diapos ?? []).map(d => d.foto)]).filter(Boolean);

test('cada novedad de NOVEDADES.txt tiene su entrada en el historial', () => {
  for (const t of TITULOS) assert.ok(E.some(e => e.novedad === t), `«${t}» está en NOVEDADES.txt y no en interfaz/historial/entradas.json. Cómo se añade: COLABORAR.md, «Contarlo en el historial»`);
  for (const e of E) if (e.novedad !== null) assert.ok(TITULOS.includes(e.novedad), `${e.id}: no hay ninguna novedad que se llame «${e.novedad}»`);
});

test('las entradas están completas y en orden, de la más nueva a la más antigua. Solo las grandes tienen que llevar fotos', () => {
  assert.equal(new Set(E.map(e => e.id)).size, E.length, 'hay un id repetido');
  E.forEach((e, i) => {
    assert.match(e.id, /^[a-z0-9_]+$/); assert.match(e.fecha, /^\d{4}-\d\d-\d\d$/, e.id); if (i) assert.ok(e.fecha <= E[i - 1].fecha, `${e.id}: está fuera de orden`);
    for (const k of ['titulo', 'resumen', ...(e.fuerte ? ['foto'] : [])]) assert.ok(e[k], `${e.id}: falta ${k}`); assert.ok(e.bloques?.length, `${e.id}: no cuenta nada`);
    for (const b of aplana(e.bloques)) { assert.ok(typeof b === 'string' || CLASES.some(k => b[k]), `${e.id}: bloque que no se sabe pintar, ${JSON.stringify(b).slice(0, 80)}`); if (b.tabla) assert.ok(b.tabla.every(f => f.length === b.tabla[0].length), `${e.id}: una tabla con filas desiguales`); }
    if (e.fuerte) assert.ok(new Set(fotosDe(e)).size >= 3, `${e.id}: una actualización grande lleva al menos tres fotos distintas`);
  });
});

test('las fotos existen, se usan todas y pesan poco', () => {
  const usa = new Set(E.flatMap(e => [e.foto, ...fotosDe(e)]).filter(Boolean)); let total = 0;
  for (const f of usa) assert.ok(archivos.includes(f + '.webp'), `falta interfaz/historial/fotos/${f}.webp`);
  for (const a of archivos) {
    assert.ok(usa.has(a.replace(/\.webp$/, '')), `nadie usa la foto ${a}: bórrala`); const d = readFileSync(new URL(a, FOTOS)); total += d.length;
    assert.equal(d.toString('latin1', 8, 12), 'WEBP', `${a}: no es un webp`); assert.ok(d.length <= 95 * 1024, `${a} pesa ${Math.round(d.length / 1024)} KB; el tope son 95`);
  }
  assert.ok(total <= 12 * 1024 * 1024, `las fotos pesan ya ${(total / 1048576).toFixed(1)} MB entre todas: sube el tope o quita las que sobren`);
});

test('las criaturas se nombran por número, para que cada mod ponga la suya', () => {
  const N = new Set(J('paquetes/umbral/creatures.json').creatures.map(c => c.number));
  for (const m of JSON.stringify(E).matchAll(/\{bicho:([^}]*)\}/g)) { assert.match(m[1], /^\d+$/); assert.ok(N.has(+m[1]), `no hay criatura ${m[1]}`); }
});
