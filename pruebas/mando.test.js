import test from 'node:test';
import assert from 'node:assert/strict';
import { lectura, pulsos, conectarMando } from '../nucleo/mando.js';

const pad = (axes, ...botones) => ({
  connected:true, mapping:'standard', index:0, axes,
  buttons:Array.from({length:16}, (_,i) => ({pressed:botones.includes(i)}))
});

test('zona muerta, desplazamiento proporcional, cruceta y sigilo', () => {
  assert.equal(lectura(pad([.1,-.1])).velocidad,0);
  const media = lectura(pad([0,-.58]));
  assert.equal(media.flecha,'ArrowUp');
  assert.ok(Math.abs(media.velocidad-.5)<.001);
  const l = lectura(pad([0,-1],15,6));
  assert.deepEqual([l.x,l.y,l.velocidad,l.lento],[1,0,1,true]);
});

test('repite direcciones, pero exige soltar antes de confirmar otra vez', () => {
  const s={}, l=lectura(pad([],0));
  assert.equal(pulsos(s,l,0),0);
  assert.equal(pulsos(s,l,800),undefined);
  const d=lectura(pad([],13));
  assert.equal(pulsos(s,d,900),'ArrowDown');
  assert.equal(pulsos(s,d,1050),undefined);
  assert.equal(pulsos(s,d,1300),'ArrowDown');
  assert.equal(pulsos(s,l,1350),0);
});

test('exploración, menús, combate y desconexión con mando simulado', t => {
  let pads=[], ahora=0;
  const eventos=[], botones=[0,1].map(i=>({dataset:{i},getClientRects:()=>[1],
    classList:{add(){},remove(){}},scrollIntoView(){},hasAttribute:()=>false}));
  const g={mode:'explore',run:{},menu:{key:k=>eventos.push(k)},
    swipe:()=>eventos.push('golpe'),esquiva:()=>eventos.push('salto'),
    ui:{tip(){},cmd:{querySelectorAll:()=>botones},choose:i=>eventos.push(i),undo:()=>eventos.push('volver')}};
  for (const [o,k,v] of [[globalThis,'window',{addEventListener(){}}],[globalThis,'document',{hasFocus:()=>true}],[navigator,'getGamepads',()=>pads]]) {
    const previo=Object.getOwnPropertyDescriptor(o,k);
    Object.defineProperty(o,k,{configurable:true,value:v});
    t.after(()=>{if(previo) Object.defineProperty(o,k,previo); else delete o[k];});
  }
  const leer=conectarMando(g);
  function paso(...args) { pads=[pad([], ...args)]; leer(ahora+=20); }
  paso(0);paso(0);paso(1);paso(9);
  g.menu.on=true;paso(5);paso(1);g.menu.on=false;
  g.battle={};paso();paso(15);paso(0);paso(1);
  assert.deepEqual(eventos,['golpe','salto','Tab','e','Escape',1,'volver']);
  g.battle=null;paso(12);assert.equal(g.palanca.y,-1);
  pads=[];leer(500);assert.equal(g.palanca,null);assert.equal(g.conMando,false);
});

import { controles } from '../interfaz/controles.js';

test('la guía muestra ambas páginas y permite volver a ajustes', async () => {
  const paginas = [];
  await controles({modal: async html => {
    paginas.push(html);
    return paginas.length < 3 ? 'otra' : 'volver';
  }});
  assert.equal(paginas.length,3);
  assert.match(paginas[0],/Saltar o esquivar.*Espacio/);
  assert.match(paginas[0],/Golpear o interactuar.*E \/ J/);
  assert.match(paginas[1],/Cambiar objetivo.*LB \/ RB.*L1 \/ R1/);
  assert.equal(paginas[2],paginas[0]);
  for (const html of paginas) assert.match(html,/data-k="Escape">Volver a ajustes/);
});
