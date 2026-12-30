// Portadores originales: esculturas para el esqueleto compartido de la farolera.
// Todas las piezas están ligadas a sus huesos; no cambian la altura física ni el alcance.
import * as THREE from '../vendor/three.module.min.js';

const V = (p) => new THREE.Vector3(...p);
function tramo(s, b, a, z, r, color, em = 0, r2 = r, lados = 8) {
  const A = V(a), Z = V(z), d = Z.clone().sub(A);
  const g = new THREE.CylinderGeometry(r2, r, d.length(), lados);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(...A.add(Z).multiplyScalar(.5).toArray()); s.geo(b, g, color, em);
}
function anillo(s, b, p, r, t, color, em = 0, rx = 0, ry = 0, lados = 16) {
  const g = new THREE.TorusGeometry(r, t, 5, lados);
  g.rotateX(rx); g.rotateY(ry); g.translate(...p); s.geo(b, g, color, em);
}
function placa(s, b, p, w, h, d, col, em = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateZ(rz); g.translate(...p); s.geo(b, g, col, em);
}
function diamante(s, b, p, r, col, em = 0, scale = [1, 1, 1]) {
  const g = new THREE.OctahedronGeometry(r); g.scale(...scale); g.translate(...p);
  s.geo(b, g, col, em);
}
const oro = 0xe9b947, bronce = 0xa97740;
const P = [-.36, 1.38, .42];
function jaula(s, m, l, forma = 'cilindro') {
  const [x,y,z] = P;
  if (forma === 'semilla' || forma === 'orbe' || forma === 'abismo') {
    const r = forma === 'semilla' ? .105 : .116;
    s.orb('lamp', P, [r, forma === 'semilla' ? .15 : .12, r], l[0], 1, false);
    diamante(s, 'lamp', [x, y, z + .07], .07, l[1], 1);
    for (let i=0;i<4;i++) anillo(s,'lamp',P,r+.012,.013,m,0,0,i*Math.PI/4);
    if(forma==='orbe') { anillo(s,'lamp',P,.174,.017,m,.25,Math.PI*.42); anillo(s,'lamp',P,.175,.012,m,.15,-Math.PI*.36,Math.PI*.31); }
  } else if (forma === 'reloj') {
    tramo(s,'lamp',[x,y-.12,z],[x,y,z],.085,l[0],1,.018,8);
    tramo(s,'lamp',[x,y,z],[x,y+.12,z],.018,l[1],1,.085,8);
    for (let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4; const dx=Math.cos(a)*.1,dz=Math.sin(a)*.1;tramo(s,'lamp',[x+dx,y-.145,z+dz],[x+dx,y+.145,z+dz],.012,m);}
  } else {
    const r=forma==='horno'?.11:.087;
    tramo(s,'lamp',[x,y-.105,z],[x,y+.105,z],r,l[0],1,r,6);
    for(let i=0;i<6;i++){const a=i*Math.PI/3,dx=Math.cos(a)*(r+.012),dz=Math.sin(a)*(r+.012);tramo(s,'lamp',[x+dx,y-.13,z+dz],[x+dx,y+.13,z+dz],forma==='horno'?.019:.012,m);}
    if(forma==='horno') placa(s,'lamp',[x,y,z+r+.012],.18,.042,.022,m);
    if(forma==='eclipse') diamante(s,'lamp',[x,y-.18,z],.06,m,0,[.65,1.3,.65]);
  }
  tramo(s,'lamp',[x,y+.12,z],[x,y+.16,z],.12,m,0,.07,8);
  tramo(s,'lamp',[x,y-.145,z],[x,y-.11,z],.09,m,0,.12,8);
  tramo(s,'lamp',[x,y+.15,z],[x,1.62,z],.023,m);
}
function hombreras(s, base, borde, puntas = false) {
  s.orb('armL',[.247,1.08,.015],[.145,.105,.15],base,0,true);
  s.orb('armL',[.27,1.095,.035],[.125,.081,.13],borde,0,true);
  if(puntas) for(const [a,b] of [[ [.27,1.13,.01],[.46,1.3,-.03] ],[[.29,1.105,-.095],[.5,1.19,-.17]]]) s.spike('armL',a,b,.072,borde,0,true,.8);
}
function peto(s,c,borde) {
  diamante(s,'chest',[0,.97,.185],.175,c,0,[.95,1.18,.45]);
  diamante(s,'chest',[0,1.005,.257],.055,borde,.25);
  placa(s,'hips',[0,.65,.235],.24,.055,.05,borde);
  placa(s,'hips',[0,.65,.27],.065,.065,.028,c);
}
function flecos(s, c, trim) {
  for(let i=0;i<5;i++){const x=(i-2)*.10;s.leaf('c3',[x,.44,-.34],[x*(1.22),.04+(i%2)*.1,-.38],.075,c,0,false,[0,0,1],trim);}
}
function broche(s, color) { diamante(s,'chest',[0,1.13,.21],.05,color,.5); }
function peloLargo(s,c,c2){
  for(const [x,z] of [[.2,-.08],[-.2,-.08],[.1,-.22],[-.1,-.22]]) s.cone('head',[x,1.55,z],.095,[x*1.12,1.02,z-.14],.032,c,.035,false).cone('head',[x*.9,1.3,z-.05],.065,[x*1.4,1.12,z-.17],.015,c2,.03,false);
}
export const piezas = { tramo, anillo, placa, diamante, jaula, hombreras, peto, flecos, broche };
export function portadores(body) {
  const base=(s,p,forma)=>body(s,{...p,farol:(s,m,l)=>jaula(s,m,l,forma)});
  return [
    {id:'vesper_eclipse',nombre:'Vesper · Verdugo del Eclipse',texto:'Un duelista de obsidiana y una capa de sangre seca.',coste:0,luz:[1.15,.42,1.3],muestra:[0x292335,0x972d4a,0xd78cff],
      make(s){
        const A=0x292335,C=0x972d4a,M=0xb99f79;
        base(s,{C:A,D:0x6d1836,K:0x222030,B:0x35303d,hood:false,skin:0x343243,face:false,hair:0xe1dbe8,hair2:0xb1a6c3,S:[C,0x6d1836,0xc83e61],pin:0xd08bff,hem:.28,capeW:1.26,trim:0x4c2639,wood:0x36303f,metal:M,knob:M,lamp:[0xb44aff,0xffd1ff]},'eclipse');
        s.orb('head',[0,1.43,.22],[.215,.175,.13],A,0,false);
        s.leaf('head',[-.19,1.56,.31],[0,1.34,.38],.07,M,0,false,[0,0,1]);
        s.leaf('head',[.19,1.56,.31],[0,1.34,.38],.07,M,0,false,[0,0,1]);
        for(const x of [-.095,.095]) placa(s,'head',[x,1.44,.344],.065,.022,.018,0xf2bcff,.8,x>0?-.2:.2);
        s.ball('head',[0,1.63,-.03],[.22,.13,.22],0xe1dbe8,.035);
        for(let i=0;i<4;i++) s.spike('head',[-.16+i*.095,1.62,-.06],[-.22+i*.11,1.81,-.19],.06,0xcfc2e0,0,false,.7);
        hombreras(s,A,M,true); peto(s,A,M); flecos(s,0x6d1836,C);
        s.leaf('handR',[-.36,1.61,.14],[-.54,1.85,.57],.082,M,0,false,[0,1,0],0x83739e);
      }},
    {id:'aurelia',nombre:'Aurelia · Custodia del Sol',texto:'La luz del primer amanecer vive en su armadura.',coste:0,luz:[1.48,1.06,.38],muestra:[0xf4d078,0xe9dec1,0x293d7c],
      make(s){
        const G=0xe5b94c,W=0xf0e3c9,B=0x293e79;
        base(s,{C:W,D:B,K:0x61522f,B:0xbe8f3a,hood:false,hair:false,face:false,skin:0x6a572d,S:[B,0x314a92,G],tail:false,pin:G,capeW:1.25,trim:G,wood:0x9b692e,metal:G,knob:G,lamp:[0xffcd48,0xfff9c8]},'cilindro');
        s.ball('head',[0,1.46,0],[.29,.29,.28],G,.035);
        diamante(s,'head',[0,1.48,.26],.21,W,0,[.76,1,.48]);
        for(const x of [-.10,.10]) placa(s,'head',[x,1.46,.354],.095,.028,.025,0x342c3b,0,x>0?-.2:.2);
        diamante(s,'head',[0,1.58,.33],.09,G,.1,[.65,1,.5]);
        anillo(s,'head',[0,1.54,-.205],.345,.035,G,.1);
        for(let i=0;i<10;i++){let a=i*2*Math.PI/10;s.spike('head',[Math.cos(a)*.335,1.54+Math.sin(a)*.335,-.205],[Math.cos(a)*.45,1.54+Math.sin(a)*.45,-.205],.042,G,.1,false,.8);}
        peloLargo(s,0xe1ca96,0xf9e8c1); hombreras(s,G,W); peto(s,W,G);
        s.leaf('hips',[0,.65,.24],[0,.12,.19],.13,W,0,false,[0,0,1],G);
        diamante(s,'handR',[-.36,1.69,.13],.085,G,.3);
      }},
    {id:'nerea',nombre:'Nerea · Señora del Abismo',texto:'Buzo de las ruinas que aprendió a respirar entre las sombras.',coste:0,luz:[.28,1.3,1.33],muestra:[0x285e65,0xa77b4d,0x63ffe5],
      make(s){
        const A=0x22585c,C=0x174044,M=0xb38a5e;
        base(s,{C:A,D:C,K:0x293941,B:0x675238,H:A,hair:false,face:false,skin:0x26373a,S:[0x93724f,0,0],tail:false,capeW:1.20,trim:0x6d967c,wood:0x655045,metal:M,knob:M,lamp:[0x29beba,0xc4fff2]},'abismo');
        s.ball('head',[0,1.45,-.005],[.30,.29,.31],0x806344,.04);
        s.orb('head',[0,1.45,.30],[.226,.218,.088],0x153844,0,false);
        anillo(s,'head',[0,1.45,.362],.21,.04,M,0);
        for(let i=-1;i<=1;i++){placa(s,'head',[i*.09,1.45,.38],.022,.31,.025,M,0,.64);placa(s,'head',[i*.09,1.45,.39],.022,.31,.025,M,0,-.64);}
        for(const x of [-.27,.27]){s.orb('head',[x,1.48,-.01],[.08,.14,.12],M,0,false);anillo(s,'head',[x,1.48,-.01],.082,.02,0xc8a373,0,0,Math.PI/2);}
        for(let i=0;i<3;i++){s.leaf('armL',[.21,1.15-i*.065,-.04],[.41-i*.025,1.01-i*.09,.06],.09,i%2?0xa78a65:0xc2aa82,0,true,[0,0,1],M);}
        peto(s,0x315457,M); flecos(s,C,0x498486);
      }},
    {id:'kairos',nombre:'Kairos · Relojero del Vacío',texto:'El tiempo se le escurre entre engranajes, nunca entre los dedos.',coste:0,luz:[.42,1.15,1.35],muestra:[0x222d4c,0xbd863e,0x67dcff],
      make(s){
        const A=0x222d4c,M=0xc79548;
        base(s,{C:A,D:0x20243c,K:0x302b40,B:0x5b463e,hood:false,hair:0x50516a,hair2:0x77718b,S:[0x222d4c,0x302949,0x52739a],tail:true,capeW:1.16,trim:M,pin:0x9deaff,wood:0x544548,metal:M,knob:M,lamp:[0x38c8e8,0xd8fbff]},'reloj');
        for(let i=0;i<5;i++)s.cone('head',[-.18+i*.085,1.65,-.04],.085,[-.25+i*.12,1.77,-.06],.025,i%2?0x77718b:0x50516a,.035,false);
        placa(s,'head',[0,1.34,.30],.37,.11,.08,0x20243c);
        s.orb('armL',[.29,1.08,.04],[.15,.15,.13],M,0,false);
        anillo(s,'armL',[.31,1.10,.165],.12,.025,M);
        for(let i=0;i<10;i++){const a=i*Math.PI/5;placa(s,'armL',[.31+Math.cos(a)*.139,1.10+Math.sin(a)*.139,.165],.055,.046,.045,M,0,a);}
        s.orb('armL',[.31,1.10,.171],[.088,.088,.019],0xf3db9b,0,false);
        placa(s,'armL',[.31,1.13,.192],.016,.07,.017,0x39314b);placa(s,'armL',[.34,1.1,.192],.065,.016,.017,0x39314b);
        for(const x of [-.14,.14]) placa(s,'chest',[x,.91,.20],.035,.25,.034,M,0,x>0?.2:-.2);
        broche(s,M); flecos(s,0x222d4c,M);
      }},
    {id:'vulkan',nombre:'Vulkan · Maestro de la Forja',texto:'Forjó su farol con la última brasa de una montaña.',coste:0,luz:[1.55,.65,.22],muestra:[0x3e3537,0xb86a31,0xff7934],
      make(s){
        const A=0x3e3537,M=0xb86a31,L=0xff7934;
        base(s,{C:A,D:0x4a2d29,K:0x3a3031,B:0x60504a,hood:false,hair:0xad462d,hair2:0xd0633b,skin:0xe2af8b,glove:0x513a2e,S:[0x4a3330,0,0],tail:false,pin:L,hem:.29,wood:0x54403b,metal:M,knob:M,lamp:[0xff6d21,0xffd468]},'horno');
        s.ball('head',[0,1.59,-.035],[.22,.14,.22],0xb94a30,.04);
        s.cone('head',[0,1.67,-.10],.11,[0,1.85,-.28],.05,0xb94a30,.035);
        s.cone('head',[0,1.35,.20],.16,[0,1.14,.25],.085,0x8e3724,.035);
        for(const x of [-.14,.14]) s.cone('head',[x,1.36,.25],.068,[x*.7,1.18,.31],.038,0xd0633b,.035,false);
        hombreras(s,A,M,true); peto(s,A,M);
        for (const x of [-.25,.25]) { const b=x>0?'armL':'armR'; s.orb(b,[x,1.08,-.06],[.16,.13,.16],0x60423b,0,false); }
        s.leaf('hips',[0,.68,.25],[0,.09,.19],.20,0x754b38,0,false,[0,0,1],M);
        for(const [x,y] of [[.10,.9],[-.14,1.02],[.08,.42],[-.08,.27]]){placa(s,y>.6?'chest':'hips',[x,y,.26],.026,.115,.023,L,.7,.5);placa(s,y>.6?'chest':'hips',[x+.028,y-.025,.27],.08,.021,.023,L,.8,-.25);}
        for(const x of [-.31,.31]) placa(s,x>0?'armL':'armR',[x,.90,.10],.18,.10,.19,A);
      }},
    {id:'sylva',nombre:'Sylva · Guardiana Ancestral',texto:'Desde su farol brotan las raíces de un bosque que ya no existe.',coste:0,luz:[.55,1.42,.45],muestra:[0x3d6332,0xa78a55,0xaafd69],
      make(s){
        const A=0x3d6332,M=0xb49b62,L=0x90d65c;
        base(s,{C:A,D:0x38492c,K:0x504536,B:0x665238,hood:false,hair:0x66543e,hair2:0xa28b5d,S:[0x557c3b,0x37512f,L],tail:false,trim:L,wood:0x745a3a,metal:0x617b34,knob:M,lamp:[0x75d74e,0xe8ffb4]},'semilla');
        peloLargo(s,0x66543e,0x977d50);
        for(const sign of [-1,1]) {
          const A=[sign*.18,1.65,-.02],B=[sign*.32,1.91,-.08],C=[sign*.40,2.1,-.13];
          tramo(s,'head',A,B,.043,M,0,.032);tramo(s,'head',B,C,.032,M,0,.012);tramo(s,'head',B,[sign*.53,1.98,-.10],.027,M,0,.01);tramo(s,'head',[sign*.29,1.83,-.06],[sign*.20,2.02,.03],.023,M,0,.009);
        }
        for(let i=0;i<5;i++){const a=i*.7-1.4;s.leaf('head',[Math.sin(a)*.13,1.64,.18],[Math.sin(a)*.27,1.78,.23],.065,i%2?0x678e43:0x91b857,0,false,[0,0,1]);}
        for(let j=0;j<3;j++){s.leaf('armL',[.17,1.13-j*.07,.04],[.4,1.07-j*.12,.02],.10,j%2?0x68873c:M,0,true,[0,0,1]);}
        for(let i=0;i<5;i++) {let x=(i-2)*.12;s.leaf('c2',[x*.65,.82,-.26],[x*1.6,.24,-.42],.105,i%2?0x88aa4a:0x4b7034,0,false,[0,0,1],0xabc568);}
        flecos(s,0x486935,0x8caf4c);peto(s,0x665338,M);broche(s,L);
      }},
    {id:'astra',nombre:'Astra · Cartógrafa Estelar',texto:'Un mapa de estrellas cosido a su manto la guía por la noche.',coste:0,luz:[.72,.69,1.5],muestra:[0x30345f,0x9ca6e0,0xc17bff],
      make(s){
        const A=0x30345f,M=0xb8a5da,L=0xc17bff;
        base(s,{C:A,D:0x25284e,K:0x32304c,B:0x4e3e76,hood:false,hair:0xd4c9ef,hair2:0x9e91c7,S:[0x9c83c3,0x605398,M],tail:false,pin:L,trim:M,wood:0x52466a,metal:0xc5a1d6,knob:M,lamp:[0x9c47ff,0xe4caff]},'orbe');
        peloLargo(s,0xcfc6e5,0xa196cf);
        const hat=new THREE.CylinderGeometry(.42,.43,.045,12);hat.rotateZ(-.10);hat.translate(0,1.65,-.015);s.geo('head',hat,A);
        s.cone('head',[0,1.68,-.03],.245,[.06,1.94,-.09],.13,A,.035).cone('head',[.06,1.92,-.09],.13,[.22,2.06,-.17],.025,A,.035);
        anillo(s,'head',[0,1.69,-.03],.245,.025,M,.1,Math.PI/2);
        diamante(s,'head',[.08,1.77,.18],.075,L,.75,[.8,1.3,.7]);
        for(const [x,y,z] of [[-.20,.82,-.35],[.12,.72,-.44],[.04,.43,-.49],[-.12,.3,-.39],[.17,.54,-.42]]){
          diamante(s,y>.5?'c2':'c3',[x,y,z],.034,M,.45,[.65,1.2,.65]);
        }
        for(const [x,y] of [[-.13,.93],[.10,.75],[.05,.60]]) diamante(s,'chest',[x,y,.21],.027,M,.5);
        hombreras(s,A,M);flecos(s,A,M);
      }},
    {id:'morvan',nombre:'Morvan · Médico de las Sombras',texto:'Ni la peste ni los muertos le asustan. Sabe hablar con ambos.',coste:0,luz:[.51,1.35,.72],muestra:[0x29433d,0xded7b8,0x99ec92],
      make(s){
        const A=0x29433d,M=0xded7b8,L=0x99ec92;
        base(s,{C:A,D:0x242d30,K:0x363939,B:0x383334,H:0x345149,hair:false,face:false,skin:0x2d3939,S:[0xa8aaa0,0x777c78,0xd2cfc0],tail:true,pin:L,trim:0x6d7971,wood:0x625e4f,metal:0x9c916f,knob:M,lamp:[0x74c97b,0xe7ffe1],peak:[0,1.85,-.18]},'cilindro');
        s.orb('head',[0,1.43,.24],[.207,.185,.115],M,0,false);
        s.cone('head',[0,1.43,.27],.125,[0,1.24,.56],.03,M,.025,false);
        for(const x of [-.108,.108]){s.orb('head',[x,1.46,.344],[.071,.065,.028],0x322c34,0,false);s.orb('head',[x,1.46,.364],[.037,.033,.020],0x7db67d,.45,false);}
        for(const x of [-.16,.16]){tramo(s,'hips',[x,.46,.24],[x,.60,.24],.042,0x54826d,.2);tramo(s,'hips',[x,.60,.24],[x,.64,.24],.047,M);}
        for(let i=0;i<4;i++)s.leaf('c3',[(i-1.5)*.11,.45,-.35],[(i-1.5)*.14,.08-(i%2)*.05,-.4],.08,0x575d5c,0,false,[0,0,1],0x92958d);
        broche(s,L);
      }}
  ];
}
