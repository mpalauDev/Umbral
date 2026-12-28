import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Object3D } from '../vendor/three.module.min.js';
import { Trainer, loadTrainer } from '../criaturas/actor.js';

test('Rivales 2D conservan los cuatro fotogramas y la escala al mandar y volver al reposo', async t => {
  const img = globalThis.Image, doc = globalThis.document;
  t.after(() => { globalThis.Image = img; globalThis.document = doc; });
  globalThis.Image = class { width=256; height=64; decode(){} };
  globalThis.document = {createElement:()=>({getContext:()=>({drawImage(){},getImageData(){return {data:new Uint8ClampedArray(65536)};}})})};
  const game={gfx:{scene:new Scene(),lights:[]},actors:new Set(),fx:{quad:()=>({o:{},m:new Object3D()})}};
  const ids = Object.keys(JSON.parse(readFileSync('paquetes/umbral/game.json')).trainers);
  for(const id of ids){
    await loadTrainer(id);
    const a=new Trainer(game,id);
    assert.equal(game.gfx.scene.children.length,2);
    a.t=0;
    for(let i=0;i<4;i++){
      a.update(i ? 1/3.5 : 0);
      assert.equal(a.u.uFrame.value,i);
      assert.equal(a.m.visible,true);
      assert.equal(a.alt.visible,false);
    }
    a.pose('manda'); a.update(.1);
    assert.equal(a.alt.visible,true);
    assert.equal(a.alt.material.uniforms.uXf.value.x,1);
    a.update(.81);
    assert.equal(a.m.visible,true);
    assert.equal(a.u.uXf.value.y,1);
    a.pose('derrota'); a.update(.1);
    assert.equal(a.alt.material.uniforms.uFrame.value,2);
    a.dispose();
    assert.equal(game.gfx.scene.children.length,0);
  }
});
