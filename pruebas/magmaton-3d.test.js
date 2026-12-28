import test from 'node:test';
import assert from 'node:assert/strict';
import { geometriaMagmaton, magmaton3D } from '../criaturas/magmaton-3d.js';
test('Magmatón 3D: malla, índices, escala de jefe y pesos válidos',()=>{
 const g=geometriaMagmaton();g.computeBoundingBox();
 assert.ok(g.attributes.position.count<25000);
 assert.ok(g.index.count%3===0 && g.index.array.every(i=>i<g.attributes.position.count));
 for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
 assert.ok(g.boundingBox.max.y>3 && g.boundingBox.max.y<4);
 const w=g.attributes.skinWeight.array;
 for(let i=0;i<w.length;i+=4)assert.ok(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<.00001);
});
test('Magmatón 3D: ataques y poses independientes',()=>{
 const a=magmaton3D(),b=magmaton3D();
 assert.equal(a.geometry,b.geometry);assert.notEqual(a.skeleton,b.skeleton);
 assert.ok(a.geometry.attributes.skinIndex.array.every(i=>i<a.skeleton.bones.length));
 a.pose(.1,{ataque:1});a.updateMatrixWorld(true);
 assert.notEqual(a.B.armR.rotation.x,b.B.armR.rotation.x);
 assert.ok(a.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)));
});
