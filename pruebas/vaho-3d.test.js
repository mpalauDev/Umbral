import test from 'node:test';
import assert from 'node:assert/strict';
import { geometriaVaho, vaho3D } from '../entrenadores/vaho-3d.js';
test('Vaho: malla válida, compacta y del tamaño de los entrenadores',()=>{
 const g=geometriaVaho();g.computeBoundingBox();
 assert.ok(g.attributes.position.count<15000);
 assert.ok(g.index.count%3===0);
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
 assert.ok(g.boundingBox.max.y>1.8 && g.boundingBox.max.y<2.5);
 const w=g.attributes.skinWeight.array;for(let i=0;i<w.length;i+=4)assert.ok(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<.00001);
});
test('Vaho: comparte geometría, no esqueleto ni animación',()=>{
 const a=vaho3D(),b=vaho3D();assert.equal(a.geometry,b.geometry);assert.notEqual(a.skeleton,b.skeleton);
 assert.ok(a.geometry.attributes.skinIndex.array.every(i=>i<a.skeleton.bones.length));
 a.pose(.1,{accion:1});assert.notEqual(a.B.armR.rotation.x,b.B.armR.rotation.x);a.updateMatrixWorld(true);
 assert.ok(a.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
});
