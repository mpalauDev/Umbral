import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from '../vendor/three.module.min.js';
import { generarPiso } from '../roguelike/pisos.js';
import { boss } from '../render/models.js';
import { variante, hayGuardian, preparaPatron, avanzaPatron } from '../roguelike/guardianes.js';

test('cuatro salas distintas entre ocho medallas, sin una quinta en el laboratorio',()=>{
  for(const semilla of [1,22,765]) {
    const lista=[];
    for(let i=0;i<9;i++){
      const recorrido={desde:0,i};
      const p=generarPiso({semilla:semilla+i*7919,guardian:hayGuardian(recorrido),criaturas:['a','b','c','d']});
      for(const s of p.salas) if(s.tipo==='guardian') lista.push([i+1,variante(recorrido).id]);
    }
    assert.deepEqual(lista,[[2,'zarzal'],[4,'brasal'],[6,'nacar'],[8,'eclipse']]);
  }
  assert.equal(hayGuardian({desde:9,i:1}),true);
  assert.equal(variante({desde:9,i:1}),undefined);
});

for(const plantas of [[],[{id:'akari_volador'}]]) test((plantas.length?'Akari ':'Albor ')+'cuatro esculturas y doce ataques con avisos, daño y fin de patrón',()=>{
  const modelos=new Set([boss().geometry]), ataques=new Set();
  for(const i of [1,3,5,7]){
    const tipo=variante({desde:plantas.length?13:0,i,plantas}), m=boss(tipo.id);
    modelos.add(m.geometry);
    m.pose(.016,{wind:1});m.updateMatrixWorld(true);
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    const G={m,tipo,n:0,o:{},luz:{}}, room={group:new Group(),free:()=>true,move(){}};
    const g={room,hero:{position:new Vector3(3,0,0)},gfx:{dim:1},fx:{burst(){}},ui:{float(){}},
      ponGuardian(G,est,t){G.t=G.T=t;G.est=est;},trasAtaque(G){G.est='fin';}};
    for(let k=0;k<3;k++){
      preparaPatron(g,G);
      ataques.add(G.ataque);
      const z=G.zonas[0];
      let golpes=0;
      for(let j=0;j<240 && G.est!=='fin';j++){
        g.hero.position.copy(z.pos);
        G.t-=.02;
        avanzaPatron(g,room,G,.02,()=>golpes++);
        if(j<15) assert.equal(golpes,0);
        assert.ok(G.marcas.count<=168);
      }
      assert.ok(golpes>0,G.ataque);
      assert.equal(G.est,'fin');
      assert.equal(G.marcas.visible,false);
      assert.ok(!G.copias?.some(c=>c.visible));
    }
  }
  assert.equal(modelos.size,5);
  assert.equal(ataques.size,12);
});

test('Akari tiene cuatro guardianes y el palacio queda libre',async()=>{
  const {J}=await import('./util.js');
  const plantas=J('roguelike/plantas.json').lista.filter(p=>p.id.startsWith('akari_'));
  const salas=plantas.map((_,i)=>({desde:13,i,plantas})).filter(hayGuardian);
  assert.deepEqual(salas.map(r=>[r.i+1,variante(r).id]),[[2,'kohana'],[4,'gonta'],[6,'hayate'],[8,'mikage']]);
});
