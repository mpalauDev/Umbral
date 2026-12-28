// Prototipo de Doctor Vaho: reinterpreta su sprite original con geometría animable.
// No sustituye aún a ningún entrenador del juego.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, rig } from '../render/sculpt.js';
import { mat } from '../render/gfx.js';

const H = {
  root:[null,0,0,0], hips:['root',0,.61,0], chest:['hips',0,.96,0],
  head:['chest',0,1.3,0], armL:['chest',.23,1.08,0], handL:['armL',.42,.84,.12],
  armR:['chest',-.23,1.08,0], handR:['armR',-.42,.84,.23],
  legL:['hips',.13,.53,0], footL:['legL',.13,.22,0],
  legR:['hips',-.13,.53,0], footR:['legR',-.13,.22,0],
  cape:['chest',0,.92,-.22], pluma:['head',.28,1.85,-.06]
};
const C=0x302339, D=0x4c365d, L=0x765084, G=0x97816c, W=0xe6d6c3, F=0xb44bd8, K=0x1d1727;
const V=p=>new THREE.Vector3(...p);
function tube(s,b,a,z,r,col,r2=r,em=0,lados=8) {
  const A=V(a), Z=V(z), dir=Z.clone().sub(A);
  const g=new THREE.CylinderGeometry(r2,r,dir.length(),lados);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
  g.translate(...A.add(Z).multiplyScalar(.5).toArray()); s.geo(b,g,col,em);
}
function ring(s,b,p,r,t,c,rx=0,em=0) {
  const g=new THREE.TorusGeometry(r,t,5,16); g.rotateX(rx); g.translate(...p);s.geo(b,g,c,em);
}
function box(s,b,p,d,c,rz=0,em=0) {
  const g=new THREE.BoxGeometry(...d);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c,em);
}
let geo;
export function geometriaVaho() {
  if(geo) return geo;
  const s=new Sculpt(H);
  // Cabeza grande, cuerpo pequeño y botas: la misma escala de las personas de Umbral.
  s.cone('chest',[0,1.10,0],.17,[0,.65,0],.23,C,.055)
   .cone('hips',[0,.68,0],.235,[0,.44,0],.27,D,.04)
   .ball('head',[0,1.43,-.025],[.25,.25,.23],K,.03)
   .cone('armL',[.20,1.08,0],.12,[.37,.85,.10],.09,D,.04)
   .ball('handL',[.42,.82,.13],[.085,.085,.09],K,.02,false)
   .ball('handR',[-.42,.89,.26],[.085,.09,.09],K,.02,false)
   .cone('legL',[.13,.53,0],.10,[.13,.23,0],.09,K,.04)
   .cone('footL',[.13,.23,0],.10,[.13,.08,.04],.125,C,.03)
   .ball('footL',[.13,.075,.105],[.125,.075,.17],K,.03);
  // Abrigo de faldones largos, solapas y costuras.
  s.cone('cape',[0,.95,-.14],.19,[0,.36,-.22],.32,C,.045);
  for (const q of [-1,1]) {
    const b=q>0?'armL':'armR', hand=q>0?'handL':'handR', foot=q>0?'footL':'footR';
    s.leaf('chest',[q*.18,1.15,.12],[q*.06,.75,.24],.10,L,0,false,[0,0,1],G);
    s.leaf('hips',[q*.13,.68,.15],[q*.30,.22,.11],.13,D,0,false,[0,0,1],L);
    s.leaf('cape',[q*.18,.8,-.25],[q*.40,.12,-.36],.17,D,0,false,[0,0,1],L);
    s.leaf('cape',[q*.12,.88,-.30],[q*.19,.16,-.51],.19,C,0,false,[0,0,1],L);
    s.orb(b,[q*.24,1.10,-.01],[.15,.11,.14],D,0,false);
    s.leaf(b,[q*.21,1.15,.08],[q*.40,.98,-.015],.10,L,0,false,[0,0,1],G);
    tube(s,hand,[q*.39,.85,.11],[q*.40,.91,.16],.10,G,.095);
    box(s,foot,[q*.13,.15,.13],[.15,.04,.16],G);
  }
  // Hebilla y frascos sujetos al cinturón.
  box(s,'hips',[0,.65,.215],[.39,.075,.08],K);
  box(s,'hips',[0,.65,.265],[.105,.08,.035],G);
  box(s,'hips',[0,.65,.286],[.06,.043,.018],K);
  for (const q of [-1,1]) {
    s.orb('hips',[q*.21,.54,.18],[.055,.087,.055],q===1?0x9871b5:F,.32,false);
    tube(s,'hips',[q*.21,.6,.18],[q*.21,.65,.18],.035,G,.03);
  }
  // Máscara de médico: dos cuencas oscuras y pico de hueso curvado.
  s.orb('head',[0,1.45,.16],[.23,.205,.135],W,0,false);
  s.cone('head',[0,1.41,.22],.125,[0,1.35,.43],.083,W,.025,false)
   .cone('head',[0,1.35,.43],.073,[0,1.245,.49],.018,0xc3ac98,.012,false);
  for (const q of [-1,1]) {
    s.orb('head',[q*.105,1.48,.278],[.072,.068,.035],K,0,false,[0,q*.18,0]);
    s.orb('head',[q*.105,1.482,.303],[.037,.039,.017],0x492c5c,.15,false);
    s.orb('head',[q*.10,1.50,.319],[.012,.013,.008],0xd4a5e8,.5,false);
    s.spike('head',[q*.18,1.43,.16],[q*.15,1.32,.23],.06,0xc3ac98,0,false,.55);
  }
  // Sombrero ancho, asimétrico y desgastado, con banda lila y broche.
  const hat=(g,c)=>{g.rotateZ(-.12);g.rotateX(.10);g.translate(0,1.67,-.025);s.geo('head',g,c);};
  hat(new THREE.CylinderGeometry(.42,.46,.075,12).scale(1,1,.83),K);
  hat(new THREE.CylinderGeometry(.25,.32,.28,10).translate(0,.15,0),C);
  hat(new THREE.CylinderGeometry(.29,.32,.066,12).translate(0,.045,0),L);
  hat(new THREE.CylinderGeometry(.24,.25,.045,10).translate(0,.29,0),D);
  box(s,'head',[.225,1.72,.23],[.10,.09,.045],G,-.12);
  box(s,'head',[.225,1.72,.26],[.055,.045,.02],F,-.12,.4);
  // Las plumas moradas del sprite original.
  for(const [a,z,w,c] of [
    [[.23,1.76,-.07],[.61,2.13,-.06],.105,0x9660ad],
    [[.25,1.77,-.08],[.76,1.99,-.16],.11,0x71428e],
    [[.25,1.76,-.10],[.68,1.78,-.31],.10,0xb168bc]
  ]) s.leaf('pluma',a,z,w,c,0,false,[0,0,1],0xcf91da);
  // Brazo derecho levantado: el matraz de niebla es un objeto 3D, no una textura.
  s.cone('armR',[-.23,1.06,0],.12,[-.39,.88,.22],.09,C,.04,false);
  const P=[-.50,1.04,.34];
  s.orb('handR',P,[.135,.145,.13],0x5c286e,0,false);
  s.orb('handR',[-.50,1.012,.375],[.111,.101,.107],F,.9,false);
  tube(s,'handR',[-.50,1.12,.34],[-.50,1.26,.34],.048,0xc6a0d4,.045,.15);
  ring(s,'handR',[-.50,1.245,.34],.051,.012,W,Math.PI/2);
  tube(s,'handR',[-.50,1.25,.34],[-.50,1.30,.34],.039,0x93654d,.046);
  s.orb('handR',[-.54,1.084,.438],[.026,.041,.018],0xf5c4ff,.8,false);
  for(const q of [-1,1]){
    ring(s,"head",[q*.105,1.48,.296],.069,.009,G);
    for(let i=0;i<4;i++)s.leaf("cape",[q*.19,1.079-i*.112,-.099],[q*(.62-i*.047),.906-i*.216,-.39],.105,C,0,false,[0,0,1],L);
    for(let j=0;j<3;j++)s.orb("chest",[q*.054,.753+j*.092,.211],.019,G,.12,false);
  }
  geo=s.build(.029); return geo;
}
export function vaho3D() {
  const m=rig(geometriaVaho(),H,mat({},251));let t=0;
  m.pose=(dt,{accion=0}={})=>{
    t+=dt;const b=m.B,k=Math.sin(t*2.7);
    b.hips.position.y=b.hips.rest.y+k*.009;
    b.head.rotation.y=Math.sin(t*.85)*.065;
    b.cape.rotation.x=.035*Math.sin(t*2.1);
    b.pluma.rotation.z=.055*Math.sin(t*2.5);
    b.armR.rotation.x=-accion*.65+k*.04;
    b.handR.rotation.z=-accion*.25;
  };
  return m;
}
