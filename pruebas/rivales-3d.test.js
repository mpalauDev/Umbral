import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rival3D,idsRivales3D} from '../entrenadores/rivales-3d.js';
// Solo los de la primera región: los de las demás son dibujos, como en el juego
const lista=JSON.parse(readFileSync('entrenadores/equipos.json')).lista,equipos=Object.fromEntries(Object.entries(JSON.parse(readFileSync('paquetes/umbral/game.json')).trainers).filter(([k])=>!lista[k].region));
test('Cobertura de rivales',()=>assert.deepEqual(idsRivales3D.slice().sort(),Object.keys(equipos).sort()));
for(const id of idsRivales3D)test('Malla y gesto de '+id,()=>{
 const a=rival3D(id),b=rival3D(id),g=a.geometry;
 assert.equal(g,b.geometry);assert.notEqual(a.skeleton,b.skeleton);
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
 assert.ok(g.attributes.skinIndex.array.every(i=>i<a.skeleton.bones.length));
 a.pose(.2,{accion:1});a.updateMatrixWorld(true);
 assert.notEqual(a.B.armR.rotation.x,b.B.armR.rotation.x);
});
