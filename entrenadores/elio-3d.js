// Elio (orbita): astrónomo errante del catálogo original de Umbral.
// Prototipo de malla, todavía no conectado a los encuentros.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, rig } from '../render/sculpt.js';
import { mat } from '../render/gfx.js';
const B={root:[null,0,0,0],hips:['root',0,.61,0],chest:['hips',0,.96,0],head:['chest',0,1.30,0],armL:['chest',.22,1.08,0],handL:['armL',.42,.84,.10],armR:['chest',-.22,1.08,0],handR:['armR',-.42,.90,.20],legL:['hips',.12,.52,0],footL:['legL',.12,.24,0],legR:['hips',-.12,.52,0],footR:['legR',-.12,.24,0],cape:['chest',0,.96,-.16],hat:['head',0,1.62,0],orb:['handR',-.53,1.19,.28]};
const N=0x291e47,C=0x3b295e,P=0x65439d,L=0x9670d5,G=0xd7ae58,H=0xffe6a3,S=0xf0d5b9,K=0x281e36;
function tube(s,b,a,z,r,c,r2=r,em=0,lados=8){const A=new THREE.Vector3(...a),Z=new THREE.Vector3(...z),d=Z.clone().sub(A);const g=new THREE.CylinderGeometry(r2,r,d.length(),lados);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...A.add(Z).multiplyScalar(.5).toArray());s.geo(b,g,c,em);}
function ring(s,b,p,r,t,c,rx=0,ry=0,rz=0,em=0,lados=18){const g=new THREE.TorusGeometry(r,t,5,lados);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c,em);}
function gem(s,b,p,r,c,em=0,scale=[1,1,1]){const g=new THREE.OctahedronGeometry(r);g.scale(...scale);g.translate(...p);s.geo(b,g,c,em);}
function bar(s,b,p,d,c,rz=0){const g=new THREE.BoxGeometry(...d);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c);}
function star(s,b,p,r,col=G,em=.2,angle=0){const sh=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2+angle,rr=i%2?r*.42:r;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?sh.lineTo(x,y):sh.moveTo(x,y);}sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:.014,bevelEnabled:false});g.translate(...p);s.geo(b,g,col,em);}
let geo;
export function geometriaElio(){
 if(geo)return geo;
 const s=new Sculpt(B);
 // Proporciones chibi del original: cabeza amplia, túnica corta, piernas compactas.
 s.cone('chest',[0,1.10,0],.17,[0,.64,0],.23,N,.05)
 .cone('hips',[0,.69,0],.235,[0,.43,0],.27,C,.04)
 .ball('head',[0,1.43,-.04],[.265,.27,.25],P,.04)
 .ball('head',[0,1.40,.10],[.222,.205,.185],S,.028)
 .cone('armL',[.21,1.07,0],.12,[.37,.84,.10],.106,C,.035)
 .ball('handL',[.42,.79,.13],[.075,.075,.08],S,.018,false)
 .ball('handR',[-.42,.93,.25],[.075,.078,.079],S,.018,false)
 .cone('legL',[.12,.48,0],.09,[.12,.23,0],.08,N,.04)
 .cone('footL',[.12,.25,0],.098,[.12,.08,.04],.10,K,.03)
 .ball('footL',[.12,.075,.095],[.11,.075,.16],K,.025);
 s.cone('armR',[-.21,1.07,0],.12,[-.37,.89,.23],.11,C,.035,false);
 // Cabello lila, mechones asimétricos, ojos y expresión.
 s.orb('head',[0,1.56,.16],[.235,.105,.15],L,0,false);
 for(const [x,y,z,X,Y,Z,r,c] of [[-.17,1.56,.19,-.22,1.30,.26,.085,P],[-.07,1.59,.23,-.14,1.40,.30,.075,L],[.055,1.60,.23,.015,1.37,.31,.078,0xa784dc],[.14,1.58,.22,.21,1.35,.24,.065,P]])s.spike('head',[x,y,z],[X,Y,Z],r,c,0,false,.53);
 for(const q of [-1,1]){
  s.orb('head',[q*.097,1.40,.271],[.043,.061,.025],K,0,false);
  s.orb('head',[q*.10,1.393,.294],[.025,.034,.013],0x7253b3,.25,false);
  s.orb('head',[q*.108,1.422,.305],[.012,.013,.008],0xfff0de,.5,false);
  s.orb('head',[q*.15,1.335,.253],[.030,.015,.020],0xe8a29e,0,false);
  s.spike('head',[q*.18,1.52,-.005],[q*.20,1.24,.015],.11,P,0,false,.85);
 }
 // Cuello de astrónomo y cierre dorado.
 tube(s,'chest',[0,1.10,0],[0,1.20,0],.23,P,.19);ring(s,'chest',[0,1.145,.01],.224,.019,G,Math.PI/2);
 gem(s,'chest',[0,1.06,.22],.066,H,.3,[.9,1.2,.46]);
 for(const q of [-1,1]){
  const arm=q>0?'armL':'armR',hand=q>0?'handL':'handR',foot=q>0?'footL':'footR';
  s.leaf('chest',[q*.21,1.09,.12],[q*.07,.76,.22],.12,P,0,false,[0,0,1],G);
  s.orb(arm,[q*.24,1.08,-.01],[.14,.11,.14],P,0,false);
  s.leaf(arm,[q*.18,1.16,.06],[q*.39,.98,.12],.095,L,0,false,[0,0,1],G);
  ring(s,hand,[q*.397,q>0?.85:.91,q>0?.11:.22],.109,.021,G,Math.PI/2,0,q*.18);
  bar(s,foot,[q*.12,.16,.12],[.16,.04,.16],G);
 }
 bar(s,'hips',[0,.65,.22],[.42,.075,.07],K);
 bar(s,'hips',[0,.65,.269],[.10,.09,.035],G);
 gem(s,'hips',[0,.65,.29],.042,0x9b67d2,.25,[1,1,.4]);
 // Abrigo, bordes y cola de capa angular del sprite.
 s.cone('cape',[0,.97,-.12],.20,[0,.38,-.24],.30,C,.04);
 for(const q of [-1,1]){
  s.leaf('hips',[q*.10,.62,.18],[q*.26,.19,.15],.14,P,0,false,[0,0,1],G);
  s.leaf('cape',[q*.18,.90,-.22],[q*.57,.49,-.41],.20,P,0,false,[0,0,1],G);
  s.leaf('cape',[q*.15,.80,-.28],[q*.48,.18,-.46],.21,C,0,false,[0,0,1],G);
  s.leaf('cape',[q*.12,.78,-.31],[q*.20,.09,-.48],.17,N,0,false,[0,0,1],L);
  tube(s,'cape',[q*.25,.79,-.26],[q*.48,.55,-.39],.021,G,.018);
  tube(s,'cape',[q*.48,.55,-.39],[q*.35,.46,-.43],.021,G,.018);
  tube(s,'cape',[q*.35,.46,-.43],[q*.55,.36,-.46],.021,G,.018);
  star(s,'cape',[q*.25,.55,-.46],.048,G,.1);
 }
 // Sombrero de mago plegado, borde metálico y constelaciones.
 const hat=(g,c,e=0)=>{g.rotateZ(-.13);g.translate(0,1.65,-.035);s.geo('hat',g,c,e);};
 hat(new THREE.CylinderGeometry(.40,.44,.066,14).scale(1,1,.85),N);
 hat(new THREE.TorusGeometry(.416,.019,5,20).rotateX(Math.PI/2).scale(1,1,.85),G,.12);
 hat(new THREE.CylinderGeometry(.23,.30,.19,12).translate(0,.12,0),P);
 hat(new THREE.CylinderGeometry(.14,.235,.17,12).translate(.025,.28,-.015),C);
 tube(s,'hat',[.02,1.98,-.055],[.23,2.06,-.075],.15,P,.104);
 s.spike('hat',[.23,2.06,-.075],[.40,1.87,-.105],.109,P,0,false,.82);
 hat(new THREE.CylinderGeometry(.295,.31,.052,14).translate(0,.045,0),G);
 star(s,'hat',[.21,1.83,.21],.084,H,.48,.25);
 star(s,'hat',[-.12,1.99,.13],.038,G,.4);
 star(s,'hat',[.18,1.89,-.24],.048,G,.4);
 // Esfera armilar dorada: el objeto icónico de Elio, suspendido en su mano.
 const Q=[-.53,1.19,.28];
 s.orb('orb',Q,[.109,.109,.109],0x59368e,.38,false);
 gem(s,'orb',Q,.076,0xdbbcff,.96);
 ring(s,'orb',Q,.171,.020,G,Math.PI*.42,0,.17,.22);
 ring(s,'orb',Q,.163,.019,H,0,Math.PI*.40,-.35,.26);
 ring(s,'orb',Q,.164,.015,G,Math.PI*.62,Math.PI*.23,.1,.15);
 for(let i=0;i<4;i++){const a=Math.PI/2*i+.4;gem(s,'orb',[Q[0]+Math.cos(a)*.172,Q[1]+Math.sin(a)*.172,Q[2]],.031,H,.35);}
 gem(s,'handR',[-.44,1.005,.27],.034,G,.25);
 geo=s.build(.028);return geo;
}
export function elio3D(){
 const m=rig(geometriaElio(),B,mat({},251));let t=0;
 m.pose=(dt,{accion=0}={})=>{t+=dt;const b=m.B,k=Math.sin(t*2.5);b.hips.position.y=b.hips.rest.y+k*.008;b.head.rotation.y=Math.sin(t*.8)*.055;b.hat.rotation.z=k*.025;b.cape.rotation.x=Math.sin(t*2.1)*.04;b.armR.rotation.x=-accion*.65+k*.025;b.orb.rotation.y=t*.85;b.orb.rotation.z=Math.sin(t*.7)*.15;b.orb.position.y=b.orb.rest.y+k*.025+accion*.10;};
 return m;
}
