// La mazmorra durante la partida: qué hay en cada sala del piso generado, cómo se entra, se sale y se viaja.
// Son métodos de Game (se añaden a su prototipo en game.js); PisoVivo se ocupa de la geometría y las puertas.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { chest, bonfire } from '../escenario/world.js';
import { Trainer, necesita } from '../criaturas/actor.js';
import { icon, TC } from '../interfaz/icons.js';
import { generarPiso } from './pisos.js';
import { PisoVivo } from '../escenario/piso-vivo.js';
import { Minimapa } from '../interfaz/minimapa.js';
import { hex, easeOut } from '../nucleo/util.js';
import { snd, setDark } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOMBRE = { inicio: 'Entrada', captura: 'Sala de captura', entrenador: 'Entrenador', capitan: 'La Capitana', tesoro: 'Cámara del tesoro', tienda: 'Tienda', hoguera: 'Hoguera', jefe: 'El Umbral', secreta: 'Sala secreta' };
const PUERTA = { inicio: 'Entrada', captura: 'Captura', entrenador: 'Entrenador', capitan: 'Capitana', tesoro: 'Tesoro', tienda: 'Tienda', hoguera: 'Hoguera', secreta: 'Secreta' };
const ICONO = { inicio: 'farol', captura: 'farol', entrenador: 'combate', capitan: 'elite', tesoro: 'cofre', tienda: 'ceniza', secreta: 'ojo' };
const PUNTO0 = 10;   // las etiquetas 0 a 9 son de puertas; desde aquí, de cosas con las que se interactúa
const tactil = () => matchMedia('(pointer:coarse)').matches;
const pieza = (geo, c, e, y = 0) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([...hex(c), e], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); g.translate(0, y, 0); return g; };

export const Mazmorra = {
  get sala() { return this.pv?.sala[this.pv.actual].s || null; },
  // Datos del jefe de este piso, tanto si la lista trae varios como si solo hay uno
  datosJefe(id) {
    const P = this.D.partidaDemo, J = P.jefes, q = J?.lista[id]; if (!q) return { id: P.jefe.criatura, ...P.jefe, escolta: P.jefe.escolta };
    return { id, nombre: this.D.criaturas[id].nombre, nivelExtra: J.nivelExtra || 0, multVida: q.multVida, multAtaque: q.multAtaque || J.multAtaque, escolta: { criaturas: q.escolta, ...J.escoltaMult } };
  },
  salvajesPosibles() { return this.ids.filter(i => ['comun', 'rara'].includes(this.D.criaturas[i].rareza)); },

  async bajar() {
    const R = this.run, D = this.D, S = D.partidaDemo.starters, W = this.salvajesPosibles(), w = D.captura.pesoSalvaje || {}, h = this.hero.position; this.mode = 'trans';
    if (this.gfx.wipe > 0) { this.gfx.wipeAt = h.clone().setY(1); await this.tween(.32, t => { this.gfx.wipe = 1 - t; }); }
    const piso = generarPiso({ semilla: R.seed, criaturas: W, primeras: R.sts.map(s => S[s].primera.filter(i => !R.sts.includes(i) && W.includes(i))), pesos: Object.fromEntries(W.map(i => [i, w[D.criaturas[i].rareza] ?? 1])), jefes: Object.keys(D.partidaDemo.jefes?.lista || {}) });
    // El equipo se espera; el resto de criaturas del piso llegan de una en una mientras exploras
    R.jefe = piso.salas.find(s => s.tipo === 'jefe').criatura; await necesita(this.team.map(c => c.id));
    (async () => { const L = [...piso.salas.filter(s => s.criaturas).sort((a, b) => a.prof - b.prof).flatMap(s => s.criaturas), R.jefe, ...this.datosJefe(R.jefe).escolta.criaturas, ...Object.values(D.entrenadores.lista).flatMap(t => t.criaturas)]; for (const id of L) { if (this.run !== R) return; await necesita([id]); await new Promise(r => setTimeout(r, 60)); } })();
    const Tr = this.rnd.shuffle(Object.keys(D.entrenadores.lista).filter(t => t !== 'capitan')); let k = 0; for (const s of [...piso.salas].sort((a, b) => a.orden - b.orden)) if (s.tipo === 'entrenador') s.tr = Tr[k++ % Tr.length]; else if (s.tipo === 'capitan') s.tr = 'capitan';
    this.dropRoom(); this.clearActors(); R.hecho = {}; R.puntos = {}; this.lampMul = 1; this.gfx.dim = this.base = 1; this.gfx.sat = 1.08; h.set(0, 0, 0); this.hero.rotation.y = -Math.PI * .75; this.heroSpd = 0;
    this.pv = new PisoVivo({ piso, gfx: this.gfx, fx: this.fx, alMover: (dx, dz) => this.desplaza(dx, dz), alEntrar: (s, r, enlace, nueva) => this.alEntrar(s, r, enlace, nueva), alDescubrir: () => { snd('golpe'); snd('reliquia', { gain: .6 }); this.gfx.shake = .3; this.ui.room('', 'Has encontrado un pasadizo'); } });
    R.mapa = this.pv.mapa; this.pv.empezar(); const t = this.pv.room.th, g = this.gfx.th; for (const c of ['sunC', 'aT', 'aB', 's1', 's2']) g[c] = t[c].slice(); g.ray = t.ray;
    this.mini ||= new Minimapa(document.querySelector('#ui'), () => { if (this.menu.puede()) this.abrirMapa(); }); this.mini.cam = null; for (const e of Object.values(this.mini.ico)) e.remove(); this.mini.ico = {};
    this.followers(); this.gfx.target.copy(h).addScaledVector(BACK, 1.3); this.gfx.zoom = this.gfx.zE; this.ui.hud(); this.music('exploracion');
    this.ui.tip(tactil() ? 'Mantén el dedo para caminar' : '<kbd>WASD</kbd> o clic para moverte, <kbd>Espacio</kbd> para dar un golpe de farol'); await this.abreTelon(); this.mode = 'explore';
  },
  async abreTelon() { this.gfx.wipeAt = this.hero.position.clone().setY(1); await this.tween(.42, t => { this.gfx.wipe = t; }); this.gfx.wipeAt = null; },
  // Fin de la partida: fuera el piso entero. La sala siguiente la pone setRoom, con su tema
  salir() { if (!this.pv) return; this.sinEtiquetas(); this.clearActors(); this.pv.destruir(); this.pv = null; this.room = null; this.puntos = []; this.ui.tip(''); this.mini?.mostrar(false); },
  sinEtiquetas() { (this.ui.dt || []).forEach((_, i) => this.ui.doorTag(i)); },

  // La sala actual siempre está en (0, 0): al cruzar se desplaza todo lo que está suelto en el mundo
  desplaza(dx, dz) {
    const f = p => { p.x -= dx; p.z -= dz; }, fx = this.fx; f(this.hero.position); f(this.gfx.target); if (this.gfx.wipeAt) f(this.gfx.wipeAt); for (const a of this.actors) { f(a.pos); a.m.position.x -= dx; a.m.position.z -= dz; } for (const q of this.ghosts) f(q.s.position);
    for (const p of fx.P) { f(p); if (p.x0 !== undefined) { p.x0 -= dx; p.z0 -= dz; } } for (const l of fx.lights) f(l.p); for (const q of fx.quads) if (q.on && q.o.d < 1e8) f(q.m.position);
  },
  // Los rivales de la sala que dejas se deshacen
  despide() { for (const a of [...this.actors]) if (!this.allies.includes(a)) { const d = a.dis; this.tween(.35, t => { a.dis = d + (1 - d) * t; }).then(() => a.dispose()); } this.foes = []; this.foe = this.tr = null; this.foeT = null; },
  aparece(a) { this.tween(.4, t => { a.dis = 1 - t; }); a.home = a.pos.clone(); return a; },

  alEntrar(s, r, enlace, nueva) {
    const R = this.run, h = this.hero.position, hostil = this.pv.hostil(s.id); this.room = r; r.spec.tr = s.tr; this.sinEtiquetas(); if (enlace !== null) this.ui.tip(''); this.despide(); this.clear = !!R.hecho[s.id]; R.i = R.mapa.visitadas.length - 1;
    const dark = nueva && R.dark && s.tipo !== 'inicio'; if (dark) R.dark = false; this.base = dark ? .35 : 1; setDark(dark);
    this.allies.forEach((a, i) => { if (hostil && !this.clear || Math.hypot(a.pos.x - h.x, a.pos.z - h.z) > 5) { a.pos.copy(h).addScaledVector(RIGHT, i ? 1.1 : -1.1); this.pv.mover(a.pos, .35); } });
    if (nueva) { this.ui.room(dark ? `${s.nombre}, a oscuras` : s.nombre, s.tipo === 'jefe' ? this.datosJefe(s.criatura).nombre : s.tr ? this.T[s.tr].nombre : NOMBRE[s.tipo]); if (s.tipo !== 'inicio') snd('escaleras', { gain: .5 }); this[`monta_${s.tipo}`]?.(s, r); }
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
  // Tres pedestales: farol, cura del equipo y reliquia. Se compran una vez cada uno, con la Ceniza de la partida
  monta_tienda(s, r) {
    const T = this.D.piso.tienda, m = this.hero.material, malla = L => { const g = new THREE.Group(); for (const q of L) g.add(new THREE.Mesh(q, m.clone())); return g; }, B = (w, h, y, c, e) => pieza(new THREE.BoxGeometry(w, h, w), c, e, y);
    const L = [
      { n: 'Farol', precio: T.farol, ic: ['farol', '#8af0dc'], d: 'para capturar', g: malla([B(.42, .1, .3, 0x3a2030, 0), B(.32, .5, 0, 0x8af0dc, 1), B(.44, .1, -.28, 0x3a2030, 0)]), da: () => { this.run.faroles++; snd('recoger'); return true; } },
      { n: 'Caldo', precio: T.curarEquipo.precio, ic: ['hoguera', '#c9ec74'], d: `cura al equipo un ${Math.round(T.curarEquipo.cura * 100)}%`, g: malla([pieza(new THREE.CylinderGeometry(.34, .22, .34, 10), 0x8a4a2c, 0, 0), pieza(new THREE.CylinderGeometry(.29, .29, .06, 10), 0xb8e85a, .8, .17)]), da: p => this.cura(T.curarEquipo.cura, p) },
      { n: 'Reliquia', precio: T.reliquia.precio, ic: ['cofre', '#ffd45a'], d: `eliges 1 de ${T.reliquia.opciones}`, g: malla([pieza(new THREE.OctahedronGeometry(.34), 0xffd45a, .7, 0), pieza(new THREE.OctahedronGeometry(.17), 0xffffff, 1, 0)]), da: async () => { const n = this.run.rel.length; await this.relic('Elige tu compra'); return this.run.rel.length > n; } }
    ];
    this.run.puntos[s.id] = r.pedestales.slice(0, L.length).map((q, i) => { const o = L[i], p = q.clone().setY(0); o.g.position.copy(q).setY(q.y + .55); r.group.add(o.g); const u = { p, y: 2.1, cerca: 1.9, lejos: 7, g: o.g, html: c => `${icon(...o.ic, 2)}${c ? `<b>${o.n}</b><span>${o.d}</span>` : ''}<b class="${this.run.ceniza < o.precio ? 'no' : ''}">${icon('ceniza', '#d8cfe8', 2)}${o.precio}</b>`,
      go: async () => { if (this.run.ceniza < o.precio) { snd('ui_error'); this.ui.float(p.clone().setY(1.8), `Te faltan ${o.precio - this.run.ceniza} de ceniza`, '#ffb0a0'); return; } this.mode = 'choice'; const ok = await o.da(p); if (ok) { this.run.ceniza -= o.precio; this.run.puntos[s.id] = this.puntos = this.puntos.filter(z => z !== u); this.fx.burst(o.g.position.clone(), 40, 'luz', 3, { up: 1 }); r.group.remove(o.g); this.sinEtiquetas(); } this.ui.hud(); this.mode = 'explore'; } }; return u; });
    r.tick = dt => { for (const u of this.run?.puntos?.[s.id] || []) { u.g.rotation.y += dt * 1.2; u.g.position.y = u.p.y + 1.24 + Math.sin(this.time * 2 + u.p.x) * .07; } };
  },
  // Cura a todo el equipo; devuelve false si no hacía falta
  cura(k, p) { let n = 0; for (const [i, t] of this.team.entries()) { const v = t.vida; t.vida = Math.min(t.vidaMax, Math.round(v + t.vidaMax * k)); n += t.vida - v; const a = this.allies[i]; if (a && t.vida > v) this.ui.dmg(a.top, `+${t.vida - v}`, '#c9ec74'); } if (!n && p) { this.ui.float(p.clone().setY(1.8), 'Tu equipo está sano', '#c9ec74'); snd('ui_error'); return false; } snd('curar'); return true; },

  rivales_captura(s, r) {
    const R = this.run, P = this.D.partidaDemo, o = R.first ? P.primera : P.salvaje, ids = this.salvajes(s), lv = this.level(); this.foeT = ids.map(i => this.mk(i, lv, { multVida: o.multVida, multAtaque: o.multAtaque, ...this.M.tirarGenes() }));
    // lejos de las puertas, para que puedas pasar de largo
    let p = V(0, 0, 0), m = -1; for (let k = 0; k < 90; k++) { const x = this.rnd.r(-s.w, s.w), z = this.rnd.r(-s.h, s.h), d = Math.min(7, ...r.doors.filter(q => !q.tapa).map(q => Math.hypot(q.pos.x - x, q.pos.z - z))) - Math.hypot(x, z) * .12; if (d > m && r.free(x, z, 1.1)) { m = d; p = V(x, 0, z); } }
    this.foes = ids.map((id, i) => { const f = this.spawnAct(id); f.pos.copy(p); if (i) { f.pos.addScaledVector(RIGHT, 1.7); r.move(f.pos, .5); } return this.aparece(f); }); this.foe = this.foes[0]; this.visto(); if (R.first) this.ui.tip('Dos criaturas salvajes. Acércate para luchar, o sigue por otra puerta.');
  },
  // Los dos salvajes de la sala. Los que ya llevas se cambian por otros la primera vez que se ven
  salvajes(s) { if (!s.fijos) { s.fijos = true; const own = this.team.map(c => c.id), W = this.rnd.shuffle(this.salvajesPosibles().filter(i => !own.includes(i) && !s.criaturas.includes(i))); s.criaturas = s.criaturas.map(i => own.includes(i) && W.length ? W.pop() : i); } return s.criaturas; },
  // Punto despejado al otro lado de la sala respecto a donde estás
  enfrente(r, d) { const h = this.hero.position, v = V(-h.x, 0, -h.z); if (v.length() < 1) v.copy(BACK); v.normalize(); for (const k of [d, d * .6, d * 1.3, 0]) for (const a of [0, .5, -.5, 1, -1]) { const q = v.clone().applyAxisAngle(V(0, 1, 0), a).multiplyScalar(k); if (r.free(q.x, q.z, .7)) return q; } return V(0, 0, 0); },
  rivales_entrenador(s, r) {
    const L = this.D.entrenadores, cap = s.tr === 'capitan', o = cap ? L.capitan : L.porVictorias[Math.min(this.run.tw, L.porVictorias.length - 1)], ids = this.rnd.shuffle([...L.lista[s.tr].criaturas]).slice(0, o.equipo), lv = this.level();
    this.foeT = ids.map(i => this.mk(i, lv + (o.nivelExtra || 0), { multVida: o.multVida, multAtaque: o.multAtaque, entrenador: true, elite: cap, ...this.M.tirarGenes(o.ivsPerfectos || 0) })); const f = this.foe = this.tr = new Trainer(this, s.tr); this.actors.add(f); f.pos.copy(this.enfrente(r, 2.4)); this.aparece(f); f.face(this.hero.position.clone().sub(f.pos).dot(RIGHT)); this.visto(); snd('puerta', { gain: .6 });
  },
  rivales_capitan(s, r) { this.rivales_entrenador(s, r); },
  rivales_jefe(s, r) {
    const o = this.datosJefe(s.criatura), q = o.escolta, lv = this.level(), c = this.mk(o.id, lv + (o.nivelExtra || 0), { multVida: o.multVida, multAtaque: o.multAtaque, jefe: true }); c.nombre = o.nombre; const E = q.criaturas.map(i => this.mk(i, lv, { multVida: q.multVida, multAtaque: q.multAtaque, entrenador: true })); this.foeT = [c, ...E];
    const f = this.foe = this.spawnAct(o.id), g = this.spawnAct(E[0].id), p = this.enfrente(r, 3.2); f.pos.copy(p); g.pos.copy(p).addScaledVector(RIGHT, p.dot(RIGHT) > 0 ? -2.4 : 2.4); r.move(g.pos, .5); this.foes = [f, g]; for (const a of this.foes) { this.aparece(a); a.face(this.hero.position.clone().sub(a.pos).dot(RIGHT)); } this.visto(); snd('puerta', { gain: .6 }); this.music(null);
  },
  visto() { for (const c of this.foeT) if (!this.meta.seen.includes('m_' + c.id)) this.meta.seen.push('m_' + c.id); },
  hecha(id = this.pv.actual) { this.run.hecho[id] = 1; if (id === this.pv.actual) this.clear = true; },
  // Sala resuelta: se abren las puertas que estuvieran cerradas
  open() { const cerrada = !this.pv.limpia(this.pv.actual); this.hecha(); this.pv.abrir(); this.mode = 'explore'; if (cerrada) { snd('puerta'); this.gfx.shake = .1; this.ui.tip('Las rejas se han abierto'); } },

  // ---------- etiquetas y cosas que se usan con el farol
  etiquetas() {
    const h = this.hero.position, ui = this.ui, D = this.D, fuera = !!this.pv.dentroDe;
    this.room.doors.forEach((q, i) => {
      const id = q.puerta.destino, s = this.pv.sala[id].s, d = Math.hypot(h.x - q.pos.x, h.z - q.pos.z); if (fuera || d > 5 || !this.pv.abierta(q) || this.run.mapa.visitadas.includes(id)) return ui.doorTag(i);
      const foes = s.tipo === 'captura' ? this.salvajes(s) : [], nm = s.tipo === 'jefe' ? this.datosJefe(s.criatura).nombre : this.sees && s.tr ? this.T[s.tr].nombre : PUERTA[s.tipo];
      ui.doorTag(i, q.pos.clone().setY(2.7), `${icon(ICONO[s.tipo] || s.tipo, '#ffe9c8', 2)}<b>${nm}</b>${foes.map(k => this.sees ? `<img class="mini" src="${ui.pt(k)}" alt="${D.criaturas[k].nombre}">` : icon(D.criaturas[k].tipos[0], TC[D.criaturas[k].tipos[0]], 2)).join('')}`);
    });
    const c = this.punto(); for (let i = 0; i < 3; i++) { const q = this.puntos[i], d = q ? Math.hypot(h.x - q.p.x, h.z - q.p.z) : 99; if (!q?.html || fuera || (q !== c && d > (q.lejos || 0))) { ui.doorTag(PUNTO0 + i); continue; } ui.doorTag(PUNTO0 + i, q.p.clone().setY(q.y), `${q === c && !tactil() ? '<kbd>Espacio</kbd>' : ''}${q.html(q === c)}`); ui.dt[PUNTO0 + i].classList.toggle('cerca', q === c); }
  },
  // Lo que tienes delante y a mano. Hay que mirarlo: así el farol también sirve para golpear un muro que quede al lado
  punto() { const h = this.hero.position, r = this.hero.rotation.y, ux = Math.sin(r), uz = Math.cos(r); let c = null, m = 1e9; for (const q of this.puntos) { const x = q.p.x - h.x, z = q.p.z - h.z, d = Math.hypot(x, z); if (d < q.cerca && d < m && (q.solo || x * ux + z * uz > d * .2)) { m = d; c = q; } } return c; },

  // ---------- viaje rápido desde el mapa del menú
  puedeViajar(id) { return !!this.pv && !this.battle && ['explore', 'menu'].includes(this.mode) && !this.foe?.alert && this.pv.puedeViajar(id); },
  async viajar(id) {
    if (!this.puedeViajar(id)) return false; const h = this.hero.position, g = this.gfx; this.mode = 'trans'; this.heroSpd = 0; snd('escaleras'); g.wipeAt = h.clone().setY(1); await this.tween(.26, t => { g.wipe = 1 - t; });
    h.set(0, 0, 0); this.pv.viajar(id); const r = this.room, L = [...r.doors.filter(d => !d.tapa).map(d => r.entrada(d.puerta.enlace)), V(2, 0, 2), V(2, 0, -1), V(-1, 0, 2), V(3, 0, 3)], F = this.foe?.pos, p = L.find(q => r.free(q.x, q.z, .5) && (!F || q.distanceTo(F) > 5)) || L.find(q => r.free(q.x, q.z, .5)) || V(1.5, 0, 1.5);
    h.copy(p); this.allies.forEach((a, i) => { a.pos.copy(p).addScaledVector(RIGHT, i ? 1.1 : -1.1); this.pv.mover(a.pos, .35); }); g.target.copy(h).addScaledVector(BACK, 1.3); if (this.mini) this.mini.cam = null; this.fx.burst(p.clone().setY(1), 50, 'vinculo', 3, { up: 1 }); await this.abreTelon(); this.mode = 'explore'; return true;
  }
};
