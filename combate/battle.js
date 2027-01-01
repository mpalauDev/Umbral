// Combate por turnos ágil: el mundo no se corta, la cámara entra, el timer aprieta.
import { traje, vestida } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { U, RIGHT, UP, BACK, VIEW, mat } from '../render/gfx.js';
import { clamp, lerp, hex, easeOut, easeBack } from '../nucleo/util.js';
import { RAMP } from '../render/fx.js';
import { snd, enterCombat, setDark } from '../audio/audio.js';
import { cierre } from '../audio/premios.js';
import { confeti } from '../interfaz/festejos.js';
import { TC } from '../interfaz/icons.js';
import { arte, dibujoDe } from '../interfaz/menu-arte.js';
import { noSirve, aplicar } from '../roguelike/objetos.js';
import { regreso } from '../roguelike/armados.js';
import { activa, anotaCurativo, nuevoCombate, conservaCurativo, curaRelevo } from '../roguelike/rasgos.js';
import { noSePuede } from '../roguelike/bolas.js';
import { nombra } from '../roguelike/nombres.js';
import { conQue } from '../roguelike/claves.js';
import { despierta, duerme, pasaRonda } from '../motor/despertar.js';
import { necesita } from '../criaturas/actor.js';

import { KIND, VAR, FIN, CAE, FORMA, sfx, rockG, blockG } from './animaciones.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CH = t => hex(parseInt(TC[t].slice(1), 16));
const rampOf = t => RAMP[t] ? t : 'normal';
const NOMBRE = { attack: 'Ataque', defense: 'Defensa', sp_attack: 'Ataque esp.', sp_defense: 'Defensa esp.', speed: 'Velocidad', accuracy: 'Precisión', evasion: 'Evasión' };

// Dos contra dos. Cada unidad: { c, act, s (+1 aliada, -1 rival), l (lado 0 o 1), i (hueco 0 delante, 1 detrás), home }
export class Battle {
  constructor(game, o) { nuevoCombate(game.run); Object.assign(this, { G: game, o, fx: game.fx, gfx: game.gfx, M: game.M, ui: game.ui, round: 0, mark: 0, caught: [], beaten: [], usadas: {}, fled: 0, res: [...(o.reserva || [])], tr: o.entrenador || null }); this.walls = new Map(); this.jugaron = new Set(); const U0 = (u, l, i) => ({ ...u, s: l ? -1 : 1, l, i }); this.L = [o.aliadas, o.rivales].map((g, l) => [0, 1].map(i => g[i] ? U0(g[i], l, i) : null)); this.boss = o.rivales.some(u => u.act.big || u.c.jefe); this.b = this.M.batalla(...this.L.map(g => g.map(u => u && u.c))); this.b.banca = c => this.hayBanca(c); this.field = this.b.campo; }
  get A() { return this.L[0].filter(Boolean); } get F() { return this.L[1].filter(Boolean); } get all() { return [...this.A, ...this.F]; }
  put(l, i, u) { this.L[l][i] = u; this.b.lados[l][i] = u && u.c; }
  get zb() { return this.boss ? this.gfx.zE : this.gfx.zB; } // contra el jefe la cámara se aleja un paso entero para que quepa
  target() { return this.L[1][this.mark] || this.F[0]; }
  wait(s) { return this.G.wait(s); }
  tw(d, fn, e) { return this.G.tween(d, fn, e); }
  type(who, id) { const a = this.G.D.ataques[id]; return a.tipo === 'propio' ? who.c.tipoGolpe : a.tipo; }
  spot(l, i, c = this.center) { const n = this.narrow, q = this.boss ? (l ? (n ? (i ? [.95, -1.7] : [2.2, .5]) : i ? [2, -1.9] : [4.6, .6]) : n ? (i ? [2.5, .9] : [1.5, -1.6]) : i ? [4.4, .7] : [2, -1.6]) : n ? (i ? [2.1, 1.5] : [1.1, -1.8]) : i ? [3.75, 1.25] : [1.65, -1.45]; return c.clone().addScaledVector(RIGHT, (l ? 1 : -1) * q[0]).addScaledVector(BACK, q[1]); }

  async start() {
    const { G, gfx, fx, ui } = this, gw = gfx.W / this.zb * U; this.narrow = gw < 9.4; const c = this.center = this.findCenter(), lead = this.F[0], wild = !this.tr && !this.boss;
    for (const u of this.all) u.home = this.spot(u.l, u.i); this.ph = c.clone().addScaledVector(RIGHT, -Math.min(this.boss ? 6.9 : 5.5, gw * .5 - .45)).addScaledVector(BACK, this.narrow ? 3 : .1); this.pt = c.clone().addScaledVector(RIGHT, Math.min(5.4, gw * .5 - .5)).addScaledVector(BACK, this.narrow ? 3 : .1); if (G.room.zona) { for (const p of [this.ph, this.pt]) this.arrima(p); for (const a of G.actors) a.alza = 0; }
    enterCombat({ boss: this.boss || !!this.tr?.lider }); const hot = this.tr ? this.tr.act : lead.act;
    fx.star(hot.top, 1.3, 'luz', .3); gfx.shock = { t: 0, p: hot.mid, a: 7 }; gfx.ab = 2; gfx.shake = .25; gfx.flash = .35; gfx.flashC = [1, .95, .8]; G.slow(.25, .22);
    G.mode = 'battle'; ui.bars(true, this.boss); for (const u of this.all) { u.act.face(u.s); u.from = u.act.pos.clone(); }
    const H0 = G.hero.position.clone(), T0 = this.tr && this.tr.act.pos.clone(); G.heroSpd = 1; G.hero.rotation.y = Math.atan2(this.ph.x - H0.x, this.ph.z - H0.z); if (this.tr) this.tr.act.face(-1);
    ui.banner(this.tr ? this.tr.nombre : this.F.map(u => u.c.nombre).join(' y '), this.tr ? this.tr.entrada || 'Te corta el paso' : this.boss ? 'Jefe' : wild ? 'Salvajes' : '', lead.c.tipos[0], !!this.tr);
    this.circle = fx.quad(2, { p: c.clone().setY(.03), s: this.narrow ? 3.7 : this.boss ? 6.4 : 5.2, flat: 1, d: 1e9, c: [1, .8, .45], c2: [1, 1, 1], hold: 1, k1: .01 });
    const ring = (c1, c2) => fx.quad(2, { p: V(0, -9, 0), s: 1.25, flat: 1, d: 1e9, c: c1, c2, hold: 1, k1: .9, order: 2 }); this.rA = ring([.4, 1, .9], [.8, 1, 1]); this.rT = ring([1, .45, .2], [1, .85, .4]);
    await this.tw(.42, t => { const e = easeOut(t); for (const u of this.all) { u.act.pos.lerpVectors(u.from, u.home, e); u.act.y = Math.sin(t * Math.PI) * (u.act.big ? 0 : 1); if (u.s > 0 && Math.random() < .4) u.act.ghost(0xffb838, .6); } G.hero.position.lerpVectors(H0, this.ph, e); if (this.tr) this.tr.act.pos.lerpVectors(T0, this.pt, e); this.circle.o.k1 = .93 * easeBack(t); });
    G.heroSpd = 0; G.hero.rotation.y = Math.atan2(RIGHT.x, RIGHT.z); for (const u of this.all) { u.act.squash(1.25, .72); fx.dust(u.home, 10); } snd('golpe', { gain: .4, rate: 1.4 });
    if (this.o.ambush) { const u = this.A[0]; this.M.estados.pon(u.c, 'animo'); ui.float(u.act.top, '¡Emboscada! Pega más fuerte', '#ffe08a'); }
    if (this.res.length && !this.boss) ui.float(this.center.clone().setY(2.6), `Son ${this.F.length + this.res.length} en total`, '#ffb35c');
    ui.battle(this); await this.wait(.18); for (const u of [...this.all].sort((p, q) => q.c.vel - p.c.vel)) await this.llega(u); if (this.G.clima && this.M.estados.def(this.G.clima)) { this.M.estados.ponCampo(this.field, this.G.clima, lead.c); this.campo([this.G.clima]); await this.wait(.4); } return this.loop();
  }
  camHome() { return this.center.clone().addScaledVector(UP, this.boss ? (this.narrow ? 1 : 2.35) : this.narrow ? -.1 : .45); }
  // En una zona, quien da órdenes no puede quedar encima de un foso: se le busca el sitio libre más cercano
  arrima(p) { const r = this.G.room; if (r.free(p.x, p.z, .3)) return; for (let l = .5; l < 6; l += .5) for (let k = 0; k < 12; k++) { const x = p.x + Math.cos(k * .5236) * l, z = p.z + Math.sin(k * .5236) * l; if (r.free(x, z, .3) && this.all.every(u => Math.hypot(u.home.x - x, u.home.z - z) > 1.1)) return p.set(x, 0, z); } }
  // Centro de la sala donde caben las cuatro criaturas con menos estorbos
  findCenter() {
    const r = this.G.room, m = this.G.hero.position.clone().add(this.F[0].act.pos).multiplyScalar(.5); let best = V(.4, 0, .4), bs = 1e9;
    // En una zona se pelea donde esté el rival, no en el centro
    if (r.zona) { const f = this.F[0].act.pos; for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const c = V(f.x + x, 0, f.z + z); let bad = 0; for (const l of [0, 1]) for (const i of [0, 1]) { const p = this.spot(l, i, c); if (!r.free(p.x, p.z, .45)) bad++; } const d = bad * 9 + Math.hypot(x, z); if (d < bs) { bs = d; best = c; } } return best; }
    for (let x = -4; x <= 4.5; x += .5) for (let z = -4; z <= 4.5; z += .5) { const c = V(x, 0, z); let bad = 0; for (const l of [0, 1]) for (const i of [0, 1]) { const p = this.spot(l, i, c); if (!r.free(p.x, p.z, .55)) bad++; } const d = bad * 9 + Math.hypot(x - m.x, z - m.z) + Math.hypot(x - .4, z - .4) * .4; if (d < bs) { bs = d; best = c; } }
    return best;
  }

  // ---------- bucle de rondas
  async loop() {
    const { M: E, G, ui, b } = this;
    for (;;) {
      this.round++; await G.rondaCombate?.(this); for (const u of this.A) this.jugaron.add(u.c); const plan = E.intenciones(b); this.F.forEach(u => { u.int = plan[u.i] || null; }); if (!this.L[1][this.mark]) this.mark = this.F[0].i; ui.refresh(this);
      const ch = await this.decide(); this.rA.o.p = this.rT.o.p = V(0, -9, 0); if (this.habilidad) { const k = this.habilidad; this.habilidad = null; if (k === 'rebobina') return this.end('vuelve'); await this.baraja(); this.round--; continue; } if (!ch) return this.remata();
      for (const o of ch) if (o.k === 'swap') { await this.swap(o.u, o.c); G.anota('cambios'); }
      for (const o of ch) if (o.k === 'obj') await this.objeto(o);
      for (const o of ch) if (o.k === 'bola') { const t = this.L[1][o.obj] || this.F[0]; if (!t || this.noCaptura || !G.gastaBola(o.id)) continue; if (await this.lanza(this.prob(t, o.id), t, o.id)) { t.c.j = o.u.c.j; this.caught.push(t.c); this.drop(t); } else if (activa(G,'devolucion') || Math.random() * 100 < G.talento('bola_vuelve')) { G.ponBola(o.id); snd('recoger'); this.ui.float(G.lampPos().setY(2.6), `${this.ui.dibBola(o.id, 1.5)} La bola vuelve`, '#8af0dc'); } }
      for (const o of ch) if (o.desp) await this.despierta(o.u, o.desp);
      const acts = [...ch.filter(o => o.k === 'atk').map(o => ({ lado: 0, hueco: o.u.i, ataque: o.id, objetivo: o.obj })), ...this.F.filter(u => u.int).map(u => ({ lado: 1, hueco: u.i, ...u.int }))]; for (const q of acts) q.quien = this.L[q.lado][q.hueco]?.c;
      for (const q of E.orden(b, acts)) {
        const x = this.L[q.lado][q.hueco]; if (!x || x.c !== q.quien || x.c.vida <= 0 || !this.A.length || !this.F.length) continue; const pre = this.G.D.combate.cargaFija, d0 = this.M.aOscuras(this.field); x.int = null; ui.refresh(this);
        this.luce(q.mejoras, x); const ev = this.calcula(() => E.actuar(b, q)); if (ev) G.golpeLinaje(this, x, ev); const RL = (ev?.relevos ?? []).map(r => [this.L[r.lado]?.[r.hueco], r.azar]); if (ev) await this.anim(x, ev, pre, d0); await this.fallen(); for (const [u, azar] of RL) if (u) await this.relevo(u, azar); if (ev?.relevo) await this.relevo(x, false, ev.relevo === 'pasa'); if (x.c.despierto?.clase === 'unico') duerme(x.c); ui.refresh(this); await this.wait(.06);
      }
      for (const u of this.A) if (u.c.despierto?.clase === 'unico' || pasaRonda(u.c)) await this.duerme(u);
      for (const u of this.F) u.int = null; let n = 0;
      if (this.A.length && this.F.length) { const L = this.calcula(() => E.finRonda(b)); this.luce(L.mejoras); for (const e of L) { n++; await this.tick(e); } } for (const u of this.all) if (this.walls.has(u) && !u.c.muro) this.dropWall(u);
      if (this.dark && !this.M.aOscuras(this.field)) this.setDark(false); ui.refresh(this); if (n) await this.wait(.2); await this.fallen();
      // quien huye, quien entra de la reserva
      for (const u of this.F) { const hi = u.c.huyeEn ?? G.D.criaturas[u.c.id].huyeEnRonda; if (hi && this.round >= hi && !u.c.elite && !u.c.entrenador) { await this.flee(u); if (!u.c.errante) this.fled++; this.drop(u); } }
      for (const i of [0, 1]) if (!this.L[1][i] && this.res.length) await this.enter(this.res.shift(), i);
      if (!this.F.length) return this.end(this.beaten.length || this.caught.length ? 'win' : 'flee');
      if (this.bajas?.size) await regreso(G);
      for (const i of [0, 1]) if (!this.L[0][i]) { const nx = this.bench(i); if (!nx.length) continue; const c = nx.length === 1 ? nx[0] : await ui.pickSwap(this, nx); await this.swap({ l: 0, i, s: 1, home: this.spot(0, i) }, c, true); }
      this.bajas?.clear();
      if (!this.A.length) return this.end(await G.ofreceRebobinar() ? 'vuelve' : 'lose'); ui.refresh(this);
    }
  }
  // Quién puede salir al hueco i. Con dos jugadores, cada hueco es de uno y solo saca a las suyas
  bench(i) { const on = this.A.map(u => u.c); return this.G.suyas(i).filter(c => c.vida > 0 && !on.includes(c)); }
  drop(u) { this.dropWall(u); this.put(u.l, u.i, null); u.act.vis = false; const a = u.act; a.dispose(); this.ui.refresh(this); }
  async fallen() { for (const u of this.all) if (u.c.vida <= 0) { await this.ko(u); if (u.l) this.beaten.push(u);
      else { this.huboBaja = true; (this.bajas ||= new Set()).add(u.i); this.G.apuntaMuerte(u.c); } this.drop(u); } }
  async tick(e) {
    const u = this.L[e.lado]?.[e.hueco]; if (!u) return; const { fx, ui } = this;
    if (e.tipo === 'aplazado') return this.bolt(u, e);
    if (e.tipo === 'estado') {
      const d = this.M.estados.def(e.estado).display, llama = d.tick === 'llama', gotas = d.tick === 'gotas'; if (llama) fx.flame(u.act.pos, 1, 16); else fx.burst(u.act.mid, 16, gotas ? 'veneno' : 'polvo', 1.6, { g: 2 });
      u.act.flash = llama ? .6 : .4; ui.dmg(u.act.top, e.dano, d.color); this.baja(u); snd('quemadura', llama ? { gain: .7 } : { gain: .4, rate: .7 }); await this.wait(.07);
    }
    if (e.tipo === 'pasiva') return this.efectos(u, { efectos: [{ ...e, tipo: e.que }] }, [], g => this.L[g.lado]?.[g.hueco], 'luz');
    if (e.tipo === 'regenera') { fx.rise(u.act.pos, u.act.w * .5, 'planta', 14); ui.dmg(u.act.top, `+${e.dano}`, '#9cf07c'); await this.wait(.07); }
  }
  // Truco: todos los rivales caen ya, también los de la reserva, y se gana como en cualquier combate
  async remata() { this.beaten.push(...this.res.map(c => ({ c }))); this.res = []; for (const u of this.F) u.c.vida = 0; await this.fallen(); return this.end('win'); }
  // El Suertudo cambia a los salvajes por otros: los de ahora se van y salen los nuevos en sus huecos. No gasta la ronda
  async baraja() {
    const { G, fx } = this, q = activa(G, 'baraja_salvajes', undefined, false); if (!q) return; this.ui.float(this.center.clone().setY(3), q.nombre, '#ffd66a'); snd('cambio'); G.heroCast = 1; const huecos = this.F.map(u => u.i), N = await G.otrosSalvajes(); this.luceRasgo();
    for (const u of this.F) { fx.burst(u.act.mid, 30, 'luz', 3, { g: 0 }); this.drop(u); } await this.wait(.25); G.heroCast = 0; this.prev = undefined; for (const [j, i] of huecos.entries()) if (N[j]) { await this.arrive(N[j], { l: 1, i, s: -1, home: this.spot(1, i) }, 'electrico'); await this.llega(this.L[1][i]); } G.foes = this.F.map(u => u.act); this.mark = this.F[0].i; await this.wait(.2);
  }
  // Una orden por criatura, sin límite de tiempo; se puede volver a la anterior
  async decide() {
    const ui = this.ui, A = this.A, out = this.ordenes = []; this.dec = true;
    for (let k = 0; k < A.length;) { this.cur = A[k]; const o = await new Promise(res => { this.corta = () => res(null); ui.openCommands(this, A[k], out, k > 0, res); }); if (!o) break; snd('ui_confirmar'); if (o.k === 'habilidad') { this.habilidad = o.id; break; } if (o.k === 'undo') { out.pop(); k--; continue; } out.push({ obj: this.mark, ...o, u: A[k] }); k++; }
    this.dec = null; this.cur = null; this.ordenes = null; ui.closeCommands(); return out.length < A.length ? null : out;
  }
  // Señalar a un rival. Solo cuenta cuando ya has elegido movimiento y falta decir contra quién
  aim(i) { if (!this.dec || !this.L[1][i]) return; if (this.ui.apunta) return this.ui.apunta(i); if (this.F.length > 1) this.ui.tipCombate('Elige primero un movimiento y después a quién'); }
  marca1(i) { if (this.L[1][i] && i !== this.mark) { this.mark = i; snd('ui_mover'); this.ui.refresh(this); } }
  update(dt) {
    const g = this.gfx, zc = this.zc, q = zc ? Math.max(0, 1 - (zc.t += dt) / .5) : 0, T = (this.cam || this.camHome()).clone(); if (q) T.lerp(zc.p, .5 * Math.min(1, q * 2)); else this.zc = null; g.target.lerp(T, 1 - Math.exp(-9 * dt)); g.zoom = lerp(g.zoom, this.zb * (this.zk || 1) * (1 + .4 * Math.min(1, q * 2)), 1 - Math.exp((q ? -22 : -11) * dt)); if (Math.abs(g.zoom - this.zb) < .015 && !this.zk && !q) g.zoom = this.zb; g.dim = lerp(g.dim, this.hush || (this.dark ? .3 : .82), 1 - Math.exp(-7 * dt)); this.G.lampMul = lerp(this.G.lampMul, this.hush ? .2 : this.dark ? .07 : .8, 1 - Math.exp(-8 * dt));
    for (const s of this.all) { if (s.act.vis && this.M.estados.activos(s.c).some(e => this.M.estados.def(e).display.tick === 'llama') && Math.random() < dt * 22) this.fx.flame(s.act.pos.clone().addScaledVector(RIGHT, (Math.random() - .5)), .3, 1, 'fuego', .8); if (s.c.esquiva && Math.random() < dt * 20) { const p = s.act.mid; this.fx.p(p.x + (Math.random() - .5) * 1.6, p.y - .8, p.z + (Math.random() - .5), { vy: 1.1, l: .8, s: 5, s2: 1, ramp: 'sombra', add: 0, a: .7, r0: .3 }); } }
    if (this.rA) { const at = (q, u) => { q.m.position.copy(u ? u.act.pos : V(0, -9, 0)); if (u) { q.m.position.y = .05; q.m.scale.setScalar(Math.max(1.2, u.act.w * (u.act.big ? .62 : .5)) + Math.sin(this.G.time * 6) * .06); } }; at(this.rA, this.dec && this.cur); at(this.rT, this.dec && this.ui.apunta && this.target()); }
    this.ui.track(this);
  }

  // ---------- mejoras del entrenador que se notan
  // El motor resuelve antes de que se vea: lo que haga el rasgo entretanto se guarda para el golpe (o para el final) y salta con él
  calcula(f) { this.rasgo = null; this.enMotor = true; const r = f(); this.enMotor = false; if (r && this.rasgo) ((r.golpes?.find(g => g.dano) ?? r).mejoras ??= []).push(this.rasgo); this.rasgo = null; return r; }
  luceRasgo(fuerte = true) { const m = { fuente: 'rasgo', fuerte: fuerte || !!this.rasgo?.fuerte }; if (this.enMotor) this.rasgo = m; else this.luce([m]); }
  // L: [{ fuente, fuerte }]. u: la criatura a la que le sirve, si es una en concreto
  luce(L, u) { for (const m of L ?? []) this.ui.mejoras.enciende(m.fuente, m.fuerte, u && u.act.vis !== false ? this.gfx.project(u.act.mid) : null); }
  // Un crítico para el mundo: la cámara se echa encima, todo se frena un instante y el golpe estalla
  critico(d, ev, p, rp, type, eff) {
    const { fx, gfx, G } = this, mio = !!d.l, calma = !!G.meta.quieto, k = mio ? 'luz' : 'sangre';
    if (!calma) this.zc = { t: 0, p: p.clone() }; fx.slash(p, 2.6, k, .8, .34, 1); fx.slash(p, 2.6, k, 2.35, .34, -1); fx.star(p, 2.8, 'luz', .34); fx.burst(p, 56, k, 7, { up: 2, l: .8, s: 5 }); fx.burst(p, 36, rp, 5, { l: .9 }); fx.ring(d.act.pos, 3.2, k, .55); fx.ring(d.act.pos, 2, rp, .4); fx.light(p, mio ? [1.5, 1.2, .6] : [1.5, .5, .4], 7, 2.2, .35);
    gfx.shock = { t: 0, p, a: 12 }; gfx.ab = 2; gfx.shake = Math.max(gfx.shake, .5); gfx.flash = calma ? .12 : .34; gfx.flashC = mio ? [1, .93, .7] : [1, .55, .45]; G.stop(.15); G.slow(.3, .4); snd('critico', { rate: .7 }); snd('derrumbe_fuerte', { gain: .6, rate: 1.5 }); snd('golpe', { rate: .6 });
    this.ui.mejoras.critico(gfx.project(d.act.top), ev.dano, { mio, fuentes: mio ? (ev.mejoras ?? []).filter(m => m.fuerte).map(m => m.fuente) : [], centro: gfx.project(p), extra: eff >= 3.9 ? '¡Devastador! ×4' : eff > 1.05 ? '¡Muy eficaz!' : eff < .95 ? 'Poco eficaz' : '' });
  }
  // ---------- golpes
  impact(d, ev, type, power = 1, at) {
    const { fx, gfx, ui, G } = this, p = at || d.act.mid, side = -d.s, rp = RAMP[type] ? type : rampOf(type);
    this.luce(ev.mejoras, this.pega && !this.pega.l ? this.pega : d.l ? null : d);
    if (ev.fallo) { fx.burst(p, 18, 'sombra', 2.5, { g: 1, l: .5 }); d.act.ghost(0x7a52c8, .8); this.tw(.22, t => { d.act.rot = Math.sin(t * Math.PI) * -.2 * side; d.act.shear = Math.sin(t * Math.PI) * .35 * side; }).then(() => { d.act.rot = d.act.shear = 0; }); ui.dmg(d.act.top, 'Falla', '#b896f0'); snd('fallo', { rate: 1.2 }); return; }
    if (ev.absorbido) { const w = this.walls.get(d); fx.burst(p.clone().addScaledVector(RIGHT, -side * .8), 16, 'piedra', 3.5, { s: 4 }); ui.dmg(d.act.top.addScaledVector(RIGHT, -side * .6), `Muro ${ev.absorbido}`, '#c4c8dc'); if (w) w.shake = 1; snd('muro'); if (!d.c.muro) this.dropWall(d); }
    if (ev.inmune) { fx.burst(p, 10, 'polvo', 1.6, { g: 1 }); ui.dmg(d.act.top, 'No afecta', '#a8a0c0'); snd('fallo', { rate: .8 }); return; }
    if (!ev.dano) return; this.baja(d); if (ev.critico) { if (d.l) G.anota('criticos'); power *= 1.3; }
    const big = clamp(ev.dano / d.c.vidaMax * 3.2, .35, 1.6) * power, eff = ev.eficacia ?? this.M.mult(type, d.c.tipos);
    d.act.hit(big); fx.star(p, .9 + big * .55, rp); fx.burst(p, 14 + big * 22 | 0, rp, 3 + big * 2.5); fx.ring(d.act.pos, 1.1 + big, rp, .4); fx.light(p, hex(RAMP[rp][2]), 7, 2.6, .28); gfx.kick.x += side * .12 * big; gfx.shake = Math.max(gfx.shake, .1 + .2 * big); if (big > .7) { gfx.ab = 1.6; gfx.shock = { t: 0, p, a: 3 + big * 3 }; } G.stop(.045 + .05 * big);
    if (ev.critico) this.critico(d, ev, p, rp, type, eff); else { ui.dmg(d.act.top, ev.dano, eff > 1.05 ? '#ffe08a' : eff < .95 ? '#a8a0c0' : '#ffffff', big); if (eff > 1.05) ui.float(d.act.top.addScaledVector(UP, .35), eff >= 3.9 ? '¡Devastador! ×4' : '¡Muy eficaz!', TC[type]); else if (eff < .95) ui.float(d.act.top.addScaledVector(UP, .35), eff < .3 ? 'Casi no afecta' : 'Poco eficaz', '#a8a0c0'); } snd(eff > 1.05 ? 'critico' : 'golpe', { rate: .9 + Math.random() * .25 }); const home = d.home; this.tw(.26, t => { d.act.pos.copy(home).addScaledVector(RIGHT, side * .34 * big * Math.sin(Math.min(1, t * 1.2) * Math.PI)); }).then(() => d.act.pos.copy(home));
  }
  // Antes de cada ataque todo se frena un momento: la cámara se acerca a quien ataca y un rótulo dice qué va a hacer. Al soltarla, el golpe va a toda velocidad.
  // Lo que dura sale de "pausaAtaque" y "zoomAtaque" en combate/ajustes.json
  async presenta(x, id) {
    const { fx, ui } = this, C = this.G.D.combate, act = x.act, ty = this.type(x, id), rp = RAMP[ty] ? ty : rampOf(ty), fuera = ui.rotulo(x, this.G.D.ataques[id].nombre, ty);
    this.cam = act.mid.lerp(this.camHome(), act.big ? .3 : .22); this.zk = C.zoomAtaque; document.body.classList.add('pausa'); act.squash(.9, 1.14); act.wind = .01; fx.ring(act.pos, 1.5, rp, .5); fx.light(act.mid, hex(RAMP[rp][2]), 5, 1.6, C.pausaAtaque); snd('ui_mover', { rate: .7 });
    await this.tw(C.pausaAtaque, t => { if (Math.random() < .5) { const p = act.pos, a = Math.random() * 6.3; fx.p(p.x + Math.cos(a) * act.w * .5, .05, p.z + Math.sin(a) * act.w * .5, { vy: 1.4 + Math.random(), l: .4, s: 3, s2: 1, ramp: rp }); } });
    act.wind = 0; fuera(); document.body.classList.remove('pausa');
  }
  async anim(x, ev, pre, dark) {
    this.pega = x;
    const at = g => this.L[g.lado]?.[g.hueco], G = (ev.golpes || []).filter(g => at(g)), N = G.filter(g => !g.salpica), y = G.length ? at(G[0]) : this.L[1 - x.l].find(Boolean) || x, many = N.length > 1;
    if (ev.pierde) { this.luce(ev.mejoras, x.l ? null : x); this.ui.float(x.act.top, ev.efectos?.some(e => e.tipo === 'retroceso') ? `${this.M.estados.def(ev.pierde).name}: se golpea a sí misma` : `${this.M.estados.def(ev.pierde).name}: pierde el turno`, this.M.estados.def(ev.pierde).display.color); x.act.squash(1.15, .85); if (ev.efectos?.length) await this.efectos(x, ev, [], at, 'normal'); return this.wait(.35); }
    await this.presenta(x, ev.ataque);
    if (ev.copiado) { snd(sfx(ev.ataque)); this.fx.ring(x.act.pos, 1.6, 'sombra'); await this.wait(.16); }
    const { fx, gfx, ui } = this, id = ev.copiado || ev.ataque, D = this.G.D.ataques[id], ty = this.type(x, id), rp = RAMP[ty] ? ty : rampOf(ty), s = x.s, act = x.act, home = x.home, avg = f => N.length ? N.reduce((v, g) => v.add(f(at(g))), V(0, 0, 0)).multiplyScalar(1 / N.length) : f(y).clone(), tgt = avg(u => u.home), R = RIGHT, hit = (pw = 1) => { for (const g of G) this.impact(at(g), g, ty, many ? pw * .85 : pw); };
    if (ev.copiado) ui.call(x, D.nombre, ty); const mid = () => avg(u => u.act.mid), from = () => act.mid.addScaledVector(R, s * (act.big ? 1.1 : Math.max(.7, act.w * .4))).addScaledVector(UP, act.big ? 1.4 : -.05), ghost = c => act.ghost(RAMP[rp][2], .7);
    const near = tgt.clone().addScaledVector(R, -s * Math.max(1.25, (act.w + y.act.w) * .42)); this.cam = this.camHome().addScaledVector(R, s * .35); this.zk = 1;
    const back = async () => { const p = act.pos.clone(); await this.tw(.17, t => { act.pos.lerpVectors(p, home, easeOut(t)); act.y = Math.sin(t * Math.PI) * .55; act.shear = 0; act.rot = 0; }); act.y = 0; act.pos.copy(home); act.squash(1.14, .88); fx.dust(home, 4); };
    const dash = async (col) => { act.squash(1.22, .8); act.shear = -.22 * s; act.wind = 1; await this.tw(.1, t => { act.pos.copy(home).addScaledVector(R, -s * .35 * easeOut(t)); }); fx.dust(home, 8, 2.2); const p = act.pos.clone(); act.shear = .3 * s; act.squash(1.3, .85); let n = 0; await this.tw(.085, t => { act.pos.lerpVectors(p, near, t); act.y = Math.sin(t * Math.PI) * .25; if (++n % 2) ghost(); }); act.wind = 0; };
    if (act.big && (KIND[id] === 'golpe' || KIND[id] === 'melee' || KIND[id] === 'picado')) { // el jefe no corre: carga y descarga desde su sitio
      act.wind = 1; fx.star(act.top.addScaledVector(UP, -1), 1.6, rp, .3); snd('jefe_carga'); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, p = act.mid; fx.p(p.x + Math.cos(a) * 2, p.y + (Math.random() - .3) * 3, p.z + Math.sin(a) * 2, { to: p, l: .16 + Math.random() * .14, s: 4, s2: 2, ramp: rp }); } await this.wait(KIND[id] === 'golpe' ? .2 : .3); act.wind = 0; act.hitp = .9; const p = act.pos.clone(); await this.tw(.08, t => act.pos.copy(home).addScaledVector(R, s * .9 * t)); snd(KIND[id] === 'golpe' ? 'tachon' : sfx(id)); for (let i = 0; i < (KIND[id] === 'golpe' ? 1 : 3); i++) fx.slash(mid().addScaledVector(UP, KIND[id] === 'golpe' ? 0 : (i - 1) * .45), 1.7, rp, (s > 0 ? .4 : Math.PI - .4) + i * .2, .28, i % 2 ? -s : s); if (FIN[id] === 'volcan') { fx.pillar(tgt, 1.1, rp, 40); gfx.shock = { t: 0, p: mid(), a: 7 }; } hit(1.25); await this.adorno(id, mid(), rp, s, x, G.map(at)); await this.wait(.1); await this.tw(.14, t => act.pos.copy(home).addScaledVector(R, s * .9 * (1 - t)));
    } else if (KIND[id] === 'golpe' || KIND[id] === 'melee') {
      snd(KIND[id] === 'golpe' ? 'paso' : sfx(id)); if (VAR[id] === 'rueda') { act.rot = 0; this.tw(.2, t => { act.rot = -s * t * 6.28; }).then(() => { act.rot = 0; }); } await dash(); fx.slash(mid(), 1.35, rp, s > 0 ? .5 : Math.PI - .5, .24, s); if (KIND[id] === 'melee') fx.slash(mid(), 1.5, rp, s > 0 ? -.7 : Math.PI + .7, .28, -s); if (D.golpes > 1) { fx.star(mid(), .9, rp); snd(sfx(id), { rate: 1.15 }); act.shear = -.2 * s; for (const g of G) at(g).act.hit(.4); await this.wait(.09); act.shear = .3 * s; fx.slash(mid(), 1.5, rp, s > 0 ? .1 : Math.PI - .1, .24, -s); } hit(); await this.adorno(id, mid(), rp, s, x, G.map(at)); await this.wait(.03); await back();
    } else if (KIND[id] === 'aliento') {
      snd(sfx(id), { delay: .15 }); act.squash(.86, 1.2); act.wind = act.big ? 1 : 0; act.shear = -.25 * s; await this.tw(.13, t => { const p = from(); if (Math.random() < .9) { const a = Math.random() * 6.3; fx.p(p.x + Math.cos(a) * .9, p.y + Math.sin(a) * .9, p.z, { to: p, l: .13, s: 3, ramp: rp }); } }); act.shear = .3 * s; act.squash(1.25, .85); gfx.kick.x -= s * .06; const L = fx.light(from(), hex(RAMP[rp][2]), 8, 2.4, .45); let hitd = false;
      await this.tw(.3, t => { const p = from(), q = mid(); L.p.lerpVectors(p, q, Math.min(1, t * 2)); for (let i = 0; i < 9; i++) { const j = V((Math.random() - .5) * .9, (Math.random() - .5) * .8, (Math.random() - .5) * .9), d = q.clone().add(j).sub(p).multiplyScalar(4.4); fx.p(p.x, p.y, p.z, { vx: d.x, vy: d.y, vz: d.z, dr: .8, l: .26 + Math.random() * .12, s: 4, s2: 9, ramp: rp, r0: 0, r1: .92 }); } if (!hitd && t > .55) { hitd = true; hit(); for (const g of G) fx.flame(at(g).act.pos, 1.3, 26, rp); } }); act.shear = act.wind = 0; await this.wait(.05);
    } else if (KIND[id] === 'meteoro') {
      const pw = .8 + pre * .16; snd(sfx(id), { gain: 1 }); act.squash(1.35, .6); await this.tw(.14, t => { fx.flame(home, 1.2, 3); }); act.squash(.7, 1.4); fx.ring(home, 1.8, rp); fx.dust(home, 14, 2.5); this.cam = this.camHome().addScaledVector(UP, .9);
      await this.tw(.25, t => { act.y = 3.6 * easeOut(t); act.flash = t * .8; ghost(); fx.flame(act.mid, .7, 4); }); const L = fx.light(act.mid, [1.6, .8, .3], 11, 3, .5), p0 = act.pos.clone(); this.cam = this.camHome().addScaledVector(R, s * .5); await this.wait(.09);
      await this.tw(.14, t => { act.pos.lerpVectors(p0, near.clone().addScaledVector(R, s * .7), t * t); act.y = 3.6 * (1 - t * t) + .1; act.flash = .9; act.rot = -s * .9; L.p.copy(act.mid); fx.flame(act.mid.addScaledVector(UP, -.6), .8, 9, rp, .4); ghost(); });
      act.flash = 0; act.rot = 0; gfx.flash = .28; gfx.flashC = [1, .7, .35]; hit(1.1 + pre * .12); gfx.shock = { t: 0, p: mid(), a: 6 + pre * 1.6 }; gfx.shake = .3 + pre * .07; for (let i = 0; i < 2 + pre; i++) fx.flame(y.act.pos.clone().add(V((Math.random() - .5) * 2, 0, (Math.random() - .5) * 2)), .9, 14, rp, 1.7); fx.ring(y.act.pos, 2 + pw * 1.4, rp, .5); fx.burst(mid(), 40 + pre * 10, rp, 5 + pre, { up: 2, l: .9 }); fx.glow(mid(), 2.6 + pw, rp, .3); await this.wait(.06); await back();
    } else if (KIND[id] === 'oscuro') {
      snd(sfx(id)); act.squash(1.3, .8); await this.wait(.05); act.squash(.85, 1.25); act.cast = 1; const p = act.mid; for (let i = 0; i < 50; i++) { const a = Math.random() * 6.3, r = 3 + Math.random() * 3; fx.p(p.x + Math.cos(a) * r, p.y + (Math.random() - .3) * 2, p.z + Math.sin(a) * r, { to: p, vx: (Math.random() - .5) * 2, vy: 1, l: .25 + Math.random() * .25, s: 5, s2: 2, ramp: 'luz' }); } await this.wait(.34); if (this.M.aOscuras(this.field)) this.setDark(true, x); fx.ring(home, 3.4, 'sombra', .55); await this.wait(.16); act.cast = 0;
    } else if (KIND[id] === 'rayo') {
      snd(VAR[id] === 'luz' && dark ? 'destello_oscuras' : sfx(id), { delay: .07 }); act.squash(.88, 1.15); act.cast = 1; const p = from(); fx.glow(p, 1.3, rp, .3); for (let i = 0; i < 22; i++) { const a = Math.random() * 6.3; fx.p(p.x + Math.cos(a) * 1.4 * .7, p.y + Math.sin(a) * 1.4, p.z - Math.cos(a) * 1.4 * .7, { to: p, l: .1 + Math.random() * .1, s: 3, s2: 2, ramp: rp }); } await this.wait(act.big ? .3 : .17); const q = mid(), d = q.clone().sub(p), len = d.length() + .5; const ang = Math.atan2(d.dot(UP), d.dot(R)); fx.quad(3, { p: p.clone().addScaledVector(d, .55).addScaledVector(VIEW, .5), s: 1, sx: len * .58, sy: dark ? .95 : .55, rot: ang, ramp: rp, d: .26, order: 6, top: 1 }); if (dark) { gfx.flash = .32; gfx.flashC = [1, .92, .7]; } fx.light(q, [1.4, 1.2, .8], 14, dark ? 3.2 : 2.4, .4); act.squash(1.2, .85); hit(dark ? 1.35 : 1); await this.wait(.18); act.cast = 0;
    } else if (KIND[id] === 'muro') {
      snd(sfx(id)); act.squash(1.2, .75); act.cast = 1; if (rp !== 'roca') { fx.ring(home, 1.7, rp, .5); fx.burst(act.mid, 26, rp, 2.6, { g: 1 }); } await this.wait(.08); if (ev.campo && this.M.aOscuras(this.field)) this.setDark(true, x); for (const u of this.L[x.l]) if (u && u.c.muro > 0) this.raiseWall(u, u.s); await this.wait(.24); act.cast = 0;
    } else if (KIND[id] === 'caida') {
      snd(x.c.vida < x.c.vidaMax * .4 ? 'derrumbe_fuerte' : sfx(id)); act.squash(1.2, .8); act.cast = 1; const rocks = []; for (let i = 0; i < (many ? 12 : 7); i++) { const g = rockG(), m = new THREE.Mesh(g, this.rockM ||= mat({}, 0)); m.scale.setScalar(.7 + Math.random() * .8); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); gfx.scene.add(m); const o = V((Math.random() - .5) * 1.7, 0, (Math.random() - .5) * 1.7); rocks.push({ m, p: (G.length ? at(G[i % G.length]) : y).act.pos.clone().add(o), d: i * .025, r: Math.random() * 6 }); } this.cam = this.camHome().addScaledVector(UP, .3); let hitd = false;
      await this.tw(.56, t => { for (const k of rocks) { const q = clamp((t * .56 - k.d) / .34); k.m.position.copy(k.p).setY(lerp(5.5, .15, q * q)); k.m.rotation.x += .2; if (q >= 1 && !k.on) { k.on = 1; fx.dust(k.p, 6, 2.2); fx.burst(k.p.clone().setY(.3), 6, 'piedra', 2.5); gfx.shake = Math.max(gfx.shake, .16); if (!hitd) { hitd = true; hit(1.15); } } } }); act.cast = 0; this.tw(.5, t => { for (const k of rocks) { k.m.position.y -= .02; k.m.scale.multiplyScalar(.94); } }).then(() => rocks.forEach(k => gfx.scene.remove(k.m)));
    } else if (FORMA[KIND[id]]) { snd(sfx(id)); await FORMA[KIND[id]].call(this, { x, act, s, home, rp, G, at, y, hit, mid, from, tgt, back, near, ghost, id, D, many, ev });
    } else if (KIND[id] === 'aura') { snd(sfx(id)); act.squash(.85, 1.2); act.cast = 1; fx.ring(home, 1.8, rp, .5); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.3; fx.p(home.x + Math.cos(a) * 1.1, 0, home.z + Math.sin(a) * 1.1, { vy: 2 + Math.random() * 2, l: .4 + Math.random() * .3, s: 4, s2: 1, ramp: rp }); } await this.wait(.28); act.cast = 0; hit();
    } else { // proyectil genérico
      snd(sfx(id)); act.squash(.88, 1.15); act.shear = -.2 * s; await this.wait(.09); act.shear = .2 * s; const p = from(), q = mid(); const L = fx.light(p, hex(RAMP[rp][2]), 6, 2, .4), n = D.golpes || 1; for (let j = 0; j < n; j++) await this.tw(n > 1 ? .13 : .2, t => { const k = p.clone().lerp(q, t); k.y += Math.sin(t * Math.PI) * .8; L.p.copy(k); for (let i = 0; i < 6; i++) fx.p(k.x + (Math.random() - .5) * .25, k.y + (Math.random() - .5) * .25, k.z, { vx: (Math.random() - .5), vy: (Math.random() - .5), l: .28, s: 7, s2: 1, ramp: rp }); }); act.shear = 0; hit(); await this.adorno(id, mid(), rp, s, x, G.map(at)); await this.wait(.1);
    }
    if (G.some(g => g.critico)) await this.wait(.45); this.luce(ev.mejoras?.filter(m => !G.some(g => g.mejoras?.some(q => q.fuente === m.fuente))), x.l ? null : x);
    for (const g of G) { const u = at(g); if (g.aguanta) ui.float(u.act.top, '¡Aguanta!', '#ffd45a'); if (g.espinas) { act.hit(.4); ui.dmg(act.top, g.espinas, '#ff9a6a', .3); } for (const e of g.estados || []) { const d = this.M.estados.def(e).display; if (!d.fx) ui.float(u.act.mid, d.applied || this.M.estados.def(e).name, d.color); } if (g.despierta) ui.float(u.act.mid, 'El golpe le quita el estado', '#9cf07c'); if (g.bloquea) ui.float(u.act.mid, `${this.G.D.ataques[g.bloquea]?.nombre || 'Ataque'} bloqueado`, '#b896f0'); }
    if (D.retraso) ui.float(act.top, `${D.nombre} en camino`, TC[ty]); this.campo(ev.campo, x);
    if (ev.efectos?.length || G.some(g => g.estados?.some(e => this.M.estados.def(e).display.fx))) await this.efectos(x, ev, G, at, rp); const vuelta = G.reduce((n, g) => n + (g.contra || 0), 0); if (vuelta) { await this.wait(.08); const q = G.find(g => g.contra), tc = this.type(at(q), q.con); fx.slash(act.mid, 1.7, tc, s > 0 ? Math.PI : 0, .3); this.impact(x, { dano: vuelta }, tc); await this.wait(.14); } act.shear = 0; this.cam = null; this.zk = 0;
  }
  campo(L, x) { for (const k of L || []) { const d = this.M.estados.def(k); if (d.display.fx !== 'dark') this.ui.float(this.center.clone().setY(3), d.display.applied || d.name, d.display.color || '#ffe08a'); else if (!this.dark) this.setDark(true, x); } }
  // Lo que hacen la habilidad y el objeto de quien acaba de salir al campo
  async llega(u) { const ev = this.calcula(() => this.M.llegada(this.b, u.c)); this.luce(ev.mejoras, u.l ? null : u); this.campo(ev.campo, u); if (!ev.efectos.length && !ev.campo) return; const h = this.G.D.habilidades[u.c.habilidad], T = ev.efectos.filter(e => e.trampa); for (const e of T) this.ui.float(u.act.top.addScaledVector(UP, .4), e.trampa, '#dcb468'); if (h && (ev.campo || ev.efectos.some(e => !e.trampa && !e.clase)) && !ev.efectos.some(e => e.tipo === 'objeto')) this.ui.float(u.act.top, h.nombre, '#ffe08a'); if (ev.efectos.length) await this.efectos(u, ev, [], g => this.L[g.lado]?.[g.hueco], 'luz'); for (const r of ev.relevos ?? []) { const q = this.L[r.lado]?.[r.hueco]; if (q) await this.relevo(q, r.azar); } }
  // Lo que deja un ataque además del daño: curas, ánimo, PP, provocación, retroceso, freno y debilidad
  async efectos(x, ev, G, at, rp) {
    const { fx, ui } = this;
    for (const g of G) { const u = at(g); for (const e of g.estados || []) if (this.M.estados.def(e).display.fx) this.marca(u, e); }
    for (const e of ev.efectos || []) {
      const u = e.lado === undefined ? x : at(e); if (!u) continue; const a = u.act, p = a.pos;
      if (e.tipo === 'cura') { if (!e.valor) continue; if (G.length) for (let i = 0; i < 26; i++) { const o = at(G[0]).act.mid; fx.p(o.x, o.y, o.z, { to: a.mid, vx: (Math.random() - .5) * 2, vy: Math.random() * 1.6, vz: (Math.random() - .5) * 2, l: .16 + Math.random() * .2, s: 5, s2: 2, ramp: rp }); } fx.rise(p, a.w * .5, 'planta', 26); fx.ring(p, 1.4, 'planta', .5); ui.dmg(a.top, `+${e.valor}`, '#9cf07c'); snd('curar', { gain: .5 }); }
      else if (e.tipo === 'estado') this.marca(u, e.estado);
      else if (e.tipo === 'etapa') { if (!e.valor) continue; fx[e.valor > 0 ? 'rise' : 'fall'](p, a.w * .5, e.valor > 0 ? 'electrico' : 'hielo', 16, a.h); ui.float(a.top, `${NOMBRE[e.stat]} ${e.valor > 0 ? 'sube' : 'baja'}`, e.valor > 0 ? '#ffd45a' : '#8ad0f8'); }
      else if (e.tipo === 'limpia') { fx.rise(p, a.w * .5, 'planta', 20); ui.float(a.top, e.estado ? `Se le pasa: ${this.M.estados.def(e.estado).name.toLowerCase()}` : 'Se recupera', '#9cf07c'); }
      else if (e.tipo === 'objeto') { const o = this.G.menu.def(e.objeto); if (o) ui.float(a.top, `${arte(dibujoDe(o), 1.5)} ${o.nombre}`, '#ffe08a'); }
      else if (e.tipo === 'sinObjeto') { const o = this.G.menu.def(e.objeto); ui.float(a.top, `Pierde ${o?.nombre ?? 'su objeto'}`, '#ff9a8a'); }
      else if (e.tipo === 'falla') { ui.float(a.top, 'No le sale', '#b896f0'); snd('fallo'); }
      else if (e.tipo === 'trampa') { ui.float(a.top, e.nombre, '#dcb468'); fx.dust(this.L[1 - u.l].find(Boolean)?.home ?? this.center, 16, 3); }
      else if (e.tipo === 'forma') this.cambiaForma(u);
      else if (e.tipo === 'pp') { fx[e.valor > 0 ? 'rise' : 'fall'](p, a.w * .4, e.valor > 0 ? 'electrico' : 'sombra', 14, a.h); ui.float(a.top, `${e.valor > 0 ? '+' : '−'}${Math.abs(e.valor)} PP`, e.valor > 0 ? '#ffe08a' : '#b896f0'); }
      else if (e.tipo === 'retroceso') { a.hit(.4); fx.burst(a.mid, 12, 'polvo', 2); ui.dmg(a.top, e.valor, '#ff9a6a', .3); }
      ui.refresh(this); await this.wait(.08);
    }
    await this.wait(.08);
  }
  // Cómo se ve que ha entrado un estado: "display.fx" de su ficha
  marca(u, id) {
    const { fx, ui } = this, a = u.act, p = a.pos, { name, display: d } = this.M.estados.def(id), t = d.applied || name, c = d.color || '#ffe08a';
    if (d.fx === 'animo') { fx.rise(p, a.w * .5, 'electrico', 30); a.squash(.8, 1.3); ui.float(a.top, t, c); }
    else if (d.fx === 'provoca') { fx.ring(p, 2.2, 'sangre', .5); fx.star(a.top, 1, 'sangre', .3); ui.float(a.top, t, c); }
    else { ui.float(a.mid, t, c); if (d.fx === 'caida') fx.fall(p, 1, 'sangre', 12, a.h); else if (d.fx === 'anillo') fx.ring(p, 1.5, 'hielo', .5); }
  }
  // Cambia el dibujo por el de su forma nueva, en el mismo sitio
  cambiaForma(u) { const v = u.act, a = this.G.spawnAct(this.aspecto(u.c)); if (v.crece) a.agranda(v.crece); a.pos.copy(v.pos); a.flip = v.flip; a.flash = 1; a.squash(.6, 1.5); u.act = a; v.dispose(); nombra(this.G.D, u.c); this.fx.ring(u.home, 2, 'luz', .5); this.fx.burst(a.mid, 30, 'luz', 3); }
  // Remate propio de algunos ataques, encima del golpe de su forma
  async adorno(id, p, rp, s, x, T) {
    const { fx, gfx } = this, o = T[0]?.act; if (!o) return; const q = o.pos;
    if (FIN[id] === 'mordisco') { fx.slash(p.clone().addScaledVector(UP, .35), 1.3, rp, Math.PI / 2, .22, 1); fx.slash(p.clone().addScaledVector(UP, -.35), 1.3, rp, -Math.PI / 2, .22, 1); } // cierra por arriba y por abajo
    else if (FIN[id] === 'impacto') { fx.ring(q, 2.2, rp, .4); fx.dust(q, 16, 3); gfx.shake = Math.max(gfx.shake, .22); if (rp === 'fuego') fx.flame(q, 1.6, 26, rp, 1.3); }
    else if (FIN[id] === 'taladro') { for (let i = 0; i < 40; i++) { const a = i * .5, k = 1.2 * (1 - i / 40); fx.p(p.x + Math.cos(a) * k, p.y + Math.sin(a) * k, p.z, { vx: -s * 3 * RIGHT.x, vz: -s * 3 * RIGHT.z, l: .3, s: 4, s2: 1, ramp: rp }); } }
    else if (FIN[id] === 'llamas') fx.flame(q, 1.4, 30, rp, 1.2);
    else if (FIN[id] === 'descarga') fx.zap(p.clone().addScaledVector(UP, 1.6), q, 'electrico');
    else if (FIN[id] === 'petalos') for (let i = 0; i < 36; i++) { const a = i * .45; fx.p(q.x + Math.cos(a) * 1.1, i * .06, q.z + Math.sin(a) * 1.1, { vx: -Math.sin(a) * 2, vz: Math.cos(a) * 2, vy: .6, l: .3 + i * .008, s: 5, s2: 1, ramp: rp }); }
    else if (FIN[id] === 'nube_veneno') { for (let i = 0; i < 26; i++) fx.p(q.x + (Math.random() - .5) * 1.8, .3 + Math.random() * 1.6, q.z + (Math.random() - .5) * 1.8, { vy: .5, l: .7 + Math.random() * .5, s: 7, s2: 2, ramp: 'veneno', add: 0, a: .6, r0: .15 }); }
    else if (FIN[id] === 'nube') { for (let i = 0; i < 30; i++) fx.p(q.x + (Math.random() - .5) * 2, .4 + Math.random() * 1.4, q.z + (Math.random() - .5) * 2, { vy: .25, l: .8 + Math.random() * .4, s: 10, s2: 3, ramp: rp, add: 0, a: .7, r1: .5 }); }
    else if (FIN[id] === 'burbujas') fx.rise(q, .9, rp, 24);
    else if (FIN[id] === 'volcan') fx.ring(q, 2.6, 'fuego', .5);
  }
  // Un golpe que se lanzó la ronda anterior cae ahora, con su propia forma
  async bolt(t, ev) {
    this.pega = this.L[ev.de?.lado]?.[ev.de?.hueco] ?? null;
    const id = ev.ataque, a = this.G.D.ataques[id], { fx, gfx, ui } = this; if (CAE[id] === 'relampago') return this.rayo(t, ev, a.tipo); ui.float(t.act.top.addScaledVector(UP, .3), a.nombre, TC[a.tipo]); const q = t.act.pos, m = t.act.mid;
    if (CAE[id] === 'ola') { snd('marejada', { rate: .8 }); const L = q.clone().addScaledVector(RIGHT, 3.2); await this.tw(.34, k => { const c = L.clone().lerp(q, k); fx.wave(c, 2.2, 'agua', 1.4 + k * 1.2, 16); }); fx.pillar(q, 1.2, 'agua', 50); gfx.shake = .35; gfx.flash = .2; gfx.flashC = [.5, .8, 1]; }
    else { snd('juramento', { rate: .6 }); for (let i = 0; i < 3; i++) { fx.ring(q, 2.6 - i * .6, a.tipo, .35); fx.fall(q, 1.2, a.tipo, 12, 4); await this.wait(.1); } fx.star(m, 2, a.tipo, .3); gfx.shock = { t: 0, p: m, a: 5 }; }
    this.impact(t, ev, a.tipo, 1.3); await this.wait(ev.critico ? .6 : .16);
  }
  async rayo(t, ev, tipo) { const { fx, gfx } = this, p = t.act.mid; snd('derrumbe_fuerte'); for (let i = 0; i < 20; i++) fx.p(p.x + (Math.random() - .5) * 1.8, 4 + Math.random() * .6, p.z + (Math.random() - .5) * 1.8, { l: .5, s: 10, s2: 6, ramp: 'piedra', add: 0, a: .8, r0: .4 }); await this.wait(.16); let x = 0; for (let y = 4.2; y > .1; y -= .1) { x += (Math.random() - .5) * .35; fx.p(p.x + x, y, p.z - x, { l: .25, s: 6, s2: 2, ramp: 'luz' }); } gfx.flash = .5; gfx.flashC = [.8, .9, 1]; this.impact(t, ev, tipo, 1.3); await this.wait(ev.critico ? .6 : .16); }
  setDark(on, x) { this.dark = on; if (on) { this.gfx.shock = { t: 0, p: x ? x.act.mid : this.center, a: 4 }; this.ui.float(this.center.clone().setY(3), 'A oscuras', '#b896f0'); } else { this.gfx.flash = .12; this.gfx.flashC = [1, .8, .5]; } this.ui.dark(on); setDark(on); }
  raiseWall(x, s) { this.dropWall(x); const G = new THREE.Group(), p = x.home.clone().addScaledVector(RIGHT, s * Math.max(1.12, x.act.w * .56)); const m = mat({ STONE: 1 }, 0); m.uniforms.uMoss.value = .62; for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) { if (j === 2 && i % 2) continue; const b = new THREE.Mesh(blockG(), m); b.position.set(0, j * .4 + .2, i * .42 + (j % 2 ? .1 : 0)); G.add(b); } G.position.copy(p); G.rotation.y = Math.PI / 4; this.gfx.scene.add(G); const w = { G, m, shake: 0 }; this.walls.set(x, w); this.tw(.2, t => { G.position.y = lerp(-1.4, 0, easeBack(t)); }); this.fx.dust(p, 20, 2.4); this.fx.burst(p.clone().setY(.2), 20, 'piedra', 3); this.gfx.shake = .2; this.ui.float(x.act.top, `Muro ${x.c.muro}`, '#c4c8dc'); }
  dropWall(x) { const w = this.walls.get(x); if (!w) return; this.walls.delete(x); this.fx.burst(w.G.position.clone().setY(.6), 34, 'piedra', 4, { s: 5 }); this.tw(.22, t => { w.G.position.y = -1.5 * t; }).then(() => this.gfx.scene.remove(w.G)); snd('muro_roto'); }

  // Objeto de la mochila: gasta el turno de quien lo usa. Si ya no hace falta, no se gasta
  async objeto({ id, c }) {
    const { G, fx, ui } = this, o = G.menu.def(id), L = (c ? [c] : G.team).filter(x => !noSirve(o, x, G)); if (!L.length) return;
    anotaCurativo(G,o);
    if (!conservaCurativo(G, o)) G.menu.gasta(id); G.heroCast = 1; ui.float(this.ph.clone().setY(2.3), o.nombre, '#c9ec74'); await this.wait(.2); G.heroCast = 0; snd(o.carga || o.anima ? 'potenciar' : 'curar');
    for (const x of L) { const r = aplicar(o, x, G), u = this.A.find(q => q.c === x), rp = o.anima || o.carga ? 'luz' : 'planta'; if (!u) { ui.float(this.ph.clone().setY(1.9), `${x.nombre} ${r.texto}`, '#c9ec74'); continue; } fx.rise(u.act.pos, u.act.w * .5, rp, 26); fx.ring(u.act.pos, 1.4, rp, .5); u.act.squash(.85, 1.2); if (r.vida) { ui.dmg(u.act.top, `+${r.vida}`, '#9cf07c'); const q = this.M.comparteCura(this.b, x, r.vida), w = q && this.L[q.lado][q.hueco]; if (w) { fx.rise(w.act.pos, w.act.w * .5, 'planta', 14); ui.dmg(w.act.top, `+${q.valor}`, '#9cf07c'); } } else ui.float(u.act.top, r.texto, '#ffe08a'); }
    ui.refresh(this); await this.wait(.45);
  }
  // Con qué dibujo se ve: el de la forma que le da un objeto clave, si está en el catálogo, o el suyo
  aspecto(c) { const a = c.despierto?.aspecto; return vestida(a && this.G.D.criaturas[a] ? a : c.id, c.variante); }
  // Usa una mecánica de los objetos clave (roguelike/claves.json): una vez por combate cada una
  async despierta(u, id) {
    const { G, fx, gfx, ui } = this, k = G.D.claves.lista.find(q => q.id === id); if (this.usadas[id] || this.L[u.l][u.i] !== u || !k) return; const x = conQue(G.D, G.meta, k, u.c); if (!x || !despierta(u.c, k, x)) return; this.usadas[id] = true;
    const a = this.aspecto(u.c), rp = rampOf(k.clase === 'unico' ? this.type(u, u.c.ataques.find(q => x.tipos.includes(this.type(u, q)))) : u.c.tipos[0]), L = hex(parseInt(k.color.slice(1), 16)), v = u.act; if (a !== traje(u.c)) await necesita([a]);
    this.cam = v.mid.lerp(this.camHome(), .3); this.zk = 1.25; G.heroCast = 1; ui.float(v.top.addScaledVector(UP, .4), k.grito.replace('{criatura}', u.c.nombre), k.color); snd('jefe_carga'); fx.ring(v.pos, 2.2, 'luz', .6); fx.light(v.mid, L, 9, 3, .9);
    await this.tw(.6, t => { v.flash = Math.max(v.flash, .3 + .6 * t); const p = v.pos, g = t * 13; for (let j = 0; j < 3; j++) { const q = g + j * 2.1, r = 1.7 * (1 - t) + .4; fx.p(p.x + Math.cos(q) * r, .1 + t * 1.9, p.z + Math.sin(q) * r, { vy: 1, l: .5, s: 5, s2: 1, ramp: j % 2 ? 'luz' : rp }); } if (a === u.c.id) v.agranda(1 + (u.c.despierto.escala - 1) * easeBack(t)); });
    if (a !== u.c.id) { v.agranda(u.c.despierto.escala); this.cambiaForma(u); } const w = u.act; w.flash = 1; w.squash(.7, 1.4); snd('potenciar'); gfx.flash = .3; gfx.flashC = L; gfx.shock = { t: 0, p: w.mid, a: 6 }; gfx.shake = .2; fx.burst(w.mid, 60, rp, 5, { up: 2, l: .9 }); fx.star(w.mid, 2.4, 'luz', .4); fx.pillar(w.pos, .6, rp, 40); ui.refresh(this); await this.wait(.45); G.heroCast = 0; this.cam = null; this.zk = 0;
  }
  // Se le pasa y vuelve a su tamaño
  async duerme(u) { const a = u.act, de = a.crece || 1; if (!duerme(u.c)) return; if (de !== 1) { this.fx.burst(a.mid, 24, 'luz', 2.5, { g: 0 }); snd('cambio'); await this.tw(.25, t => a.agranda(lerp(de, 1, t))); } this.ui.refresh(this); }
  // Una criatura se retira y sale otra; u puede ser un hueco recién vaciado
  async swap(u, c, forced, hereda = null) {
    if (forced && !u.l && this.bajas?.has(u.i) && this.G.run.entrenador === 'kael')
      (this.venganza ||= new Map()).set(c, this.round + 2);
    if (u.c?.despierto && u.c.despierto.clase !== 'forma') duerme(u.c); const { G, fx, ui } = this, old = u.act; if (old && !forced) { fx.burst(old.mid, 24, 'vinculo', 2.5, { g: 0 }); snd('cambio'); old.u.uFlashC?.value.set(.6, 1, .95); await this.tw(.14, t => { old.flash = 1; old.dis = t; old.ty = 1.4; }); }
    if (old) { this.dropWall(u); old.dispose(); } const L = G.lampPos(), T = u.home.clone().setY(.8); for (let k = 0; k < 26; k++) fx.p(L.x, L.y, L.z, { to: T, vx: (Math.random() - .5) * .8, vy: .8 + Math.random(), vz: (Math.random() - .5) * .8, l: .1 + Math.random() * .12, s: 5, s2: 2, ramp: 'vinculo' }); G.heroCast = 1; await this.wait(.18); G.heroCast = 0;
    this.M.entrar(c); if (hereda) Object.assign(c.etapas, hereda); if (G.has('relevo')) this.M.daPP(c, 2); await this.arrive(c, u, 'vinculo'); if (!forced && u.l === 0) { const n = curaRelevo(G, c); if (n) { const v = this.L[u.l][u.i]; fx.rise(v.act.pos, v.act.w * .5, 'planta', 14); ui.dmg(v.act.top, '+' + n, '#9cf07c'); ui.refresh(this); } } await this.llega(this.L[u.l][u.i]);
  }
  // ¿Hay quien salga en lugar de c? Los salvajes y los jefes no se van
  hayBanca(c) { const u = this.all.find(q => q.c === c); return !!u && (u.l ? !!c.entrenador && !c.jefe && this.res.length > 0 : this.bench(u.i).length > 0); }
  // Un movimiento o un objeto que retira a alguien: tú eliges quién sale (con azar, a suertes); un entrenador saca a la siguiente y guarda a la que vuelve. Los salvajes se quedan
  async relevo(x, azar = false, pasa = false) {
    if (this.L[x.l][x.i]?.c !== x.c || x.c.vida <= 0 || !this.A.length || !this.F.length) return;
    const hereda = pasa ? { ...x.c.etapas } : null; // lo que pasa a quien sale
    if (!x.l) { const L = this.bench(x.i); if (L.length) await this.swap(this.L[0][x.i], L.length === 1 ? L[0] : azar ? L[Math.floor(Math.random() * L.length)] : await this.ui.pickSwap(this, L), false, hereda); return; }
    if (!this.res.length || !x.c.entrenador) return; const c = this.res.shift(); this.res.push(x.c); this.fx.burst(this.L[1][x.i].act.mid, 24, 'sombra', 2.5, { g: 0 }); this.drop(this.L[1][x.i]); await this.enter(c, x.i, hereda);
  }
  async arrive(c, u, rp) { const { G, fx, ui } = this, act = G.spawnAct(this.aspecto(c)); act.pos.copy(u.home); act.face(u.s); this.put(u.l, u.i, { c, act, s: u.s, l: u.l, i: u.i, home: u.home }); if (c.despierto) act.agranda(c.despierto.escala); act.squash(.5, 1.7); act.flash = 1; fx.ring(u.home, 1.7, rp); fx.burst(u.home.clone().setY(.6), 26, rp, 3.4); fx.light(act.mid, [.5, 1.2, 1.1], 8, 2.5, .4); ui.refresh(this); await this.wait(.12); }
  // El entrenador rival saca a la siguiente
  async enter(c, i, hereda = null) { const u = { l: 1, i, s: -1, home: this.spot(1, i) }; if (this.tr) { this.tr.act.pose?.('manda'); const p = this.tr.act.mid; for (let k = 0; k < 22; k++) this.fx.p(p.x, p.y, p.z, { to: u.home.clone().setY(.8), vx: Math.random() - .5, vy: 1 + Math.random(), vz: Math.random() - .5, l: .1 + Math.random() * .14, s: 5, s2: 2, ramp: 'sombra' }); } this.ui.float(this.center.clone().setY(2.6), `Sale ${c.nombre}`, '#ffe08a'); snd('cambio'); await this.wait(.2); this.M.entrar(c); if (hereda) Object.assign(c.etapas, hereda); await this.arrive(c, u, 'sombra'); await this.llega(this.L[1][i]); }

  // Por qué no se puede lanzar una bola ahora ('' si se puede), y qué porcentaje tiene cada una
  get noCaptura() { return noSePuede({ capturados: this.caught.length, libre: this.F.some(u => u.c.sinCaptura) }); }
  prob(u, id) { if (this.G.truco('captura') && !u.c.jefe && !u.c.entrenador && u.c.vida > 0) return 100; return this.M.probCaptura(u.c, this.field, this.G.bola(id)); }
  // Captura: tres pruebas seguidas cuyo producto es exactamente la probabilidad que enseña la bola
  async lanza(prob, f, id) {
    const { G, fx, ui, gfx } = this, act = f.act, RP = 'vinculo'; f.c.bola = id; f.hide = true; ui.refresh(this);
    G.heroCast = 1; snd('capturar'); this.hush = .45; await this.wait(.16);
    const lm = G.bolaMesh(id), p0 = G.lampPos(), T = act.pos.clone().setY(act.fly + Math.min(2.5, act.h * .97)), L = { p: lm.position, c: [.6, 1.3, 1.2], r: 6, i: 1.4, pri: 3 }; lm.scale.setScalar(1); lm.position.copy(p0); gfx.scene.add(lm); gfx.lights.push(L);
    const tag = ui.capTag(prob), follow = () => ui.put(tag, lm.position.clone().setY(lm.position.y + .75)); this.cam = this.camHome().addScaledVector(RIGHT, .6);
    // lanzamiento en arco, con el tiempo frenado justo antes del impacto
    await this.tw(.4, t => { const k = t < .75 ? t * 1.12 : .84 + (t - .75) * .64; lm.position.lerpVectors(p0, T, k); lm.position.y += Math.sin(k * Math.PI) * 2.1; lm.rotation.z = -k * 12.56; follow(); for (let i = 0; i < 2; i++) fx.p(lm.position.x, lm.position.y, lm.position.z, { l: .5, s: 5, s2: 1, ramp: RP }); });
    G.heroCast = 0; lm.rotation.z = 0; fx.star(T, 1.7, RP); fx.ring(act.pos, 1.8, RP, .35); gfx.shock = { t: 0, p: T.clone(), a: 4 }; gfx.shake = .12; G.stop(.09); act.squash(1.25, .75); const u = act.u; u.uFlashC.value.set(.55, 1, .93);
    // la bola se traga a la criatura en espiral
    await this.tw(.38, t => { act.flash = 1; act.dis = t * t; act.y = t * t * 1.1; act.tx = 1 - t * .75; L.i = 1.4 + t * 1.6; lm.scale.setScalar(1 + t * .25); lm.position.y = T.y + Math.sin(t * 20) * .04; follow(); const m = act.pos; for (let i = 0; i < 5; i++) { const a = t * 14 + i * 1.26, r = 1.3 * (1 - t) + .15; fx.p(m.x + Math.cos(a) * r, .2 + Math.random() * 1.6, m.z + Math.sin(a) * r, { to: T, vx: -Math.sin(a) * 2, vz: Math.cos(a) * 2, l: .26, s: 5, s2: 2, ramp: RP }); } });
    act.vis = false; snd('atrapa'); gfx.flash = .1; gfx.flashC = [.6, 1, .95]; lm.scale.setScalar(1.18); const G0 = act.pos.clone().setY(.35), land = lm.position.y;
    // cae, rebota dos veces y se queda quieto
    await this.tw(.16, t => { lm.position.y = lerp(land, .35, t * t); follow(); }); fx.dust(G0, 12, 1.6); gfx.shake = .1;
    for (const [h, d] of [[.55, .2], [.18, .12]]) { await this.tw(d, t => { lm.position.y = .35 + Math.sin(t * Math.PI) * h; follow(); }); fx.dust(G0, 4); }
    // silencio, latidos y tres sacudidas cada vez más tensas
    this.hush = .16; this.zk = 1.18; this.cam = G0.clone().addScaledVector(UP, .5); const k = Math.cbrt(clamp(prob / 100)); let n = 0, ok = true; await this.wait(.28);
    for (let i = 0; i < 3 && ok; i++) {
      snd('sacudida', { rate: 1 + i * .14 }); fx.ring(G0, .9 + i * .35, RP, .3); const s = i % 2 ? -1 : 1; await this.tw(.28, t => { const a = Math.sin(t * Math.PI * 3) * (1 - t); lm.rotation.z = a * (.5 + i * .12) * s; lm.position.x = G0.x + a * .1; L.i = lerp(1.7, .5, t); follow(); }); lm.rotation.z = 0;
      ok = Math.random() < k; if (ok) { n++; tag.children[i].className = 'on'; fx.p(lm.position.x, 1, lm.position.z, { l: .5, s: 7, s2: 1, ramp: RP, vy: .6 }); } await this.wait(ok ? .26 + i * .1 : .08);
    }
    const done = () => { tag.remove(); gfx.scene.remove(lm); lm.children[0].geometry.dispose(); lm.children[0].material.dispose(); gfx.lights.splice(gfx.lights.indexOf(L), 1); this.cam = null; this.zk = 0; this.hush = 0; };
    if (ok) {
      cierre(); snd('reliquia', { gain: .5 }); confeti(...gfx.project(G0.clone().setY(.6)), 60, ['#8af0dc', '#ffe858', '#ffffff']); fx.pillar(G0, .35, 'luz', 70); fx.pillar(G0, .7, RP, 50); tag.classList.add('ok'); G.stop(.12); this.hush = 0; gfx.flash = .4; gfx.flashC = [.6, 1, .95]; gfx.shock = { t: 0, p: G0.clone(), a: 8 }; gfx.shake = .2; const c = G0.clone().setY(.6); fx.star(c, 3.2, RP, .45); fx.burst(c, 70, RP, 5.5, { up: 2.5, l: 1.1 }); fx.burst(c, 40, 'electrico', 4, { up: 3, l: 1.2 }); fx.ring(G0, 3.4, RP, .6); fx.ring(G0, 2, 'electrico', .8);
      for (const u of this.A) u.act.squash(.8, 1.3); ui.banner(f.c.nombre, '¡Capturado!', f.c.tipos[0]); // las tuyas lo celebran a saltos
      await this.tw(.8, t => { this.A.forEach((u, i) => { u.act.y = Math.abs(Math.sin((t + i * .12) * Math.PI * 3)) * .5 * (1 - t); }); L.i = 3 - t; follow(); if (Math.random() < .8) { const a = Math.random() * 6.3, r = Math.random() * .5; fx.p(G0.x + Math.cos(a) * r, .2, G0.z + Math.sin(a) * r, { vy: 3 + Math.random() * 3, l: .7, s: 4, s2: 1, ramp: Math.random() < .3 ? 'electrico' : RP }); } });
      const h = G.lampPos(), q0 = lm.position.clone(); this.zk = 0; this.cam = null; tag.remove(); await this.tw(.3, t => { lm.position.lerpVectors(q0, h, t * t); lm.position.y += Math.sin(t * Math.PI) * 1.4; lm.rotation.z = t * 6.28; lm.scale.setScalar(1.18 - t * .5); fx.p(lm.position.x, lm.position.y, lm.position.z, { l: .4, s: 4, s2: 1, ramp: RP }); }); fx.star(h, 1.2, RP); snd('recoger'); done(); return true;
    }
    // se rompe: cuanto más cerca estuvo, más se nota
    snd('captura_mal'); fx.burst(G0, 36, 'luz', 5, { up: 1.5 }); fx.burst(G0, 24, RP, 4); fx.star(G0.clone().setY(.6), 1.8, 'luz'); gfx.shake = .28; gfx.kick.x += .1; done();
    f.hide = false; ui.refresh(this); act.vis = true; act.tx = 1; act.y = 0; u.uFlashC.value.set(1, 1, 1); act.squash(.6, 1.5); await this.tw(.16, t => { act.dis = 1 - t; act.flash = 1 - t; }); act.dis = 0; ui.float(act.top, n === 2 ? '¡Por muy poco!' : n ? '¡Casi!' : '¡Se ha soltado!', '#ffb0a0'); await this.wait(.25); return false;
  }
  // Baja la barra de vida al recibir el daño. Si cae, apunta cuándo: ko() espera a que se vea vaciarse
  baja(u) { const antes = u.cae; this.ui.vida(u); if (u.cae && !antes) u.caeEn = this.G.time; }
  async ko(s) {
    const { fx, gfx, G } = this, a = s.act; this.baja(s); this.cam = this.camHome().addScaledVector(RIGHT, -s.s * .8); this.zk = 1; const falta = (s.cae === 2 ? .55 : s.cae ? .42 : 0) - (G.time - s.caeEn); if (falta > 0) await this.wait(falta);
    snd('ko'); G.slow(.25, .22); if (s.cae === 2) gfx.shake = Math.max(gfx.shake, .4); a.hit(2); await this.wait(.09); gfx.shock = { t: 0, p: a.mid, a: 8 }; gfx.ab = 2; const rj = rampOf(s.c.tipos[0]); fx.burst(a.mid, a.big ? 160 : 60, a.big ? rj : 'luz', a.big ? 7 : 4.5, { l: 1, up: 1.5 }); a.u.uFlashC.value.set(...hex(a.big ? RAMP[rj][2] : 0xffc870)); s.int = null; const T = a.big ? .9 : .3; await this.tw(T, t => { a.dis = t; a.ty = 1 + t * .25; if (a.big) { gfx.shake = .25; fx.burst(a.pos.clone().setY(Math.random() * a.h), 7, rj, 4); a.hurt = .3; } const m = a.pos; fx.p(m.x + (Math.random() - .5) * 1.2, Math.random() * a.h, m.z, { vy: 2, l: .8, s: 4, s2: 1, ramp: a.big ? rj : 'luz' }); }); a.vis = false; this.cam = null; this.zk = 0; this.dropWall(s); }
  async flee(u) { const { fx, ui } = this, a = u.act; ui.float(a.top, u.c.errante ? '¡Se escapa!' : '¡Huye con la luz!', '#b896f0'); snd('huida'); const p = a.pos.clone(); await this.tw(.5, t => { a.y = t * t * 6; a.pos.copy(p).addScaledVector(RIGHT, t * t * 5); if (Math.random() < .5) a.ghost(0x7a52c8); }); a.vis = false; }
  async end(why) {
    const { G, ui } = this, otras = this.A.filter(u => u.c.despierto).map(u => [u, this.aspecto(u.c)]); for (const c of [...G.team, ...this.caught]) { duerme(c); this.M.devuelve(c); } for (const [u, a] of otras) { u.act.agranda(1); if (a !== traje(u.c)) this.cambiaForma(u); } if (why === 'win' && this.tr && G.curaVictoria(true)) { this.luce([{ fuente: G.fuenteVictoria(), fuerte: true }]); await this.wait(.7); } ui.battle(null); if (why === 'win') for (const u of this.A) u.act.celebra = 1.6;
    if (this.tr && why === 'win') { this.tr.act.pose?.('derrota'); if (this.tr.derrota) { ui.float(this.tr.act.top, this.tr.derrota, '#ffe08a'); await this.wait(1.1); } }
    for (const u of this.all) this.dropWall(u); if (this.dark) this.setDark(false); for (const q of [this.circle, this.rA, this.rT]) q.kill = true; this.rA = null; ui.bars(false);
    const on = this.A.map(u => u.c); const at = c => on.indexOf(c) < 0 ? 9 : on.indexOf(c); G.team.sort((p, q) => at(p) - at(q)); return { why, caught: this.caught, fled: this.fled, allies: this.A, jugaron: this.jugaron, derrotadas: this.beaten.map(u => u.c).filter(c => !this.caught.includes(c)) };
  }
}
