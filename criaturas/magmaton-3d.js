// Prototipo nativo de Magmatón, basado en el sprite original 36 del mod de ejemplo.
// No se registra en combate: la selección del modelo queda pendiente de aprobación.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, rig } from '../render/sculpt.js';
import { mat } from '../render/gfx.js';
const B={root:[null,0,0,0],hips:['root',0,1.08,0],chest:['hips',0,1.75,0],head:['chest',0,2.4,.15],jaw:['head',0,2.35,.4],armL:['chest',.55,2.02,.04],handL:['armL',.86,1.2,.25],armR:['chest',-.55,2.02,.04],handR:['armR',-.86,1.2,.25],legL:['hips',.36,1.05,0],footL:['legL',.44,.35,.04],legR:['hips',-.36,1.05,0],footR:['legR',-.44,.35,.04],tail:['hips',0,.93,-.35],tail2:['tail',0,.62,-.90],flameL:['chest',.63,2.1,-.28],flameR:['chest',-.63,2.1,-.28]};
const COAL=0x291e34, DARK=0x3e2d42, ROCK=0x5b4653, LIGHT=0x876b6a, LAVA=0xe95320, HOT=0xffa32d, GOLD=0xffe075, BONE=0xdac0a2;
function gem(s,b,p,r,scale,c,em=0,rz=0){const g=new THREE.IcosahedronGeometry(r,0);g.scale(...scale);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c,em);}
function plate(s,b,p,w,h,d,c,rz=0,em=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateZ(rz);g.translate(...p);s.geo(b,g,c,em);}
function tube(s,b,a,z,r,c,r2=r,em=0){const A=new THREE.Vector3(...a),Z=new THREE.Vector3(...z),v=Z.clone().sub(A);const g=new THREE.CylinderGeometry(r2,r,v.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...A.add(Z).multiplyScalar(.5).toArray());s.geo(b,g,c,em);}
let geo;
export function geometriaMagmaton(){
 if(geo)return geo;
 const s=new Sculpt(B);
 // Anatomía: torso de roca volcánica, brazos macizos y piernas digitígradas.
 s.ball('hips',[0,1.15,0],[.47,.38,.35],LAVA,.06)
 .ball('chest',[0,1.72,.02],[.64,.62,.40],LAVA,.08)
 .cone('chest',[0,1.94,.04],.47,[0,2.31,.07],.29,DARK,.08)
 .ball('head',[0,2.49,.12],[.36,.37,.31],COAL,.045)
 .cone('head',[0,2.5,.24],.22,[0,2.42,.55],.15,DARK,.025,false)
 .cone('jaw',[0,2.32,.19],.20,[0,2.28,.53],.125,ROCK,.025,false)
 .cone('armL',[.50,2.01,0],.28,[.77,1.55,.02],.22,LAVA,.05)
 .cone('handL',[.78,1.53,.03],.26,[.94,1.19,.25],.28,DARK,.043)
 .ball('handL',[.95,1.15,.26],[.31,.27,.25],DARK,.032)
 .cone('legL',[.30,1.12,-.02],.26,[.46,.63,.03],.22,LAVA,.05)
 .cone('footL',[.45,.64,.04],.23,[.46,.18,.13],.22,DARK,.035)
 .ball('footL',[.46,.15,.25],[.29,.17,.33],COAL,.035);
 // Caparazón de placas de obsidiana y canales de lava entre ellas.
 for(const q of [-1,1]){
  const arm=q>0?'armL':'armR',hand=q>0?'handL':'handR',leg=q>0?'legL':'legR',foot=q>0?'footL':'footR',flame=q>0?'flameL':'flameR';
  for(const [x,y,z,rx,ry,rz,a] of [[.33,1.95,.32,.31,.26,.17,-.28],[.30,1.61,.39,.27,.24,.14,.12],[.25,1.35,.29,.26,.18,.15,-.1],[.35,1.12,.25,.24,.20,.14,.25]])gem(s,'chest',[q*x,y,z],1,[rx,ry,rz],DARK,0,q*a);
  gem(s,arm,[q*.64,2.02,.03],1,[.39,.31,.32],ROCK,0,q*.18);
  gem(s,arm,[q*.70,1.80,.18],1,[.26,.24,.20],COAL);
  gem(s,arm,[q*.79,1.66,.08],1,[.28,.20,.23],ROCK,0,q*.18);
  gem(s,hand,[q*.93,1.43,.18],1,[.30,.24,.27],ROCK,0,q*.25);
  for(let i=0;i<3;i++){gem(s,hand,[q*(.77+.15*i),1.19,.42],1,[.091,.15,.11],LIGHT,0,q*.12);gem(s,hand,[q*(.77+.15*i),1.02,.41],1,[.09,.075,.09],COAL);}
  gem(s,leg,[q*.36,.99,.14],1,[.27,.28,.22],ROCK,0,q*.29);
  gem(s,leg,[q*.47,.73,.18],1,[.28,.25,.23],COAL,0,-q*.1);
  gem(s,foot,[q*.47,.43,.20],1,[.25,.25,.20],ROCK);
  for(let j=0;j<3;j++){const x=q*(.27+j*.18);s.spike(foot,[x,.17,.40],[x,.055,.61],.095,BONE,0,false,.82);}
  // Eruptive dorsal spikes, shoulders and horns curl outward then up.
  s.spike(arm,[q*.60,2.13,-.09],[q*.93,2.51,-.14],.17,COAL,0,false,.75);
  s.spike(arm,[q*.78,1.99,-.11],[q*1.03,2.17,-.19],.13,ROCK,0,false,.72);
  tube(s,'head',[q*.22,2.69,.06],[q*.44,2.91,.01],.16,ROCK,.14);
  tube(s,'head',[q*.44,2.91,.01],[q*.49,3.18,-.07],.14,COAL,.09);
  s.spike('head',[q*.49,3.16,-.07],[q*.32,3.46,-.15],.105,COAL,0,false,.85);
  tube(s,'head',[q*.31,2.80,.05],[q*.40,2.89,.02],.15,LAVA,.14,.55);
  // Raised eyebrow, glowing eye, cheek and tusk.
  s.orb('head',[q*.16,2.54,.375],[.105,.075,.065],0x211827,0,false);
  s.orb('head',[q*.16,2.54,.425],[.065,.033,.024],GOLD,.95,false,[0,0,-q*.29]);
  s.leaf('head',[q*.06,2.63,.40],[q*.30,2.68,.22],.075,ROCK,0,false,[0,0,1],LIGHT);
  s.spike('jaw',[q*.18,2.28,.42],[q*.23,2.45,.51],.054,BONE,0,false,.8);
  s.spike('head',[q*.18,2.45,.48],[q*.19,2.33,.53],.046,BONE,0,false,.8);
  // Molten fire plumes form an asymmetrical crown around the shoulders.
  for(const [x,y,z,X,Y,Z,r] of [[.62,2.10,-.27,.83,2.84,-.35,.22],[.81,2.05,-.36,1.03,2.58,-.26,.15],[.51,2.37,-.35,.62,3.02,-.40,.17],[.63,1.46,-.36,.88,2.04,-.48,.13]]){
   s.spike(flame,[q*x,y,z],[q*X,Y,Z],r,LAVA,.65,false,.83,HOT);
   s.spike(flame,[q*x,y+.02,z+.04],[q*(x+(X-x)*.67),y+(Y-y)*.70,Z+.04],r*.62,HOT,.9,false,.83,GOLD);
  }
  // Fire lines across forearms and lower limbs, laid into the armour.
  tube(s,arm,[q*.78,1.96,.28],[q*.86,1.78,.27],.034,HOT,.025,.75);
  tube(s,leg,[q*.23,1.01,.31],[q*.40,.87,.31],.036,HOT,.025,.75);
 }
 // Central chest and segmented belly are the furnace behind the obsidian.
 s.orb('chest',[0,1.88,.41],[.18,.19,.075],HOT,1,false);
 gem(s,'chest',[0,1.92,.47],.13,[1,1.25,.5],GOLD,1);
 for(let i=0;i<5;i++){const y=1.60-i*.14;plate(s,'chest',[0,y,.40-i*.019],.24-i*.015,.105,.055,ROCK,i%2?.13:-.13);}
 for(const q of [-1,1]){tube(s,'chest',[q*.05,1.88,.49],[q*.28,1.76,.49],.026,HOT,.018,.8);tube(s,'chest',[q*.28,1.76,.49],[q*.36,1.63,.48],.026,LAVA,.018,.7);}
 s.orb('head',[0,2.40,.525],[.12,.030,.024],K(),0,false);
 // Tail curls back, armored in successive plates, with a furnace at the tip.
 s.cone('tail',[0,.97,-.28],.26,[0,.64,-.83],.21,ROCK,.06,false)
 .cone('tail2',[0,.64,-.83],.20,[.54,.52,-1.23],.15,COAL,.04,false)
 .cone('tail2',[.54,.52,-1.23],.15,[.78,.78,-1.28],.07,DARK,.04,false);
 for(let i=0;i<4;i++){const x=i*.17,z=-.85-i*.13;s.spike('tail2',[x,.67,z],[x,.91,z-.15],.105,ROCK,0,false,.7,HOT);}
 s.spike('tail2',[.61,.60,-1.25],[.86,1.14,-1.30],.18,LAVA,.65,false,.8,HOT);
 s.spike('tail2',[.66,.67,-1.23],[.76,1.03,-1.25],.10,HOT,.9,false,.75,GOLD);
 // Back armour and magma spine.
 for(let i=0;i<5;i++){const y=2.18-i*.28;gem(s,'chest',[0,y,-.35],1,[.30,.18,.20],COAL);s.spike('chest',[0,y,-.36],[0,y+.12,-.69],.14,ROCK,0,false,.8,HOT);}
 geo=s.build(.037);return geo;
}
function K(){return 0x190f1e;}
export function magmaton3D(){
 const m=rig(geometriaMagmaton(),B,mat({},20));let t=0;
 m.pose=(dt,{ataque=0}={})=>{t+=dt;const b=m.B,k=Math.sin(t*2);b.hips.position.y=b.hips.rest.y+k*.018;b.chest.rotation.x=k*.025-ataque*.18;b.head.rotation.x=-ataque*.20;b.armL.rotation.x=-ataque*.9+k*.035;b.armR.rotation.x=-ataque*1.1-k*.035;b.jaw.rotation.x=ataque*.23;b.tail2.rotation.y=Math.sin(t*1.4)*.14;b.flameL.rotation.z=k*.05;b.flameR.rotation.z=-k*.05;};return m;
}
