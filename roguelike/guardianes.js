import { Vector3, Matrix4, InstancedMesh, RingGeometry, Float32BufferAttribute, InstancedBufferAttribute } from '../vendor/three.module.min.js';
import { mat } from '../render/gfx.js';
import { boss } from '../render/models.js';

const tipos = [
  ['zarzal','Zarzal','planta',[.56,1,.19],['Raíces','Prisión vegetal','Latigazo']],
  ['brasal','Brasal','fuego',[1,.38,.12],['Suelo ardiente','Avalancha','Puñetazo sísmico']],
  ['nacar','Nácar','agua',[.19,1,1],['Géiseres','Maremoto','Remolino']],
  ['eclipse','Eclipse','fantasma',[1,.28,.88],['Desdoblamiento','Paso sombrío','Eclipse']]
].map(([id,nombre,rampa,color,ataques])=>({id,nombre,rampa,color,ataques}));

const akari = [
  ['kohana','Kohana','fuego',[1,.29,.57],['Tres colas','Lumbres','Flor de fuego']],
  ['gonta','Gonta','piedra',[1,.62,.16],['Doble maza','Redoble','Tambor de trueno']],
  ['hayate','Hayate','planta',[.22,1,.75],['Abanico','Tijera','Vendaval']],
  ['mikage','Mikage','fantasma',[.84,.35,1],['Espiral','Puerta velada','Anillo lunar']]
].map(([id,nombre,rampa,color,ataques])=>({id,nombre,rampa,color,ataques}));

// Índices desde cero. El laboratorio queda fuera y otros recorridos conservan su guardián.
export function variante({desde,i,plantas}) {
  if (plantas?.[0]?.id === 'akari_volador') return akari[(i-1)/2];
  return desde === 0 && i % 2 === 1 ? tipos[(i-1)/2] : undefined;
}
export function hayGuardian(recorrido) {
  return recorrido.desde === 0 || recorrido.plantas?.[0]?.id === 'akari_volador' ? !!variante(recorrido) : recorrido.i % 2 === 1;
}

const punto = (p,x,z) => new Vector3(p.x+x,.08,p.z+z);
const distancia = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function limpiaPatron(G) {
  for (const copia of G.copias || []) copia.visible = false;
  if (G.marcas) G.marcas.visible = false;
  G.zonas = [];
}

export function preparaPatron(g,G) {
  const { ataques, nombre, color } = G.tipo, p = G.m.position, h = g.hero.position;
  const a = G.ataque = ataques[G.n++ % ataques.length];
  const ang = Math.atan2(h.z-p.z,h.x-p.x);
  const radial = (q,t,d) => punto(q,Math.cos(t)*d,Math.sin(t)*d);
  limpiaPatron(G);
  let duracion = 0;
  const zona = (pos,radio,desde,hasta=desde+.16) => {
    G.zonas.push({pos,radio,desde,hasta});
    duracion = Math.max(duracion,hasta);
  };
  const rayos=(centro,dirs,n,radio,inicio,paso)=>{
    for(let j=1;j<=n;j++) for(const d of dirs) zona(radial(centro,d,j*1.25),radio,inicio+j*paso);
  };
  switch (a) {
    case 'Tres colas': rayos(p,[ang-.63,ang,ang+.63],6,.72,.76,.13); break;
    case 'Lumbres':
      for(let j=-1;j<=1;j++) zona(radial(h,ang+Math.PI/2,j*2.7),1.18,.92,2.1);
      break;
    case 'Flor de fuego':
      zona(punto(h,0,0),1.31,.91);
      for(let j=0;j<5;j++) zona(radial(h,j*2*Math.PI/5,2.5),1,1.52);
      break;
    case 'Doble maza':
      for(const q of [-1,1]) zona(radial(h,ang+Math.PI/2,q*1.25),1.85,1.18+q*.3);
      break;
    case 'Redoble':
      for(let j=0;j<7;j++) zona(radial(h,ang,(j-3)*1.46),1.06,.83+j*.16);
      break;
    case 'Tambor de trueno':
      for(const j of [1,2,3,4,5]) for(let i=1;i<j*6;i++)
        zona(radial(p,ang+Math.PI+i*Math.PI/(3*j),j*1.25),.76,.75+j*.21);
      break;
    case 'Abanico': rayos(p,[-2,-1,0,1,2].map(n=>ang+n*.37),5,.67,.84,.16); break;
    case 'Tijera':
      for(const q of [-1,1]) for(let j=-4;j<=4;j++) zona(punto(h,j,q*j),.8,1.28+q*.32);
      break;
    case 'Vendaval':
      for(let i=-3;i<=3;i++) for(let j=-4;j<=4;j++)
        if(Math.abs(j-Math.sign(i))>1) zona(punto(h,i*1.35,j*1.35),.81,1.7+i*.22);
      break;
    case 'Espiral':
      for(let j=0;j<24;j++) zona(radial(h,j*.6,j*.22),.93,.89+j*.078);
      break;
    case 'Puerta velada':
      for(const q of [-1,1]) for(let j=-4;j<=4;j++) zona(punto(h,q*2.2,j*1.4),.84,.86,1.47);
      zona(punto(h,0,0),1.6,1.98);
      break;
    case 'Anillo lunar':
      for(let j=0;j<16;j++) zona(radial(h,j*Math.PI/8,3),.79,.94);
      for(let j=0;j<8;j++) zona(radial(h,j*Math.PI/4,1.5),.79,1.48);
      zona(punto(h,0,0),1,2.01);
      break;
    case 'Raíces':
      for(let i=0;i<5;i++) zona(radial(h,ang,(i-2)*1.3),.95,1+i*.11);
      break;
    case 'Prisión vegetal':
      for(let i=1;i<12;i++) zona(radial(h,ang+Math.PI+i*Math.PI/6,2.4),.69,.9,2.2);
      zona(punto(h,0,0),1.15,1.65);
      break;
    case 'Latigazo':
      for(let i=-5;i<=5;i++) for(const d of [1.7,3,4.3]) zona(radial(p,ang+i*.24,d),.8,.85+(i+5)*.045);
      break;
    case 'Suelo ardiente':
      for(let i=-1;i<=1;i++) zona(radial(h,ang+i*2,i?2.5:0),1.35,.95,2.3);
      break;
    case 'Avalancha':
      for(let i=0;i<6;i++) zona(radial(h,ang+i*2.4,i?2.6:0),1.2,.82+i*.19);
      break;
    case 'Puñetazo sísmico':
      for(let j=1;j<=7;j++) for(let i=0;i<j*6;i++)
        zona(radial(p,i*Math.PI/(3*j),j),.66,.85+j*.16);
      break;
    case 'Géiseres':
      for(let i=-3;i<=3;i++) {
        zona(punto(h,i*1.35,0),.78,.85);
        zona(punto(h,0,i*1.35),.78,1.45);
      }
      break;
    case 'Maremoto':
      for(let j=-3;j<=3;j++) for(let i=-5;i<=5;i++)
        if(i!==1 && i!==2) zona(punto(h,i*1.32,j*1.25),.8,1.1+j*.16);
      break;
    case 'Remolino':
      zona(punto(p,0,0),2.6,1.7,2);
      break;
    case 'Desdoblamiento':
      G.copias ||= [boss('eclipse'),boss('eclipse')];
      G.copias.forEach((c,i)=>{
        const sitio = radial(p,ang+(i?1:-1)*1.45,3);
        if (!g.room.free(sitio.x,sitio.z,1)) return;
        c.position.copy(sitio); c.scale.copy(G.m.scale); c.rotation.y=G.m.rotation.y;
        c.visible=true;
        if(!c.parent) g.room.group.add(c);
        zona(sitio,1.65,1.2);
      });
      zona(punto(h,0,0),1.3,1.2);
      break;
    case 'Paso sombrío': {
      const destino = [0,2,-2].map(t=>radial(h,ang+t,1.9)).find(q=>g.room.free(q.x,q.z,1.2));
      if(destino) { g.fx.burst(p,18,'fantasma',3); p.copy(destino); }
      zona(punto(p,0,0),2.65,1.05);
      break;
    }
    case 'Eclipse':
      for(let i=0;i<8;i++) zona(radial(h,i*Math.PI/4,2.8),.9,.95);
      zona(punto(h,0,0),1.45,1.65);
      break;
  }
  g.ui.float(p.clone().setY(3.2),nombre+' · '+a,'#ffe9be');
  g.ponGuardian(G,'patron',duracion+.12);
  G.luz.c = color;
}

export function avanzaPatron(g,r,G,dt,hiere) {
  const t=G.T-G.t, p=G.m.position, h=g.hero.position, {color,rampa}=G.tipo;
  G.o.cast = t<.65 ? 1 : 0;
  if(G.ataque==='Eclipse') g.gfx.dim=Math.min(g.gfx.dim,.38);
  if(G.ataque==='Remolino' && !g.dash && t<1.65) {
    h.addScaledVector(p.clone().sub(h).setY(0).normalize(),dt*2.4);
    r.move(h,.32);
  }
  for(const c of G.copias || []) if(c.visible) c.pose(dt,G.o);
  // Un único dibujo instanciado: la onda puede superar el límite de 48 efectos.
  if (!G.marcas) {
    const geo = new RingGeometry(.78,1,20).rotateX(-Math.PI/2);
    geo.setAttribute('acol',new Float32BufferAttribute(new Float32Array(geo.attributes.position.count*4).fill(1),4));
    geo.setAttribute('icol',new InstancedBufferAttribute(new Float32Array(168*4),4));
    G.marcas = new InstancedMesh(geo,mat(),168);
    G.marcas.frustumCulled = false;
    r.group.add(G.marcas);
  }
  const marcas = G.marcas, matriz = new Matrix4();
  marcas.visible = true;
  marcas.count = 0;
  for(const z of G.zonas) {
    const {pos,radio,desde,hasta}=z;
    if(t>hasta || t<desde-.8) continue;
    matriz.makeScale(radio,1,radio).setPosition(pos);
    const tono = t >= desde ? [1,.15,.06] : color;
    marcas.geometry.attributes.icol.setXYZW(marcas.count,...tono,1);
    marcas.setMatrixAt(marcas.count++,matriz);
    if(t<desde) continue;
    if(!z.activa) {
      z.activa=true;
      g.fx.burst(pos, G.zonas.length>30?3:16,rampa,2.7,{up:2});
    }
    if(distancia(pos,h)<radio) hiere(G.tipo.nombre+' · '+G.ataque);
  }
  marcas.instanceMatrix.needsUpdate = true;
  marcas.geometry.attributes.icol.needsUpdate = true;
  if(G.t<=0) { limpiaPatron(G); g.trasAtaque(G); }
}
