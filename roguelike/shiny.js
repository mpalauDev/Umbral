// Lo que pasa en la partida con las criaturas shiny: el sorteo, la escena de encontrarse una y elegir con qué color va la tuya.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas, en criaturas/trajes.js y progreso.js; la suerte, en piso.shiny de partida.json; los botones de elegir, trajes() en interfaz/ui.js.
import { SHINY, sorteaShiny, traje, tieneShiny } from '../criaturas/trajes.js';
import { callaMusica } from '../audio/audio.js';
import * as S from '../audio/premios.js';
import { alTocar, quieto } from '../interfaz/festejos.js';
import { cartelShiny, estrellas } from '../interfaz/destello.js';
import { U, RIGHT, UP } from '../render/gfx.js';
import { lerp } from '../nucleo/util.js';
// Los colores de las chispas (RAMP, en render/fx.js) y el tinte de la silueta
const COLORES = ['luz', 'hada', 'vinculo', 'electrico', 'dragon', 'planta'], NOCHE = [.02, .015, .05];

export const Shiny = {
  // El azar va aparte del de la partida: que haya dibujos shiny o no, no cambia lo demás que sale
  sorteaShiny(L) { return sorteaShiny(L, this.truco('shiny') ? 1 : this.D.piso.shiny?.suerte); },
  // Hasta que se descubre, una shiny es solo una silueta
  velaShiny(T) { for (const [i, c] of T.slice(0, 2).entries()) if (traje(c) !== c.id && this.foes[i]) this.foes[i].tint = NOCHE; },
  // Empieza un combate con salvajes. Si alguna es shiny: la sala se apaga, la cámara va a ella, tiembla, y estalla con sus colores. Su familia queda desbloqueada, se capture o no
  // La primera vez de cada familia dura más. Un toque o una tecla corta el final
  async asomaShiny(T) {
    const L = T.slice(0, 2).map((c, i) => ({ c, a: this.foes[i] })).filter(q => traje(q.c) !== q.c.id); if (!L.length) return;
    const g = this.gfx, F = this.fx, R = this.run, nueva = L.map(q => this.prog.abreShiny(q.c.id)).some(Boolean); if (nueva) this.save();
    const V = L.map(q => q.a).filter(a => a && !a.off), nombre = L.map(q => this.D.criaturas[q.c.id].nombre).join(' y '), nota = nueva ? '¡Color desbloqueado! Desde ahora eliges si la tuya va normal o shiny' : ''; if (!V.length) return;
    const p = V.reduce((s, a) => s.add(a.mid), V[0].mid.multiplyScalar(0)).divideScalar(V.length), t0 = g.target.clone(), z0 = g.zoom, d0 = g.dim, fija = quieto(), alto = Math.max(...V.map(a => a.h)) / U;
    const cerca = Math.max(g.zE, Math.min(g.zB * (V.length > 1 ? 1.25 : 1.7), g.H / (alto * 2.7))), ira = p.clone().addScaledVector(UP, g.H / cerca * U * .1); // algo por debajo del centro: arriba va el cartel
    // 1. Suspense
    const M = this.allies.filter(a => a && !a.off), d = fija ? .5 : nueva ? 1.35 : .8; callaMusica(); S.cargaShiny(d);
    await this.tween(d, t => {
      const k = t * t * (3 - 2 * t), q = Math.min(1, t * 1.8); g.target.lerpVectors(t0, ira, k); g.zoom = lerp(z0, cerca, k); g.dim = lerp(d0, .1, q); g.sat = lerp(1.08, .3, q); this.lampMul = lerp(.8, .1, q); for (const a of M) { a.lit = 1 - q; a.tint = [1 - .75 * q, 1 - .75 * q, 1 - .7 * q]; } for (const a of V) a.flash = .1 + .8 * t ** 4; if (fija) return;
      for (const a of V) { a.lit = 1 - q; a.rot = Math.sin(t * t * 70) * .07 * t; a.ty = 1 - .16 * t; const m = a.mid; for (let j = 0; j < 2; j++) { const w = Math.random() * 6.28, l = a.w * .7 + 1.1 + Math.random(); F.p(m.x + Math.cos(w) * l, m.y + (Math.random() - .4) * 2, m.z + Math.sin(w) * l, { to: m, vx: 0, vy: .3, l: .45, s: 2, s2: 4, ramp: COLORES[Math.random() * COLORES.length | 0] }); } } g.shake = Math.max(g.shake, .07 * t * t);
    });
    for (const a of [...V, ...M]) { a.tint = [1, 1, 1]; a.lit = 1; a.rot = 0; a.ty = 1; } if (this.run !== R) { g.sat = 1.08; return; }
    // 2. Estalla
    S.estallaShiny(nueva); g.dim = d0; if (!fija) { g.flash = .85; g.flashC = [1, .97, .85]; g.shake = .42; g.ab = 3; g.shock = { t: 0, p, a: 9 }; this.stop(.07); this.slow(.35, .45); }
    for (const a of V) {
      a.flash = 1; a.squash(.6, 1.6); a.celebra = 2; const m = a.mid; F.star(m, 3.4, 'luz', .55); F.star(m, 2.2, 'vinculo', .8); F.light(m, [1.6, 1.4, 1], 9, 3, 1.6); F.pillar(a.pos, .6, 'luz', 60);
      COLORES.forEach((c, i) => { F.burst(m, fija ? 6 : 26, c, 3.6 + i * .4, { up: 2, l: 1.1, g: -4 }); if (i % 2) this.wait(i * .09).then(() => F.ring(a.pos, 2 + i * .5, c, .6)); });
    }
    const quita = cartelShiny(g.project(p), nombre, nota); let corta, ya = false; const suelta = alTocar(this.ui, () => corta(), 650);
    // 3. Se luce: salta dos veces y suelta chispas
    await Promise.race([this.tween(nueva ? 3 : 1.7, t => {
      if (ya) return; g.sat = lerp(1.4, 1.08, t); if (fija) return; const s = t * (nueva ? 3 : 1.7);
      for (const a of V) { a.y = s < 1.1 ? Math.abs(Math.sin(s / 1.1 * Math.PI * 2)) * .45 : 0; if (Math.random() < .5) { const w = Math.random() * 6.28, m = a.mid; F.p(m.x + Math.cos(w) * a.w * .6, m.y + (Math.random() - .6) * a.h, m.z + Math.sin(w) * a.w * .6, { vy: .9, l: .8, s: 4, s2: 1, ramp: COLORES[Math.random() * COLORES.length | 0] }); } if (Math.random() < .06) F.star(a.mid.addScaledVector(UP, (Math.random() - .5) * a.h * .8).addScaledVector(RIGHT, (Math.random() - .5) * a.w * .9), .7, 'luz', .35); }
    }), new Promise(ok => { corta = ok; })]);
    ya = true; suelta(); quita(); g.sat = 1.08; for (const a of V) a.y = 0;
  },
  // Cuando sale en una ventana, como la del huevo: sonido y estrellas
  celebraShiny() { S.estallaShiny(true); estrellas(innerWidth / 2, innerHeight * .4, 80); setTimeout(() => estrellas(0, 0, 50, true), 450); },
  // ¿Se puede elegir color para esta criatura? Hace falta tenerlo desbloqueado y que su forma tenga dibujo shiny
  eligeTraje(c) { return tieneShiny(c.id) && this.prog.shiny(c.id); },
  // Viste a una de las tuyas. La elección queda para las próximas de su familia
  viste(c, variante) { if (!this.eligeTraje(c)) return false; const v = variante === SHINY ? SHINY : null; if (v) c.variante = v; else delete c.variante; this.prog.ponTraje(c.id, v); this.save(); return true; }
};
