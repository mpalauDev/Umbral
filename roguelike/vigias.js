// Entrenadores que te ven: cada uno mira en línea recta, se gira cada poco y, si pisas lo que ve, se te acerca y toca combatir. Por la espalda no se entera.
// Son métodos de Game (se añaden a su prototipo en game.js). El idioma de las miradas, en miradas.js; los números, en 'zona.vista' de partida.json; la franja del suelo, en escenario/zona.js.
// Un vigía es { tr, act, T, giros, casillas, k: por qué giro va, t: cuánto le queda, dir, banda }. Quien hace la ronda (ruta) mira hacia donde camina.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, UP } from '../render/gfx.js';
import { franjaVista } from '../escenario/zona.js';
import { RUMBOS, leeMirada, corta } from './miradas.js';
import { rng, angDiff } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), rumbo = c => V(RUMBOS[c][0], 0, RUMBOS[c][1]);

export const Vigias = {
  // Pone a vigilar a q. mirada: 'NESO', 'S:3'... Sin ella, mira según q.dir (los de la ronda)
  ponVigia(q, r, mirada) {
    const K = this.D.piso.zona.vista, m = mirada ? leeMirada(mirada) : { giros: null, casillas: 0 }; q.vigia = true; q.giros = m.giros; q.casillas = m.casillas || K.casillas; q.k = 0; q.t = K.giro; if (m.giros) q.dir = rumbo(m.giros[0]);
    q.banda = franjaVista(r, Math.ceil(q.casillas * 2 + 1)); this.encara(q); return q;
  },
  quitaVigia(q) { if (!q.banda) return; q.banda.quita(); q.banda = null; },
  // El dibujo solo sabe mirar a izquierda o derecha de la pantalla; hacia dónde mira de verdad lo dice la franja
  encara(q) { q.act.face(q.dir.dot(RIGHT)); },
  // Hasta dónde ve ahora mismo, en unidades desde sus pies. El talento de sigilo le acorta la vista, pero nunca a menos de dos losetas
  alcanceVista(q, r) {
    const p = q.act.pos, d = q.dir, n = Math.max(2, Math.round(q.casillas * (1 - this.talento('sigilo') / 100))), T = r.terreno;
    if (T) { const [i, j] = T.loseta(p.x, p.z), [cx, cz] = T.centro(i, j); let k = 0; while (k < n && !corta(T, i + d.x * (k + 1), j + d.z * (k + 1), T.n(i, j), r.zona.tapa)) k++; return Math.max(0, k * 2 + 1 - ((p.x - cx) * d.x + (p.z - cz) * d.z)); }
    let l = 0; for (; l < n * 2 + 1; l += .5) { const x = p.x + d.x * (l + .5), z = p.z + d.z * (l + .5); if (r.suelo(x, z) > -.15 || r.colliders.some(c => c.r > .35 && Math.hypot(c.x - x, c.z - z) < c.r)) break; } return l;
  },
  // Un instante de vigilancia. Devuelve si acaba de verte
  vigilaUno(q, r, dt) {
    const K = this.D.piso.zona.vista, a = q.act, h = this.hero.position;
    if (q.giros?.length > 1 && (q.t -= dt) <= 0) { const antes = q.giros[q.k]; q.k = (q.k + 1) % q.giros.length; q.t = K.giro; if (q.giros[q.k] !== antes) { q.dir = rumbo(q.giros[q.k]); this.encara(q); a.squash(.86, 1.12); } }
    q.largo = this.alcanceVista(q, r); if (this.calma > 0 || h.y > .9 || r.zona && this.suelo() === null) return false;
    const x = h.x - a.pos.x, z = h.z - a.pos.z, u = x * q.dir.x + z * q.dir.z, v = Math.abs(x * q.dir.z - z * q.dir.x); return Math.hypot(x, z) < .95 || u > 0 && u < q.largo + .15 && v < K.ancho;
  },
  // ¿Le pillas por la espalda?
  deEspaldas(q) { const h = this.hero.position, p = q.act.pos; return Math.abs(angDiff(Math.atan2(q.dir.x, q.dir.z), Math.atan2(h.x - p.x, h.z - p.z))) > 1.35; },
  // La franja del suelo: parpadea justo antes de girarse y se pone roja al verte
  pintaVigia(q, oculto) { const b = q.banda; if (!b) return; const K = this.D.piso.zona.vista, aviso = q.ruta ? q.para > 0 && q.para < K.aviso : q.giros?.length > 1 && q.t < K.aviso && q.giros[(q.k + 1) % q.giros.length] !== q.giros[q.k]; b.pon(q.act.pos, q.dir, q.largo || 0, !oculto && !q.act.off && !(aviso && !q.visto && Math.sin(this.time * 34) > .2), q.visto ? 1 : 0, this.time); },

  // Te ha visto: se queda clavado, viene hasta ti y empieza el combate
  async pilla(q) {
    const R = this.run, s = this.sala, r = this.room, a = q.act, h = this.hero.position; this.mode = 'trans'; this.heroSpd = 0; this.destino = this.dash = null; this.hero.visible = true; this.sinEtiquetas(); q.visto = true; if (r.zona) h.y = this.suelo() ?? h.y; else h.y = 0;
    this.hero.rotation.y = Math.atan2(a.pos.x - h.x, a.pos.z - h.z); a.face(h.clone().sub(a.pos).dot(RIGHT)); a.squash(.85, 1.2); this.fx.star(a.top.addScaledVector(UP, .2), .7, 'luz', .3); this.ui.float(a.top, '!', '#ffe08a'); snd('encuentro', { gain: .7 }); await this.wait(.5);
    const o = a.pos.clone(), v = h.clone().sub(o).setY(0), l = v.length(), T = r.terreno; let k = 0; if (l > 1.8) { v.normalize(); while (k < l - 1.7) { const x = o.x + v.x * (k + .4), z = o.z + v.z * (k + .4); if (T && (!T.suelo(...T.loseta(x, z)) || T.n(...T.loseta(x, z)))) break; k = Math.min(l - 1.7, k + .2); } }
    if (k > .3 && this.run === R) { let paso = 0; await this.tween(k / 6.5, t => { a.pos.copy(o).addScaledVector(v, k * t); a.y = Math.abs(Math.sin(t * k * 1.6)) * .16; if (t * k > paso) { paso += 1.1; snd('paso', { gain: .5 }); this.fx.dust(a.pos, 2, .7); } }); a.y = 0; await this.wait(.12); }
    q.visto = false; if (this.run !== R || this.sala !== s || this.mode !== 'trans') return; this.mode = 'explore'; return this.retaVigia(q, false);
  },
  retaVigia(q, sorpresa) { if (this.room.zona) return this.reta(q, sorpresa); if (this.mode !== 'explore') return; this.foe = this.tr = q.act; this.foeT = q.T; this.room.spec.tr = this.sala.tr = q.tr; return this.fight(sorpresa); },

  // ---------- salas abiertas, sin puesto: el entrenador da vueltas sobre sí mismo
  vigiasSala() { const s = this.sala; return this.room?.zona || this.clear ? [] : (s?.vigias || []).filter(q => !q.act.off && !s.vencidos?.includes(q.tr)); },
  ponVigiasSala(s, r, L) {
    for (const q of s.vigias || []) this.quitaVigia(q); s.vigias = L; this.calma = .8; const az = rng(s.semilla + 41), h = this.hero.position; for (const q of L) { const lejos = Object.keys(RUMBOS).sort((a, b) => rumbo(b).dot(q.act.pos.clone().sub(h)) - rumbo(a).dot(q.act.pos.clone().sub(h)))[0], otros = az.shuffle(Object.keys(RUMBOS).filter(c => c !== lejos)); this.ponVigia(q, r, [lejos, ...otros].join('')); }
    r.tick = () => { const V = this.vigiasSala(); for (const q of s.vigias) this.pintaVigia(q, this.mode === 'battle' || !V.includes(q)); };
    this.ensenaMirada();
  },
  vigilaSala(dt) { this.calma = Math.max(0, (this.calma || 0) - dt); for (const q of this.vigiasSala()) if (this.vigilaUno(q, this.room, dt)) { this.pilla(q); return true; } return false; },
  ensenaMirada() { this.ensenaAviso('mirada', 'La franja del suelo es lo que ve el entrenador. Si la pisas, toca combatir. Por la espalda no se entera, y un golpe ahí te da ventaja.'); }
};
