import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSONAJES, INICIAL, disponible, actualizaEntrenadores, seleccionaEntrenador, pasiva, progresoPersonaje } from '../roguelike/personajes.js';
import { SKINS, TRAINER_SKINS, skinGeo, skinOwned, wear } from '../refugio/skins.js';
import { hero } from '../render/models.js';
import { Entrenador } from '../roguelike/entrenador.js';
import { Farol } from '../roguelike/farol.js';
import { J } from './util.js';

test('solo Nexo está disponible en una partida nueva; una vista previa no desbloquea nada', () => {
  const m = {};
  assert.deepEqual(PERSONAJES.filter(p => disponible(m,p.id)).map(p => p.id), [INICIAL]);
  assert.equal(seleccionaEntrenador(m, 'vesper'), false);
  assert.deepEqual(m, {});
  actualizaEntrenadores(m);
  assert.equal(m.entrenador, INICIAL);
  assert.equal(seleccionaEntrenador(m, INICIAL), true);
  assert.equal(m.skin, INICIAL);
  assert.equal(skinOwned(m, 'iris'), false);
  assert.ok(SKINS.length);
});
test('desbloqueos acumulativos, estables y sin gastar ceniza', () => {
  const m = { ceniza: 50, hitos: { combates: 5 } };
  assert.deepEqual(actualizaEntrenadores(m).map(p=>p.id), ['iris']);
  assert.ok(seleccionaEntrenador(m,'iris'));
  m.hitos.combates = 15; m.veces = { a:1,b:1,c:1,d:1,e:1 }; m.marca = { planta:3 }; m.jefe = 1;
  assert.deepEqual(actualizaEntrenadores(m).map(p=>p.id), ['darek','selene','orion','vesper']);
  assert.equal(m.ceniza,50);
  assert.equal(m.entrenador,'iris');
  assert.equal(progresoPersonaje(m,'especies'),5);
  assert.equal(actualizaEntrenadores(m).length,0);
  assert.equal(disponible(JSON.parse(JSON.stringify(m)),'vesper'),true);
  delete m.jefe; assert.ok(disponible(m,'vesper'));
});
test('cada entrenador tiene una sola pasiva y una partida anterior sin entrenador conserva sus reglas', () => {
  assert.equal(new Set(PERSONAJES.map(p => p.efecto)).size, PERSONAJES.length);
  for (const p of PERSONAJES) for (const otro of PERSONAJES) assert.equal(pasiva(p.id, otro.efecto), p.id === otro.id ? p.valor : 0);
  assert.equal(pasiva(undefined,'captura'),0);
  const g = { D:{ entrenador:J('roguelike/entrenador.json') }, run:{ entrenador:'nexo', ent:{} }, meta:{ buy:[], entrenador:'nexo' }, talento:()=>0, mecha:()=>0, favor:()=>0, don:()=>null, suceso(){}, entrena:Entrenador.entrena };
  // Las partidas empezadas con uno de los que ya no se eligen siguen con su pasiva
  g.run.entrenador = 'orion'; assert.equal(g.entrena('experiencia'),20); assert.equal(Farol.punteria.call(g).puntos,0);
  delete g.run.entrenador; assert.equal(g.entrena('experiencia'),0);
  g.run = { entrenador:'darek', ceniza:0 }; g.riesgo=()=>0; g.don=()=>null; g.ui={hud(){}};
  assert.equal(Farol.gana.call(g,100),115); assert.equal(g.run.ceniza,115);
});
test('los veintisiete diseños 3D se pueden esculpir y equipar en el esqueleto original', () => {
  const h = hero(), g = { hero:h, lamp:{ c:[] } };
  assert.deepEqual(TRAINER_SKINS.map(s=>s.id), PERSONAJES.map(p=>p.id));
  const geos = TRAINER_SKINS.map(s => {
    const geo = skinGeo(h,s.id); assert.ok(geo.attributes.position.count > 1000, s.id);
    assert.ok(geo.attributes.skinIndex.count === geo.attributes.position.count);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    wear(g,s.id); assert.equal(h.geometry,geo); assert.deepEqual(g.lamp.c,s.luz);
    h.pose(.02,{spd:.4,swing:9,cast:0});
    return geo;
  });
  assert.equal(new Set(geos).size,27);
});
