// Los muebles del Refugio que enseñan lo que has conseguido: la vitrina de las medallas, la repisa de los objetos clave y el puesto del Bazar. Los monta sala.js con sus mismas piezas.
// Cada medalla y cada objeto se levanta en relieve a partir de su icono, así que sirven los que traiga un mod. Lo que falta se queda en sombra, en su hueco.
import { puntos } from '../interfaz/icons.js';
import { listaClaves } from '../interfaz/claves-ui.js';

const num = c => parseInt(String(c || '#ffd45a').slice(1), 16);
// k: { col, at, bx, cyl, block, wall, wr, stone, wood, glow, room, coll, V, H }, las piezas de sala.js. Devuelve dónde está cada cosa en room
export function vitrinas(game, k) {
  const { col, at, bx, cyl, block, wall, wr, wood, glow, room, coll, V, H } = k, L = (game.D.gimnasios?.lideres.lista ?? []).filter(l => !l.region), M = game.meta.medallas || {};
  // Un icono de nueve por nueve en relieve sobre un muro. z: lado de cada punto
  const relieve = (side, u, y, off, icono, z, c, em, l) => (puntos(icono) ?? puntos('estrella')).split('|').forEach((f, j, F) => { for (let i = 0; i < f.length;) { if (f[i] !== '#') { i++; continue; } let n = 1; while (f[i + n] === '#') n++; const a = (i + n / 2 - f.length / 2) * z; l.push(col(at(bx(z * n, z, z * 1.4), ...wall(side, u + (side === 'x' ? -a : a), y + (F.length / 2 - j - .5) * z, off), wr(side)), c, em)); i += n; } });

  // Medallas: un armario de madera con fondo de terciopelo, dos baldas de cuatro
  { const u = -4.3, P = (g, a, y, o, c, e = 0, m = wood) => m.push(col(at(g, ...wall('z', u + a, y, o)), c, e)), fila = Math.max(1, Math.ceil(L.length / 2)), W = Math.max(3.5, fila * .82 + .3);
    P(bx(W, 2.5, .12), 0, 1.75, .5, 0x4c1c3c); for (const q of [-1, 1]) P(block(.18, 2.9, .5, .04), q * (W / 2 + .05), 1.5, .66, 0x8a5438); P(block(W + .5, .2, .62, .04), 0, 3.05, .68, 0xa86c40); P(block(W + .5, .5, .66, .04), 0, .28, .68, 0x7c4a34);
    P(block(W, .09, .46, .03), 0, 1.72, .7, 0xa86c40); P(bx(W * .9, .05, .06), 0, .34, 1.03, 0xffd45a, .3); for (const q of [-1, 0, 1]) P(new k.THREE.OctahedronGeometry(q ? .1 : .17), q * W * .42, 3.24, .7, q ? 0xf0bc50 : 0xffd45a, .3);
    L.forEach((l, i) => { const mia = !!M[l.id], a = (i % fila - (Math.min(fila, L.length - (i < fila ? 0 : fila)) - 1) / 2) * .82, y = i < fila ? 2.36 : 1.2, c = num(l.medalla?.color), disco = (r, h, o, q, e = 0) => { const g = cyl(r, r, h, 14); g.rotateX(Math.PI / 2); P(g, a, y, o, q, e); };
      if (mia) { disco(.34, .1, .66, 0xffe6a0, .25); disco(.28, .12, .68, c, .35); relieve('z', u + a, y, .77, l.medalla?.icono, .044, 0xfff8ec, .5, glow); } else { disco(.32, .05, .6, 0x2e1028); disco(.25, .06, .61, 0x3c1832); } });
    const hay = L.some(l => M[l.id]); room.lights.push({ p: V(...wall('z', u, 2.6, 2)), c: hay ? [1.25, .95, .5] : [.5, .4, .6], r: 4.4, i: 1.1, base: hay ? 1.2 : .6, fl: 6, slow: 1 }); room.vitrina = V(...wall('z', u, 0, 1.9)); for (const q of [-1.3, -.4, .4, 1.3]) coll(u + q, -H + .9, .55); }

  // Objetos clave: tres baldas en el muro del espejo
  { const u = -4.4, C = listaClaves(game), fila = Math.max(1, Math.ceil(C.length / 3)), W = Math.max(2.6, fila * .54 + .3), P = (g, a, y, o, c, e = 0, m = wood) => m.push(col(at(g, ...wall('x', u + a, y, o), wr('x')), c, e));
    P(bx(W, 2.3, .1), 0, 1.75, .48, 0x3c2a4c); for (const q of [-1, 1]) P(block(.14, 2.6, .44, .03), q * (W / 2 + .04), 1.55, .62, 0x7c4a34); for (let j = 0; j < 4; j++) P(block(W + .2, .1, .46, .03), 0, .62 + j * .74, .64, 0x9a6040);
    C.forEach(({ d, mia }, i) => { const j = Math.floor(i / fila), n = Math.min(fila, C.length - j * fila), a = -(i % fila - (n - 1) / 2) * .54; relieve('x', u + a, .62 + (2 - j) * .74 + .34, .7, d.icono, .046, mia ? 0xffd45a : 0x281a36, mia ? .55 : 0, mia ? glow : wood); });
    const hay = C.some(q => q.mia); room.lights.push({ p: V(...wall('x', u, 2.4, 1.8)), c: [1.1, .85, .5], r: 3.8, i: .9, base: hay ? 1 : .5, fl: 7, slow: 1 }); room.repisa = V(...wall('x', u, 0, 1.8)); for (const q of [-1, 0, 1]) coll(-H + .85, u + q, .5); }

  // El puesto del Bazar: mostrador con toldo a rayas, y detrás quien vende
  { const x = 7.2, z = -4.6, r = Math.PI / 4, P = (g, a, y, d, c, e = 0, m = wood, rx = 0) => m.push(col(at(g.rotateX(rx), x + (a + d) * Math.SQRT1_2, y, z + (d - a) * Math.SQRT1_2, r), c, e)), S = [0xd8522a, 0xf4e4c0];
    P(block(3, .9, .7, .04), 0, .45, .55, 0x8a5438); P(block(3.3, .12, .95, .04), 0, .95, .58, 0xb87848); for (let i = 0; i < 6; i++) P(bx(.42, .5, .05), -1.25 + i * .5, .5, .92, i % 2 ? 0x7c4a34 : 0x9a6040);
    for (const q of [-1, 1]) { P(cyl(.06, .07, 2.9, 6), q * 1.55, 1.45, .75, 0x6a4030); P(cyl(.06, .07, 3.3, 6), q * 1.55, 1.65, -.75, 0x6a4030); } for (let i = 0; i < 8; i++) { P(block(.42, .08, 1.95, .02), -1.47 + i * .42, 3.02, .12, S[i % 2], 0, wood, .22); P(bx(.42, .26, .05), -1.47 + i * .42, 2.68, 1.08, S[i % 2]); }
    [[-1.15, 0x58b4f8], [-.8, 0xff8a3c], [-.45, 0x8cd858]].forEach(([a, c]) => { const g = cyl(.15, .15, .05, 12); P(g, a, 1.04, .6, c, .3); P(cyl(.05, .05, .06, 8), a, 1.05, .6, 0xfff6e0); });
    [[.4, 0xffe08a], [.75, 0xff78a0], [1.1, 0x8af0dc]].forEach(([a, c], i) => { P(new k.THREE.OctahedronGeometry(.15), a, 1.2, .6, c, .8, glow); P(cyl(.12, .14, .06, 8), a, 1.03, .6, i % 2 ? 0x4a3560 : 0x5a3a44); });
    P(bx(.24, .32, .24), 1.55, 2.3, 1.15, 0xffd45a, 1, glow); room.lights.push({ p: V(x + .9, 2.4, z + .9), c: [1.2, .8, .4], r: 5, i: 1.4, base: 1.4, fl: 8 });
    room.bazar = V(x + 1.05, 0, z + 1.05); room.tendero = V(x - .1, 0, z - .1); for (const a of [-1.2, -.4, .4, 1.2]) coll(x + (a + .5) * Math.SQRT1_2, z + (.5 - a) * Math.SQRT1_2, .5); coll(x - .4, z - .4, 1); }
}
