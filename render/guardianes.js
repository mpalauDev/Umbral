import * as T from '../vendor/three.module.min.js';

// Los adornos se sueldan a los huesos del guardián original antes de esculpirlo.
export function adorna(s, id, luz) {
  const H = 'head', coral = id === 'nacar', corteza = 0x784735;
  const rama = (a,b,r,c) => s.cone(H,a,r,b,r*.64,c,.035,true);
  if (id === 'zarzal' || coral) {
    const c = coral ? 0x27beb7 : corteza;
    rama([.18,3.32,.7],[.78,3.92,.56],.13,c);
    rama([.78,3.92,.56],[1.45,3.98,.7],.11,c);
    rama([1.45,3.98,.7],[1.78,4.35,.72],.085,c);
    rama([.78,3.92,.56],[.62,4.57,.48],.1,c);
    rama([.66,4.32,.5],[1.04,4.61,.53],.07,c);
    rama([1.22,3.95,.65],[1.26,4.34,.66],.07,c);
    for (const p of [[1.78,4.35,.72],[.62,4.57,.48],[1.04,4.61,.53],[1.26,4.34,.66]])
      s.orb(H,p,coral?[.09,.1,.09]:[.16,.11,.08],luz,.35,true);
    if (coral) {
      for(let i=0;i<4;i++) s.spike('foreL',[1.28,1.8-i*.15,.35],[2.12-i*.1,1.3-i*.24,.34],.19,i%2?0x648eca:0x9567b8,0,true,.55,luz);
      s.geo('root',new T.TorusGeometry(1.43,.045,5,32).rotateX(Math.PI/2).translate(0,.14,-.27),luz,.7);
    } else {
      for (let i=0;i<5;i++) {
        s.orb('armL',[.62+i*.115,2.7-i*.094,.22],[.34,.32,.45],i%2?0x74952c:0x486925,0,true);
        s.spike('foreL',[1.31,1.14+i*.13,.76-i*.08],[1.73,1.45+i*.14,.83-i*.09],.13,corteza,0,true,1,0xace444);
      }
    }
  } else if (id === 'brasal') {
    for(let i=0;i<11;i++) {
      const t=i*.32;
      s.orb(H,[.86-.65*Math.cos(t),3.49+.72*Math.sin(t),.67],[.21,.22,.21],i>7?0xe45124:0x39263e,.05,true);
    }
    for(const q of [-1,1]) for(let i=0;i<5;i++) {
      const p=[q*(1.04+.105*Math.min(i,3)),2.42-i*.34,.24+i*.15];
      const b=(i<2?'arm':'fore')+(q>0?'L':'R');
      s.geo(b,new T.DodecahedronGeometry(.47).translate(...p),i%2?0x453951:0x342c44);
      s.geo(b,new T.CylinderGeometry(.41,.41,.075,8).translate(p[0],p[1]-.16,p[2]),luz,.95);
    }
  } else if (id === 'eclipse') {
    const c=0x291937;
    rama([.18,3.31,.68],[1.44,3.98,.7],.23,c);
    rama([1.44,3.98,.7],[1.58,4.47,.65],.17,c);
    s.spike(H,[1.58,4.47,.65],[1.19,4.98,.62],.13,c,0,true);
    s.geo(H,new T.SphereGeometry(.57,16,10).translate(0,4.49,.62),0x150d23);
    s.geo(H,new T.TorusGeometry(.61,.057,6,36).translate(0,4.49,.67),luz,1);
    for(const q of [-1,1]) for(const y of [1.32,1.67])
      s.geo(q>0?'foreL':'foreR',new T.CylinderGeometry(.295,.295,.13,10).rotateZ(q*.36).translate(q*1.3,y,.66-(y-1.32)*.6),0xae54ba,.22);
  }
}
