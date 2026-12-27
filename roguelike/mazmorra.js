// La mazmorra durante la partida: qué hay en cada sala del piso generado, cómo se entra, se sale y se viaja.
// Son métodos de Game (se añaden a su prototipo en game.js); PisoVivo se ocupa de la geometría y las puertas.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { chest, bonfire } from '../escenario/world.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { icon } from '../interfaz/icons.js';
import { generarPiso, refuerzoEn } from './pisos.js';
import { pesosDe, idZona, sortea, dentro } from './zonas.js';
import { temasDe } from '../escenario/estilos.js';
import { plantaMata } from '../escenario/mata.js';
import { PisoVivo } from '../escenario/piso-vivo.js';
import { Minimapa } from '../interfaz/minimapa.js';
import { hex, easeOut } from '../nucleo/util.js';
import { snd, setDark } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOMBRE = { inicio: 'Entrada', captura: 'Sala de captura', entrenador: 'Entrenador', capitan: 'La Capitana', tesoro: 'Cámara del tesoro', tienda: 'Tienda', hoguera: 'Hoguera', jefe: 'El Umbral', secreta: 'Sala secreta' };
const PUERTA = { inicio: 'Entrada', captura: 'Captura', entrenador: 'Entrenador', capitan: 'Capitana', tesoro: 'Tesoro', tienda: 'Tienda', hoguera: 'Hoguera', secreta: 'Secreta' };
const ICONO = { inicio: 'farol', captura: 'planta', entrenador: 'combate', capitan: 'elite', tesoro: 'cofre', tienda: 'ceniza', secreta: 'ojo' };
const PUNTO0 = 10;   // las etiquetas 0 a 9 son de puertas; desde aquí, de cosas con las que se interactúa
const BLOQUEO = 19;  // la del paso bloqueado que tengas cerca
const RIVAL = 20;    // la del rival de la sala, solo con el dedo
const tactil = () => matchMedia('(pointer:coarse)').matches;
const pieza = (geo, c, e, y = 0) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([...hex(c), e], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); g.translate(0, y, 0); return g; };

export const Mazmorra = {
  get sala() { return this.pv?.sala[this.pv.actual].s || null; },
  // Datos del jefe de este piso, tanto si la lista trae varios como si solo hay uno
  datosJefe(id) {
    const J = this.D.partidaDemo.jefes, q = J.lista[id] ?? { multVida: 2.8, escolta: [] }, E = q.escolta.filter(i => this.cabe(i)), W = Object.entries(this.pesosSalvajes()).sort((a, b) => b[1] - a[1]).map(([i]) => i).filter(i => i !== id && !E.includes(i)); while (E.length < 2 && W.length) E.push(W.shift());
    return { id, nombre: this.D.criaturas[id].nombre, nivelExtra: J.nivelExtra || 0, multVida: q.multVida, multAtaque: q.multAtaque || J.multAtaque, escolta: { criaturas: E, ...J.escoltaMult } };
  },
  // Límite de números de la planta (planta.numeros). cabe: ¿puede salir aquí?; caben: los de una lista que pueden, o los comunes de la planta si no puede ninguno
  cabe(id) { return dentro(this.D.criaturas[id], this.planta); },
  caben(L) { const n = L.filter(i => this.cabe(i)); return n.length ? n : Object.keys(this.pesosSalvajes()); },
  // Un rival de entrenador ya evolucionado, si la evolución también cabe en la planta
  formaAqui(id, nivel) { const f = this.prog.forma(id, nivel); return this.cabe(f) ? f : id; },
  // Jefes posibles aquí: los de la lista que caben; si no cabe ninguno, las tres más fuertes de las que sí, sin contar la vida
  jefesAqui() {
    const J = this.D.partidaDemo.jefes.lista, C = this.D.criaturas, P = this.planta, L = Object.keys(J).filter(i => this.cabe(i) && (!P.jefes || P.jefes.includes(C[i].num))); if (L.length) return L;
    const fuerza = i => ['ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].reduce((s, k) => s + C[i][k], 0), T = Object.keys(C).filter(i => this.cabe(i)).sort((a, b) => fuerza(b) - fuerza(a)).slice(0, 3); return T.length ? T : Object.keys(J);
  },
  // Peso de cada salvaje en la planta actual: { id: peso }. Las reglas, en zonas.js
  pesosSalvajes() { const D = this.D, i = this.run.planta; return pesosDe(Object.fromEntries(Object.entries(D.criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, zonas: c.zonas, evolucionada: !!c.previa }])), this.planta, idZona(this.planta, i), D.captura); },

  async bajar() {
    const R = this.run, D = this.D, P = this.planta, S = D.partidaDemo.starters, pesos = this.pesosSalvajes(), W = Object.keys(pesos), h = this.hero.position; this.mode = 'trans';
    if (this.gfx.wipe > 0) { this.gfx.wipeAt = h.clone().setY(1); await this.tween(.32, t => { this.gfx.wipe = 1 - t; }); }
    const piso = generarPiso({ semilla: R.seed + R.planta * 7919, ...temasDe(P.estilo, D.estilos[P.estilo]), criaturas: W, primeras: R.planta ? [] : R.sts.map(s => S[s].primera.filter(i => !R.sts.includes(i) && W.includes(i))), pesos, cuantos: k => Math.min(D.partidaDemo.enemigos.max, 2 + refuerzoEn(D.partidaDemo.enemigos.captura, k) + R.planta * D.partidaDemo.enemigos.porPlanta), jefes: (L => { const n = L.filter(i => !R.jefes.includes(i)); return n.length ? n : L; })(this.jefesAqui()) }); // sin repetir jefe mientras queden
    // El equipo se espera; el resto de criaturas del piso llegan de una en una mientras exploras
    R.jefe = piso.salas.find(s => s.tipo === 'jefe').criatura; R.jefes.push(R.jefe); await necesita(this.team.map(c => c.id));
    (async () => { const L = [...piso.salas.filter(s => s.criaturas).sort((a, b) => a.prof - b.prof).flatMap(s => s.criaturas), R.jefe, ...this.datosJefe(R.jefe).escolta.criaturas, ...Object.values(D.entrenadores.lista).flatMap(t => t.criaturas.length > 12 ? [] : this.caben(t.criaturas).slice(0, 12))]; for (const id of L) { if (this.run !== R) return; await necesita([id]); await new Promise(r => setTimeout(r, 60)); } })();
    const Tr = this.rnd.shuffle(Object.keys(D.entrenadores.lista).filter(t => t !== 'capitan')); let k = 0; for (const s of [...piso.salas].sort((a, b) => a.orden - b.orden)) if (s.tipo === 'entrenador') s.tr = Tr[k++ % Tr.length]; else if (s.tipo === 'capitan') s.tr = 'capitan';
    this.salir(); this.dropRoom(); this.clearActors(); R.hecho = {}; R.puntos = {}; this.lampMul = 1; this.gfx.dim = this.base = 1; this.gfx.sat = 1.08; this.destino = null; h.set(0, 0, 0); this.hero.rotation.y = -Math.PI * .75; this.heroSpd = 0;
    this.pv = new PisoVivo({ piso, gfx: this.gfx, fx: this.fx, alMover: (dx, dz) => this.desplaza(dx, dz), alEntrar: (s, r, enlace, nueva) => this.alEntrar(s, r, enlace, nueva), alDescubrir: (s, rompe) => { snd('golpe'); snd('reliquia', { gain: .6 }); this.gfx.shake = .3; this.ui.room('', rompe ? 'Atajo abierto' : 'Has encontrado un pasadizo'); }, rompe: () => !!this.don('rompe_rocas'), alChocar: d => { snd('muro'); this.ui.float(d.pos.clone().setY(2), d.rocas ? 'Aún no sabes romper rocas' : 'Se abre desde el otro lado', '#ffb0a0'); } });
    R.mapa = this.pv.mapa; if (this.don('revela')) R.mapa.conocidas = piso.salas.filter(s => s.tipo !== 'secreta' && s.id !== piso.inicio).map(s => s.id); this.pv.empezar(); const t = this.pv.room.th, g = this.gfx.th; for (const c of ['sunC', 'aT', 'aB', 's1', 's2']) g[c] = t[c].slice(); g.ray = t.ray;
    this.mini ||= new Minimapa(document.querySelector('#ui'), () => { if (this.menu.puede()) this.abrirMapa(); }); this.mini.cam = null; for (const e of Object.values(this.mini.ico)) e.remove(); this.mini.ico = {};
    this.followers(); this.gfx.target.copy(h).addScaledVector(BACK, 1.3); this.gfx.zoom = this.gfx.zE; this.ui.hud(); this.music('exploracion');
    this.ui.tip(tactil() ? 'Toca una puerta para ir hasta ella, o mantén el dedo para caminar' : '<kbd>WASD</kbd> o clic para moverte, <kbd>Espacio</kbd> para dar un golpe de farol'); await this.abreTelon(); this.mode = 'explore';
  },
  // Nivel de los rivales en esta planta
  nivelSala() { return this.level() + (this.planta.nivelExtra || 0); },
  async abreTelon() { this.gfx.wipeAt = this.hero.position.clone().setY(1); await this.tween(.42, t => { this.gfx.wipe = t; }); this.gfx.wipeAt = null; },
  // Fin de la partida: fuera el piso entero. La sala siguiente la pone setRoom, con su tema
  salir() { if (!this.pv) return; this.sinEtiquetas(); this.clearActors(); this.pv.destruir(); this.pv = null; this.room = null; this.puntos = []; this.ui.tip(''); this.mini?.mostrar(false); },
  sinEtiquetas() { (this.ui.dt || []).forEach((_, i) => this.ui.doorTag(i)); },

  // La sala actual siempre está en (0, 0): al cruzar se desplaza todo lo que está suelto en el mundo
  desplaza(dx, dz) {
    const f = p => { p.x -= dx; p.z -= dz; }, fx = this.fx, D = this.destino; f(this.hero.position); if (D) { if (D.p) f(D.p); D.t = 0; } f(this.gfx.target); if (this.gfx.wipeAt) f(this.gfx.wipeAt); for (const a of this.actors) { f(a.pos); a.m.position.x -= dx; a.m.position.z -= dz; } for (const q of this.ghosts) f(q.s.position);
    for (const p of fx.P) { f(p); if (p.x0 !== undefined) { p.x0 -= dx; p.z0 -= dz; } } for (const l of fx.lights) f(l.p); for (const q of fx.quads) if (q.on && q.o.d < 1e8) f(q.m.position);
  },
  // Los rivales de la sala que dejas se deshacen
  despide() { for (const a of [...this.actors]) if (!this.allies.includes(a)) { const d = a.dis; this.tween(.35, t => { a.dis = d + (1 - d) * t; }).then(() => a.dispose()); } this.foes = []; this.foe = this.tr = this.mata = null; this.foeT = null; },
  aparece(a) { this.tween(.4, t => { a.dis = 1 - t; }); a.home = a.pos.clone(); return a; },

  alEntrar(s, r, enlace, nueva) {
    const R = this.run, h = this.hero.position, hostil = this.pv.hostil(s.id); this.room = r; r.spec.tr = s.tr; this.sinEtiquetas(); if (enlace !== null) this.ui.tip(''); this.despide(); this.clear = !!R.hecho[s.id]; R.i = R.mapa.visitadas.length - 1;
    const dark = nueva && R.dark && s.tipo !== 'inicio'; if (dark) R.dark = false; this.base = dark ? .35 : 1; setDark(dark);
    this.allies.forEach((a, i) => { if (hostil && !this.clear || Math.hypot(a.pos.x - h.x, a.pos.z - h.z) > 5) { a.pos.copy(h).addScaledVector(RIGHT, i ? 1.1 : -1.1); this.pv.mover(a.pos, .35); } });
    if (nueva && s.tipo === 'inicio') this.ui.planta(); else if (nueva) { this.ui.room(dark ? `${s.nombre}, a oscuras` : s.nombre, s.tipo === 'jefe' ? this.datosJefe(s.criatura).nombre : s.tr ? this.T[s.tr].nombre : NOMBRE[s.tipo]); snd('escaleras', { gain: .5 }); this[`monta_${s.tipo}`]?.(s, r); }
    this.puntos = R.puntos[s.id] || []; if (!this.clear) this[`rivales_${s.tipo}`]?.(s, r); this.ui.hud();
  },

  // ---------- lo que hay en cada sala
  luz(r, p, c, radio, base, fl) { const l = { p: p.clone(), p0: p.clone(), c, r: radio, i: 0, base, fl }; r.lights.push(l); if (r === this.room && this.pv.sala[this.pv.actual].room.enc) this.gfx.lights.push(l); return l; },
  monta_tesoro(s, r) {
    const p = V(-.6, 0, -.6), c = chest(r.group); c.g.position.copy(p); r.colliders.push({ x: p.x, z: p.z, r: .8 }); const l = this.luz(r, V(-.2, 1.2, -.2), [1.3, 1, .4], 5, 1.2, 1), q = { p, cerca: 1.75, solo: true, go: () => { this.run.puntos[s.id] = this.puntos = []; return this.openChest(c, l); } }; this.run.puntos[s.id] = [q];
  },
  monta_hoguera(s, r) {
    const p = V(0, 0, 0), b = bonfire(r.group); b.position.copy(p); r.colliders.push({ x: 0, z: 0, r: .9 }); r.torches.push({ p: V(0, .25, 0), s: 2.4 }); this.luz(r, V(0, 1.1, 0), [1.5, .8, .3], 9, 2.2, 2); const cura = Math.round(this.D.partidaDemo.curaHoguera * 100);
    this.run.puntos[s.id] = [{ p, y: 2.1, cerca: 2.1, html: () => `${icon('hoguera', '#ffb35c', 2)}<b>Descansar</b><span>cura un ${cura}%, una vez</span>`, go: () => { this.run.puntos[s.id] = this.puntos = []; return this.rest(p); } }];
  },
  monta_secreta(s) { const q = this.D.piso.secreta, R = this.run, p = this.hero.position; R.faroles += q.faroles; R.ceniza += q.ceniza; this.hecha(s.id); snd('cofre'); this.fx.burst(p.clone().setY(1), 60, 'luz', 4, { up: 2 }); this.ui.float(p.clone().setY(2.2), `+${q.faroles} farol`, '#8af0dc'); this.ui.float(p.clone().setY(2.2), `+${q.ceniza} ceniza`, '#d8cfe8'); },
  // Pedestales: farol, un objeto al azar, cura del equipo y reliquia. Se compran una vez cada uno, con la Ceniza de la partida
  monta_tienda(s, r) {
    const T = this.D.piso.tienda, m = this.hero.material, malla = L => { const g = new THREE.Group(); for (const q of L) g.add(new THREE.Mesh(q, m.clone())); return g; }, B = (w, h, y, c, e) => pieza(new THREE.BoxGeometry(w, h, w), c, e, y);
    const L = [
      { n: 'Farol', precio: T.farol, ic: ['farol', '#8af0dc'], d: 'para capturar', g: malla([B(.42, .1, .3, 0x3a2030, 0), B(.32, .5, 0, 0x8af0dc, 1), B(.44, .1, -.28, 0x3a2030, 0)]), da: () => { this.run.faroles++; snd('recoger'); return true; } },
      { n: 'Caldo', precio: T.curarEquipo.precio, ic: ['hoguera', '#c9ec74'], d: `cura al equipo un ${Math.round(T.curarEquipo.cura * 100)}%`, g: malla([pieza(new THREE.CylinderGeometry(.34, .22, .34, 10), 0x8a4a2c, 0, 0), pieza(new THREE.CylinderGeometry(.29, .29, .06, 10), 0xb8e85a, .8, .17)]), da: p => this.cura(T.curarEquipo.cura, p) },
      { n: 'Reliquia', precio: T.reliquia.precio, ic: ['cofre', '#ffd45a'], d: `eliges 1 de ${T.reliquia.opciones}`, g: malla([pieza(new THREE.OctahedronGeometry(.34), 0xffd45a, .7, 0), pieza(new THREE.OctahedronGeometry(.17), 0xffffff, 1, 0)]), da: async () => { const n = this.run.rel.length; await this.relic('Elige tu compra'); return this.run.rel.length > n; } }
    ], ob = this.menu.def(this.menu.sortear('tienda')); if (ob) L.splice(1, 0, { n: ob.nombre, precio: ob.precio, ic: ['cofre', '#c9ec74'], d: ob.texto.toLowerCase(), g: malla([pieza(new THREE.CylinderGeometry(.2, .27, .4, 8), 0x7ab85a, .5, 0), pieza(new THREE.CylinderGeometry(.1, .1, .16, 8), 0x8a4a2c, 0, .27)]), da: p => { if (this.menu.dar(ob.id)) { snd('recoger'); return true; } this.ui.float(p.clone().setY(1.8), 'No te caben más', '#ffb0a0'); snd('ui_error'); return false; } });
    this.run.puntos[s.id] = r.pedestales.slice(0, L.length).map((q, i) => { const o = L[i], p = q.clone().setY(0); o.g.position.copy(q).setY(q.y + .55); r.group.add(o.g); const u = { p, y: 2.1, cerca: 1.9, lejos: 7, g: o.g, html: c => `${icon(...o.ic, 2)}${c ? `<b>${o.n}</b><span>${o.d}</span>` : ''}<b class="${this.run.ceniza < o.precio ? 'no' : ''}">${icon('ceniza', '#d8cfe8', 2)}${o.precio}</b>`,
      go: async () => { if (this.run.ceniza < o.precio) { snd('ui_error'); this.ui.float(p.clone().setY(1.8), `Te faltan ${o.precio - this.run.ceniza} de ceniza`, '#ffb0a0'); return; } this.mode = 'choice'; const ok = await o.da(p); if (ok) { this.run.ceniza -= o.precio; this.run.puntos[s.id] = this.puntos = this.puntos.filter(z => z !== u); this.fx.burst(o.g.position.clone(), 40, 'luz', 3, { up: 1 }); r.group.remove(o.g); this.sinEtiquetas(); } this.ui.hud(); this.mode = 'explore'; } }; return u; });
    r.tick = dt => { for (const u of this.run?.puntos?.[s.id] || []) { u.g.rotation.y += dt * 1.2; u.g.position.y = u.p.y + 1.24 + Math.sin(this.time * 2 + u.p.x) * .07; } };
  },
  // Cura a todo el equipo; devuelve false si no hacía falta
  cura(k, p) { let n = 0; for (const [i, t] of this.team.entries()) { const v = t.vida; t.vida = Math.min(t.vidaMax, Math.round(v + t.vidaMax * k)); n += t.vida - v; const a = this.allies[i]; if (a && t.vida > v) this.ui.dmg(a.top, `+${t.vida - v}`, '#c9ec74'); } if (!n && p) { this.ui.float(p.clone().setY(1.8), 'Tu equipo está sano', '#c9ec74'); snd('ui_error'); return false; } snd('curar'); return true; },

  rivales_captura(s, r) {
    const R = this.run, P = this.D.partidaDemo, o = R.first ? P.primera : P.salvaje, ids = this.salvajes(s), lv = this.nivelSala(), masa = (P.enemigos?.vidaPorExtra ?? 1) ** Math.max(0, ids.length - 2); this.foeT = ids.map(i => this.mk(i, lv, { multVida: o.multVida * masa, multAtaque: o.multAtaque, ivs: this.M.tirarGenes(0, false).ivs, naturaleza: this.prog.naturalezaSalvaje(i, this.rnd) })); // un salvaje no trae mejoras, pero sí naturaleza
    // lejos de las puertas, para que puedas pasar de largo
    let p = V(0, 0, 0), m = -1; for (let k = 0; k < 90; k++) { const x = this.rnd.r(-s.w, s.w), z = this.rnd.r(-s.h, s.h), d = Math.min(7, ...r.doors.filter(q => !q.tapa).map(q => Math.hypot(q.pos.x - x, q.pos.z - z))) - Math.hypot(x, z) * .12; if (d > m && r.free(x, z, 1.1)) { m = d; p = V(x, 0, z); } }
    necesita(ids); r.mata ||= plantaMata(r, p, (x, z) => r.free(x, z, .12), () => this.rnd()); this.mata = r.mata; if (R.first) this.ui.tip('Algo se mueve entre la hierba alta. Písala para descubrir qué es, o sigue por otra puerta.');
  },
  // Pisar la hierba (o darle con el farol, que cuenta como emboscada) saca a los dos que se escondían y empieza el combate
  asalta(golpe) {
    const m = this.mata; if (!m || this.mode !== 'explore') return; this.mata = null; m.baja(); this.destino = null; this.foes = this.foeT.slice(0, 2).map((c, i) => { const f = this.spawnAct(c.id), q = m.focos[i]; f.pos.set(q.x, 0, q.z); f.flash = 1; f.squash(.5, 1.6); f.home = f.pos.clone(); return f; }); this.foe = this.foes[0]; this.visto();
    for (const q of m.focos) this.fx.burst(V(q.x, .5, q.z), 34, 'planta', 4, { up: 2.5, l: .8, x: { add: 0 } }); snd('encuentro', { gain: .7 }); return this.fight(golpe);
  },
  // Los salvajes de la sala. Los que ya llevas se cambian por otros la primera vez que se ven
  salvajes(s) { if (!s.fijos) { s.fijos = true; const own = this.team.map(c => this.prog.base(c.id)), mia = i => own.includes(this.prog.base(i)), P = this.pesosSalvajes(), L = s.criaturas; L.forEach((i, k) => { if (!mia(i)) return; const W = Object.keys(P).filter(q => !mia(q) && !L.includes(q)); if (W.length) L[k] = sortea(W, P, this.rnd); }); } return s.criaturas; },
  // Cuántos rivales de más salen en la sala s: más cuanto más cerca del jefe y en cada planta (partidaDemo.enemigos en partida.json)
  refuerzo(quien, s) { const K = this.D.partidaDemo.enemigos, piso = this.run.mapa.piso; return K ? refuerzoEn(K[quien], s.prof / piso.salas.find(q => q.tipo === 'jefe').prof) + (quien === 'entrenador' ? 0 : this.run.planta * K.porPlanta) : 0; },
  // Punto despejado al otro lado de la sala respecto a donde estás
  enfrente(r, d) { const h = this.hero.position, v = V(-h.x, 0, -h.z); if (v.length() < 1) v.copy(BACK); v.normalize(); for (const k of [d, d * .6, d * 1.3, 0]) for (const a of [0, .5, -.5, 1, -1]) { const q = v.clone().applyAxisAngle(V(0, 1, 0), a).multiplyScalar(k); if (r.free(q.x, q.z, .7)) return q; } return V(0, 0, 0); },
  rivales_entrenador(s, r) {
    const L = this.D.entrenadores, cap = s.tr === 'capitan', o = cap ? L.capitan : L.porVictorias[Math.min(this.run.tw, L.porVictorias.length - 1)], cuantos = Math.min(6, o.equipo + this.refuerzo('entrenador', s)), masa = (this.D.partidaDemo.enemigos?.vidaPorExtra ?? 1) ** (cuantos - o.equipo), ids = this.rnd.shuffle([...this.caben(L.lista[s.tr].criaturas)]).slice(0, cuantos), lv = this.nivelSala(), forma = i => this.formaAqui(i, lv + (o.nivelExtra || 0));
    this.foeT = ids.map(i => this.mk(forma(i), lv + (o.nivelExtra || 0), { multVida: o.multVida * masa, multAtaque: o.multAtaque, entrenador: true, elite: cap, objeto: cap ? this.menu.sortear('entrenador', this.rnd, q => q.equipa) : null, ...this.M.tirarGenes(o.ivsPerfectos || 0, false) })); necesita(this.foeT.map(c => c.id)); const f = this.foe = this.tr = new Trainer(this, s.tr); this.actors.add(f); f.pos.copy(this.enfrente(r, 2.4)); this.aparece(f); f.face(this.hero.position.clone().sub(f.pos).dot(RIGHT)); this.visto(); snd('puerta', { gain: .6 });
  },
  rivales_capitan(s, r) { this.rivales_entrenador(s, r); },
  rivales_jefe(s, r) {
    const o = this.datosJefe(s.criatura), q = o.escolta, lv = this.nivelSala(), c = this.mk(o.id, lv + (o.nivelExtra || 0), { multVida: o.multVida, multAtaque: o.multAtaque, jefe: true }); c.nombre = o.nombre; const E = q.criaturas.map(i => this.mk(i, lv, { multVida: q.multVida, multAtaque: q.multAtaque, entrenador: true })); this.foeT = [c, ...E];
    const f = this.foe = this.spawnAct(o.id), g = this.spawnAct(E[0].id), p = this.enfrente(r, 3.2); f.pos.copy(p); g.pos.copy(p).addScaledVector(RIGHT, p.dot(RIGHT) > 0 ? -2.4 : 2.4); r.move(g.pos, .5); this.foes = [f, g]; for (const a of this.foes) { this.aparece(a); a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT)); } this.visto(); snd('puerta', { gain: .6 }); this.music(null);
  },
  visto() { this.nuevas = [...new Set(this.foeT.slice(0, 2).map(c => c.id))].filter(i => !this.meta.seen.includes('m_' + i) && !this.tengo(i)); for (const c of this.foeT) for (const m of ['m_' + c.id, 'm_' + this.prog.base(c.id)]) if (!this.meta.seen.includes(m)) this.meta.seen.push(m); },
  hecha(id = this.pv.actual) { this.run.hecho[id] = 1; if (id === this.pv.actual) this.clear = true; },
  // Sala resuelta: se abren las puertas que estuvieran cerradas
  open() { const cerrada = !this.pv.limpia(this.pv.actual); this.hecha(); this.pv.abrir(); this.mode = 'explore'; if (cerrada) { snd('puerta'); this.gfx.shake = .1; this.ui.tip('Las rejas se han abierto'); } },

  // ---------- etiquetas y cosas que se usan con el farol
  etiquetas() {
    const h = this.hero.position, ui = this.ui, D = this.D, fuera = !!this.pv.dentroDe, dedo = tactil(), ido = q => this.run.mapa.visitadas.includes(q.puerta.destino), libres = this.room.doors.filter(q => this.pv.abierta(q)), nada = libres.every(ido);
    // con el dedo se ven siempre todas las puertas por las que se puede seguir (o volver, si ya no queda ninguna) y se tocan para ir
    this.room.doors.forEach((q, i) => {
      const id = q.puerta.destino, s = this.pv.sala[id].s, d = Math.hypot(h.x - q.pos.x, h.z - q.pos.z); if (fuera || !this.pv.abierta(q) || (dedo ? ido(q) && !nada : d > 5 || ido(q))) return ui.doorTag(i);
      const foes = this.sees && s.tipo === 'captura' ? this.salvajes(s) : [], nm = s.tipo === 'jefe' ? this.datosJefe(s.criatura).nombre : this.sees && s.tr ? this.T[s.tr].nombre : PUERTA[s.tipo];
      ui.doorTag(i, q.pos.clone().setY(2.7), `${icon(ICONO[s.tipo] || s.tipo, '#ffe9c8', 2)}<b>${nm}</b>${foes.map(k => `<img class="mini" src="${ui.pt(k)}" alt="${D.criaturas[k].nombre}">`).join('')}`, dedo && (() => { if (this.mode === 'explore') this.destino = { sala: id, enlace: q.puerta.enlace }; }));
    });
    // Pasos con rocas y rejas de atajo: dicen qué son, y si ya puedes abrirlos
    const paso = this.pv.bloqueo(h); ui.doorTag(BLOQUEO, paso?.pos.clone().setY(2.4), paso && !fuera ? `${icon('piedra', '#c4b8a8', 2)}<b>${paso.rocas ? 'Paso bloqueado' : 'Atajo cerrado'}</b><span>${this.don('rompe_rocas') ? `${tactil() ? '' : '<kbd>Espacio</kbd> '}rómpelo a golpes` : paso.rocas ? 'te falta una habilidad' : 'se abre desde el otro lado'}</span>` : '', dedo && paso && (() => { if (this.mode === 'explore') this.pv.golpear(this.hero.position, 3.2); }));
    const c = this.punto(); for (let i = 0; i < 4; i++) { const q = this.puntos[i], d = q ? Math.hypot(h.x - q.p.x, h.z - q.p.z) : 99; if (!q?.html || fuera || (q !== c && d > (q.lejos || 0))) { ui.doorTag(PUNTO0 + i); continue; } ui.doorTag(PUNTO0 + i, q.p.clone().setY(q.y), `${q === c && !tactil() ? '<kbd>Espacio</kbd>' : ''}${q.html(q === c)}`, dedo && (() => { if (this.mode !== 'explore') return; if (this.punto() === q) q.go(); else this.destino = { p: q.p.clone() }; })); ui.dt[PUNTO0 + i].classList.toggle('cerca', q === c); }
    if (!dedo) return; const f = this.foe, act = document.querySelector('#act'), t = c && !c.solo ? 'Usar' : 'Farol'; if (act.textContent !== t) act.textContent = t;
    if (this.mata && !this.clear && !fuera) ui.doorTag(RIVAL, this.mata.p.clone().setY(2.3), `${icon('planta', '#a8dc5c', 2)}<b>Hierba alta</b>`, () => { if (this.mode === 'explore' && this.mata) this.destino = { p: this.mata.p.clone() }; });
    else if (f && !this.clear && !fuera && this.foeT) ui.doorTag(RIVAL, f.top, `${icon('combate', '#ffb35c', 2)}<b>${this.tr ? this.T[this.sala.tr].nombre : this.foeT[0].nombre}</b>`, () => { if (this.mode === 'explore' && this.foe) this.destino = { p: this.foe.pos.clone() }; }); else ui.doorTag(RIVAL);
  },
  // Lo que tienes delante y a mano. Hay que mirarlo: así el farol también sirve para golpear un muro que quede al lado
  punto() { const h = this.hero.position, r = this.hero.rotation.y, ux = Math.sin(r), uz = Math.cos(r); let c = null, m = 1e9; for (const q of this.puntos) { const x = q.p.x - h.x, z = q.p.z - h.z, d = Math.hypot(x, z); if (d < q.cerca && d < m && (q.solo || x * ux + z * uz > d * .2)) { m = d; c = q; } } return c; },

  // ---------- viaje rápido desde el mapa del menú
  puedeViajar(id) { return !!this.pv && !this.battle && ['explore', 'menu'].includes(this.mode) && !this.foe?.alert && this.pv.puedeViajar(id); },
  async viajar(id) {
    if (!this.puedeViajar(id)) return false; const h = this.hero.position, g = this.gfx; this.mode = 'trans'; this.heroSpd = 0; this.destino = null; snd('escaleras'); g.wipeAt = h.clone().setY(1); await this.tween(.26, t => { g.wipe = 1 - t; });
    h.set(0, 0, 0); this.pv.viajar(id); const r = this.room, L = [...r.doors.filter(d => !d.tapa).map(d => r.entrada(d.puerta.enlace)), V(2, 0, 2), V(2, 0, -1), V(-1, 0, 2), V(3, 0, 3)], F = this.mata?.p || this.foe?.pos, p = L.find(q => r.free(q.x, q.z, .5) && (!F || q.distanceTo(F) > 5)) || L.find(q => r.free(q.x, q.z, .5)) || V(1.5, 0, 1.5);
    h.copy(p); this.allies.forEach((a, i) => { a.pos.copy(p).addScaledVector(RIGHT, i ? 1.1 : -1.1); this.pv.mover(a.pos, .35); }); g.target.copy(h).addScaledVector(BACK, 1.3); if (this.mini) this.mini.cam = null; this.fx.burst(p.clone().setY(1), 50, 'vinculo', 3, { up: 1 }); await this.abreTelon(); this.mode = 'explore'; return true;
  }
};
