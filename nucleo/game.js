// Umbral: exploración, partida y bucle principal
import * as THREE from '../vendor/three.module.min.js';
import { Gfx, U, RIGHT, UP, BACK, BEND } from '../render/gfx.js';
import { Fx } from '../render/fx.js';
import { buildRoom } from '../escenario/world.js';
import { hero } from '../render/models.js';
import { Actor, loadTrainer, necesita, registra } from '../criaturas/actor.js';
import { Battle } from '../combate/battle.js';
import { UI, textos } from '../interfaz/ui.js';
import { cargarDatos } from './datos.js';
import { crearMotor } from '../combate/reglas.js';
import { clamp, lerp, damp, angDiff, hex, rng, easeOut } from './util.js';
import { enterHub } from '../refugio/hub.js';
import { wear } from '../refugio/skins.js';
import { Menu } from '../interfaz/menu.js';
import { Mazmorra } from '../roguelike/mazmorra.js';
import * as Au from '../audio/audio.js';
const { snd } = Au, V = (x, y, z) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s);

class Game {
  constructor() { this.tasks = []; this.ghosts = []; this.ts = 1; this.hs = 0; this.slowT = 0; this.keys = {}; this.lampMul = 1; this.heroSpd = 0; this.swing = 9; this.heroCast = 0; this.mode = 'load'; this.team = []; this.active = 0; this.actors = new Set(); this.allies = []; this.foes = []; this.puntos = []; this.pv = null; }
  // ---------- tiempo
  wait(s) { return new Promise(r => this.tasks.push({ t: 0, d: s, r })); }
  tween(d, f) { return new Promise(r => { f(0); this.tasks.push({ t: 0, d, f, r }); }); }
  stop(s) { this.hs = Math.max(this.hs, s); } slow(k, s) { this.slowK = k; this.slowT = s; }
  has(id) { return !!this.run?.rel.includes(id); }
  get sees() { return this.team.some(c => c.id === 'candilo'); }

  async boot() {
    const bar = k => { $('#ld i').style.width = k * 100 + '%'; };
    this.gfx = new Gfx($('#c')); this.fx = new Fx(this.gfx); addEventListener('resize', () => this.gfx.resize());
    const { D, fichas: T, mejoras: R } = await cargarDatos(); this.T = T; registra(D.criaturas); textos(D); bar(.2);
    this.D = D; this.R = R.reliquias.lista.filter(r => D.combate.timerActivo || !r.requiereTimer); this.P = R.permanentes; this.M = crearMotor(D); this.ids = Object.keys(D.criaturas).filter(i => D.criaturas[i].rareza !== 'jefe');
    let n = 0; const all = [...Object.keys(D.partidaDemo.starters).map(i => () => necesita([i])), ...Object.keys(T).map(i => () => loadTrainer(i))]; await Promise.all(all.map(async f => { await f(); bar(.2 + .5 * ++n / all.length); }));
    await new Promise(r => setTimeout(r, 20)); this.hero = hero(); this.gfx.scene.add(this.hero); bar(.85); await new Promise(r => setTimeout(r, 20));
    this.lamp = { p: V(0, 0, 0), c: [1.25, .82, .42], r: 6.8, i: 1.5, pri: 9 }; this.gfx.lights.push(this.lamp);
    try { this.meta = JSON.parse(localStorage.getItem('umbral') || 'null'); } catch { /* */ } this.meta = { ceniza: 0, buy: [], seen: [], ...(this.meta || {}) };
    wear(this, this.meta.skin); this.ui = new UI(this); this.menu = new Menu(this); this.input(); Au.load(() => { if (this.pendingMusic) Au.music(this.pendingMusic); if (this.touched) Au.unlock(); if (this.meta.mute) Au.mute(true); }); bar(1);
    this.loop = this.loop.bind(this); this.last = performance.now(); if (!window.__manual) requestAnimationFrame(this.loop); $('#ld').remove(); this.title();
  }
  save() { try { localStorage.setItem('umbral', JSON.stringify(this.meta)); } catch { /* */ } }
  music(m) { this.pendingMusic = m; Au.music(m); }

  // ---------- título y mejoras permanentes
  async title() {
    this.mode = 'title'; this.run = null; this.team = []; document.body.classList.add('title'); this.setRoom({ seed: 7, theme: 'aljibe', exits: [], tree: true, kind: 'title' }); this.hero.position.set(1.1, 0, 2.3); this.hero.rotation.y = .5;
    this.spawnAlly('brasilla'); this.ally.pos.set(2.6, 0, 1.0); this.ally.face(-1); this.gfx.zoom = this.gfx.zB; this.music('exploracion'); this.gfx.wipe = 1;
    for (;;) {
      const v = await this.ui.modal(`<h1>UMBRAL</h1><p>Baja con tu farol. Lo que captures lucha contigo. Lo que pierdas, se queda abajo.</p><button class="go" data-v="go" data-k="1" data-enter>Jugar</button><div class="r2"><button class="lnk" data-v="mut">Sonido: ${this.meta.mute ? 'no' : 'sí'}</button></div>`, 0, 'tt');
      if (v === 'go') break; if (v === 'mut') this.toggleMute();
    }
    this.toHub();
  }
  async toHub() { this.newRun(await enterHub(this)); }
  toggleMute() { this.meta.mute = !this.meta.mute; Au.mute(this.meta.mute); this.save(); $('#mu').textContent = this.meta.mute ? 'Sin sonido' : 'Sonido'; }

  // ---------- partida
  mk(id, nivel, ex = {}) { const c = this.M.crear(id, nivel, ex); c.nombre = this.D.criaturas[id].nombre; return c; }
  async newRun(sts = ['brasilla', 'candilo']) {
    const b = this.meta.buy, K = this.D.captura; this.run = { i: 0, wins: 0, faroles: K.farolesIniciales + (b.includes('farol_extra') ? 1 : 0), rel: [], mods: {}, ceniza: 0, first: true, seed: (Math.random() * 1e9) | 0, caught: 0, met: [], tw: 0, reroll: b.includes('volver_a_elegir') }; this.rnd = rng(this.run.seed);
    this.run.sts = sts; this.menu.empezar();
    this.team = sts.map(i => this.mk(i, 1, { mods: this.run.mods, ...this.M.tirarGenes() })); this.active = 0; if (b.includes('reliquia_inicial')) await this.relic('Reliquia de salida');
    await this.bajar();
  }
  dropRoom() { const g = this.gfx, r = this.room; if (r) { g.scene.remove(r.group); g.lights = g.lights.filter(l => !r.lights.includes(l)); r.dispose(); } for (const q of this.ghosts) g.scene.remove(q.s); this.ghosts = []; this.room = null; }
  setRoom(spec) {
    this.clearActors();
    const g = this.gfx; this.dropRoom();
    const r = this.room = spec.build ? spec.build(spec) : buildRoom({ tree: spec.kind !== 'jefe' && (spec.theme === 'jardin' || spec.seed % 3 !== 0), boss: spec.kind === 'jefe', ...spec }); g.scene.add(r.group); g.lights.push(...r.lights); const t = r.th; Object.assign(g.th, { sunC: t.sunC, aT: t.aT, aB: t.aB, s1: t.s1, s2: t.s2, ray: t.ray }); this.clear = false; this.use = null; Au.setDark(!!spec.dark);
  }
  spawnAct(id) { const a = new Actor(this, id, this.D.criaturas[id]); this.actors.add(a); return a; }
  // Te siguen las dos primeras del equipo; game.ally es la que va delante
  get ally() { return this.allies[0] || null; } set ally(a) { this.allies[0] = a; }
  spawnAlly(id, i = 0) { this.allies[i]?.dispose(); return this.allies[i] = this.spawnAct(id); }
  clearActors() { for (const a of [...this.actors]) a.dispose(); this.allies = []; this.foes = []; this.foe = this.tr = null; }
  followers() { for (const i of [0, 1]) { const c = this.team[i], a = this.allies[i]; if (!c) { a?.dispose(); this.allies.length = Math.min(this.allies.length, i); continue; } if (a && !a.off && a.id === c.id) continue; const p = a && !a.off ? a.pos.clone() : this.hero.position.clone().addScaledVector(RIGHT, i ? 1.2 : -1.2), n = this.spawnAlly(c.id, i); n.pos.copy(p); this.room.move(n.pos, .4); n.face(1); n.flash = 1; n.squash(.6, 1.5); } }
  formacion(i, j) { const T = this.team; if (!T[i] || !T[j]) return; [T[i], T[j]] = [T[j], T[i]]; this.followers(); this.ui.hud(); }
  level() { return 1 + this.run.wins * this.D.partidaDemo.nivelPorCombate; }
  setLevel(c, n) { const k = c.vida / c.vidaMax, q = this.mk(c.id, n, { mods: this.run.mods, multVida: 1 + (c.rep || 0), multAtaque: 1 + (c.rep || 0), ivs: c.ivs, naturaleza: c.naturaleza }); for (const p of ['vidaMax', 'atk', 'def', 'defBase', 'ate', 'dfe', 'vel']) c[p] = q[p]; c.nivel = n; c.vida = Math.round(k * c.vidaMax); }
  async fight(ambush) {
    if (this.mode !== 'explore' || !this.foe) return; this.sinEtiquetas(); this.mode = 'battle'; this.ui.tip(''); const T = this.foeT, tr = this.tr, info = tr && this.T[this.room.spec.tr], boss = T[0].jefe; this.team.forEach(t => this.M.entrar(t)); T.forEach(t => this.M.entrar(t));
    if (tr) { tr.pose('manda'); this.foes = T.slice(0, 2).map((c, i) => { const a = this.spawnAct(c.id); a.pos.copy(tr.pos).addScaledVector(RIGHT, i ? .5 : -.5); a.squash(.5, 1.6); a.flash = 1; return a; }); snd('cambio'); }
    const b = this.battle = new Battle(this, { aliadas: this.team.slice(0, 2).map((c, i) => ({ c, act: this.allies[i] })), rivales: T.slice(0, 2).map((c, i) => ({ c, act: this.foes[i] })), reserva: T.slice(2), entrenador: tr && { act: tr, nombre: info.nombre, entrada: info.entrada, derrota: info.derrota }, ambush }), r = await b.start(); this.battle = null; this.lastRes = r; const R = this.run; R.first = false; Au.setDark(false);
    this.foes = []; this.foe = null; Au.endCombat(r.why === 'lose' ? 'derrota' : r.caught.length ? 'captura' : r.why === 'flee' ? 'huida' : 'victoria'); if (r.why === 'lose') return this.over(false);
    this.allies = r.allies.map(u => u.act); const P = this.D.partidaDemo; this.mode = 'choice'; if (r.fled) { R.dark = true; this.ui.float(this.hero.position.clone().setY(2.4), 'La próxima sala nueva estará a oscuras', '#b896f0'); }
    R.wins++; R.ceniza += this.P.ganancia.porSalaSuperada; if (boss) { R.ceniza += this.P.ganancia.porJefe; await this.wait(1.2); return this.over(true); }
    for (const c of r.caught) await this.join(c);
    const heal = this.has('vendas_de_musgo') ? .28 : P.curaTrasCombate; for (const t of this.team) { this.setLevel(t, this.level()); t.vida = t.vida <= 0 ? Math.round(t.vidaMax * P.vidaAlRevivir) : Math.min(t.vidaMax, Math.round(t.vida + t.vidaMax * heal)); } this.followers(); this.ui.hud(); for (const a of this.allies) this.fx.burst(a.mid, 24, 'planta', 2.4, { g: -1 }); this.ui.float(this.ally.top, `Nivel ${this.level()}`, '#c9ec74'); snd('curar', { gain: .6 });
    if (tr) { const w = this.D.entrenadores.recompensa, cap = this.room.spec.tr === 'capitan'; R.tw++; R.ceniza += cap ? w.cenizaCapitan : w.ceniza; await this.relic(`${info.nombre} suelta una reliquia`); } this.open();
  }
  async join(c) { const R = this.run, K = this.D.captura, old = this.team.find(t => t.id === c.id); R.caught++; if (!this.meta.seen.includes(c.id)) { this.meta.seen.push(c.id); R.ceniza += this.P.ganancia.porCriaturaNueva; } if (old) { old.rep = (old.rep || 0) + K.bonusRepetida; const up = old.ivs && c.ivs ? Object.keys(old.ivs).filter(k => c.ivs[k] > old.ivs[k]) : []; for (const k of up) old.ivs[k] = c.ivs[k]; this.setLevel(old, old.nivel); await this.ui.modal(`<h2>${c.nombre} se funde con el tuyo</h2><p>+${K.bonusRepetida * 100}% de vida y ataque para ${old.nombre}.${up.length ? ` También hereda ${up.length} ${up.length > 1 ? 'IVs mejores' : 'IV mejor'}.` : ''}</p>${this.ui.genes(old)}<button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`); return; } const n = this.mk(c.id, this.level(), { mods: R.mods, ivs: c.ivs, naturaleza: c.naturaleza }); n.vida = Math.round(n.vidaMax * K.vidaAlUnirse); await this.ui.joined(n, this.D); if (this.team.length < K.equipoMax) this.team.push(n); else { const i = +await this.ui.replace(n, this.team); if (i >= 0) this.team[i] = n; } this.ui.hud(); }
  async relic(title) { const R = this.run, lock = this.meta.buy.includes('vitrina') ? [] : this.P.lista.find(p => p.id === 'vitrina').desbloquea, at = new Set(this.team.flatMap(c => c.ataques)); const pool = () => this.rnd.shuffle(this.R.filter(r => !R.rel.includes(r.id) && !lock.includes(r.id) && (!r.soloSi || at.has(r.soloSi)))).slice(0, 3); let L = pool(); if (!L.length) return; snd('reliquia', { gain: .5 }); let v = await this.ui.relics(L, title, R.reroll); if (v === 'reroll') { R.reroll = false; L = pool(); v = await this.ui.relics(L, title); } const r = this.R.find(q => q.id === v); R.rel.push(v); if (r.ruta) R.mods[r.ruta] = r.valor; else R.mods[r.efecto] = true; if (v === 'farol_de_repuesto') R.faroles++; snd('reliquia'); this.fx.burst(this.hero.position.clone().setY(1.2), 40, 'luz', 3.5, { up: 1 }); this.fx.ring(this.hero.position, 2, 'luz'); this.ui.hud(); }
  async openChest(c, l) { this.mode = 'choice'; snd('cofre'); await this.tween(.4, t => { c.lid.rotation.x = -1.9 * easeOut(t); l.base = 1.2 + 2.5 * t; }); this.fx.burst(c.g.position.clone().setY(.8), 70, 'luz', 4, { up: 3, l: 1 }); await this.wait(.3); this.run.faroles++; this.ui.hud(); this.ui.float(c.g.position.clone().setY(1.8), '+1 farol', '#8af0dc'); this.item('tesoro', c.g.position); await this.relic('Dentro del cofre'); this.run.ceniza += this.P.ganancia.porSalaSuperada; this.open(); }
  async rest(p) { this.mode = 'choice'; for (let i = 0; i < 3; i++) { this.fx.ring(p, 2 + i, 'fuego', .5); this.fx.flame(p.clone().setY(.4), .8, 30, 'fuego', 1.6); await this.wait(.16); } this.cura(this.D.partidaDemo.curaHoguera); this.run.ceniza += this.P.ganancia.porSalaSuperada; this.ui.hud(); await this.wait(.4); this.open(); }
  async over(win) {
    const R = this.run; this.mode = 'choice'; this.meta.ceniza += R.ceniza; if (win) this.meta.jefe = 1; this.save(); if (!win) { this.gfx.sat = .25; await this.wait(.6); }
    await this.ui.modal(`<h2>${win ? 'Has devuelto la luz al Umbral' : 'El farol se apaga'}</h2><p>${win ? `${this.foeT[0].nombre} ha caído. Fin de la demo.` : `Has explorado ${R.mapa.visitadas.length} de las ${R.mapa.piso.salas.filter(s => s.tipo !== 'secreta').length} salas del piso.`}</p><div class="sum"><span><b>${R.wins}</b>combates</span><span><b>${R.caught}</b>capturas</span><span><b>${R.rel.length}</b>reliquias</span><span><b>+${R.ceniza}</b>ceniza</span></div><button class="go" data-v="ok" data-k="1" data-enter>Volver al Refugio</button>`);
    await this.tween(.4, t => { this.gfx.wipe = 1 - t; }); this.gfx.sat = 1.08; $('#path').innerHTML = $('#team').innerHTML = $('#bag').innerHTML = $('#rel').innerHTML = ''; this.salir(); this.toHub();
  }

  // ---------- control
  input() {
    $('#team').addEventListener('click', e => { const b = e.target.closest('.mb'); if (b && this.run) this.menu.open('equipo', [...b.parentNode.children].indexOf(b)); });
    const first = () => { this.touched = true; Au.unlock(); }; addEventListener('pointerdown', first); addEventListener('keydown', first);
    addEventListener('keydown', e => { if (e.repeat) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = 1; if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault(); if (this.ui.key) { this.ui.key(k); return; } if (k === 'Tab') e.preventDefault(); if ((this.menu.on || !(this.battle && k === 'Tab')) && this.menu.key(k)) return; if (this.battle) { const i = '12345'.indexOf(k); if (i >= 0) this.ui.choose(i); if (['Tab', 'ArrowLeft', 'ArrowRight', 'q', 'e'].includes(k)) { e.preventDefault(); this.ui.nextAim(); } if (k === 'Escape' || k === 'Backspace') this.ui.undo?.(); return; } if (k === ' ' || k === 'j') this.swipe(); });
    addEventListener('keyup', e => { this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 0; }); addEventListener('blur', () => { this.keys = {}; this.ptr = null; });
    const c = $('#c'), mv = e => { if (this.ptr) this.ptr = [e.clientX, e.clientY]; }; c.addEventListener('pointerdown', e => { if (this.battle?.dec) for (const u of this.battle.F) { const q = this.gfx.project(u.act.mid), k = this.gfx.zB * 34; if (Math.hypot(q[0] - e.clientX, q[1] - e.clientY) < Math.min(150, k)) this.battle.aim(u.i); } this.ptr = [e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch { /* */ } }); c.addEventListener('pointermove', mv); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { this.ptr = null; }); c.addEventListener('contextmenu', e => e.preventDefault());
    $('#act').addEventListener('pointerdown', e => { e.preventDefault(); this.swipe(); }); $('#mu').onclick = () => this.toggleMute(); $('#fs').onclick = () => { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen?.().catch(() => {}); }; $('#mu').textContent = this.meta.mute ? 'Sin sonido' : 'Sonido';
  }
  item(src, p) { const id = this.menu.sortear(src); if (!id || !this.menu.dar(id)) return; this.ui.float(p.clone().setY(1.6), `+1 ${this.menu.def(id).nombre}`, '#c9ec74'); snd('recoger'); }
  swipe() { if (this.mode !== 'explore' || this.swing < .8) return; this.swing = 0; const cosa = this.punto(); if (cosa && !cosa.solo && !this.pv.golpear(this.hero.position)) return cosa.go(); snd('fallo', { gain: .5, rate: 1.3 }); const h = this.hero, d = V(Math.sin(h.rotation.y), 0, Math.cos(h.rotation.y)), p = h.position.clone().addScaledVector(d, .9); setTimeout(() => { if (this.mode !== 'explore') return; const s = d.dot(RIGHT); this.fx.slash(p.clone().setY(.9), 1.1, 'luz', s > 0 ? .3 : Math.PI - .3, .25, s > 0 ? 1 : -1); let hit = false; for (const j of this.room.jars) if (j.on && Math.hypot(j.x - p.x, j.z - p.z) < 1.15) { this.smash(j); hit = true; } if (hit) { this.stop(.04); this.gfx.shake = .1; } if (this.pv?.golpear(p)) this.stop(.06); if (this.foe && !this.clear && this.foe.pos.distanceTo(p) < (this.foe.big ? 3 : 1.6)) { if (this.tr) return this.fight(false); this.foe.hit(1); this.fx.star(this.foe.mid, 1.4, 'luz'); this.fight(true); } }, 90); }
  smash(j) { j.on = false; j.m.visible = false; const p = V(j.x, .3, j.z); this.fx.burst(p, 26, 'fuego', 3, { l: .8, x: { r0: .55, r1: .9, add: 0 } }); this.fx.dust(p, 8); snd('jarra'); if (this.run && !this.room.rolled) { this.room.rolled = true; this.item('vasijas', p); } if (Math.random() < .55 && this.run) { this.run.ceniza++; const h = this.hero.position; for (let i = 0; i < 6; i++) this.fx.p(p.x, p.y, p.z, { to: h.clone().setY(1), vy: 1 + Math.random(), l: .35 + Math.random() * .2, s: 3, s2: 2, ramp: 'luz' }); this.ui.float(p.clone().setY(1.2), '+1 ceniza', '#d8cfe8'); this.ui.hud(); snd('recoger', { gain: .6 }); } }
  lampPos() { const v = new THREE.Vector3(); this.hero.B.lamp.getWorldPosition(v); return v.setY(v.y - .25); }
  lanternMesh() { if (!this.lm) { const mk = (w, h, y, c, e) => { const g = new THREE.BoxGeometry(w, h, w), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([...hex(c), e], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); return new THREE.Mesh(g, this.hero.material.clone()); }; this.lm = new THREE.Group(); this.lm.add(mk(.42, .1, .3, 0x3a2030, 0), mk(.32, .5, 0, 0x8af0dc, 1), mk(.16, .52, 0, 0xffffff, 1), mk(.44, .1, -.28, 0x3a2030, 0)); } return this.lm; }

  explore(dt) {
    const K = this.keys, h = this.hero, r = this.room, pas = !!this.pv?.dentroDe; let x = (K.d || K.ArrowRight ? 1 : 0) - (K.a || K.ArrowLeft ? 1 : 0), y = (K.w || K.ArrowUp ? 1 : 0) - (K.s || K.ArrowDown ? 1 : 0), d = null, sp = 1;
    if (x || y) d = RIGHT.clone().multiplyScalar(x).addScaledVector(BACK, y).normalize(); else if (this.ptr) { const p = this.gfx.unproject(...this.ptr).sub(h.position).setY(0), l = p.length(); if (l > .35) { d = p.normalize(); sp = clamp(l / 1.2, .4, 1); } }
    if (d) { const s = (pas ? 5.6 : 4.7) * sp * (this.swing < .5 ? .45 : 1); h.position.addScaledVector(d, s * dt); r.move(h.position, .32); h.rotation.y += angDiff(h.rotation.y, Math.atan2(d.x, d.z)) * (1 - Math.exp(-16 * dt)); this.stepT = (this.stepT || 0) + dt; if (this.stepT > .27) { this.stepT = 0; snd('paso', { gain: .4 }); this.fx.dust(h.position, 2, .7); } } this.heroSpd = d ? sp : 0;
    // tus dos criaturas te siguen a saltitos, una a cada lado
    const back = V(-Math.sin(h.rotation.y), 0, -Math.cos(h.rotation.y)), sx = d ? d.dot(RIGHT) : 0; this.fside = sx > .25 ? -1 : sx < -.25 ? 1 : this.fside || 1; this.allies.forEach((a, i) => { const T = pas ? h.position.clone().addScaledVector(back, i ? 1.9 : 1) : h.position.clone().addScaledVector(back, i ? 1.35 : .35).addScaledVector(RIGHT, this.fside * (i ? .35 : 1.25)), v = T.sub(a.pos).setY(0); let l = v.length(); if (l > 7) { a.pos.add(v); v.set(0, 0, 0); l = 0; } a.run = damp(a.run || 0, l > .5 || d ? clamp(l * 2, 0, 1) : 0, 10, dt); if (l > .12) { const m = Math.min(l, dt * (l > 2 ? 8.5 : 5.4) * Math.min(1, l * 2)); a.pos.addScaledVector(v.normalize(), m); r.move(a.pos, .3); const q = v.dot(RIGHT); if (Math.abs(q) > .25 && l > .3) a.face(q); } a.hp = (a.hp || 0) + dt * 11 * a.run; const hop = Math.abs(Math.sin(a.hp)); if (hop < (a.lh || 0) && hop < .2 && !a.ld) { a.squash(1.1, .9); a.ld = 1; } else if (hop > .4) a.ld = 0; a.lh = hop; a.y = hop * .3 * a.run * (a.fly ? .4 : 1); });
    // criatura salvaje: pasea, te ve, embiste
    const f = this.foe, jefe = !!this.foeT?.[0]?.jefe; if (f && !this.clear && !pas) { const to = h.position.clone().sub(f.pos).setY(0), D = to.length(); f.st2 = (f.st2 || 0) - dt; for (const q of this.foes) if (q !== f && !jefe) { const w = f.pos.clone().addScaledVector(RIGHT, 1.7).sub(q.pos).setY(0), l = w.length(); q.y = damp(q.y, 0, 10, dt); if (l > .3) { q.pos.addScaledVector(w.normalize(), Math.min(l, dt * (f.rush > 0 ? 5 : 1.6))); r.move(q.pos, .4); q.y = Math.abs(Math.sin(this.time * 9 + 1)) * .16; } q.face(to.dot(RIGHT)); }
      if (jefe) { if (D < 6) this.fight(false); f.face(to.dot(RIGHT)); } else if (f.trainer) { f.face(to.dot(RIGHT)); if (f.alert) { f.alert -= dt; if (f.alert <= 0) { f.alert = 0; this.fight(false); } } else if (D < 4.6) { f.alert = .4; f.squash(.85, 1.2); this.fx.star(f.top.addScaledVector(UP, .2), .7, 'luz', .3); this.ui.float(f.top, '!', '#ffe08a'); snd('encuentro', { gain: .7 }); } } else if (f.alert) { f.alert -= dt; f.y = Math.max(0, Math.sin((.45 - f.alert) / .3 * Math.PI)) * (f.alert > .15 ? .5 : 0); f.face(to.dot(RIGHT)); if (f.alert <= 0) { f.alert = 0; f.rush = 1.4; } } else if (f.rush > 0) { f.rush -= dt; to.normalize(); f.pos.addScaledVector(to, dt * 6.2); r.move(f.pos, .4); f.face(to.dot(RIGHT)); f.shear = .2 * Math.sign(to.dot(RIGHT)); f.y = Math.abs(Math.sin(this.time * 14)) * .25; if (Math.random() < .3) f.ghost(0xffffff, .3); if (D < 1.5) { f.shear = 0; this.fight(false); } if (f.rush <= 0) { f.shear = 0; f.st2 = 1; } } else { if (f.st2 <= 0) { const w = this.rnd; f.st2 = w.r(.8, 2); f.goal = w() < .5 ? f.home.clone().add(V(w.r(-1.6, 1.6), 0, w.r(-1.6, 1.6))) : null; } if (f.goal) { const g = f.goal.clone().sub(f.pos).setY(0); if (g.length() > .15) { f.face(g.dot(RIGHT)); f.pos.addScaledVector(g.normalize(), dt * 1.3); r.move(f.pos, .4); f.y = Math.abs(Math.sin(this.time * 8)) * .14; } else f.goal = null; } else f.y = damp(f.y, 0, 12, dt); if (D < 3.4 && this.mode === 'explore') { f.alert = .45; this.fx.star(f.top.addScaledVector(UP, .2), .7, 'luz', .3); this.ui.float(f.top, '!', '#ffe08a'); snd('encuentro', { gain: .7 }); f.squash(.85, 1.2); } } }
    if (this.pv && this.mode === 'explore') { const q = this.punto(); if (q?.solo) q.go(); else this.etiquetas(); } if (this.pv && this.mode !== 'explore') this.sinEtiquetas();
    // cámara con anticipación
    const look = h.position.clone().addScaledVector(BACK, 1.3); if (d) look.addScaledVector(d, .9); if (f && !this.clear && !jefe && !pas) { const m = f.pos.clone().sub(h.position), k = clamp(1 - m.length() / 9); look.addScaledVector(m, k * .35); } this.gfx.target.lerp(look, 1 - Math.exp(-4.5 * dt)); this.gfx.zoom = lerp(this.gfx.zoom, this.gfx.zE, 1 - Math.exp(-6 * dt)); if (Math.abs(this.gfx.zoom - this.gfx.zE) < .012) this.gfx.zoom = this.gfx.zE; this.gfx.dim = damp(this.gfx.dim, this.base, 3, dt); this.lampMul = damp(this.lampMul, 1, 4, dt);
  }

  // ---------- bucle
  step(raw) {
    const g = this.gfx; let dt = Math.min(raw, .05); if (this.hs > 0) { this.hs -= dt; dt = 0; } if (this.slowT > 0) { this.slowT -= raw; dt *= this.slowK; } this.time = (this.time || 0) + dt;
    const due = []; for (const t of this.tasks) { t.t += dt; t.f?.(Math.min(1, t.t / t.d)); if (t.t >= t.d) due.push(t); } if (due.length) { this.tasks = this.tasks.filter(t => !due.includes(t)); due.forEach(t => t.r()); }
    if (this.mode === 'explore') this.explore(dt); else if (this.battle && dt) this.battle.update(dt); else if (this.mode === 'title') { const p = innerWidth < innerHeight; g.target.copy(V(1.4, 0, 1.4)).addScaledVector(RIGHT, (p ? .3 : -1.6) + Math.sin(this.time * .15) * .25).addScaledVector(UP, p ? -1.4 : 1.1); g.zoom = g.zB; g.dim = 1; } else if (this.mode === 'choice' || this.mode === 'menu') { this.heroSpd = 0; g.zoom = lerp(g.zoom, g.zE, 1 - Math.exp(-5 * dt)); g.dim = damp(g.dim, this.base || 1, 3, dt); this.lampMul = damp(this.lampMul, 1, 4, dt); for (const a of this.allies) a.y = damp(a.y, 0, 10, dt); }
    const h = this.hero; this.swing += dt * 2.6; h.pose(dt, { spd: this.heroSpd, swing: this.swing, cast: this.heroCast }); h.updateMatrixWorld(true); this.lamp.p.copy(this.lampPos()); this.lamp.i = 1.5 * (.94 + .06 * Math.sin(this.time * 9) * Math.sin(this.time * 5.3)) * (this.battle ? .75 : 1) * (this.battle?.dark ? .25 : 1);
    for (const a of [...this.actors]) a.update(dt); for (const q of this.ghosts) if (q.on) { q.t += dt; q.s.material.uniforms.uDis.value = .38 + clamp(q.t / .22) * .5; if (q.t > .22) { q.on = false; q.s.visible = false; } }
    const B = BEND.value, b = [h.position, this.ally?.pos, this.foe?.pos]; b.forEach((p, i) => p ? B[i].set(p.x, 0, p.z, 0) : B[i].set(99, 0, 99, 0));
    const r = this.room, pv = this.pv; if (pv) { pv.lampara = this.lampMul; pv.update(dt, this.battle ? this.battle.center || h.position : h.position); for (const t of pv.llamas()) if (Math.random() < dt * 34 * t.s * clamp(this.lampMul * 1.5, .1, 1)) this.fx.flame(t, .26 * t.s, 1, t.ramp === 'sangre' ? 'sangre' : 'fuego', .65); this.ambient(dt, this.room); this.mini.mostrar(!this.battle && this.mode !== 'title'); if (!this.battle) this.mini.pintar(pv.mapa, h.position, this.sees, dt); }
    else if (r) { for (const l of r.lights) if (l.base) l.i = l.base * this.lampMul * (l.slow ? .85 + .15 * Math.sin(this.time * 1.5 + l.fl) : .86 + .14 * Math.sin(this.time * 8.3 + l.fl) * Math.sin(this.time * 5.1 + l.fl * 2)); if (r.glow) r.glow.material.uniforms.uDis.value = 0; for (const t of r.torches) if (Math.random() < dt * 34 * t.s * clamp(this.lampMul * 1.5, .1, 1)) this.fx.flame(t.p, .26 * t.s, 1, r.th.ramp === 'sangre' ? 'sangre' : 'fuego', .65); this.ambient(dt, r); }
    this.room?.tick?.(dt); this.fx.update(dt); if (this.ptr && this.mode !== 'explore') { /* se conserva el dedo para retomar la marcha */ } g.ab = Math.max(0, g.ab - raw * 9); g.flash = Math.max(0, g.flash - raw * 2.6);
  }
  ambient(dt, r) { const T = this.gfx.target, th = r.spec.theme, rx = () => (Math.random() - .5); if (Math.random() < dt * 7) this.fx.p(T.x + rx() * 14, .4 + Math.random() * 3, T.z + rx() * 14, { vy: .12, l: 3.5, s: 1, s2: 1, ramp: th === 'hornos' ? 'fuego' : th === 'umbral' ? 'sangre' : th === 'jardin' ? 'luz' : 'vinculo', sw: 1.4, fade: 1, r0: .2, r1: .5 }); if (r.petals && Math.random() < dt * 5) { const p = r.petals.p, c = r.th.leaf[Math.random() * 3 | 0]; const q = this.fx.p(p.x + rx() * 3.2, p.y + rx(), p.z + rx() * 3.2, { vy: -.5, vx: .35, vz: .15, l: 6, s: 3, s2: 2, sw: 2.4, add: 0, dr: .4, g: -.12, floor: 0 }); q.R = [c, c, c, c, c, c]; } }
  loop(n) { requestAnimationFrame(this.loop); const dt = (n - this.last) / 1000; this.last = n; if (document.hidden) return; this.step(dt); this.gfx.render(Math.min(dt, .05)); }
}
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(Mazmorra));
const G = window.G = new Game(); G.boot().catch(e => { console.error(e); $('#ld').innerHTML = `<b>No se ha podido arrancar el juego</b><span>Tu navegador necesita WebGL 2. ${String(e.message || '')}</span>`; });
