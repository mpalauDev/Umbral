import test from 'node:test';
import assert from 'node:assert/strict';
import { hero } from '../render/models.js';
import { SKINS, skinGeo, skinOwned, wear } from '../refugio/skins.js';
import { RASGOS, rasgoDe, disponible, consume, nuevoCombate, ganchosRasgo, conservaCurativo, curaRelevo, salaRevelada } from '../roguelike/rasgos.js';
import { crearMotor } from '../motor/motor.js';
import { puedeRenovar, renuevaMejoras, ofreceMejoras } from '../roguelike/lecciones.js';
import { abre, montar, J, azar } from './util.js';

const D = montar(await abre('umbral'));
const nombres = ['vesper','aurelia','nerea','kairos','vulkan','sylva','astra','morvan'];
const grupo = id => ({run:{portador:id, planta:0, rasgos:{}},team:[]});
const duelo = id => {
  const g = grupo(id), M = crearMotor(D, () => .5, ganchosRasgo(g));
  const normal = Object.keys(D.criaturas).find(id => D.criaturas[id].tipos.includes('normal') && D.criaturas[id].rareza !== 'jefe');
  const A = M.crear(normal,20,{ataques:[D.basico]}), B = M.crear(normal,20,{ataques:[D.basico]});
  g.team=[A]; nuevoCombate(g.run); return {g,M,A,B,campo:M.campo()};
};

test('quince apariencias: las siete anteriores y ocho esculturas nuevas, mismo esqueleto', () => {
  assert.deepEqual(SKINS.slice(0,7).map(k=>k.id),['farolera','brasa','ala','torre','escarcha','polilla','umbral']);
  assert.deepEqual(SKINS.slice(7).map(k=>k.id),nombres);
  const h=hero(), base=h.geometry; const lamp={c:[]};
  for(const id of nombres) {
    const k=SKINS.find(k=>k.id===id);
    assert.ok(skinOwned({},id)); assert.equal(k.rasgo,rasgoDe(id));
    const a=skinGeo(h,id); assert.notEqual(a,base); assert.equal(a,skinGeo(h,id));
    for(const n of ['position','normal','acol','skinIndex','skinWeight']) assert.equal(a.attributes[n].count,a.attributes.position.count);
    a.computeBoundingBox(); assert.ok(a.boundingBox.max.y<2.35 && a.boundingBox.min.y>-.1);
    assert.ok(a.attributes.position.array.every(Number.isFinite));
    const w=a.attributes.skinWeight.array; for(let i=0;i<w.length;i+=4) assert.ok(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<.0001);
    assert.ok(a.attributes.skinIndex.array.every(i=>i<Object.keys(h.B).length));
    wear({hero:h,lamp},id); assert.equal(h.geometry,a);assert.deepEqual(lamp.c,k.luz);
    h.pose(.016,{spd:1,swing:.5,cast:1}); h.updateMatrixWorld(true);
  }
  wear({hero:h,lamp},'farolera');assert.equal(h.geometry,base);
});
test('un rasgo por partida y cargas independientes de planta o combate; guardado compatible',()=>{
  assert.equal(new Set(Object.values(RASGOS).map(q=>q.efecto)).size,8);
  assert.equal(disponible({planta:0},'salva'),null);
  for(const id of nombres){
    const r=grupo(id).run,q=rasgoDe(id); nuevoCombate(r);
    assert.equal(disponible(r,q.efecto),q); assert.equal(consume(r,q.efecto),q); assert.equal(consume(r,q.efecto),null);
    const saved=JSON.parse(JSON.stringify(r));assert.equal(disponible(saved,q.efecto),null);
    nuevoCombate(saved); if(q.ambito==='planta')assert.equal(disponible(saved,q.efecto),null);else assert.equal(disponible(saved,q.efecto),q);
    saved.planta++;assert.equal(disponible(saved,q.efecto),q);
  }
});
test('remate solo en impacto válido contra rival y una vez por combate; la previsión no lo gasta',()=>{
  const {g,M,A,B,campo}=duelo('vesper'); B.vidaMax=1000; B.vida=250;
  const n=M.dano(A,B,D.basico,campo,{azar:false});assert.ok(disponible(g.run,'remate'));
  const r=M.nucleo.actuar(A,B,D.basico,campo).golpes[0];assert.equal(r.dano,Math.round(n*1.25));assert.equal(disponible(g.run,'remate'),null);
  B.vida=250;assert.equal(M.nucleo.actuar(A,B,D.basico,campo).golpes[0].dano,n);
});
test('salvación: primer golpe letal aliado, no lo siguiente ni en otro combate de la planta',()=>{
  const {g,M,A,B,campo}=duelo('aurelia');A.vida=1;
  assert.ok(M.nucleo.actuar(B,A,D.basico,campo).golpes[0].aguanta);assert.equal(A.vida,1);
  nuevoCombate(g.run);M.nucleo.actuar(B,A,D.basico,campo);assert.equal(A.vida,0);
  g.run.planta++;A.vida=1;M.nucleo.actuar(B,A,D.basico,campo);assert.equal(A.vida,1);
});
test('purga impide solo el primer estado negativo del equipo',()=>{
  const {g,M,A,B}=duelo('nerea');
  assert.equal(M.estados.pon(B,'quema',A),true);assert.ok(disponible(g.run,'purga'));
  assert.equal(M.estados.pon(A,'quema',B),false);assert.equal(M.estados.pon(A,'quema',B),true);
  nuevoCombate(g.run);M.estados.quita(A);assert.equal(M.estados.pon(A,'quema',B),false);
});
test('toxina sube un tic originado por el equipo, no los que recibe',()=>{
  const {g,M,A,B,campo}=duelo('morvan');M.estados.pon(A,'quema',B);M.estados.pon(B,'quema',A);
  const a=M.estados.tic(A,'quema'),b=M.estados.tic(B,'quema');const eventos=M.nucleo.finRonda([A],[B],campo);
  assert.equal(eventos.find(e=>e.c===A && e.estado==='quema').dano,a);assert.equal(eventos.find(e=>e.c===B && e.estado==='quema').dano,Math.round(b*1.5));assert.equal(disponible(g.run,'residual'),null);
});
test('curativo conservado y cambio voluntario respetan sus límites',()=>{
  const g=grupo('vulkan');assert.equal(conservaCurativo(g,{vida:99,precio:15}),null);assert.equal(conservaCurativo(g,{revive:.5,precio:5}),null);assert.ok(conservaCurativo(g,{vida:20,precio:5}));assert.equal(conservaCurativo(g,{vida:20,precio:5}),null);
  const s=grupo('sylva'),c={vida:90,vidaMax:100};nuevoCombate(s.run);assert.equal(curaRelevo(s,c),10);assert.equal(c.vida,100);assert.equal(curaRelevo(s,c),0);
});
test('revelación solo de una sala accesible, no secreta, conserva el id para el guardado',()=>{
  const g=grupo('astra');g.run.mapa={actual:0,visitadas:[0],conocidas:[1,2,3]};
  g.pv={enlaces:()=>[{e:{secreto:true},id:1},{e:{barrera:'rocas'},id:2},{e:{},id:3}],otro:p=>p.id};
  assert.equal(salaRevelada(g),3);assert.equal(salaRevelada(g),3);assert.deepEqual(g.run.revelacionRasgo,{planta:0,id:3});
});
test('renovar lecciones es útil solo con alternativas y prioriza opciones no ofrecidas',()=>{
  const K=J('roguelike/entrenador.json'), t={}, c={combates:100,criticos:100,especies:100,planta:10,partidas:100};
  const L=ofreceMejoras(K,t,c,azar(1));assert.ok(puedeRenovar(K,t,c,L));
  assert.ok(renuevaMejoras(K,t,c,azar(2),L).every(m=>!L.some(x=>x.id===m.id)));
  const inicial=ofreceMejoras(K,t,{},azar(1));assert.equal(puedeRenovar(K,t,{},inicial),false);
});
