// Elio (orbita): astrónomo errante del catálogo original de Umbral.
// Prototipo de malla, todavía no conectado a los encuentros.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, rig } from '../render/sculpt.js';
import { mat } from '../render/gfx.js';
const B={root:[null,0,0,0],hips:['root',0,.66,0],chest:['hips',0,1.00,0],head:['chest',0,1.30,0],armL:['chest',.23,1.09,0],handL:['armL',.42,.77,.13],armR:['chest',-.23,1.09,0],handR:['armR',-.52,1.02,.29],legL:['hips',.17,.54,0],footL:['legL',.29,.21,.03],legR:['hips',-.17,.54,0],footR:['legR',-.29,.21,.03],cape:['chest',0,1.02,-.16],hat:['head',0,1.63,0],orb:['handR',-.63,1.32,.30]};
const N=0x251d41,C=0x382557,P=0x553599,L=0x9b56c6,G=0xb88b41,H=0xf5d17c,S=0xf0d4b8,K=0x271e36,IV=0xe6d4d7;
function tube(s,b,a,z,r,c,r2=r,em=0,lados=8){const A=new THREE.Vector3(...a),Z=new THREE.Vector3(...z),d=Z.clone().sub(A);const g=new THREE.CylinderGeometry(r2,r,d.length(),lados);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...A.add(Z).multiplyScalar(.5).toArray());s.geo(b,g,c,em);}
function ring(s,b,p,r,t,c,rx=0,ry=0,rz=0,em=0,lados=18){const g=new THREE.TorusGeometry(r,t,5,lados);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c,em);}
function gem(s,b,p,r,c,em=0,scale=[1,1,1]){const g=new THREE.OctahedronGeometry(r);g.scale(...scale);g.translate(...p);s.geo(b,g,c,em);}
function bar(s,b,p,d,c,rz=0){const g=new THREE.BoxGeometry(...d);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c);}
function star(s,b,p,r,col=G,em=.2,angle=0){const sh=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2+angle,rr=i%2?r*.42:r;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?sh.lineTo(x,y):sh.moveTo(x,y);}sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:.014,bevelEnabled:false});g.translate(...p);s.geo(b,g,col,em);}
// Pliegues angulares tridimensionales de la capa. Cada borde es una pieza, no un brillo pintado.
function panel(s,b,pts,center,c,trim,edges=[]) {
 const g=new THREE.BufferGeometry(),v=[...center,...pts.flat()],idx=[];
 for(let i=0;i<pts.length;i++)idx.push(0,i+1,(i+1)%pts.length+1);
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();s.geo(b,g,c);
 for(const i of edges)tube(s,b,pts[i],pts[(i+1)%pts.length],.018,trim,.018,0,5);
}
function crescent(s,b,p,r,c,angle=0) {
 const sh=new THREE.Shape();sh.absarc(0,0,r,Math.PI*.26,Math.PI*1.72,false);
 sh.quadraticCurveTo(-r*.31,0,Math.cos(Math.PI*.26)*r,Math.sin(Math.PI*.26)*r);
 const g=new THREE.ExtrudeGeometry(sh,{depth:.021,bevelEnabled:false,curveSegments:12});
 g.rotateZ(angle);g.translate(...p);s.geo(b,g,c,.25);
}
let geo;
export function geometriaElio(){
 if(geo)return geo;
 const s=new Sculpt(B);
 // Postura abierta de combate y botas estilizadas.
 s.cone('chest',[0,1.13,0],.17,[0,.67,0],.215,N,.045)
 .cone('hips',[0,.69,0],.226,[0,.46,0],.23,C,.035)
 .ball('head',[0,1.45,-.03],[.258,.255,.24],P,.035)
 .ball('head',[0,1.40,.12],[.218,.203,.175],S,.025)
 .cone('armL',[.22,1.08,0],.115,[.38,.79,.13],.08,C,.035)
 .ball('handL',[.42,.76,.14],[.074,.070,.075],S,.016,false)
 .ball('handR',[-.52,1.03,.29],[.073,.078,.073],S,.016,false)
 .cone('legL',[.15,.55,0],.091,[.28,.25,.03],.08,N,.035)
 .cone('footL',[.28,.27,.03],.10,[.32,.075,.04],.10,K,.03)
 .ball('footL',[.32,.07,.11],[.115,.071,.165],K,.025);
 s.cone('armR',[-.22,1.08,0],.10,[-.42,.91,.19],.10,N,.025,false);
 s.cone('handR',[-.34,.92,.16],.14,[-.49,1.00,.27],.102,IV,.035,false);
 // Flequillo abundante y puntiagudo, como el pelo del boceto de 64 píxeles.
 s.orb('head',[-.015,1.57,.14],[.248,.128,.16],0x773cba,0,false,[0,0,-.12]);
 for(const [a,z,r,c] of [
  [[-.18,1.59,.18],[-.25,1.32,.25],.100,0x6a34a3],
  [[-.09,1.65,.21],[-.20,1.44,.32],.113,0x9b56c6],
  [[.02,1.64,.24],[-.10,1.43,.30],.106,0x8841b8],
  [[.09,1.62,.21],[.16,1.40,.31],.105,0x9b56c6],
  [[.18,1.58,.11],[.40,1.48,.04],.125,0x8841bc],
  [[.19,1.49,.07],[.40,1.32,-.02],.11,0x603493],
  [[.19,1.43,-.04],[.25,1.23,-.11],.095,0x7643b0],
  [[-.20,1.47,-.02],[-.23,1.26,.04],.09,0x58318f]
 ])s.spike('head',a,z,r,c,0,false,.64);
 for(const q of [-1,1]){
  s.orb('head',[q*.095,1.409,.281],[.047,.062,.025],K,0,false);
  s.orb('head',[q*.097,1.397,.302],[.027,.040,.014],0x8663bb,.22,false);
  s.orb('head',[q*.105,1.43,.315],[.013,.018,.009],0xffeafa,.65,false);
 }
 // Solapas oscuras y ribetes de oro, manga blanca acampanada y medallón frontal.
 tube(s,'chest',[0,1.10,0],[0,1.21,0],.211,N,.17);
 ring(s,'chest',[0,1.16,.01],.19,.015,G,Math.PI/2);
 gem(s,'chest',[.02,1.09,.205],.072,G,.18,[.95,1.18,.54]);
 gem(s,'chest',[.02,1.09,.25],.040,0xb395ed,.35,[.75,1,.47]);
 for(const q of [-1,1]){
  const arm=q>0?'armL':'armR',foot=q>0?'footL':'footR';
  panel(s,'chest',[[q*.19,1.13,.14],[q*.25,.95,.20],[q*.12,.72,.24],[q*.035,.91,.235]],[q*.14,.96,.29],C,G,[1,2]);
  s.orb(arm,[q*.24,1.08,-.01],[.15,.105,.14],P,0,false);
  bar(s,foot,[q*.30,.22,.115],[.15,.045,.15],G,-q*.19);
  bar(s,foot,[q*.32,.113,.18],[.16,.035,.15],0x67485a);
 }
 ring(s,'handR',[-.44,.96,.23],.113,.019,H,Math.PI/2,0,-.53);
 tube(s,'handL',[.38,.83,.10],[.42,.87,.10],.097,G);
 bar(s,'hips',[0,.65,.215],[.42,.068,.07],0x49332e);
 bar(s,'hips',[.11,.65,.265],[.145,.123,.038],G,-.17);
 bar(s,'hips',[.11,.65,.286],[.089,.075,.025],N,-.17);
 gem(s,'hips',[.11,.65,.305],.032,H,.13,[.75,1,.45]);
 gem(s,'hips',[.23,.57,.17],.049,G,0,[.65,1.4,.74]);
 // Dos faldones de paño, ángulos largos y bordados astrales, no una túnica redonda.
 panel(s,'hips',[[-.18,.65,.15],[-.03,.57,.23],[-.09,.22,.19],[-.39,.24,.07],[-.30,.46,.12]],[-.23,.43,.20],N,G,[2,3]);
 panel(s,'hips',[[.04,.64,.20],[.24,.65,.13],[.38,.29,.12],[.20,.12,.19],[.04,.42,.23]],[.19,.43,.26],C,G,[2,3,4]);
 // Capa extendida del boceto: lado derecho largo, tres capas afiladas y ribete real.
 s.cone('cape',[0,.98,-.13],.19,[.10,.42,-.24],.28,N,.03);
 panel(s,'cape',[[.12,1.07,-.15],[.40,.98,-.28],[.82,1.04,-.48],[.59,.69,-.47],[.35,.61,-.42],[.12,.80,-.26]],[.40,.84,-.23],P,G,[1,2,3]);
 panel(s,'cape',[[.12,.94,-.20],[.46,.78,-.34],[.78,.53,-.42],[.66,.35,-.51],[.38,.13,-.41],[.20,.40,-.35]],[.42,.52,-.30],C,H,[2,3,4]);
 panel(s,'cape',[[.02,.95,-.22],[.36,.74,-.36],[.54,.48,-.56],[.34,.13,-.52],[.08,.22,-.43]], [.21,.47,-.49],N,G,[2,3]);
 panel(s,'cape',[[-.16,1.03,-.20],[-.41,.74,-.26],[-.52,.40,-.32],[-.28,.49,-.40],[-.14,.26,-.37],[-.04,.75,-.29]],[-.24,.70,-.34],C,0x886532,[1,2,3]);
 for(const [x,y,z,r] of [[.43,.61,-.27,.049],[.57,.52,-.33,.038],[.36,.36,-.31,.036]])star(s,'cape',[x,y,z],r,H,.22);
 // Una constelación bordada en el reverso, visible desde atrás en las salas.
 const a=[.12,.66,-.48],d=[.25,.56,-.52],e=[.15,.43,-.50],f=[.32,.33,-.49];
 for(const [x,y] of [[a,d],[d,e],[e,f]])tube(s,'cape',x,y,.009,0x886532,.009,.12,5);
 for(const p of [a,d,e,f])gem(s,'cape',p,.028,H,.36,[1,1,.55]);
 // Hebillas y costuras sutiles en el paño frontal.
 for(const q of [-1,1]) {
   tube(s,'hips',[q*.16,.49,.225],[q*.25,.35,.20],.011,G,.01);
   gem(s,'chest',[q*.12,.97,.266],.022,G,.16,[.6,1,.50]);
 }
 // Sombrero bajo y ladeado; es un tocado de astrónomo, no un gorro de mago puntiagudo.
 const hat=(g,c,e=0)=>{g.rotateZ(-.27);g.rotateX(.10);g.translate(.035,1.69,-.035);s.geo('hat',g,c,e);};
 hat(new THREE.CylinderGeometry(.34,.335,.090,12).scale(1.13,1,.83),N);
 hat(new THREE.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI/2).scale(.316,.19,.253).translate(-.045,.04,-.015),P);
 hat(new THREE.CylinderGeometry(.30,.325,.043,14).translate(0,.026,0),0x6a4298);
 // Emblema de luna creciente y estrella grande en un lateral, como en el dibujo.
 crescent(s,'hat',[.153,1.805,.239],.106,H,-.43);
 star(s,'hat',[.287,1.782,.211],.088,H,.38,-.16);
 tube(s,'hat',[.05,1.70,.29],[.205,1.65,.27],.017,G,.015);
 tube(s,'hat',[.205,1.65,.27],[.355,1.64,.17],.017,G,.015);
 star(s,'hat',[-.13,1.77,-.20],.043,G,.25);
 // Esfera armilar más prominente, núcleo azul/violeta y armazón dorado pesado.
 const Q=[-.63,1.32,.30];
 s.orb('orb',Q,[.130,.130,.130],0x514bb1,.35,false);
 s.orb('orb',[-.65,1.355,.385],[.064,.066,.049],0xaaaaff,.7,false);
 gem(s,'orb',Q,.089,0xd3c5ff,.9);
 ring(s,'orb',Q,.194,.024,G,Math.PI*.5,0,.14,.12);
 ring(s,'orb',Q,.195,.024,H,0,Math.PI*.24,-.14,.22);
 ring(s,'orb',Q,.183,.017,G,Math.PI*.30,Math.PI*.50,.1,.15);
 for(let i=0;i<4;i++){const a=Math.PI/2*i;gem(s,'orb',[Q[0]+Math.cos(a)*.196,Q[1]+Math.sin(a)*.196,Q[2]],.048,G,.18,[.75,1.2,.78]);}
 tube(s,'handR',[-.52,1.005,.29],[-.58,1.123,.30],.032,G,.035);
 gem(s,'orb',[-.63,1.087,.30],.054,G,.1,[.78,1.24,.78]);
 geo=s.build(.028);return geo;
}
export function elio3D(){
 const m=rig(geometriaElio(),B,mat({},251));let t=0;
 m.pose=(dt,{accion=0}={})=>{t+=dt;const b=m.B,k=Math.sin(t*2.5);b.hips.position.y=b.hips.rest.y+k*.008;b.head.rotation.y=Math.sin(t*.8)*.055;b.hat.rotation.z=k*.025;b.cape.rotation.x=Math.sin(t*2.1)*.04;b.armR.rotation.x=-accion*.65+k*.025;b.orb.rotation.y=t*.85;b.orb.rotation.z=Math.sin(t*.7)*.15;b.orb.position.y=b.orb.rest.y+k*.025+accion*.10;};
 return m;
}
