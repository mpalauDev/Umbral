// El guardián dormido: una sala opcional en la que pelea el personaje, sin criaturas. Duerme hasta que le pegas; se esquivan sus ataques y se le golpea cuando se cansa.
// Son métodos de Game (se añaden a su prototipo en game.js). Los números, en 'guardian' de partida.json. La puerta no se cierra: si sales, vuelve a dormirse entero.
import { variante, preparaPatron, avanzaPatron, limpiaPatron } from './guardianes.js';
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { boss } from '../render/models.js';
import { clamp, angDiff } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), llano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const Guardian = {
  monta_guardian(s, r) {
    const K = this.D.piso.guardian, tipo = variante(this.recorrido), m = boss(tipo?.id); m.scale.setScalar(K.talla); let p = V(-1, 0, -1); for (const [x, z] of [[-1, -1], [0, 0], [-2, 0], [0, -2], [1, 1], [2, 0]]) if (r.free(x, z, 1.2)) { p = V(x, 0, z); break; } m.position.copy(p); m.rotation.y = .78; r.group.add(m);
    const luz = this.luz(r, p.clone().setY(1.6), [1.4, .4, .3], 6, .5, 2), G = s.guardian = { m, tipo, casa: p, luz, vida: K.golpes, est: 'duerme', t: 0, y: 0, o: {}, avisos: [], n: 0 }; r.tick = dt => this.tickGuardian(s, r, G, dt); this.run.puntos[s.id] = [];
    this.ui.tip((tipo?.nombre || 'Algo enorme') + ' duerme aquí. Puedes irte, o despertarlo de un golpe: guarda un cofre'); const t = this.ui._tip; this.wait(7).then(() => { if (this.ui._tip === t) this.ui.tip(''); });
  },
  golpeaGuardian(p) {
    const G = this.sala?.guardian; if (!G || G.est === 'muere') return false; if (llano(G.m.position, p) > 2.1 * this.D.piso.guardian.talla / .6) return false; const c = G.m.position.clone().setY(1.6);
    if (G.est === 'duerme') { this.despiertaGuardian(G); return true; } if (G.est !== 'cansado') { this.fx.burst(c, 10, 'piedra', 2.4); snd('muro', { gain: .6 }); this.ui.float(c.clone().setY(3.2), 'Aún no: espera a que se canse', '#c8b8e0'); return true; }
    G.vida--; G.o.hit = 1; this.stop(.09); this.gfx.shake = .3; this.fx.star(c, 1.8, 'luz', .25); this.fx.burst(c, 40, 'luz', 4, { up: 1 }); snd('golpe'); this.pintaGuardian(G); if (G.vida <= 0) { this.caeGuardian(this.sala, G); return true; } this.ponGuardian(G, 'sacude', .55); return true;
  },
  despiertaGuardian(G) { const c = G.m.position; snd('entrada_jefe', { gain: .7 }); this.gfx.shake = .4; this.fx.ring(c, 4, 'fuego'); this.fx.dust(c, 30, 3); this.ponGuardian(G, 'ruge', 1.1); this.pintaGuardian(G); this.ui.tip(matchMedia('(pointer:coarse)').matches ? 'Esquiva sus ataques. Cuando se canse, dale' : '<kbd>Espacio</kbd> esquiva sus ataques. Cuando se canse, dale con <kbd>E</kbd>'); },
  pintaGuardian(G) { const n = this.D.piso.guardian.golpes; this.ui.float(G.m.position.clone().setY(3.6), Array.from({ length: n }, (_, i) => i < G.vida ? '◆' : '◇').join(' '), '#ff8a5a'); },
  ponGuardian(G, est, t) { G.est = est; G.t = G.T = t; },
  duermeGuardian(G) { limpiaPatron(G); G.n = 0; G.empujo = 0; G.vida = this.D.piso.guardian.golpes; G.avisos = []; G.m.position.copy(G.casa); this.ponGuardian(G, 'duerme', 0); },
  // Elige el siguiente ataque. Van rotando, y con poca vida encadena dos antes de cansarse
  ataqueGuardian(G) {
    if (G.tipo) { snd('jefe_carga', { gain: .5 }); return preparaPatron(this,G); }
    const h = this.hero.position, L = ['embiste', 'onda', 'lluvia'], a = G.n++ % 3 === 0 && llano(h, G.m.position) > 3 ? 'embiste' : L[Math.floor(Math.random() * 3)]; G.ataque = a; G.dir = h.clone().sub(G.m.position).setY(0).normalize(); this.ponGuardian(G, 'avisa', a === 'embiste' ? .75 : .7); snd('jefe_carga', { gain: .5 }); },
  tickGuardian(s, r, G, dt) {
    const m = G.m, h = this.hero.position, K = this.D.piso.guardian, o = G.o, juega = this.mode === 'explore'; o.hit = Math.max(0, (o.hit || 0) - dt * 4); const est = G.est; if (est === 'muere') { m.pose(dt, o); return; } if (!juega && est !== 'duerme') { m.pose(dt * .3, o); return; }
    if (est !== 'duerme' && this.pv.dentroDe) return this.duermeGuardian(G); o.wind = est === 'avisa' ? 1 : 0; o.cast = est === 'ruge' || est === 'avisa' && G.ataque === 'lluvia' ? 1 : 0; G.t -= dt; const gira = v => { m.rotation.y += angDiff(m.rotation.y, Math.atan2(h.x - m.position.x, h.z - m.position.z)) * (1 - Math.exp(-v * dt)); }, hiere = c => { if (!this.dash && !(this.intocable > 0)) this.dana(c, { vuelve: false, de: m.position }); };
    const baja = { duerme: -.55, cansado: -.32 }[est] || 0; G.y += (baja - G.y) * (1 - Math.exp(-6 * dt)); m.position.y = G.y; m.rotation.z = est === 'cansado' ? Math.sin(this.time * 9) * .03 : 0; G.luz.base = est === 'cansado' ? 2.4 : est === 'duerme' ? .4 : 1.2; G.luz.c = est === 'cansado' ? [.6, 1.5, .8] : G.tipo?.color ?? [1.4, .4, .3]; G.luz.p.set(m.position.x, 1.8, m.position.z);
    if (est === 'duerme') { if (Math.random() < dt * .6) this.ui.float(m.position.clone().setY(2.6), 'z', '#b8c8f0'); }
    else if (est === 'ruge' || est === 'sacude') { gira(6); if (est === 'sacude' && G.t < .3 && !G.empujo) { G.empujo = 1; this.fx.ring(m.position, 3, 'fuego', .35); if (llano(h, m.position) < 2.6) this.dash = { d: h.clone().sub(m.position).setY(0).normalize(), t: .2, D: .2, v: 11, golpe: true }; } if (G.t <= 0) { G.empujo = 0; G.serie = 0; this.ataqueGuardian(G); } }
    else if (est === 'patron') { gira(4); avanzaPatron(this,r,G,dt,hiere); }
    else if (est === 'avisa') { if (G.ataque === 'embiste') { if (G.t > .25) { gira(9); G.dir.set(Math.sin(m.rotation.y), 0, Math.cos(m.rotation.y)); } for (let k = 1; k < 9; k++) if (Math.random() < .3) this.fx.p(m.position.x + G.dir.x * k * 1.1, .08, m.position.z + G.dir.z * k * 1.1, { l: .12, s: 4, s2: 3, ramp: 'fuego' }); } else gira(4);
      if (G.t <= 0) { if (G.ataque === 'embiste') { this.ponGuardian(G, 'embiste', 1.3); snd('derrumbe'); } else if (G.ataque === 'onda') { this.ponGuardian(G, 'onda', 1.1); G.r = .8; this.gfx.shake = .35; snd('golpe', { rate: .6 }); this.fx.dust(m.position, 24, 3); this.fx.ring(m.position, 7.4, 'fuego', 1.05); } else { this.ponGuardian(G, 'lluvia', 1.5); const n = 4 + (G.vida <= 2 ? 2 : 0); G.avisos = Array.from({ length: n }, (_, k) => { const a = Math.random() * 6.28, l = k ? 1 + Math.random() * 3 : 0; return { x: h.x + Math.cos(a) * l, z: h.z + Math.sin(a) * l, t: .8 + k * .13 }; }); for (const q of G.avisos) this.fx.quad(2, { p: V(q.x, .05, q.z), s: 1.25, flat: 1, d: q.t, c: [1, .35, .2], c2: [1, .8, .4], hold: 1, k1: .9, order: 2 }); } } }
    else if (est === 'embiste') { const v = G.dir.clone().multiplyScalar(K.embestida * dt), x = m.position.x + v.x, z = m.position.z + v.z, pared = r.suelo(x + G.dir.x, z + G.dir.z) > -.5 || r.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .9); if (Math.random() < .7) this.fx.dust(m.position, 3, 1.6); if (llano(h, m.position) < 1.35) hiere('Te ha arrollado el guardián'); if (pared || G.t <= 0) { if (pared) { this.gfx.shake = .45; snd('muro'); this.fx.burst(m.position.clone().setY(1), 40, 'piedra', 3.5, { up: 2 }); } this.trasAtaque(G, pared ? .6 : 0); } else { m.position.x = x; m.position.z = z; } }
    else if (est === 'onda') { G.r += dt * 6.2; for (let k = 0; k < 10; k++) { const a = Math.random() * 6.28; this.fx.p(m.position.x + Math.cos(a) * G.r, .1, m.position.z + Math.sin(a) * G.r, { vy: 1.6, l: .25, s: 5, s2: 1, ramp: 'fuego' }); } if (Math.abs(llano(h, m.position) - G.r) < .42) hiere('Te ha alcanzado la onda del guardián'); if (G.t <= 0) this.trasAtaque(G); }
    else if (est === 'lluvia') { for (const q of G.avisos) if (q.t > 0 && (q.t -= dt) <= 0) { const p = V(q.x, .2, q.z); this.fx.burst(p, 26, 'fuego', 3.4, { up: 2 }); this.fx.ring(p, 1.6, 'fuego', .3); this.gfx.shake = Math.max(this.gfx.shake, .15); snd('golpe', { gain: .45, rate: 1.2 }); if (llano(h, p) < 1.2) hiere('Te ha caído encima el fuego del guardián'); } if (G.t <= 0) this.trasAtaque(G); }
    else if (est === 'cansado') { if (Math.random() < dt * 14) this.fx.p(m.position.x + Math.random() - .5, 2.4, m.position.z + Math.random() - .5, { vy: 1, l: .6, s: 3, s2: 1, ramp: 'luz' }); if (G.t <= 0) { this.ui.tip(''); G.serie = 0; this.ataqueGuardian(G); } }
    // Nadie se mete dentro de él
    if (juega && G.est !== 'embiste' && !this.dash) { const d = llano(h, m.position); if (d < 1.25 && d > .01) { h.x = m.position.x + (h.x - m.position.x) / d * 1.25; h.z = m.position.z + (h.z - m.position.z) / d * 1.25; r.move(h, .32); } } m.pose(dt, o);
  },
  trasAtaque(G, mas = 0) { G.serie = (G.serie || 0) + 1; if (G.vida <= 2 && G.serie < 2) return this.ataqueGuardian(G); this.ponGuardian(G, 'cansado', this.D.piso.guardian.cansado + mas); this.ui.float(G.m.position.clone().setY(3.4), '¡Ahora!', '#9cf07c'); },
  async caeGuardian(s, G) {
    const m = G.m, p = m.position, r = this.room; G.est = 'muere'; this.mode = 'trans'; this.heroSpd = 0; this.dash = null; this.ui.tip(''); this.slow?.(.3, .5); this.gfx.flash = .5; this.gfx.flashC = [1, .8, .5]; snd('debilitado'); await this.tween(1.1, t => { G.o.hit = 1; m.position.y = -2.6 * t * t; m.rotation.x = -.5 * t; if (Math.random() < .6) this.fx.burst(V(p.x, .6, p.z), 6, 'piedra', 3, { up: 1 }); }); m.visible = false; G.luz.base = 0; this.gfx.shake = .3; this.fx.burst(V(p.x, .5, p.z), 90, 'luz', 5, { up: 3 });
    this.anota?.('guardianes'); this.ui.banner('El guardián ha caído', 'Lo has vencido tú, sin ayuda', 'fuego', true); this.gana(this.P.ganancia.porSalaSuperada * 2, this.hero.position); this.cofre(s, r, 'dorado'); this.puntos = this.run.puntos[s.id]; s.guardian = null; r.tick = null; const h = this.hero.position; if (Math.hypot(h.x + .6, h.z + .6) < 1.3) r.move(h, .32); await this.wait(.6); this.mode = 'explore';
  }
};
