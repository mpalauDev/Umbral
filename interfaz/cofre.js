// Abrir un cofre, a lo grande: cae, tiembla, cambia de color según lo bueno que es, revienta en luz y una ruleta va parando en cada cosa que lleva. Estilos, en cofre.css; sonidos, en audio/premios.js.
// Un toque o una tecla lo acelera. Con «menos movimiento» del sistema se ve directamente lo que ha salido. Aquí no se decide nada: lo que hay dentro llega ya repartido desde openChest (nucleo/game.js).
import { alTocar, confeti, espera, late, monedas, pon, PX, quieto } from './festejos.js';
import * as S from '../audio/premios.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), azar = (a, b) => a + Math.random() * (b - a), tope = v => Math.max(0, Math.min(1, v)), uno = L => L[Math.random() * L.length | 0];
// Cada clase de cofre: madera (sombra, base, luz), herrajes (igual) y los colores por los que pasa antes de abrirse. El último es el suyo; 'iris' son todos
const CLASES = {
  madera: { caja: ['#55281a', '#8a4a2c', '#b5703f'], metal: ['#8a5a20', '#d8a040', '#ffe9a0'], pasos: ['#fff3d0', '#ffd45a'] },
  hierro: { caja: ['#343a54', '#5c6480', '#8a94b4'], metal: ['#7880a0', '#b8c0d8', '#ffffff'], pasos: ['#fff3d0', '#8af0dc', '#58b8ff'] },
  maldito: { caja: ['#2c0f28', '#54204a', '#7e3268'], metal: ['#7a2440', '#c84a6a', '#ff9ab0'], pasos: ['#c9a0ff', '#a050ff', '#ff3a6a'] },
  dorado: { caja: ['#8a5418', '#d89a30', '#ffcf5a'], metal: ['#c8963c', '#fff0b0', '#ffffff'], pasos: ['#58b8ff', '#c070ff', '#ffd45a', 'iris'] }
};
const PASO = .52, CAE = .34, tono = (c, t, k = 0) => c === 'iris' ? `hsl(${(t * 90 + k * 360) % 360 | 0} 100% 68%)` : c;

// ---------- el cofre, de frente, en píxeles de 48 de ancho. abierto: la tapa echada hacia atrás y el hueco lleno de luz
function dibujo({ caja: [a, b, c], metal: [m, n, o] }, abierto) {
  const e = document.createElement('canvas'), x = e.getContext('2d'), K = '#160c1e', r = (q, X, Y, W, H) => { x.fillStyle = q; x.fillRect(X, Y, W, H); }; e.width = 52; e.height = 46;
  // Caja
  r(K, 1, 22, 50, 23); r(b, 3, 24, 46, 19); r(c, 3, 24, 46, 2); r(a, 3, 31, 46, 1); r(a, 3, 37, 46, 1); r(a, 3, 41, 46, 2);
  for (const X of [6, 38]) { r(m, X, 22, 8, 21); r(n, X + 1, 22, 6, 21); r(o, X + 1, 22, 2, 19); r(m, X + 3, 28, 2, 2); r(m, X + 3, 36, 2, 2); }
  r(m, 2, 43, 48, 1);
  if (abierto) { // Tapa vista por dentro y borde del hueco
    r(K, 4, 2, 44, 1); r(K, 2, 3, 48, 20); r(c, 5, 3, 42, 2); r(b, 4, 5, 44, 4); r(a, 5, 8, 42, 13); for (const X of [7, 39]) { r(n, X, 3, 6, 6); r(m, X, 9, 6, 12); }
    r('#fff8dc', 5, 17, 42, 5); r('#ffffff', 8, 15, 36, 6); r(n, 3, 21, 46, 2); r(o, 3, 21, 46, 1);
  } else { // Tapa curva
    r(K, 5, 4, 42, 1); r(K, 3, 5, 46, 2); r(K, 1, 7, 50, 16); r(b, 5, 5, 42, 2); r(b, 3, 7, 46, 13); r(c, 6, 5, 40, 2); r(c, 4, 7, 44, 2); r(a, 3, 13, 46, 1); r(a, 3, 18, 46, 2);
    for (const X of [6, 38]) { r(m, X, 5, 8, 15); r(n, X + 1, 5, 6, 15); r(o, X + 1, 5, 2, 13); }
    r(n, 3, 20, 46, 2); r(K, 3, 22, 46, 1);
  }
  const Y = abierto ? 22 : 16; r(K, 20, Y - 1, 12, 13); r(m, 21, Y, 10, 11); r(n, 21, Y, 9, 9); r(o, 22, Y + 1, 3, 2); r(K, 25, Y + 4, 2, 4); return e;
}
const PLUMA = ['.......##.', '.....#####', '...####o##', '..####o##.', '.####o###.', '.###o###..', '..#o##....', '..o.......', '.o........'];
const ESTRELLA = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];

// ---------- la escena. clase: la del cofre; nombre: cómo se llama; premios: [{ nombre, dib, color, elige }], ya concedidos; adornos: dibujos que pasan por la ruleta sin tocar
// Devuelve { cierra() }: al acabar la ruleta la luz se queda detrás de lo que haya que elegir
export async function escenaCofre(g, { clase, nombre, premios, adornos }) {
  const ui = g.ui, K = CLASES[clase] || CLASES.madera, P = K.pasos, suyo = P[P.length - 1], fija = quieto(), tiembla = g.gfx.sacude ?? 1, malo = clase === 'maldito', gala = clase === 'dorado';
  const e = pon(`cof ini ${clase}`, `<canvas></canvas><h2>¡${esc(nombre)}!</h2><div class="ru" style="--n:${premios.length}">${premios.map((p, i) => `<div class="hu" style="--c:${p.color};--i:${i}"><div class="ve"><div class="ti"></div></div><b>${esc(p.nombre)}</b>${p.elige ? '<small>A elegir</small>' : p.pie ? `<small>${esc(p.pie)}</small>` : ''}</div>`).join('')}</div><p class="sg">Toca para seguir</p>`);
  document.body.append(e); ui.tip(''); const cv = e.querySelector('canvas'), x = cv.getContext('2d'), cerrado = dibujo(K, false), abierto = dibujo(K, true), H2 = e.querySelector('h2'), hu = [...e.querySelectorAll('.hu')];
  // Tira de cada hueco: lo que va pasando y, al final, lo que toca
  const LARGO = 15, tiras = hu.map((h, i) => { const n = LARGO + i * 5, t = h.querySelector('.ti'); t.innerHTML = [...Array.from({ length: n }, () => uno(adornos)), premios[i].dib, uno(adornos)].map(d => `<span>${d}</span>`).join(''); return { h, t, n, sale: .35 + i * .09, dura: .95 + i * .42 + (i === premios.length - 1 ? .35 : 0), va: 0, ya: false }; });

  let W = 0, H = 0, t = 0, fase = 'cae', tf = 0, veloz = 1, vivo = true, paso = -1, golpe = 0, blanco = 0, sale = 0, L = [], rayos = [], ondas = [], prox = 0, son = 0, tension = 0;
  const S0 = () => W > 210 && H > 200 ? 2 : 1, centro = () => [Math.round(W / 2), Math.round(H * (H < 175 ? .4 : .46))], color = k => tono(paso < 0 ? P[0] : P[Math.min(paso, P.length - 1)], t, k);
  const boca = () => { const [cx, cy] = centro(); return [cx, cy - 3 * S0()]; }, enPantalla = ([a, b]) => [a * PX, b * PX];
  const chispa = (X, Y, vx, vy, c, vida, o = {}) => { if (L.length < 420) L.push({ x: X, y: Y, vx, vy, c, vida, t: 0, g: 0, r: 1, ...o }); };
  // Un rayo quebrado del cielo al cofre
  const relampago = (hasta = boca()) => { const [bx, by] = hasta; let X = bx + azar(-W * .38, W * .38), Y = -4; const Q = [[X, Y]], n = 9; for (let i = 1; i <= n; i++) { const k = i / n; X += (bx - X) * k * .6 + azar(-13, 13) * (1 - k); Y = by * k; Q.push([i === n ? bx : X, Y]); if (i > 2 && i < n - 1 && Math.random() < .35) { const q = [[X, Y]]; let a = X, b = Y; for (let j = 0; j < 3; j++) { a += azar(-12, 12); b += azar(4, 11); q.push([a, b]); } rayos.push({ Q: q, t: 0, d: .2, f: 1 }); } } rayos.push({ Q, t: 0, d: .3, f: 2 }); S.rayo(); };
  const linea = ([a, b], [c, d], f) => { const n = Math.max(1, Math.abs(c - a), Math.abs(d - b)) | 0; for (let i = 0; i <= n; i++) x.fillRect(a + (c - a) * i / n | 0, b + (d - b) * i / n | 0, f, f); };
  // Abanico de haces desde un punto: n haces, cuánto gira, cuánto llega
  const haces = (cx, cy, n, giro, ancho, R, fuerza, c) => { for (let i = 0; i < n; i++) { const a = giro + i / n * 6.283, w = ancho * (.7 + .3 * Math.sin(i * 2.4 + t * 2)), k = c(i / n), G = x.createRadialGradient(cx, cy, 2, cx, cy, R); G.addColorStop(0, k); G.addColorStop(1, 'transparent'); x.globalAlpha = fuerza * (i % 2 ? .6 : 1); x.fillStyle = G; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); x.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); x.fill(); } x.globalAlpha = 1; };
  const estrella = (X, Y, r, c) => { x.fillStyle = c; X |= 0; Y |= 0; if (r > 5) { const f = r > 8 ? 2 : 1; ESTRELLA.forEach((l, j) => [...l].forEach((q, i) => { if (q === '#') x.fillRect(X + (i - 3) * f, Y + (j - 3) * f, f, f); })); x.fillStyle = '#fff'; x.fillRect(X, Y, f, f); return; } x.fillRect(X - r, Y, r * 2 + 1, 1); x.fillRect(X, Y - r, 1, r * 2 + 1); if (r > 1) { x.fillStyle = '#fff'; x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); } };
  const halo = (cx, cy, r, c) => { x.fillStyle = c; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; x.fillRect(cx + Math.cos(a) * r | 0, cy + Math.sin(a) * r * .28 | 0, 2, 2); } };

  function pinta(dt) {
    const w = Math.ceil(innerWidth / PX), h = Math.ceil(innerHeight / PX); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; } else x.clearRect(0, 0, W, H);
    const s = S0(), [cx, cy] = centro(), [bx, by] = boca(), R = Math.hypot(W, H) * .62, abre = fase === 'luz'; golpe = Math.max(0, golpe - dt * 3.2); blanco = Math.max(0, blanco - dt * 2.6); sale = abre ? Math.min(1, sale + dt * 3) : 0;
    const q = golpe * 7 * tiembla, sx = azar(-q, q) | 0, sy = azar(-q, q) | 0; e.style.setProperty('--sx', `${sx * PX}px`); e.style.setProperty('--sy', `${sy * PX}px`); x.save(); x.translate(sx, sy); x.globalCompositeOperation = 'lighter';
    if (abre) {
      const pulso = 1 + .08 * Math.sin(t * 7); haces(bx, by, 14, t * .22, .14, R * 1.5 * pulso, .85 * sale, k => color(k)); haces(bx, by, 9, -t * .34, .08, R * 1.3, .75 * sale, () => malo ? '#ff9ab0' : '#ffe9a0');
      // La columna que baja del cielo
      for (const [a, f] of [[58, .3], [34, .45], [15, .85]]) { const A = a * s / 2 * (1 + .1 * Math.sin(t * 9 + a)) * (.2 + .8 * sale), G = x.createLinearGradient(0, 0, 0, by); G.addColorStop(0, color(0)); G.addColorStop(1, '#fff'); x.globalAlpha = f * sale; x.fillStyle = G; x.beginPath(); x.moveTo(bx - A * 1.7, -9); x.lineTo(bx + A * 1.7, -9); x.lineTo(bx + A, by); x.lineTo(bx - A, by); x.fill(); } x.globalAlpha = 1;
    } else if (paso >= 0) haces(bx, by, 3 + paso * 3, t * (.5 + paso * .5), .03 + .02 * paso, R * (.3 + .2 * paso) * (.8 + tension * .4), .55, k => color(k)); // Se escapa por las rendijas
    { const G = x.createRadialGradient(bx, by, 1, bx, by, (abre ? 150 : 26 + 17 * (paso + 1)) * s / 2); G.addColorStop(0, color(0)); G.addColorStop(1, 'transparent'); x.globalAlpha = abre ? .9 : .3 + .16 * (paso + 1); x.fillStyle = G; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    x.globalCompositeOperation = 'source-over';
    ondas = ondas.filter(o => { o.t += dt; const k = o.t / o.d; if (k >= 1) return false; if (k < 0) return true; x.strokeStyle = o.c; x.globalAlpha = 1 - k; x.lineWidth = Math.max(1, 5 * (1 - k)); x.beginPath(); x.arc(bx, by, o.r * (1 - (1 - k) ** 3), 0, 6.283); x.stroke(); x.globalAlpha = 1; return true; });
    // El cofre: cae, se aplasta y da botes cada vez más fuertes
    const caida = fase === 'cae' ? tope(tf / CAE) : 1, tira = fase === 'carga' ? tension : 0, bote = fase === 'carga' ? Math.abs(Math.sin(tf * 6.04)) ** 3 * (2 + 6 * tension) : 0, aplasta = fase === 'carga' ? 1 - .12 * tope(1 - Math.abs(Math.sin(tf * 6.04)) * 3) : abre ? 1 + .16 * Math.max(0, 1 - tf * 4) : 1, an = Math.round(52 * s / Math.sqrt(aplasta)), al = Math.round(46 * s * aplasta), base = cy + 22 * s, X = cx - an / 2 + azar(-1, 1) * tira * 2.4 * tiembla, Y = base - al - bote * s * .7 - (1 - caida * caida) * (base + 20);
    x.globalAlpha = .5 * caida; x.fillStyle = '#05020a'; x.beginPath(); x.ellipse(cx, base - s, 30 * s * (1 - bote * .02), 4 * s, 0, 0, 6.283); x.fill(); x.globalAlpha = 1; x.imageSmoothingEnabled = false; x.drawImage(abre ? abierto : cerrado, X | 0, Y | 0, an, al);
    if (!abre && paso >= 0) { x.fillStyle = color(0); x.fillRect((X | 0) + 3 * s, (Y | 0) + 21 * s, an - 6 * s, s); x.fillStyle = '#fff'; x.fillRect((X | 0) + 10 * s, (Y | 0) + 21 * s, an - 20 * s, 1); }
    if (abre && !malo) { const Hy = by - (30 + 3 * Math.sin(t * 2.6)) * s; x.globalAlpha = sale; halo(cx, Hy + 1, 20 * s, '#b8741c'); halo(cx, Hy, 20 * s, '#ffe08a'); x.globalAlpha = 1; }
    // Partículas: hacia el cofre mientras se carga; estrellas y plumas cuando ya está abierto
    if (!fija) {
      if (fase === 'carga') for (let i = 0; i < 1 + paso; i++) if (Math.random() < dt * 34) { const a = azar(0, 6.283), r = azar(60, 120) * s / 2, v = azar(1.5, 2.6); chispa(bx + Math.cos(a) * r, by + Math.sin(a) * r, -Math.cos(a) * r * v, -Math.sin(a) * r * v, color(Math.random()), 1 / v, { r: azar(1, 3) | 0 }); }
      if (abre) { if (Math.random() < dt * (tf < .7 ? 90 : 20)) chispa(bx + azar(-14, 14) * s, by, azar(-85, 85), azar(-250, -120) * Math.min(1.2, H / 260), uno([color(Math.random()), '#fff3c0', '#ffe08a']), azar(1.2, 2.2), { g: 170, r: azar(2, 11) | 0 }); if (Math.random() < dt * 14) chispa(azar(0, W), azar(0, H), 0, 0, uno(['#ffffff', color(Math.random())]), azar(.35, .7), { r: azar(1, 5) | 0, nace: 1 }); if (Math.random() < dt * (malo ? 14 : 2.5)) chispa(azar(0, W), malo ? H + 3 : -3, 0, malo ? azar(-40, -18) : azar(12, 26), malo ? uno(['#ff3a6a', '#ff9a5a']) : '#fff8ec', 9, { pluma: azar(1, 3) }); }
    }
    L = L.filter(p => { p.t += dt; if (p.t > p.vida || p.y > H + 9) return false; p.vy += p.g * dt; p.x += (p.vx + (p.pluma ? Math.sin(p.t * p.pluma * 2) * 16 : 0)) * dt; p.y += p.vy * dt; const k = p.t / p.vida; if (p.pluma) { x.fillStyle = p.c; if (malo) x.fillRect(p.x | 0, p.y | 0, 2, 2); else { const d = Math.cos(p.t * p.pluma * 2) > 0; PLUMA.forEach((l, b) => [...l].forEach((q, a) => { if (q !== '.') { x.fillStyle = q === '#' ? p.c : '#b8a4cc'; x.fillRect((p.x | 0) + (d ? a : 9 - a), (p.y | 0) + b, 1, 1); } })); } return true; } if (k > .75 && (p.t * 22 | 0) % 2) return true; estrella(p.x, p.y, p.nace ? Math.round(Math.sin(k * Math.PI) * p.r) : p.r, p.c); return true; });
    rayos = rayos.filter(r => { r.t += dt; if (r.t > r.d) return false; for (const [c, f] of [[color(0), r.f + 2], ['#ffffff', r.f]]) { x.fillStyle = c; x.globalAlpha = (1 - r.t / r.d) * (f > r.f ? .5 : 1); for (let i = 1; i < r.Q.length; i++) linea(r.Q[i - 1], r.Q[i], f); } x.globalAlpha = 1; return true; });
    x.restore(); if (blanco > 0) { x.fillStyle = `rgba(255,250,232,${Math.min(.9, blanco)})`; x.fillRect(0, 0, W, H); }
  }
  // Un solo reloj para todo. fases: cada una espera a que su función devuelva true
  let mira = null; const hasta = (n, f) => new Promise(ok => { fase = n; tf = 0; mira = () => { if (f(tf)) { mira = null; ok(); } }; });
  let antes = performance.now(); const cuadro = ya => { if (!vivo) return; const dt = Math.min(.05, Math.max(.001, (ya - antes) / 1000)); antes = ya; const d = dt * veloz; t += dt; tf += d; tension = fase === 'carga' ? tope(tf / (P.length * PASO + .25)) : 0; pinta(d); mira?.(); if (!fija || mira) requestAnimationFrame(cuadro); }; requestAnimationFrame(cuadro);
  const acaba = r => { r.ya = true; r.t.style.transform = `translateY(${-r.n * 100}%)`; r.h.classList.remove('gi'); r.h.classList.add('parada'); };

  let para; const abreYa = () => { paso = P.length - 1; e.classList.replace('ini', 'abierta'); e.style.setProperty('--c', suyo === 'iris' ? '#ffe08a' : suyo); };
  if (fija) { abreYa(); fase = 'luz'; sale = 1; tiras.forEach(acaba); S.fanfarria(gala); }
  else {
    const suelta = alTocar(ui, () => { veloz = 5; para?.(); });
    await hasta('cae', q => q >= CAE); golpe = .8; S.caeCofre(); { const [cx, cy] = centro(); for (let i = 0; i < 16; i++) chispa(cx + azar(-26, 26) * S0(), cy + 21 * S0(), azar(-70, 70), azar(-40, -8), '#a890bc', azar(.25, .5), { r: 1, g: 60 }); }
    // Sube de color. Los mejores cofres dan más pasos: por eso se hace esperar
    const D = P.length * PASO + .25; para = S.carga(D);
    await hasta('carga', q => { const n = Math.min(P.length - 1, q / PASO | 0); if (n > paso) { paso = n; golpe = Math.max(golpe, .35 + .15 * n); ondas.push({ t: 0, d: .5, r: 60 + 40 * n, c: color(0) }); S.escalon(n); if (n) relampago(); } return q >= D; });
    para?.(); para = null; abreYa(); blanco = .9; golpe = 1.3; S.abreCofre(P.length - 1, malo); ondas.push({ t: 0, d: .7, r: 260, c: '#ffffff' }, { t: -.12, d: .8, r: 200, c: color(.3) }); for (let i = 0; i < 2 + P.length; i++) relampago(); confeti(...enPantalla(boca()), 60 + 40 * P.length, [...P.filter(c => c !== 'iris'), '#ffe08a', '#ffffff', ...(gala ? ['#ff9ad8', '#8af0dc', '#9cf07c'] : [])], { fuerza: 1.5 });
    { const [a, b] = enPantalla(boca()); monedas([a, b], () => [a + azar(-innerWidth / 2, innerWidth / 2), innerHeight + 40], 10 + 8 * P.length, () => {}); }
    para = S.ruleta(tiras[tiras.length - 1].sale + tiras[tiras.length - 1].dura, malo); let quedan = tiras.length, trueno = .9;
    await hasta('luz', q => {
      if (q > trueno) { trueno += azar(.7, 1.3); relampago([azar(W * .1, W * .9), H]); }
      let corre = false; for (const r of tiras) { if (r.ya) continue; const k = tope((q - r.sale) / r.dura); if (k <= 0) continue; r.h.classList.add('gi'); if (k < 1) { const v = (k < .6 ? k * 1.32 : .792 + (1 - (1 - (k - .6) / .4) ** 2.3) * .208) * r.n; r.t.style.transform = `translateY(${-v * 100}%)`; if ((v | 0) !== r.va) { r.va = v | 0; corre ||= r; } continue; }
        acaba(r); quedan--; const i = tiras.indexOf(r), b = r.h.getBoundingClientRect(); S.encaja(i, !quedan); golpe = Math.max(golpe, quedan ? .4 : 1); confeti(b.left + b.width / 2, b.top + b.height * .35, quedan ? 24 : 60, [premios[i].color, '#ffffff', '#ffe08a'], { fuerza: quedan ? .8 : 1.2 }); }
      if (corre && t - son > .05) { son = t; S.pasa(corre.va / corre.n); } return !quedan && q > 0;
    });
    para?.(); para = null; suelta(); veloz = 1; e.classList.add('todo'); S.fanfarria(gala); late(H2, 'gr'); if (gala) for (const ms of [0, 500]) setTimeout(() => vivo && confeti(0, 0, 70, ['#ffd45a', '#ff9ad8', '#8af0dc', '#ffffff'], { lluvia: true }), ms);
  }
  e.classList.add('todo'); let calla; await Promise.race([espera(fija ? 3500 : 2300), new Promise(r => { calla = alTocar(ui, r, 350); })]); calla(); e.classList.add('fondo'); // Detrás de las cartas que haya que elegir
  return { cierra() { e.classList.add('out'); setTimeout(() => { vivo = false; e.remove(); }, 320); } };
}

// ---------- las cartas de una ventaja: el dibujo de cada una gira como en la ruleta antes de pararse. m: la ventana recién abierta; adornos: dibujos que pasan. Un toque o una tecla las para; ese toque no elige nada
export function repartoCartas(ui, m, adornos) {
  const C = [...m.querySelectorAll('.card')]; if (quieto() || !C.length || adornos.length < 2) return; const elige = ui.key, dura = i => .5 + i * .26, L = C.map((c, i) => { const d = c.querySelector(':scope>.ic,:scope>.art,:scope>.hal'); if (!d) return null; const v = document.createElement('i'); v.className = 'gira'; v.innerHTML = uno(adornos); d.before(v); c.classList.add('tapa'); return { c, v, i, n: 0, ya: false }; }).filter(Boolean);
  let gira = true, prisa = false; const t0 = performance.now(), cae = r => { r.ya = true; r.v.remove(); r.c.classList.remove('tapa'); r.c.classList.add('sale'); S.encaja(r.i, r === L[L.length - 1]); const b = r.c.getBoundingClientRect(); confeti(b.left + b.width / 2, b.top + 50, 18, ['#ffe08a', '#ffffff', '#ffb35c', '#8af0dc'], { fuerza: .7 }); };
  const tecla = () => { prisa = true; }, clic = ev => { if (gira) { ev.stopPropagation(); ev.preventDefault(); prisa = true; } }; ui.key = tecla; m.addEventListener('click', clic, true);
  const paso = ya => { const t = (ya - t0) / 1000; for (const r of L) { if (r.ya) continue; if (prisa || t >= dura(r.i)) cae(r); else if (t / .07 > r.n) { r.n = (t / .07 | 0) + 1; r.v.innerHTML = uno(adornos); if (r === L.find(q => !q.ya)) S.pasa(t / dura(L.length - 1)); } } if (L.some(r => !r.ya)) return requestAnimationFrame(paso); gira = false; m.removeEventListener('click', clic, true); if (ui.key === tecla) ui.key = elige; }; requestAnimationFrame(paso);
}
