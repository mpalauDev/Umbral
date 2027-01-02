// El cuerpo del personaje mientras explora: corazones, esquiva, ir despacio, alturas, caídas y el último sitio seguro.
// Son métodos de Game (se añaden a su prototipo en game.js). Los números, en 'heroe' de partida.json. El terreno, en terreno.js; las trampas, en zona.js.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { clamp, damp } from '../nucleo/util.js';
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ESCALON = .42, PIE = .3;
const SONDAS = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * .7854) * PIE, Math.sin(k * .7854) * PIE])];

export const Heroe = {
  // ---------- corazones: duran toda la partida
  get corazonesMax() { return this.D.piso.heroe.corazones + this.talento('corazones'); },
  // Suma corazones sin pasar del tope. Devuelve si ha servido de algo
  daCorazones(n, p) { const R = this.run, a = R.corazones ??= this.corazonesMax; R.corazones = clamp(a + n, 0, this.corazonesMax); this.pintaCorazones(n > 0 && R.corazones > a); if (R.corazones > a && p) { this.ui.float(p.clone().setY(p.y + 2.1), `+${R.corazones - a} ${R.corazones - a > 1 ? 'corazones' : 'corazón'}`, '#ff8a9a'); snd('curar', { gain: .5 }); } return R.corazones > a; },
  pintaCorazones(late) {
    const e = document.querySelector('#cora'), R = this.run; if (!e) return; if (!R) { e.innerHTML = ''; return; } const n = R.corazones ??= this.corazonesMax, m = this.corazonesMax, k = `${n}/${m}`; if (e._k !== k) { e._k = k; e.innerHTML = Array.from({ length: m }, (_, i) => icon('corazon', i < n ? '#ff5a6a' : '#4a3850', 2)).join(''); e.setAttribute('aria-label', `Tu vida: ${n} de ${m} corazones`); }
    if (late !== undefined) { e.classList.remove('late', 'pierde'); void e.offsetWidth; e.classList.add(late ? 'late' : 'pierde'); }
  },
  // Un golpe al personaje. causa: lo que se lee si era el último. vuelve: regresa al último sitio seguro. de: punto del que sale despedido
  async dana(causa, { vuelve = true, de = null, gratis = false } = {}) {
    if (this.mode !== 'explore' || this.intocable > 0 && !vuelve) return; const h = this.hero.position, R = this.run, K = this.D.piso.heroe; this.dash = null; this.destino = null; this.intocable = K.intocable;
    if (!gratis) { this.fx.burst(h.clone().setY(h.y + 1), 26, 'sangre', 3, { up: 1 }); this.gfx.shake = .3; this.gfx.flash = .35; this.gfx.flashC = [1, .25, .25]; this.stop(.07); snd('golpe'); if (!this.truco('inmortal')) R.corazones = Math.max(0, (R.corazones ?? this.corazonesMax) - 1); this.pintaCorazones(false); this.ui.float(h.clone().setY(h.y + 2), '−1 corazón', '#ff8a7a'); this.ensenaAviso('corazones', 'Tu personaje también tiene vida. Los corazones duran toda la partida: se recuperan en las hogueras, en las tiendas y al bajar de planta.'); }
    if (!R.corazones) { h.y = Math.max(h.y, -1); return this.over(false, { causa }); }
    if (!vuelve) { if (de) { const d = h.clone().sub(de).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); this.dash = { d: d.normalize(), t: .2, D: .2, v: 9, golpe: true }; } return; }
    this.mode = 'trans'; this.heroSpd = 0; const g = this.gfx, s = this.seguro || h; await this.wait(gratis ? .05 : .16); if (this.run !== R) return; g.wipeAt = h.clone().setY(Math.max(h.y, 0) + 1); await this.tween(.2, t => { g.wipe = 1 - t; }); this.posa(s); g.target.copy(s).addScaledVector(BACK, 1.3); g.wipeAt = s.clone().setY(s.y + 1); await this.tween(.24, t => { g.wipe = t; }); g.wipeAt = null; g.wipe = 1; if (this.run === R && this.mode === 'trans') this.mode = 'explore';
  },
  // Deja al personaje en un punto y a sus criaturas con él
  posa(p) { const h = this.hero.position; h.copy(p); this.caida = 0; this.dash = null; this.hero.visible = true; this.rastro = [h.clone()]; this.seguro = h.clone(); this.allies.forEach((a, i) => { a.pos.copy(h).setY(0).addScaledVector(RIGHT, i ? .7 : -.7); a.alza = h.y; }); },

  // ---------- esquiva: un salto corto en la dirección en que andas. Mientras dura no te tocan, y cruza un foso de una loseta
  esquiva() {
    const K = this.D.piso.heroe.esquiva; if (this.mode !== 'explore' || !this.pv || this.dash || this.descanso > 0 || this.room.pasea) return; const r = this.hero.rotation.y, d = this.rumbo?.lengthSq() ? this.rumbo.clone() : V(Math.sin(r), 0, Math.cos(r));
    this.dash = { d, t: K.dura, D: K.dura, v: K.largo / K.dura, y: this.hero.position.y }; this.descanso = K.dura + K.espera; this.hero.rotation.y = Math.atan2(d.x, d.z); snd('fallo', { rate: 1.5, gain: .55 }); this.fx.dust(this.hero.position, 8, 1.8); this.ruido = K.ruido;
  },

  // ---------- por dónde se puede ir
  // Estorbos a un paso de h: cuántas sondas del pie quedan en alto, en el agua o en un foso. salta: los fosos no cuentan
  estorba(x, z, y, salta) { const Q = this.room.zona, N = !!this.room.nada; let n = 0; for (const [a, b] of SONDAS) { const p = Q.pisa(x + a, z + b, N); if (p === null ? !salta : p > y + (salta ? .75 : ESCALON)) n++; } return n; },
  // Un paso de v en una zona, con alturas. Devuelve si se ha movido
  anda(v, salta) {
    const h = this.hero.position, y = salta ? Math.max(h.y, this.dash?.y ?? h.y) : h.y, hoy = this.estorba(h.x, h.z, y, salta), prueba = (dx, dz) => { const p = V(h.x + dx, 0, h.z + dz); this.pv.mover(p, .32); const n = this.estorba(p.x, p.z, y, salta); if (n && !(hoy && n <= hoy)) return false; if (n && !salta) { const c = this.room.zona.pisa(p.x, p.z, this.room.nada); if (c === null || c > y + ESCALON) return false; } h.x = p.x; h.z = p.z; return true; };
    return prueba(v.x, v.z) || Math.abs(v.x) > 1e-4 && prueba(v.x, 0) || Math.abs(v.z) > 1e-4 && prueba(0, v.z);
  },
  // ¿Queda alguien por vencer aquí? Sin rivales, y en los pasillos que salen de la sala, se va más deprisa. En una zona hay que haberla resuelto y no dejar a nadie, ni dormido. Las salas ocultas van siempre a su ritmo: sus acertijos se miden con él
  get despejada() { const r = this.room; return !!this.pv && !this.enCamara && !r.pasea && !r.recto && this.pv.limpia(this.pv.actual) && !this.foe && !this.sala.guardian && !this.enemigosZona().length; },
  // Cuánto corre de más, de 1 a piso.heroe.prisa. Arranca poco a poco y frena en seco al entrar donde hay pelea
  aprieta(dt) { const si = this.despejada; this.prisa = damp(this.prisa || 1, si ? this.D.piso.heroe.prisa : 1, si ? 5 : 14, dt); return this.prisa; },
  // Mueve al personaje. d: dirección o null; s: velocidad. Se llama en cada fotograma de explorar
  mueve(d, s, dt) {
    const h = this.hero.position, r = this.room, Q = r.zona, D = this.dash; this.intocable = Math.max(0, (this.intocable || 0) - dt); this.descanso = Math.max(0, (this.descanso || 0) - dt); this.hero.visible = !(this.intocable > 0) || Math.sin(this.intocable * 40) > -.3; this.rumbo = d ? d.clone() : null; if (r.zona) r.nada = !!this.don('surf') && !r.th.lava;
    if (r.pasea) { this.dash = null; return r.pasea(d, dt); } // la sala mueve al personaje a su manera
    const plat = Q && !D && h.y < .1 && Q.alto(h.x, h.z) === null ? Q.enPlat(h.x, h.z, 1.2) : null; if (plat) { h.x += plat.dx; h.z += plat.dz; this.rastro = [h.clone()]; } this.encima = plat;
    if (D) {
      D.t -= dt; const n = 4; for (let k = 0; k < n; k++) { const v = D.d.clone().multiplyScalar(D.v * dt / n); if (Q) this.anda(v, true); else { h.addScaledVector(v, 1); r.move(h, .32); } } if (!D.golpe && Math.random() < .8) this.fx.p(h.x, h.y + .7, h.z, { l: .25, s: 5, s2: 1, ramp: 'luz' });
      if (Q && D.y !== undefined) h.y = Math.max(D.y, this.suelo() ?? D.y) + Math.sin((1 - clamp(D.t / D.D)) * Math.PI) * .55; else if (!Q) h.y = (r.alza || 0) + (D.golpe ? 0 : 1) * Math.sin((1 - clamp(D.t / D.D)) * Math.PI) * .4; if (D.t > 0) return; this.dash = null; this.fx.dust(h, 5, 1.2); if (Q) this.aterrizaEn();
    } else if (d) { // a pasos cortos: corriendo, uno largo podría saltarse un muro
      const L = s * dt, n = Math.max(1, Math.ceil(L / .15)); for (let k = 0; k < n; k++) if (Q) this.anda(d.clone().multiplyScalar(L / n)); else { h.addScaledVector(d, L / n); r.move(h, .32); }
    }
    if (!Q) { const y = r.alza || 0; h.y = damp(h.y, y, 18, dt); if (Math.abs(h.y - y) < .01) h.y = y; this.tabla(false); return; }
    // Peso: se baja al suelo que toque. Sin suelo debajo, te caes
    const y = this.suelo(); if (y === null) { this.caida = (this.caida || 0) + dt * 22; h.y -= this.caida * dt; if (h.y < -3.2) { this.caida = 0; return this.dana('Te has caído al vacío'); } return; }
    if (h.y > y + .02) { this.caida = (this.caida || 0) + dt * 22; h.y = Math.max(y, h.y - this.caida * dt); if (h.y === y && this.caida > 4) { this.fx.dust(h, 8, 1.6); snd('paso', { gain: .7 }); } } else { h.y = h.y < y - 1 ? y : damp(h.y, y, 24, dt); this.caida = 0; }
    // Pegado a una pared más alta (al dejarse caer), se separa poco a poco
    for (const [a, b] of SONDAS.slice(1)) { const p = Q.pisa(h.x + a, h.z + b, r.nada); if (p !== null && p < 90 && p > h.y + ESCALON) { h.x -= a * dt * 7; h.z -= b * dt * 7; } }
    this.tabla(r.nada && '~bC'.includes(r.terreno.de(h.x, h.z)) && !this.dash);
    if (!this.caida && !plat && Q.firme(h.x, h.z) && Math.abs(y - r.terreno.alto(h.x, h.z)) < .05 && !this.estorba(h.x, h.z, h.y)) (this.seguro ||= V(0, 0, 0)).copy(h);
  },
  // Altura del suelo bajo el personaje. Con un pie dentro basta: si el centro da al foso pero una sonda toca suelo a su altura, aguanta
  suelo() { const h = this.hero.position, Q = this.room.zona, N = this.room.nada, c = Q.pisa(h.x, h.z, N); if (c !== null && c < 90) return c; return null; },
  // Fin de un salto: si ha quedado al borde, se arrima; si no hay suelo, cae
  aterrizaEn() {
    const h = this.hero.position, Q = this.room.zona, N = this.room.nada, c = Q.pisa(h.x, h.z, N); if (c !== null && c < 90 && !this.estorba(h.x, h.z, Math.max(h.y, c))) return;
    let m = null, dm = .75; for (let k = 0; k < 24; k++) for (const l of [.2, .4, .6]) { const x = h.x + Math.cos(k * .2618) * l, z = h.z + Math.sin(k * .2618) * l; if (l < dm && !this.estorba(x, z, Math.max(h.y, 0)) && this.room.fuera(x, z) < -.4) { m = [x, z]; dm = l; } } if (m) { h.x = m[0]; h.z = m[1]; return; }
  },
  // La tabla para ir por el agua
  tabla(si) { if (!this._tabla) { if (!si) return; const g = new THREE.CylinderGeometry(.62, .5, .14, 8), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([.62, .4, .22, .05], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); g.scale(.8, 1, 1.25); this._tabla = new THREE.Mesh(g, this.hero.material.clone()); this.gfx.scene.add(this._tabla); } const h = this.hero.position; this._tabla.visible = si; if (!si) return; this._tabla.position.set(h.x, h.y - .06, h.z); this._tabla.rotation.y = this.hero.rotation.y; if (this.heroSpd && Math.random() < .5) this.fx.p(h.x + (Math.random() - .5), h.y, h.z + (Math.random() - .5), { vy: .6, l: .4, s: 3, s2: 1, ramp: 'vinculo', g: -2 }); },

  // En una zona, las criaturas pisan por donde has pisado tú
  sigueRastro(dt) {
    const h = this.hero.position, L = this.rastro ||= [h.clone()], u = L.at(-1); if (Math.hypot(h.x - u.x, h.z - u.z) > .14 || Math.abs(h.y - u.y) > .3) { L.push(h.clone()); if (L.length > 70) L.shift(); }
    this.allies.forEach((a, i) => {
      let p = null, q = h, l = (i + 1) * 1.05; if (this.encima) p = h.clone().addScaledVector(RIGHT, i ? .55 : -.55).addScaledVector(BACK, .35); else { for (let k = L.length - 1; k >= 0 && !p; k--) { const d = Math.hypot(L[k].x - q.x, L[k].z - q.z); if (d >= l) p = q.clone().lerp(L[k], l / d); l -= d; q = L[k]; } p ||= L[0].clone(); if (l > .5 && L.length < 4) p.addScaledVector(RIGHT, i ? .6 : -.6); }
      const dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-11 * dt), s = dx * RIGHT.x + dz * RIGHT.z; a.pos.x += dx * k; a.pos.z += dz * k; a.alza = damp(a.alza, p.y, 14, dt); a.run = damp(a.run || 0, d > .12 ? 1 : 0, 10, dt); if (Math.abs(s) > .1) a.face(s); a.hp = (a.hp || 0) + dt * 11 * a.run; a.y = Math.abs(Math.sin(a.hp)) * .28 * a.run * (a.fly ? .4 : 1);
    });
  }
};
