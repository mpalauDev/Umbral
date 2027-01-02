// Lo que da vida a cada partida fuera del combate: encuentros, criaturas marcadas, lazos, hoguera, augurios, sombras e historia de cada mundo.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas, sin gráficos, están en lances.js; los datos, en los .json de esta carpeta.
import { traje } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { icon } from '../interfaz/icons.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { figura, hayFigura, estela } from '../escenario/adornos.js';
import { skinGeo } from '../refugio/skins.js';
import { hex, rng } from '../nucleo/util.js';
import { sortea } from './zonas.js';
import { pisado } from './iniciales.js';
import { prendidas } from './mechas.js';
import { marcaDe, sorteaMarca, lazosDe, modsDe, augurioDe, riesgoDe, augura, falta, sale, eligeLance } from './lances.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const Encuentros = {
  // ---------- marcas y lazos
  marcaDe(id) { return marcaDe(this.D.marcas, id); },
  // La marca que lleva la primera salvaje de una sala, siempre la misma para esa sala; '' si ninguna
  marcaSala(s) { if (this.run.first) return ''; const r = rng(s.semilla + 9), segura = s.tipo === 'captura' && this.suerte(s).marcada; return segura || r() < this.D.marcas.prob * (1 + this.riesgo('marcadas') + (this.talento('marcadas') + this.favor('marcadas')) / 100) ? sorteaMarca(this.D.marcas, r) : ''; },
  premiaMarcadas(L) { const K = this.D.marcas; for (const c of L) if (this.marcaDe(c.marca)) { this.gana(K.ceniza, this.hero.position); this.premia(c.id, K.caramelos); } },
  lazos() { return lazosDe(this.D.lazos, this.team); },
  // Antes de cada combate: los lazos de ahora y los PP que recuperan las marcadas
  preparaEquipo(rivales) {
    const M = this.run.mods; for (const k in M) if (k.startsWith('lazo.')) delete M[k]; Object.assign(M, modsDe(this.lazos()));
    for (const c of [...this.team, ...rivales]) { const m = this.marcaDe(c.marca); if (m?.pp) this.M.daPP(c, m.pp); }
  },
  // Chispas del color de su marca alrededor de una criatura marcada
  brillaMarca(dt) {
    if (!this.run) return; const chispa = (p, m, r, h, s = 3) => { if (Math.random() < dt * 9) this.fx.p(p.x + (Math.random() - .5) * r, .15 + Math.random() * h, p.z + (Math.random() - .5) * r, { vy: .9, l: .9, s, s2: 1, ramp: m.rampa, sw: 1.2 }); };
    if (this.battle) { for (const l of this.battle.L) for (const u of l) { const m = u && !u.hide && this.marcaDe(u.c.marca); if (m && u.act.vis) chispa(u.act.pos, m, 1.3, 1.6); } return; }
    this.team.slice(0, 2).forEach((c, i) => { const m = this.marcaDe(c.marca), a = this.allies[i]; if (m && a && a.vis && !a.off) chispa(a.pos, m, 1, 1.2); }); const S = this.room?.sitios, q = S ? S.find(q => !q.quieta && q.sitio.grupo[0].marca) : !this.clear && this.mata, m = q && this.marcaDe((q.sitio?.grupo ?? this.foeT)?.[0]?.marca); if (m) for (let i = 0; i < 4; i++) chispa(q.p, m, 2.8, 1.6, 6);
  },

  // ---------- riesgos: augurio de esta planta y sombras de la partida
  riesgo(clave) { return this.run ? riesgoDe(this.D.riesgos, this.run, clave) + this.efectoDuro(clave) + this.efectoFase(clave) : 0; },
  augurio() { return augurioDe(this.D.riesgos, this.run?.augurio); },
  // Tras vencer a un jefe: tres augurios para la planta de abajo, o ninguno
  async eligeAugurio() {
    const R = this.run, K = this.D.riesgos, L = augura(K, this.rnd, [R.augurio]); R.augurio = ''; snd('reliquia', { gain: .5 }); const id = await this.ui.augurios(L), a = augurioDe(K, id); if (!a) return; R.augurio = id; snd('potenciar');
    this.fx.ring(this.hero.position, 3, 'fantasma'); await this.recibe(a.da, null, 'Lo que trae el augurio');
  },

  // ---------- hoguera: una cosa de tres, una sola vez
  // Gasta el fuego de esta sala: se queda sin llamas, sin luz y sin nada que usar
  gastaHoguera() { this.suceso('hoguera'); const s = this.sala, r = this.room, F = r?.fuego; s.fuego = 1; if (s.torre?.n) this.run.torre.fuego = 1; this.quita(s); if (!F) return; r.torches = r.torches.filter(t => t !== F.t); F.l.base = F.l.i = 0; this.fx.dust(F.t.p, 16, 1.4); this.ui.float(F.t.p.clone().setY(1.8), 'La hoguera se apaga', '#d8cfe8'); },
  // Parte de la vida que cura descansar, antes de los riesgos. Los objetos clave con hoguera_mas se suman
  curaFuego() { return this.has('pan_de_ceniza') ? 1 : Math.min(1, this.D.partidaDemo.curaHoguera + (this.talento('hoguera') + (this.D.dones || []).reduce((n, d) => n + (d.efecto === 'hoguera_mas' && this.meta.dones?.includes(d.id) ? d.valor : 0), 0)) / 100); },
  async hoguera(p) {
    if (this.sala.fuego) return;
    const cura = Math.round(this.curaFuego() * (100 - this.riesgo('cura'))), frio = this.riesgo('sin_hoguera'), sabe = this.team.some(c => this.prestados(c).length); this.mode = 'choice';
    for (;;) {
      const v = await this.ui.cartas('El fuego aún calienta', 'Solo da para una cosa y después se apaga', [
        { v: 'cura', icono: 'hoguera', color: '#ffb35c', nombre: 'Descansar', texto: frio ? 'Las brasas están frías' : `Cura un ${cura}% a todo el equipo y recupera sus PP`, no: frio }, { v: 'nivel', icono: 'sube', color: '#c9ec74', nombre: 'Entrenar', texto: 'Una criatura sube dos niveles' },
        { v: 'ensena', icono: 'cambio', color: '#8af0dc', nombre: 'Contarse trucos', texto: sabe ? 'Una criatura aprende un movimiento de otra del equipo' : 'Nadie tiene nada que enseñar', no: !sabe }], 'Ahora no');
      if (v === '-1') { this.mode = 'explore'; return; } if (v === 'cura') { this.gastaHoguera(); return this.rest(p); }
      const c = await this.ui.elige(v === 'nivel' ? '¿Quién entrena?' : '¿Quién aprende?', this.team.filter(c => v === 'nivel' || this.prestados(c).length)); if (!c) continue;
      if (v === 'nivel') { this.gastaHoguera(); await this.creceCon({ nivel: 2 }, c); }
      else { const L = this.prestados(c), a = await this.ui.movimiento(c, L); if (!a) continue; this.gastaHoguera(); const cola = []; this.ensena(c, [a], cola); await this.preguntaYEvoluciona(cola, []); snd('mejora'); this.ui.hud(); }
      this.fx.flame(p.clone().setY(.4), .8, 30, 'fuego', 1.6); this.open(); return;
    }
  },
  // Movimientos que c podría aprender de sus compañeras
  prestados(c) { return [...new Set(this.team.filter(q => q !== c).flatMap(q => q.ataques))].filter(a => a !== this.D.basico && !c.ataques.includes(a)); },

  // ---------- encuentros
  monta_encuentro(s, r) {
    const R = this.run, K = this.D.encuentros, rn = rng(s.semilla + 3); s.lance = eligeLance(K, rn, R.lances ||= [], { region: this.region.id, fase: this.fase?.id }); R.lances.push(s.lance); const E = K.lista.find(e => e.id === s.lance), p = V(0, 0, 0);
    if (E.opciones.some(o => o.da?.trueque)) { const W = this.pesosSalvajes(), T = this.team.map(c => this.prog.base(c.id)), L = Object.keys(W).filter(i => !T.includes(this.prog.base(i))); s.trueque = { id: sortea(L.length ? L : Object.keys(W), W, rn), marca: sorteaMarca(this.D.marcas, rn) }; necesita([s.trueque.id]); }
    let f; if (hayFigura(E.figura)) { f = figura(E.figura); r.tick = () => f.tick(this.time); } else { const m = new THREE.Mesh(skinGeo(this.hero, E.figura), this.hero.material.clone()); f = { g: m }; r.tick = () => { const h = this.hero.position; if (r === this.room) m.rotation.y = Math.atan2(h.x, h.z); m.position.y = Math.abs(Math.sin(this.time * 1.7)) * .03; }; }
    if (hayFigura(E.figura)) f.g.rotation.y = Math.PI / 4; r.group.add(f.g); r.colliders.push({ x: 0, z: 0, r: hayFigura(E.figura) ? 1.15 : .5 }); this.luz(r, V(.6, 2, .6), hex(parseInt(E.color.slice(1), 16)).map(v => v * 1.1), 6, 1.1, 3).slow = 1;
    R.puntos[s.id] = [{ p, y: 3.2, cerca: 2.2, lejos: 7, html: () => `${icon(E.icono, E.color, 2)}<b>${E.nombre}</b>`, go: async () => { this.mode = 'choice'; if (await this.encuentro(E, s)) { this.quita(s); this.hecha(s.id); this.suceso('trato'); if (this.favor('propina')) { this.daBolas(1, p); this.gana(10, p); } } this.ui.hud(); if (this.run) this.mode = 'explore'; } }];
    this.ensenaAviso('encuentro', 'Aquí hay alguien, o algo, con un trato. Acércate y decide; también puedes irte.');
  },
  bolsillo() { const R = this.run; return { ceniza: R.ceniza, llaves: R.llaves, bolas: this.cuantasBolas, mechas: Object.keys(R.pod).length, equipo: this.team.length }; },
  // Devuelve true cuando el encuentro se ha terminado; false si te vas sin elegir y puedes volver
  async encuentro(E, s) {
    const nombre = s.trueque && this.D.criaturas[s.trueque.id].nombre, txt = t => t.replace('{trueque}', nombre || 'la suya'); let hecho = false;
    for (;;) {
      const O = E.opciones.map(o => ({ ...o, texto: txt(o.texto), dice: txt(o.dice), falta: falta(o.pide, this.bolsillo()) || (o.da?.despide && !this.prescindibles().length ? 'No puedes dejar a nadie' : '') })), i = await this.ui.trato(E, O, hecho ? 'Marcharse' : E.sale || 'Seguir tu camino', s.trueque); if (!(i >= 0)) return hecho;
      const o = O[i]; let c = null; if (o.elige) { c = await this.ui.elige(o.elige, o.da?.despide ? this.prescindibles() : o.da?.curaElegida || o.da?.danoElegida || o.da?.trueque ? this.team.filter(q => q.vida > 0) : this.team); if (!c) continue; }
      this.paga(o.pide); hecho = true; if (o.azar) { const q = sale(o.azar, this.rnd); await this.ui.modal(`<h2>${E.nombre}</h2><p class="lan">${q.dice}</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`, 0, 'enc'); await this.recibe(q.da, c, E.nombre, s); } else await this.recibe(o.da, c, E.nombre, s);
      this.ui.hud(); if (!o.repite) return true; await this.wait(.35);
    }
  },
  // Con dos jugadores nadie puede quedarse sin criaturas
  prescindibles() { return this.team.filter(c => this.suyas(c.j).length > 1 && this.team.some(q => q !== c && q.vida > 0)); }, // y tiene que quedar alguna en pie
  paga(p) {
    if (!p) return; const R = this.run; R.ceniza -= p.ceniza || 0; R.llaves -= p.llaves || 0; this.pagaBolas(p.bolas || 0);
    for (let i = 0; i < (p.mecha || 0); i++) { const L = Object.keys(R.pod), id = L[Math.floor(this.rnd() * L.length)]; if (!--R.pod[id]) delete R.pod[id]; } if (p.mecha) { for (const c of this.team) this.setLevel(c, c.nivel); this.luzFarol(); } this.ui.hud();
  },
  // Todo lo que puede dar (o quitar) un encuentro o un augurio. c: la criatura elegida, si la hay
  async recibe(da, c, titulo, s) {
    if (!da) return; const R = this.run, p = this.hero.position, a = c && this.allies[this.team.indexOf(c)], brilla = t => { const q = a && !a.off ? a.mid : p.clone().setY(1.2); this.fx.burst(q, 40, t, 3.5, { up: 1.5 }); };
    if (da.dano) { this.pagaVida(da.dano); await this.wait(.35); } if (da.danoElegida) { c.vida = Math.max(1, Math.round(c.vida * (1 - da.danoElegida))); if (a) this.ui.dmg(a.top, '−', '#ff8a7a'); } if (da.curaElegida) c.vida = c.vidaMax; if (da.cura) this.cura(da.cura);
    if (da.marca) { this.marca(c, sorteaMarca(this.D.marcas, this.rnd, c.marca)); const m = this.marcaDe(c.marca); brilla(m.rampa); snd('potenciar'); await this.ui.marcada(c, m); }
    if (da.despide) { brilla('fantasma'); snd('debilitado'); this.suelta(c); this.team = this.team.filter(q => q !== c); this.ordena(); this.followers(); this.ui.hud(); await this.wait(.6); }
    if (da.trueque && s?.trueque) { const q = s.trueque, i = this.team.indexOf(c); await necesita([q.id]); const n = this.mio(q.id, c.nivel + 1, { marca: q.marca, naturaleza: this.prog.naturalezaSalvaje(q.id, this.rnd) }); if (R.dos) n.j = c.j; n.vida = Math.max(1, Math.round(c.vida / c.vidaMax * n.vidaMax)); this.suelta(c); this.team[i] = n; /* llega igual de cansada: cambiar no cura */ const b = this.prog.base(q.id); if (!this.meta.seen.includes(b)) this.meta.seen.push(b); (R.nat[b] ||= []).push(n.naturaleza); this.save(); this.followers(); snd('mejora'); await this.ui.joined(n, this.D); }
    if (da.nivel) { await this.creceCon({ nivel: da.nivel }, c); this.mode = 'choice'; }
    if (da.ceniza) this.gana(da.ceniza, p); if (da.llaves) this.daLlaves(da.llaves, p); if (da.bolas) this.daBolas(da.bolas, p); if (da.objeto) this.item('tesoro', p);
    if (da.mapa) { this.revelaPlanta(false); snd('reliquia'); this.ui.float(p.clone().setY(2.4), 'Ves el mapa entero', '#8af0dc'); }
    if (da.oscura) R.dark = true; if (da.huevo) { (R.huevos ||= []).push({ faltan: this.D.encuentros.huevo.combates, marca: sorteaMarca(this.D.marcas, this.rnd) }); snd('recoger'); this.ui.float(p.clone().setY(2.4), 'Llevas un huevo', '#fff0c8'); }
    for (let i = 0; i < (da.reliquia || 0); i++) await this.relic(titulo); for (let i = 0; i < (da.mecha || 0); i++) await this.eligeMecha(titulo); this.ui.hud();
  },
  // Todas las salas de la planta pasan a verse en el mapa. secretas: también las que están tras un muro hueco
  revelaPlanta(secretas = true) { const R = this.run, m = R.mapa; R.vista = R.planta; m.conocidas = [...new Set([...m.conocidas, ...m.piso.salas.filter(q => (secretas || q.tipo !== 'secreta') && !m.visitadas.includes(q.id)).map(q => q.id)])]; },
  marca(c, id) { const k = c.vida / c.vidaMax; c.marca = id; this.setLevel(c, c.nivel); c.vida = k > 0 ? Math.max(1, Math.round(k * c.vidaMax)) : 0; },
  // Tras cada combate ganado, los huevos están un poco más cerca de abrirse
  async huevos() {
    const R = this.run; for (const h of [...R.huevos || []]) if (--h.faltan <= 0) {
      R.huevos.splice(R.huevos.indexOf(h), 1); const W = h.id && this.D.criaturas[h.id] ? { [h.id]: 1 } : this.pesosSalvajes(), T = this.team.map(c => this.prog.base(c.id)), L = Object.keys(W).filter(i => !T.includes(this.prog.base(i))), nivel = Math.max(1, Math.round(this.team.reduce((s, q) => s + q.nivel, 0) / this.team.length)), id = (i => h.id ? this.prog.forma(i, nivel) : i)(sortea(L.length ? L : Object.keys(W), W, this.rnd)); await necesita([id]); snd('reliquia');
      const c = this.mk(id, nivel, { marca: h.marca, naturaleza: this.prog.naturalezaSalvaje(id, this.rnd) }); this.sorteaShiny([c]); await necesita([traje(c)]); if (traje(c) !== id) { this.prog.abreShiny(id); this.celebraShiny(); } await this.ui.modal(`<h2>El huevo se abre</h2><div class="nace">${this.ui.dibujo(traje(c))}</div><p>Es ${c.nombre}${traje(c) === id ? '' : ', ¡y es shiny!'}, y te mira como si llevaras toda la vida juntos.</p><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`, 0, 'enc'); if (R.dos) c.j = await this.ui.quien(c); await this.join(c);
    } this.ui.hud();
  },

  // ---------- los mundos y su historia
  get mundo() { return this.D.mundos?.[this.planta.mundo - 1] ?? null; },
  // Cuántas plantas de su mundo hay antes que la i, y si es la última
  sitio(i = this.run.planta) { const L = this.D.plantas, w = L[i].mundo, n = L.slice(0, i).filter(p => p.mundo === w).length; return { n, ultima: L[i + 1]?.mundo !== w }; },
  lugar(i = this.run.planta) { return this.D.mundos?.[this.D.plantas[i].mundo - 1]?.plantas?.[this.sitio(i).n] || this.D.plantas[i].nombre; },
  // La primera vez que se pisa un mundo se cuenta su historia
  async cuentaMundo() { const m = this.mundo, V = this.meta.mundos ||= {}; if (!m || V[m.id] || this.sitio().n) return; const L = pisado(this.D, this.meta, m.id) ? [] : this.D.reparto.luego[m.id] || []; V[m.id] = { }; this.save(); if (m.historia?.length) await this.ui.prologo(m.historia, m.color); if (L.length) await this.estrenaIniciales(L, m); },
  // Llegar a un mundo por primera vez abre sus iniciales en el laboratorio
  async estrenaIniciales(L, m) { await necesita(L); snd('mejora'); await this.ui.iniciales(L, m); },
  // Al vencer al último jefe de un mundo, su desenlace. Se recuerda quién era
  async cuentaFinal(jefe) { const m = this.mundo, V = this.meta.mundos ||= {}; if (!m?.desenlace?.length || !this.sitio().ultima) return; const fin = this.run.carrera?.fin, W = V[m.id]?.vistos ?? [], nuevo = !V[m.id]?.fin || !!m.desenlaces?.[fin] && !W.includes(fin); V[m.id] = { fin: jefe, ...(m.desenlaces ? { vistos: [...new Set([...W, fin].filter(Boolean))] } : {}) }; this.save(); if (nuevo) await this.ui.prologo((m.desenlaces?.[this.run.carrera?.fin] ?? m.desenlace).map(t => t.replaceAll('{jefe}', jefe)), m.color); },
  // Reparte por la planta hasta dos inscripciones de este mundo, primero las que no hayas leído
  ponVoces(piso) {
    const m = this.mundo, n = this.sitio().n + 1, L = (m?.voces || []).map((v, i) => [v, i]).filter(([v]) => v.planta === n), ya = this.meta.voces || [], r = rng(this.run.seed + this.run.planta * 13 + 5), S = r.shuffle(piso.salas.filter(s => ['inicio', 'hoguera', 'altar', 'tesoro', 'encuentro', 'tienda', 'boveda'].includes(s.tipo)));
    r.shuffle(L).sort((a, b) => ya.includes(`${m.id}.${a[1]}`) - ya.includes(`${m.id}.${b[1]}`)).slice(0, 2).forEach(([, i], k) => { if (S[k]) S[k].voz = i; });
  },
  monta_voz(s, r) {
    const m = this.mundo, v = m?.voces?.[s.voz]; if (!v) return; const L = this.run.puntos[s.id] ||= [], R = rng(s.semilla + 21); let p = null, b = 1e9; for (let i = 0; i < 160; i++) { const x = R.r(-s.w, s.w), z = R.r(-s.h, s.h), d = x + z; if (d < b && r.free(x, z, .75) && Math.hypot(x, z) > 3 && r.doors.every(q => Math.hypot(q.pos.x - x, q.pos.z - z) > 2.8) && L.every(q => Math.hypot(q.p.x - x, q.p.z - z) > 2.6)) { b = d; p = V(x, 0, z); } } if (!p) return;
    const g = estela(m.color), clave = `${m.id}.${s.voz}`; g.position.copy(p); g.rotation.y = Math.PI / 4; r.group.add(g); r.colliders.push({ x: p.x, z: p.z, r: .5 }); this.luz(r, p.clone().setY(1.3).add(V(.5, 0, .5)), hex(parseInt(m.color.slice(1), 16)), 3.2, .9, 2).slow = 1;
    L.push({ p, y: 2, cerca: 1.7, lejos: 5, fijo: true, html: c => `${icon('ojo', m.color, 2)}<b>${c ? 'Leer' : 'Inscripción'}</b>`, go: async () => { this.mode = 'choice'; const V = this.meta.voces ||= [], nueva = !V.includes(clave); if (nueva) { V.push(clave); this.save(); } await this.ui.lee(v, m, nueva); if (nueva) this.gana(4, p); this.mode = 'explore'; } });
  },
  // La primera vez que se entra a ver al jefe: la cámara va hasta él. En las plantas con "entrada": "tanque", sale de su encierro
  async presentaJefe(s, r) {
    const f = this.foe, g = this.gfx, h = this.hero.position, m = this.mundo; if (!f) return; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; const de = g.target.clone(), a = f.pos.clone(), alto = a.clone().setY(1.7), z = g.zoom, va = (x, y, d, zy) => this.tween(d, t => { const k = t * t * (3 - 2 * t); g.target.lerpVectors(x, y, k); g.zoom = z + (zy - z) * k; }), chispa = () => this.fx.burst(a.clone().setY(1.2), 14, 'electrico', 3, { up: 1 });
    let q = null; if (this.planta.entrada === 'tanque') { q = figura('tanque'); q.g.position.copy(a); q.g.rotation.y = Math.PI / 4; r.group.add(q.g); f.vis = false; }
    await va(de, alto, .8, g.zE * 1.25); if (this.foe !== f) return;
    if (q) { this.base = .45; for (let i = 0; i < 3; i++) { snd('chispazo', { gain: .5 + i * .2 }); chispa(); this.fx.glow(a.clone().setY(1.6), 2.4 + i, 'vinculo', .4); g.shake = .12 + i * .08; await this.tween(.42, t => { q.v.scale.set(1 + Math.sin(t * 30) * .03, 1, 1 + Math.cos(t * 30) * .03); }); }
      snd('derrumbe'); snd('muro', { gain: .8 }); q.v.visible = false; g.flash = .8; g.flashC = [.6, 1, .9]; g.shake = .5; this.fx.burst(a.clone().setY(1.6), 90, 'vinculo', 6, { up: 2.5, l: 1 }); this.fx.burst(a.clone().setY(1), 60, 'hielo', 5, { up: 2 }); this.fx.ring(a, 4, 'vinculo', .6); f.vis = true; this.base = 1; r.group.remove(q.g); }
    if (this.foe !== f) return; f.flash = 1; f.squash(.7, 1.4); this.ui.banner(this.guardian(s), s.torre ? this.T[s.tr].oficio : this.lider ? this.T[this.lider.id].oficio : m?.jefe && this.sitio().ultima ? m.jefe : 'Guarda la bajada', (s.torre ? this.pisoDe(s).tipo : this.lider?.tipo) ?? this.foeT[0].tipos[0], true); snd('potenciar'); g.shake = Math.max(g.shake, .25); await this.wait(1.7); await va(alto, h.clone().addScaledVector(BACK, 1.3), .6, g.zE); g.zoom = g.zE; if (this.mode === 'trans') this.mode = 'explore';
  }
};
