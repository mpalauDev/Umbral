import { CylinderGeometry, TorusGeometry, BoxGeometry } from '../vendor/three.module.min.js';

export const kami = new Set(['kohana','gonta','hayate','mikage']);
export function esculpeKami(s,id) {
  const tinta=0x291537, violeta=0x562665, oro=0xffbc53, marfil=0xffedc4, rojo=0xbd2831;
  const H='head', C='chest', B='body';
  const luz={kohana:0xff559b,gonta:0xff932d,hayate:0x47ffcd,mikage:0xeb63ff}[id];
  const aro=(b,x,y,z,r,c,t=.055)=>s.geo(b,new TorusGeometry(r,t,6,32).translate(x,y,z),c);
  const palo=(b,a,d,r,c)=>s.cone(b,a,r,d,r,c,.02,false);
  const farol=(b,x,y,z)=>{
    palo(b,[x,y,z],[x,y-.45,z],.032,oro);
    s.geo(b,new CylinderGeometry(.16,.16,.29,8).translate(x,y-.43,z),luz,.9);
    for(const dy of [.26,.6]) s.orb(b,[x,y-dy,z],[.2,.06,.2],tinta);
  };
  if(id==='kohana'){
    s.ball(B,[0,1.37,-.3],[.85,.89,1.42],tinta).ball(C,[0,1.78,.65],[.78,.85,.7],violeta);
    s.orb(H,[0,2.4,1.1],[.71,.69,.56],marfil);
    for(const q of [-1,0,1]){
      const x=q*1.41,y=q?3.2:3.85;
      s.cone(B,[0,1.3,-1],.29,[x, y-.5,-1.36],.45,violeta,.26);
      s.orb(B,[x,y,-1.31],[.58,.81,.56],0xffadb8);
      s.spike(B,[x,y+.15,-1.3],[x+.34,y+1.16,-1.3],.53,luz,.35,false,1,marfil);
    }
    for(const q of [-1,1]){
      for(const z of [-1,.87]){
        const x=q*(z<0?.91:.58);
        palo(B,[x*.69,1.4,z],[x,.29,z+.24],.24,tinta);
        s.orb(B,[x,.23,z+.37],[.35,.22,.46],violeta);
        for(const dx of [-.16,0,.16]) s.orb(B,[x+dx,.18,z+.76],.08,oro);
      }
      s.spike(H,[q*.42,2.74,1],[q*.76,3.57,.96],.35,marfil);
      s.spike(H,[q*.43,2.8,1.23],[q*.71,3.39,1.13],.19,rojo);
      s.spike(H,[q*.18,2.39,1.65],[q*.61,2.61,1.46],.092,rojo);
      farol(C,q*.87,1.96,.97);
    }
    s.orb(H,[0,2.78,1.59],[.085,.21,.08],rojo).orb(H,[0,2.13,1.64],.105,tinta);
    s.orb(C,[0,1.88,.75],[.89,.14,.82],rojo);
  } else if(id==='gonta'){
    s.ball(B,[0,1.77,0],[1.53,1.55,1.22],0x8e2436);
    aro(C,0,2.39,-.6,1.5,oro,.16);
    for(const y of [.91,2.91]){
      s.geo(B,new CylinderGeometry(1.48,1.48,.21,32).translate(0,y,0),oro);
      for(let j=0;j<20;j++) s.orb(B,[1.47*Math.sin(j*.314),y,1.47*Math.cos(j*.314)],.076,tinta);
    }
    s.orb(H,[0,2.69,1.23],[.76,.7,.42],rojo).orb(H,[0,2.44,1.61],[.5,.18,.1],tinta);
    for(const q of [-1,1]){
      s.orb(B,[q*1.04,.4,.58],[.6,.37,.73],tinta);
      s.orb(H,[q*.29,2.8,1.66],[.17,.085,.076],oro,.85,false,[0,0,q*.38]);
      for(const y of [2.28,3.14]) s.spike(H,[q*.43,y,1.63],[q*.57,y+.38,1.69],.12,marfil);
      const b=q>0?'armL':'armR';
      palo(b,[q*1.08,1.84,.15],[q*1.64,2.52,.68],.39,tinta);
      s.orb(b,[q*1.65,2.57,.74],.45,violeta);
      palo(b,[q*1.96,1.69,.84],[q*1.13,3.91,.73],.09,oro);
      s.orb(b,[q*1.13,3.91,.73],.35,oro).orb(b,[q*1.13,3.91,.73],[.21,.38,.38],rojo);
      farol(b,q*1.97,1.73,.85);
    }
  } else if(id==='hayate'){
    s.ball(C,[0,2.45,.1],[.79,1.01,.76],tinta);
    s.geo(H,new CylinderGeometry(.09,1.27,.55,16).translate(0,3.69,.65),oro);
    s.orb(H,[0,3.24,.76],[.5,.47,.44],tinta);
    s.spike(H,[0,3.13,1.06],[0,2.76,2.12],.21,rojo);
    for(const q of [-1,1]){
      s.orb(H,[q*.21,3.21,1.21],.068,luz,1);
      palo(B,[q*.26,1.97,0],[q*.41,.24,.1],.105,oro);
      for(let j=-1;j<=1;j++) s.spike(B,[q*.41,.22,.1],[q*.41+j*.34,.07,.85],.097,marfil);
      for(let j=0;j<7;j++) s.spike(q>0?'armL':'armR',[q*.51,2.77-j*.13,.09],[q*(2.28-j*.21),.98-j*.12,.34],.34,j%2?tinta:0x273150,0,false,.46,0x269382);
    }
    for(let i=-2;i<=2;i++) s.spike('handL',[1.45,1.4,1],[1.45+i*.41,2.84-Math.abs(i)*.19,1],.23,0x16b18b,.45,false,.42,luz);
    farol(C,-1.26,2.36,.98);
  } else {
    for(let i=0;i<38;i++){
      const a=i*.34,r=1.38-i*.025;
      s.orb(B,[Math.sin(a)*r,.47+i*.039,Math.cos(a)*r],[.51,.45,.51],i%6?violeta:0x854ca1);
    }
    s.cone(C,[0,1.38,0],.49,[-.54,2.44,.14],.45,violeta,.19)
     .cone(C,[-.54,2.44,.14],.45,[0,3.36,.69],.34,violeta,.18);
    s.orb(H,[0,3.48,.87],[.62,.56,.63],marfil).orb(H,[0,3.21,1.45],[.36,.27,.68],marfil);
    for(const q of [-1,1]){
      s.orb(H,[q*.34,3.52,1.36],[.16,.09,.11],tinta);
      s.spike(H,[q*.32,3.8,.74],[q*.97,4.74,.01],.21,marfil);
      for(let i=0;i<4;i++) s.spike(H,[q*.37,3.77-i*.18,.55],[q*(.9+i*.19),4.47-i*.38,-.6],.3,violeta,.2,false,1,luz);
      aro(H,q*.62,3.19,1.89,.33,oro,.031);
      palo(B,[q*.98,1.19,-.84],[q*.98,2.73,-.84],.09,rojo);
      farol(B,q*1.55,2.68,-.84);
    }
    for(const y of [2.4,2.78]) s.geo(B,new BoxGeometry(3.55,.14,.27).translate(0,y,-.84),rojo);
  }
  const y={kohana:1.41,gonta:1.67,hayate:2.48,mikage:2.31}[id];
  for(const q of [-1,0,1]) s.orb(C,[q*.18-(id==='mikage'?.48:0),y,id==='kohana'?1.45:id==='gonta'?1.22:id==='mikage'?.6:.86],[.055,q?.15:.27,.065],luz,1);
}
