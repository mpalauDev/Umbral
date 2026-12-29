import * as T from '../vendor/three.module.min.js';
const gold=0xefbb59, ink=0x272139,white=0xfff0d7,H='head',A='armL',C='chest',D='c1';
const list=[
['Rix',0x222339,0x098467,0x362734,0x61ff9a],
  ['Bruna',0x955033,0xe68c32,0xc54122,0xff9f28],
  ['Naia',0x30345a,0x6274ab,0x90dfcb,0x49ffed],
  ['Taro',0x492435,0xec4337,0x352332,0xff5d26],
  ['Luma',0xe8cddf,0x863b79,0xff68a4,0xb7ff36],
  ['Basal',0x494359,0xffad31,0x807481,0xff9517],
  ['Sira',0x932039,0xf14a58,0xffede8,0xffd66a],
  ['Duna',0xc5813e,0x15999b,0x312332,0xffc356],
  ['Nilo',0xffbe28,0x719633,0x71412d,0x29f8fb],
  ['Iria',0x413480,0x7867bf,0x353663,0xc078ff],
  ['Kael',0x382536,0xb6283d,0xe4d9d3,0xff282d]];
export function armados(body) {
  return list.map(([name,c,d,p,l], indice) => ({
    id:name.toLowerCase(), luz:[l>>16,(l>>8)&255,l&255].map(v=>v/200), muestra:[c,d,l],
    make(s) {
      const O=(b,x,y,z,w,v,a,k,e=0)=>s.orb(b,[x,y,z],[w,v,a],k,e,false),box=(b,x,y,z,w,v,a,k,angle=0)=>s.geo(b,new T.BoxGeometry(w,v,a).rotateZ(angle).translate(x,y,z),k),ring=(b,x,y,z,w,k,rx=0,ry=0)=>s.geo(b,new T.TorusGeometry(w,.016,5,20).rotateX(rx).rotateY(ry).translate(x,y,z),k),gem=(b,x,y,z,w,k)=>s.geo(b,new T.OctahedronGeometry(w).translate(x,y,z),k,.34),leaf=(b,x,y,z,X,Y,Z,w,k,k2)=>s.leaf(b,[x,y,z],[X,Y,Z],w,k,0,false,[0,0,1],k2);
      const id=indice+1,skin=id===4?0x9d5940:id===8?0xb87348:0xf6d9ba;

      body(s,{C:c,D:d,K:ink,B:0x57343a,H:id===9?c:id===8?d:c,hood:[1,8,9].includes(id),hair:p,hair2:p,skin,glove:skin,S:[d,d,gold],tail:id===1||id===4,pin:l,trim:gold,metal:gold,wood:0x65402f,lamp:[l,white],arma:true});
      if(![1,8,9].includes(id))s.ball(H,[0,1.5,-.05],[.282,.267,.267],p,.036);
      box('hips',0,.688,.218,.36,.065,.044,ink);box('hips',0,.688,.248,.085,.081,.02,gold);
      for(const q of [-1,1]){
      leaf(C,q*.17,1.11,.12,q*.04,.75,.22,.076,c,gold);
      leaf(D,q*.1,1,-.18,q*.43,.24,-.39,.157,d,c);
      if([3,5,7,10,11].includes(id))leaf(H,q*.20,1.56,.02,q*.32,1.01,-.21,.133,p,white);
      if([2,5,10].includes(id)){let y=id===10?1.403:1.666;ring(H,q*.105,y,.337,.089,id===10?gold:ink);if(id!==10)O(H,q*.105,y,.327,.077,.075,.026,0x40b5cb);}
      }
      switch(id){
      case 1:
      s.cone(H,[0,1.62,-.13],.19,[.13,1.84,-.43],.04,c,.06);
      for(const q of [-1,1])leaf(H,q*.237,1.56,.253,q*.018,1.394,.349,.067,0xc4c9d6,white);
      leaf(H,.145,1.482,.29,.327,1.719,.21,.076,white,0x9194bd);
      ring('hips',.208,.69,.19,.052,gold);box('hips',.207,.56,.20,.027,.19,.03,gold);box('hips',.237,.49,.20,.076,.034,.04,gold);break;
      case 2:case 5:
      for(const q of (id===2?[1]:[-1,1])){O(H,q*.21,1.718,-.105,.18,.166,.163,p);ring(H,q*.208,1.665,-.08,.133,gold,1.57);}
      if(id===2){box(D,.16,.99,-.378,.59,.56,.31,0x713421);for(let i=0;i<8;i++)box(D,.47,.984+.163*Math.cos(i*.785),-.37+.163*Math.sin(i*.785),.065,.077,.078,gold);ring(D,.50,.986,-.37,.132,gold,0,1.57);}
      else for(let i=0;i<3;i++){O('hips',.079+i*.075,.605,.25,.041,.067,.041,[l,0xf75167,0x58cdf7][i],.4);box('hips',.079+i*.075,.675,.25,.035,.04,.035,gold);}break;
      case 3:
      s.geo(H,new T.ConeGeometry(.496,.31,16).translate(0,1.808,0),0xd6a056);ring(H,0,1.66,0,.483,0x7d5032,1.571);
      for(const q of [-1,1])box(H,q*.342,1.453,.096,.071,.395,.021,white,q*.1);
      break;
      case 4:
      O(H,0,1.785,-.148,.178,.166,.175,p);ring(H,0,1.569,.021,.286,d,1.57);box(H,0,1.567,.311,.38,.067,.043,d);
      for(const q of [-1,1]){leaf(H,q*.18,1.55,-.15,q*.57,1.274,-.41,.066,d,gold);O(D,.19,1.123,-.432,.395,.387,.18,d);O(D,.19,1.123,-.432+.158*q,.351,.351,.034,white);ring(D,.19,1.123,-.432+.18*q,.327,ink);}
      break;
      case 6:
      for(let i=-2;i<=2;i++)box(H,i*.117,1.751-Math.abs(i)*.033,0,.11,.15,.25,c);
      box(A,.435,.857,.225,.477,.68,.197,ink);box(A,.435,.857,.323,.407,.61,.039,c);ring(A,.435,.857,.35,.103,gold);for(const q of [-1,1])box(A,.435,.857+q*.17,.351,.034,.16,.03,gold);gem(A,.435,.857,.36,.067,l);break;
      case 7:
      O(H,.135,1.748,-.104,.191,.185,.179,p);
      for(let i=0;i<6;i++)O(H,.235+.073*Math.cos(i),1.626+.073*Math.sin(i),.171,.068,.063,.055,d);
      gem(H,.235,1.626,.221,.044,gold);
      for(const q of [-1,1]){leaf(H,.243,1.585,.1,.414+q*.099,1.025,.003,.071,c,gold);}
      break;
      case 8:
      for(let i=0;i<3;i++)O(H,0,1.602+i*.075,0,.36-i*.031,.115,.319-i*.018,i===1?0x1da6a0:d);
      gem(H,.121,1.678,.302,.073,gold);ring(A,.331,.87,.204,.111,gold);O(A,.331,.87,.202,.095,.095,.022,white);box(A,.331,.87,.235,.026,.153,.015,c,.49);break;
      case 9:
      for(const q of [-1,1]){O(H,q*.15,1.745,.127,.106,.112,.103,d);O(H,q*.15,1.752,.212,.064,.067,.045,white);O(H,q*.15,1.752,.251,.032,.039,.021,ink);}
      O(H,0,1.611,.222,.29,.069,.17,c);ring(A,.41,.777,.063,.166,0xab7242);break;
      case 10:
      O(H,0,1.714,0,.336,.12,.306,c);leaf(H,.211,1.652,.12,.433,1.991,.105,.083,white,gold);
      for(const q of [-1,1]){box(A,.358+q*.091,.877,.231,.184,.259,.07,c,q*.14);box(A,.358+q*.091,.882,.276,.159,.219,.027,white,q*.14);for(let j=0;j<3;j++)box(A,.358+q*.091,.834+j*.053,.299,.096,.012,.01,c,q*.14);}break;
      case 11:
      for(const q of [-1,1]){s.cone(H,[q*.172,1.63,.023],.058,[q*.352,1.89,-.035],.044,white,.025,false).cone(H,[q*.352,1.89,-.035],.046,[q*.324,2.127,-.063],.012,white,.023,false).cone(H,[q*.343,1.891,-.035],.033,[q*.546,2.026,-.036],.01,white,.02,false);for(let j=0;j<4;j++)O(C,q*(.089+j*.073),1.145,.109-j*.03,.10,.106,.12,white); }break;
      }

      const R='handR',wood=0x875035,steel=0xc6d2e6;
      function golpe(geo,x,y,z,k,e=0){
       geo.translate(x,y-.77,z);geo.rotateZ(.36);geo.translate(-.34,.77,.08);s.geo(R,geo,k,e);
      }
      const barra=(y,w,a,k,x=0,z=0,prof=w)=>golpe(new T.BoxGeometry(w,a,prof),x,y,z,k);
      const aro=(y,w,k,x=0,z=0)=>golpe(new T.TorusGeometry(w,.025,6,16),x,y,z,k);
      const pomo=(y,w,k,x=0,z=0)=>golpe(new T.IcosahedronGeometry(w,1),x,y,z,k);
      const eje=(y,w,a,k,r=w)=>golpe(new T.CylinderGeometry(r,w,a,10),0,y,0,k);
      const mango=(fin,k=wood)=>{eje((fin+.47)/2,.032,fin-.47,k);eje(.48,.049,.067,gold);eje(.923,.046,.048,gold);eje(.64,.046,.04,gold);};
      switch(id){
      case 1:
      mango(1.55,ink);aro(1.59,.119,gold);aro(1.59,.068,d);pomo(1.59,.048,l);barra(1.22,.065,.51,gold);for(const y of [1.32,1.18])barra(y,.144,.069,gold,-.089,0,.074);break;
      case 2:
      mango(1.33);barra(1.35,.421,.248,wood,0,0,.233);for(const q of [-1,1])barra(1.35,.09,.289,steel,q*.191,0,.264);pomo(1.35,.075,gold,0,.105);break;
      case 3:
      mango(1.31);eje(1.40,.065,.34,0x457979,.159);eje(1.63,.159,.124,0x8bf6ea,.104);eje(1.23,.081,.05,gold);barra(1.44,.032,.31,white,0,.113,.025);break;
      case 4:
      mango(1.22);pomo(1.31,.148,d);eje(1.23,.119,.052,gold);eje(1.339,.146,.039,white);break;
      case 5:
      mango(1.24,0x663365);eje(1.246,.155,.091,gold);pomo(1.397,.156,l);aro(1.396,.178,0x855195);pomo(1.539,.047,gold);pomo(1.442,.035,white,-.056,.13);break;
      case 6:
      mango(1.34,ink);golpe(new T.IcosahedronGeometry(.224,0),0,1.37,0,c);eje(1.37,.204,.044,d);for(let i=-1;i<=1;i++)golpe(new T.ConeGeometry(.053,.151,5).rotateZ(i*.9),-.16*Math.sin(i*.9),1.37+.16*Math.cos(i*.9),0,steel);break;
      case 7:
      mango(1.17,c);for(let i=-3;i<=3;i++){let a=i*.265;golpe(new T.BoxGeometry(.111,.409,.045).rotateZ(a),-.204*Math.sin(a),1.124+.204*Math.cos(a),0,i%2?d:c);pomo(1.124+.41*Math.cos(a),.035,gold,-.41*Math.sin(a));}pomo(1.126,.077,gold);break;
      case 8:
      mango(1.39);aro(1.414,.183,gold);aro(1.414,.13,d);pomo(1.414,.087,gold);for(let i=0;i<8;i++){const a=i*.785;golpe(new T.OctahedronGeometry(.065).scale(.65,1.5,.65).rotateZ(a),-.193*Math.sin(a),1.414+.193*Math.cos(a),0,i%2?white:gold);}break;
      case 9:
      mango(1.33);aro(1.326,.105,steel);barra(1.25,.285,.054,steel);for(const q of [-1,1]){golpe(new T.BoxGeometry(.06,.232,.064).rotateZ(-q*.53),q*.181,1.339,0,steel);pomo(1.445,.061,l,q*.235);}break;
      case 10:
      mango(1.37,ink);for(const q of [-1,1]){barra(1.346,.163,.38,c,q*.085,0,.186);barra(1.346,.145,.314,white,q*.081,0,.193);}barra(1.346,.056,.39,gold,0,.099,.042);for(const y of [1.17,1.52])barra(y,.351,.042,gold,0,0,.213);pomo(1.346,.069,l,0,.133);break;
      case 11:
      mango(1.596,ink);for(const q of [-1,1]){golpe(new T.CylinderGeometry(.195,.072,.149,6).rotateZ(-q*Math.PI/2),q*.123,1.39,0,0x803148);golpe(new T.CylinderGeometry(.22,.192,.055,6).rotateZ(-q*Math.PI/2),q*.221,1.39,0,steel);}pomo(1.39,.097,l,0,.062);break;
      }
    }
  }));
}
