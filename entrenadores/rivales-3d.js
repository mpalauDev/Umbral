// Taller de rivales. Se construye solo la geometría solicitada.
import * as T from '../vendor/three.module.min.js';
import { Sculpt, rig } from '../render/sculpt.js';
import { mat } from '../render/gfx.js';
import { B, tube, ring, gem, bar, star } from './piezas-3d.js';
import { elio3D } from './elio-3d.js';
import { vaho3D } from './vaho-3d.js';
const oro=0xe6b552, blanco=0xfff1de, tinta=0x241d34, acero=0xc4c2d6, piel=0xf5cba7;
// Cabello, traje, manto, ribete y botas.
const paletas={
 ascuas:[0xbe2038,0x852034,0xe33428,oro,0x773032],
 escarcha:[0xc3dfff,0x4988ce,0x203e84,blanco,0x283965],
 bobina:[0xffbd3d,0xda8324,0x643a28,0xffdb62,0x53302a],
 asta:[0x784337,0x915c35,0x992132,0xf5cf86,0x57362f],
 seta:[0xf78eac,0xffe6dc,0xd13660,0xff94ac,0x943751],
 velo:[0xe8e3f0,0x383343,0xf3ebf2,0xb73949,0x2a233d],
 veta:[0x834c38,0xc17a2a,0x68402d,0xffb534,0x573629],
 corsaria:[0x37316d,0x262455,0x433885,oro,0x533333],
 bufon:[0xe1cfdd,0xab1839,0x73142c,blanco,0xa2183b],
 lobo:[0x584953,0x65504a,0xc5b6cb,0xf6eaf0,0x604339],
 marea:[0x128799,0x246177,0x289eb8,0xacebfa,0x70462c],
 ronin:[0x342439,0xb32442,0xeb3551,oro,0x612234],
 alba:[0xf4bc53,0xffead3,0xffdb86,oro,0x835338],
 cuervo:[0x524075,0x35284e,0x20182f,0x996c8d,0x37233f]
};
const cache=new Map();
function esculpe(id){
 const s=new Sculpt(B),[p,c,m,g,b]=paletas[id], h='head', t='hat', r='handR', l='handL', f='cape', u='chest';
 const bola=(a,x,y,z,w,v,d,color,e=0)=>s.orb(a,[x,y,z],[w,v,d],color,e,false);
 const palo=(a,A,Z,w,color,v=w,e=0)=>tube(s,a,A,Z,w,color,v,e,12);
 const joya=(a,x,y,z,w,color,v=1,e=.1)=>gem(s,a,[x,y,z],w,color,e,[1,v,.8]);
 const hoja=(a,A,Z,w,color,brillo=color)=>s.leaf(a,A,Z,w,color,0,false,[0,0,1],brillo);
 const aro=(a,x,y,z,w,color,d=.018,rx=0)=>ring(s,a,[x,y,z],w,d,color,rx);
 const puno=[-.52,1.02,.29], q=[-1,1];
 s.ball(h,[0,1.46,-.04],[.294,.282,.262],p,.03)
 .ball(h,[0,1.413,.119],[.235,.219,.187],piel,.02)
 .cone(u,[0,1.09,0],.166,[0,.64,0],.21,c,.045)
 .cone('hips',[0,.64,0],.214,[0,.49,0],.245,c,.028)
 .cone('legL',[.15,.52,0],.096,[.28,.25,.03],.081,tinta,.035)
 .cone('footL',[.28,.24,.03],.098,[.32,.08,.05],.10,b,.03)
 .ball('footL',[.32,.075,.126],[.111,.074,.164],b,.025)
 .cone('armR',[-.2,1.078,0],.114,[-.46,1,.25],.087,c,.035,false)
 .cone('armL',[.2,1.078,0],.114,[.39,.806,.116],.09,c,.035,false)
 .ball(r,puno,.082,piel,.015,false).ball(l,[.42,.765,.137],.078,piel,.015,false);
 for(const k of q){
  const brazo=k>0?'armL':'armR',pie=k>0?'footL':'footR';
  bola(h,k*.102,1.41,.284,.042,.062,.025,tinta);
  bola(h,k*.10,1.394,.304,.024,.034,.012,id==='escarcha'||id==='lobo'?0x43bfee:0x985e6b);
  bola(h,k*.11,1.43,.31,.012,.014,.009,blanco,.5);
  bar(s,h,[k*.106,1.466,.293],[.102,.021,.022],tinta,k*.20);
  hoja(h,[k*.2,1.61,.14],[k*.222,1.24,.17],.094,p);
  hoja(u,[k*.177,1.126,.12],[k*.035,.75,.223],.094,c,g);
  bola(brazo,k*.234,1.073,.018,.137,.099,.131,m);
  joya(brazo,k*.262,1.09,.145,.043,g);
  bar(s,pie,[k*.307,.202,.139],[.165,.046,.09],g,-k*.24);
  joya(pie,k*.31,.198,.189,.026,blanco);
  hoja('hips',[k*.14,.645,.136],[k*.35,.27,.12],.132,c,g);
  for(let i=0;i<3;i++)hoja(f,[k*.12,1.1,-.12],[k*(.19+i*.205),.12+i*.145,-.49+i*.066],.196,m,i===2?g:m);
 }
 for(let i=-1;i<=1;i++)hoja(h,[i*.105,1.66,.19],[i*.168-.069,1.45+(i+1)*.025,.313],.092,p);
 bar(s,'hips',[0,.665,.221],[.424,.086,.051],b);
 bar(s,'hips',[.035,.668,.255],[.127,.096,.028],g);
 bar(s,'hips',[.035,.668,.272],[.07,.05,.018],tinta);
 joya(u,0,1.094,.216,.062,g,1.24);
 joya(u,0,1.094,.256,.034,blanco,1.2,.35);
 function coleta(color){
  bola(h,.19,1.69,-.21,.112,.12,.11,color);
  for(let i=0;i<4;i++)hoja(h,[.18,1.7,-.21],[.46+i*.065,1.88-i*.224,-.44],.135,p);
 }
 function vara(color){palo(r,[-.4,.15,.25],[-.56,1.51,.31],.033,color);joya(r,-.4,.15,.25,.05,g);}
 function seta(a,x,y,z,w){
  bola(a,x,y,z,w,w*.49,w*.87,0xf23966);
  bola(a,x,y-w*.14,z,w*.98,w*.24,w*.88,0xff99aa);
  for(let i=0;i<7;i++){let ang=i*2*Math.PI/7;bola(a,x+Math.cos(ang)*w*.67,y+w*.348,z+Math.sin(ang)*w*.58,w*.139,w*.05,w*.125,blanco);}
  bola(a,x-.05*w,y+.477*w,z,w*.176,.031,w*.15,blanco);
 }
 switch(id){
 case 'ascuas':case 'ronin':{
  const fuego=id==='ascuas';coleta(fuego?oro:m);
  for(const k of q){
   hoja(h,[.2,1.7,-.18],[.52,1.71+k*.19,-.27],.102,m);
   hoja(f,[k*.19,.96,-.24],[k*.68,.48,-.45],.175,m,oro);
   if(!fuego)for(let i=0;i<3;i++)bar(s,u,[k*.19,.94-i*.081,.182],[.145,.057,.086],i%2?c:b,k*.12);
  }
  palo(r,[-.405,.865,.24],[-.627,1.16,.33],.035,b);
  palo(r,[-.74,1.08,.33],[-.515,1.24,.33],.035,oro);
  hoja(r,[-.62,1.16,.33],[-1.02,1.79,.335],fuego?.097:.054,fuego?0xff5523:acero,blanco);
  if(fuego){
   for(let i=0;i<4;i++)s.spike(r,[-.65-.088*i,1.2+i*.13,.346],[-.71-.09*i,1.41+i*.13,.35],.055,0xffb321,.78,false,.6,0xfff59b);
   star(s,h,[.186,1.664,.18],.078,oro);
  }else palo(l,[.35,.76,.14],[.83,.34,-.23],.038,tinta);
  break;}
 case 'escarcha':
  bola(t,0,1.56,-.1,.358,.374,.322,m);
  palo(t,[0,1.82,-.1],[.47,1.69,-.32],.20,m,.025);
  for(const k of q){
   palo(t,[0,1.778,.247],[k*.343,1.47,.125],.054,blanco);
   for(let j=0;j<5;j++)bola(h,k*(.229+j*.076),1.38-j*.098,-.098-j*.056,.086,.095,.082,p);
   hoja('hips',[k*.153,.64,.16],[k*.37,.244,.114],.161,blanco,c);
  }
  vara(0x244978);
  for(let i=-1;i<=1;i++)joya(r,-.56+i*.108,1.57-Math.abs(i)*.089,.31,i?.071:.114,0x54d9ff,1.98,.63);
  break;
 case 'bobina':
  coleta(oro);
  for(const k of q){
   bola(t,k*.142,1.68,.22,.123,.119,.067,b);
   aro(t,k*.142,1.68,.283,.093,oro,.024);
   bola(t,k*.142,1.68,.28,.08,.082,.026,0x6bbccc,.22);
   palo(f,[k*.346,.61,-.273],[k*.346,1.29,-.273],.104,b);
   for(let j=0;j<3;j++)palo(f,[k*.346,.68+j*.22,-.273],[k*.346,.75+j*.22,-.273],.116,oro);
  }
  palo(r,[-.39,.89,.26],[-.73,1.32,.29],.047,acero);
  for(const k of q)palo(r,[-.73,1.32,.29],[-.839+k*.104,1.461+k*.081,.29],.054,acero,.037);
  break;
 case 'asta':
  bola(t,0,1.61,-.02,.327,.278,.303,0x997047);
  for(const k of q){
   palo(t,[0,1.706,.284],[k*.30,1.48,.155],.045,g);
   palo(t,[k*.244,1.626,.017],[k*.463,1.79,.021],.124,b,.092);
   palo(t,[k*.463,1.79,.021],[k*.445,1.985,.022],.092,g,.063);
   s.spike(t,[k*.445,1.985,.022],[k*.292,2.127,.015],.069,g,0,false);
   bola(k>0?'armL':'armR',k*.296,1.085,.02,.168,.135,.173,blanco);
  }
  for(let i=0;i<4;i++)hoja(t,[.103,1.834,-.2],[.55,1.70-i*.153,-.46],.119,m);
  for(const [w,z,color] of [[.33,.266,g],[.279,.316,b]])joya(l,.387,.812,z,w,color,1.34);
  bar(s,l,[.387,.84,.586],[.045,.44,.038],oro);
  bar(s,l,[.387,.905,.59],[.293,.047,.039],oro);
  bola(r,...puno,.14,.133,.132,b);
  break;
 case 'seta':
  seta(t,0,1.715,-.012,.507);seta(t,.355,1.908,-.04,.132);
  for(let i=0;i<5;i++)bola(h,.22+i*.066,1.38-i*.112,-.05,.094,.099,.084,p);
  vara(b);seta(r,-.566,1.433,.317,.173);
  aro('hips',0,.44,0,.29,m,.042,Math.PI/2);break;
 case 'velo':
  coleta(tinta);bola(h,0,1.30,.183,.222,.098,.119,tinta);
  aro(u,0,1.158,0,.236,m,.073,Math.PI/2);
  for(let i=0;i<2;i++)hoja(f,[.123,1.14,-.143],[.79,1.41-i*.495,-.48],.108,m,acero);
  bar(s,'hips',[0,.672,.24],[.459,.099,.067],g,.13);
  joya(r,-.631,1.199,.285,.087,acero,1.79);
  palo(r,puno,[-.631,1.199,.285],.029,tinta);break;
 case 'veta':
  bola(t,0,1.595,0,.33,.287,.304,0xe8891d);
  bola(t,0,1.59,.094,.38,.05,.36,g);
  aro(t,0,1.686,.33,.103,b,.036);
  bola(t,0,1.686,.34,.094,.094,.043,0xffdb72,.85);
  bar(s,f,[.225,.914,-.335],[.47,.621,.33],m);
  for(let i=0;i<3;i++)joya(f,.209+i*.122,1.31+i%2*.134,-.332,.115,g,2,.34);
  palo(r,[-.34,.747,.276],[-.673,1.324,.29],.034,b);
  for(const k of q)hoja(r,[-.673,1.324,.29],[-.67+k*.289,1.224+k*.154,.29],.071,acero,blanco);
  break;
 case 'corsaria':
  bola(t,0,1.615,-.01,.471,.075,.335,c);
  for(const k of q){
   palo(t,[0,1.889,.12],[k*.397,1.63,.118],.143,c,.08);
   palo(t,[0,1.956,.23],[k*.412,1.66,.214],.022,g);
   hoja(h,[k*.17,1.46,-.146],[k*.57,.94,-.44],.191,p);
  }
  for(let j=0;j<3;j++)hoja(t,[.23,1.75,0],[.54+j*.094,2.073-j*.128,-.08],.091,blanco,acero);
  star(s,t,[0,1.77,.273],.104,g);
  aro(r,-.514,1.018,.286,.123,oro,.027);
  palo(r,puno,[-.818,1.31,.31],.043,acero,.074);
  s.spike(r,[-.818,1.31,.31],[-.879,1.61,.31],.079,acero,0,false,.53);
  break;
 case 'bufon':
  bola(t,0,1.636,-.03,.319,.175,.28,c);
  for(const k of q){
   palo(t,[k*.093,1.68,0],[k*.312,1.892,0],.168,c,.104);
   palo(t,[k*.312,1.892,0],[k*.49,1.537,0],.104,c,.023);
   bola(t,k*.49,1.537,0,.062,.062,.062,oro);
   bola(t,k*.381,1.736,.065,.044,.057,.044,blanco);
   bola(f,k*.59,.42,-.33,.052,.052,.052,oro);
  }
  for(let j=-3;j<=3;j++){
   hoja(u,[j*.067,1.182,.118],[j*.113,.96+Math.abs(j)*.04,.235],.066,blanco);
   hoja('hips',[j*.057,.616,.15],[j*.122,.209,.17],.083,j%2?c:g);
  }
  vara(oro);bola(r,-.554,1.436,.315,.135,.13,.124,c);
  for(const k of q)joya(r,-.552+k*.117,1.43,.357,.06,oro);
  break;
 case 'lobo':
  bola(t,0,1.634,-.044,.327,.241,.287,m);
  bola(t,0,1.645,.21,.157,.091,.187,g);
  bola(t,0,1.648,.383,.061,.041,.046,tinta);
  for(const k of q){
   s.spike(t,[k*.16,1.765,0],[k*.285,2.035,-.069],.127,g,0,false,.69);
   bola(t,k*.147,1.724,.208,.039,.028,.031,tinta);
   for(let j=0;j<4;j++)hoja(h,[k*.197,1.63-j*.149,-.13],[k*(.42+.049*j),1.349-j*.185,-.354],.148,m,g);
   bola(k>0?'armL':'armR',k*.254,1.09,0,.168,.135,.17,g);
  }
  palo(r,[-.167,.534,.28],[-.69,1.255,.29],.031,b);
  hoja(r,[-.69,1.255,.29],[-.906,1.563,.29],.109,acero,blanco);break;
 case 'marea':
  coleta(b);aro(h,0,1.64,0,.285,acero,.046,Math.PI/2);
  vara(b);
  palo(r,[-.72,1.39,.31],[-.39,1.39,.31],.025,g);
  for(let j=-1;j<=1;j++)palo(r,[-.555+j*.165,1.39,.31],[-.62+j*.18,1.724-.066*Math.abs(j),.31],.044,g,.003);
  for(let j=0;j<3;j++)aro(l,.427,.676,.173+j*.035,.163,oro,.022);
  break;
 case 'alba':
  aro(t,0,1.569,-.299,.447,oro,.038);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   joya(t,.455*Math.sin(a),1.569+.455*Math.cos(a),-.299,.065,0xffec94,1.44,.35);
  }
  for(const k of q)for(let j=0;j<3;j++)hoja(h,[k*.203,1.586,-.095],[k*(.36+j*.12),.51+j*.17,-.37],.174,p,blanco);
  palo('hips',[0,.21,0],[0,.655,0],.397,c,.18);
  aro('hips',0,.221,0,.39,g,.026,Math.PI/2);
  vara(oro);star(s,r,[-.56,1.503,.321],.203,oro,.42);
  joya(r,-.56,1.503,.36,.086,blanco,1.37,.78);break;
 case 'cuervo':
  bola(t,0,1.69,0,.539,.064,.424,m);
  palo(t,[0,1.696,0],[.128,1.97,-.08],.334,c,.163);
  palo(t,[.128,1.97,-.08],[.493,1.859,-.214],.164,c,.015);
  aro(t,.02,1.77,0,.298,0x966049,.029,Math.PI/2);
  joya(t,.106,1.754,.31,.069,oro);
  for(const k of q)for(let j=0;j<5;j++)hoja(f,[k*.149,1.116-j*.084,-.116],[k*(.668-j*.054),.958-j*.177,-.394],.103,m,p);
  aro(r,-.523,.868,.29,.118,tinta);
  bola(r,-.523,.713,.29,.117,.154,.118,0xad43ee,.77);
  for(const y of [.569,.852])palo(r,[-.523,y,.29],[-.523,y+.047,.29],.136,tinta);
  for(const k of q)bar(s,r,[-.523+k*.085,.713,.359],[.022,.27,.026],tinta);
  break;
 }
 // Acabados de vestuario y accesorios por oficio.
 const borde=id==='velo'?m:g;
 for(const k of q){
  const lado=k>0?'armL':'armR';
  for(let i=0;i<3;i++){
   joya(u,k*(.074+i*.037),.84+i*.085,.246-i*.013,.019,borde);
   joya(f,k*(.26+i*.102),.31+i*.107,-.314,.027,borde,1.35);
  }
  hoja(h,[k*.138,1.611,.223],[k*.203,1.466,.285],.059,p,id==='velo'?blanco:0xab81a1);
  if(['asta','ronin','ascuas','lobo'].includes(id)){
   for(let j=0;j<3;j++)bar(s,lado,[k*(.244+j*.033),1.121-j*.064,.137],[.178,.046,.057],j===1?b:borde,k*.19);
  }
  if(['alba','seta','bufon','escarcha'].includes(id)){
   for(let j=0;j<3;j++)joya('hips',[.066,.153,.239][j]*k,.365,.249-j*.029,.034,id==='alba'?oro:m,1.65);
   hoja(u,[k*.194,1.163,.041],[k*.061,.985,.243],.074,blanco,borde);
  }
  if(['corsaria','cuervo','velo','marea'].includes(id)){
   hoja(f,[k*.19,.98,-.136],[k*.72,.48,-.356],.154,c,borde);
   joya(h,k*.235,1.293,.129,.039,oro,1.55);
   bar(s,'hips',[k*.141,.659,.237],[.155,.054,.03],borde,k*.32);
  }
 }
 if(id==='bobina'||id==='veta'){
  for(let j=0;j<4;j++)bar(s,u,[-.14+j*.086,.798+j*.092,.229],[.115,.083,.045],j%2?b:0x815130,.66);
  bar(s,l,[.389,.72,.235],[.209,.208,.121],b);
  bar(s,l,[.389,.764,.301],[.216,.066,.021],g);
  joya(l,.389,.72,.321,.036,oro);
 }
 if(id==='asta'){
  joya(l,.387,.837,.628,.073,0xb32c30,1.24);
  for(const k of q)joya(l,.387+k*.116,.804,.534,.029,blanco);
 }
 if(id==='cuervo')for(let j=0;j<4;j++)hoja(f,[.172,.992,-.09],[.731,.94-j*.19,-.28],.094,m,0x714789);
 if(id==='ascuas'||id==='ronin'){
  for(let j=0;j<4;j++)hoja(h,[.256,1.696,-.17],[.694-j*.066,1.756-j*.205,-.408],.071,p,m);
  for(let j=0;j<3;j++)joya('hips',.23,.606-j*.081,.158,.037,oro);
 }
 return s.build(.031);
}
export const idsRivales3D=[...Object.keys(paletas),'orbita','peste'];
export function rival3D(id){
 if(id==='orbita')return elio3D();
 if(id==='peste')return vaho3D();
 if(!Object.hasOwn(paletas,id))return null;
 if(!cache.has(id))cache.set(id,esculpe(id));
 const rival=rig(cache.get(id),B,mat({},251));let tiempo=0;
 rival.pose=(dt,{accion=0}={})=>{
  tiempo+=dt;
  const a=rival.B,k=Math.sin(tiempo*2.7);
  a.hips.position.y=a.hips.rest.y+k*.009;
  a.head.rotation.y=Math.sin(tiempo)*.05;
  a.cape.rotation.x=k*.064;
  a.armR.rotation.x=-accion*.72+k*.038;
  a.chest.rotation.y=accion*.28;
 };
 return rival;
}
