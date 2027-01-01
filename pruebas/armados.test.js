import test from 'node:test';
import assert from 'node:assert/strict';
import { hurto, regreso, registraDuelo } from '../roguelike/armados.js';
import { RASGOS, nuevoCombate, ganchosRasgo } from '../roguelike/rasgos.js';
import { Entrenador } from '../roguelike/entrenador.js';
import { aplicar } from '../roguelike/objetos.js';

// Efectos que ya no lleva ningún entrenador, pero que un mod puede poner
RASGOS.de_hilo = { nombre: 'Hilo', efecto: 'hilo', ambito: 'combate', valor: .25 };
function partida(entrenador) {
  const g = { run:{ entrenador, planta:0 }, battle:{ round:1 }, team:[{ id:'a', vida:0, vidaMax:100 }], meta:{},
    anota:Entrenador.anota, D:{ criaturas:{ a:{nombre:'A'}, b:{nombre:'B'} } }, ui:{modal:async()=> '0'} };
  nuevoCombate(g.run);
  return g;
}

test('Rix conserva el uso al cancelar, no lo recupera al guardar y sí en la planta siguiente', async () => {
  const g = partida('rix'), rival = {id:'b', nivel:8, ataques:['uno']}, altas = [];
  Object.assign(g,{cupo:1, suyas:()=>g.team, prog:{base:id=>id}, mio:(id,nivel,x)=>({id,nivel,...x}), join:n=>altas.push(n)});
  g.ui.replace = async()=>'-1';
  await hurto(g,[rival]);
  assert.equal(altas.length,0);
  g.ui.replace = async()=>'0';
  await hurto(g,[rival]);
  g.run = JSON.parse(JSON.stringify(g.run));
  nuevoCombate(g.run);
  await hurto(g,[rival]);
  assert.equal(altas.length,1);
  g.run.planta++;
  await hurto(g,[rival]);
  assert.equal(altas.length,2);
  assert.equal(altas[0].nivel,8);
  assert.deepEqual(altas[0].ataques,['uno']);
});

test('Naia puede revivir al último miembro una sola vez', async () => {
  const g=partida('naia');
  await regreso(g); assert.equal(g.team[0].vida,25);
  g.team[0].vida=0; await regreso(g); assert.equal(g.team[0].vida,0);
});

test('El hilo, Iria y Basal consumen solo el primer impacto válido', () => {
  for (const [id,valor] of [['de_hilo',75],['iria',110],['basal',80]]) {
    const g=partida(id), a=g.team[0], b={}, h=ganchosRasgo(g);
    const golpe = info => id==='iria' ? h.dano(a,b,100,info) : h.dano(b,a,100,info);
    if(id!=='basal') assert.equal(golpe({}),100);
    const info={critico:true,eficaz:true,evento:{}};
    assert.equal(golpe(info),valor);
    assert.equal(golpe({...info,evento:{}}),100);
    nuevoCombate(g.run); assert.equal(golpe({...info,evento:{}}),valor);
  }
});

test('Taro reinicia al fallar, Kael pierde el bono y Luma respeta la vida máxima',()=>{
  const g=partida('taro'), a=g.team[0], h=ganchosRasgo(g);
  const golpe=()=>h.dano(a,{},100,{evento:{}});
  h.finAtaque(a,true); h.finAtaque(a,false); h.finAtaque(a,true);
  assert.equal(golpe(),100); h.finAtaque(a,true); assert.equal(golpe(),115);
  g.run.entrenador='kael';g.battle.venganza=new Map([[a,3]]);
  g.battle.round=3;assert.equal(golpe(),115);g.battle.round++;assert.equal(golpe(),100);
  g.run.entrenador='luma';a.vida=70;
  assert.equal(aplicar({vida:20},a,g).vida,24);
  assert.equal(aplicar({vida:20},a,g).vida,6);
});

test('la mejor racha persiste aunque haya una baja o una derrota',()=>{
  const g=partida('nexo');g.team[0].vida=10;
  for(const baja of [false,false,true,false]) registraDuelo(g,{why:'win'},{huboBaja:baja},{tr:true,cap:baja});
  registraDuelo(g,{why:'lose'},{},{tr:true});
  assert.equal(g.run.invictos,0);
  assert.equal(g.meta.hitos.invicto,2);
  assert.equal(g.meta.hitos.elites,1);
  assert.equal(g.meta.hitos.rivales,4);
});
