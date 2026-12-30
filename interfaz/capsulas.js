// Una máquina de cápsulas, a lo grande: giras la manivela, cae una bola, tiembla, cambia de color y se abre. Dos veces: la primera trae una criatura; la segunda, una pasiva. Estilos, en capsulas.css; sonidos, en audio/premios.js.
// Un toque o una tecla la acelera. Con «menos movimiento» del sistema se ve directamente lo que ha salido. Aquí no se decide nada: llega ya sorteado desde roguelike/camara.js.
import { traje } from '../criaturas/trajes.js';
import { alTocar, confeti, espera, late, pon, PX, quieto } from './festejos.js';
import { icon, TC, TN } from './icons.js';
import { fullPortrait } from '../criaturas/actor.js';
import * as S from '../audio/premios.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), azar = (a, b) => a + Math.random() * (b - a), tope = v => Math.max(0, Math.min(1, v));
const ROSA = '#ff8ac8', TINTA = '#160c1e';
// Bola de cápsula: media de color, media clara y la raya en medio. giro en radianes
function bola(x, cx, cy, r, c, giro = 0, abre = 0) {
  for (const [q, k] of [[c, 0], ['#f6f0ff', 1]]) { x.save(); x.translate(Math.round(cx), Math.round(cy)); x.rotate(giro); x.translate(0, (k ? 1 : -1) * abre); x.fillStyle = TINTA; x.beginPath(); x.arc(0, 0, r + 1, k ? 0 : Math.PI, k ? Math.PI : Math.PI * 2); x.fill(); x.fillStyle = q; x.beginPath(); x.arc(0, 0, r, k ? 0 : Math.PI, k ? Math.PI : Math.PI * 2); x.fill(); if (!k) { x.fillStyle = '#ffffffb0'; x.fillRect(-r * .5, -r * .7, Math.max(1, r * .3), Math.max(1, r * .22)); } x.fillStyle = TINTA; x.fillRect(-r, k ? 0 : -1, r * 2, 1); x.restore(); }
}
// c: la criatura; rango: el suyo, { nombre, color }; rangos: los que podían salir, de los que son las bolas de dentro; pasiva: { nombre, texto, icono, color }
export async function escenaCapsulas(g, { c, rango, rangos, pasiva }) {
  const fija = quieto(), tiembla = g.gfx.sacude ?? 1, D = g.D.criaturas[c.id];
  const e = pon('gacha', `<canvas></canvas><h2>¡Elige una cápsula!</h2><div class="pr"></div><p class="sg"></p>`), cv = e.querySelector('canvas'), x = cv.getContext('2d'), H2 = e.querySelector('h2'), pr = e.querySelector('.pr'), sg = e.querySelector('.sg'); document.body.append(e); g.ui.tip('');
  let W = 0, H = 0, vivo = true, veloz = 1, t = 0, fase = 'reposo', tf = 0, gira = 0, golpe = 0, blanco = 0, tono = ROSA, mira = null, n = 0;
  const B = Array.from({ length: 19 }, (_, i) => ({ x: azar(-20, 20), y: azar(-10, 18), vx: 0, vy: 0, c: i % 5 ? rangos[i % rangos.length].color : ROSA, g: azar(0, 6) })), esc2 = () => Math.max(1, Math.min(2.5, Math.floor((H - 34) / 118 * 4) / 4)), base = () => [W / 2 | 0, H - 13 - 50 * esc2() | 0]; // que quepa entre el título y el aviso de abajo
  const mueve = dt => { const fuerza = fase === 'gira' ? 1 : 0; for (const b of B) { b.vy += 160 * dt; if (fuerza) { b.vx += azar(-900, 900) * dt; b.vy += azar(-1300, 500) * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.g += b.vx * dt * .1; b.vx *= Math.exp(-2 * dt); const r = Math.hypot(b.x, b.y); if (r > 24) { const nx = b.x / r, ny = b.y / r, v = b.vx * nx + b.vy * ny; b.x = nx * 24; b.y = ny * 24; if (v > 0) { b.vx -= nx * v * 1.4; b.vy -= ny * v * 1.4; } } } for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 11) { const k = (11 - d) / d / 2; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } } };
  const maquina = s => {
    const [cx, cy] = base(), q = fase === 'gira' ? azar(-1.5, 1.5) * tiembla : 0; x.save(); x.translate(Math.round(cx + q), Math.round(cy)); x.scale(s, s); const r = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(X, Y, w, h); };
    x.fillStyle = '#05020a90'; x.beginPath(); x.ellipse(0, 50, 34, 5, 0, 0, 7); x.fill();
    x.fillStyle = TINTA; x.beginPath(); x.arc(0, -24, 34, 0, 7); x.fill(); x.fillStyle = '#2c3a6a'; x.beginPath(); x.arc(0, -24, 32, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(0, -24, 32, 0, 7); x.clip(); for (const b of B) bola(x, b.x, b.y - 24, 5, b.c, b.g); x.restore();
    x.strokeStyle = '#bfe4ff'; x.lineWidth = 1; x.beginPath(); x.arc(0, -24, 31, 0, 7); x.stroke(); r('#ffffff70', -21, -44, 4, 9); r('#ffffff50', -16, -49, 6, 3);
    r(TINTA, -31, 2, 62, 47); r('#c84a86', -30, 3, 60, 45); r('#ff86ba', -30, 3, 60, 4); r('#93306a', -30, 42, 60, 6); r('#ffd86a', -30, 8, 60, 2); r(TINTA, -9, -62, 18, 7); r('#c84a86', -8, -61, 16, 6);
    r(TINTA, -24, 26, 21, 17); r('#3a1430', -23, 27, 19, 15); r('#6a2450', -23, 27, 19, 3); // por donde sale
    x.save(); x.translate(13, 26); x.fillStyle = TINTA; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.fill(); x.fillStyle = '#f6e6b0'; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fill(); x.rotate(gira); r('#b8863a', -9, -2, 18, 4); r(TINTA, -2, -2, 4, 4); x.restore(); r('#ffffff', -26, 13, 14, 8); r('#c84a86', -24, 15, 10, 1); r('#c84a86', -24, 18, 7, 1); x.restore();
  };
  const pinta = dt => {
    const w = Math.ceil(innerWidth / PX), h = Math.ceil(innerHeight / PX); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; } else x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false; golpe = Math.max(0, golpe - dt * 3); blanco = Math.max(0, blanco - dt * 2.4); if (fase === 'gira') gira += dt * 9; mueve(dt);
    const s = esc2(), [cx, cy] = base(), q = golpe * 6 * tiembla; x.save(); x.translate(azar(-q, q) | 0, azar(-q, q) | 0);
    const rayos = (X, Y, k) => { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = t * .4 + i / 12 * 6.283, R = Math.hypot(W, H) * .6, G = x.createRadialGradient(X, Y, 2, X, Y, R); G.addColorStop(0, i % 2 ? tono : '#ffffff'); G.addColorStop(1, 'transparent'); x.globalAlpha = k * .5; x.fillStyle = G; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a - .1) * R, Y + Math.sin(a - .1) * R); x.lineTo(X + Math.cos(a + .1) * R, Y + Math.sin(a + .1) * R); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
    if (fase === 'reposo' || fase === 'gira') maquina(s);
    if (fase === 'cae') { maquina(s); const k = tope(tf / .8), Y = 34 + Math.abs(Math.cos(k * 7.8)) * -16 * (1 - k); bola(x, cx + (-13 + k * -30) * s, cy + (Y + k * 10) * s, 7 * s, tono, -k * 7); }
    if (fase === 'tiembla' || fase === 'abre') { const k = fase === 'abre' ? 1 : tope(tf / 1.9), z = 7 + 13 * tope(tf * 3) * 1 || 20, R = (fase === 'abre' ? 20 : z) * s, Y = H * .44; rayos(W / 2, Y, .25 + k * .75); const late2 = Math.sin(tf * 22) * Math.max(0, Math.sin(tf * 5)) * .35 * (.4 + k); if (fase === 'tiembla') bola(x, W / 2 + late2 * 9 * tiembla, Y - Math.abs(Math.sin(tf * 5)) * 7 * k, R, tono, late2); else { const a = tope(tf / .5); x.globalAlpha = 1 - a; bola(x, W / 2, Y, R, tono, 0, a * 60 * s); x.globalAlpha = 1; } }
    if (fase === 'premio') rayos(W / 2, H * .4, .8); x.restore(); if (blanco > 0) { x.fillStyle = `rgba(255,248,255,${Math.min(.95, blanco)})`; x.fillRect(0, 0, W, H); }
  };
  let antes = performance.now(); const cuadro = ya => { if (!vivo) return; const dt = Math.min(.05, Math.max(.001, (ya - antes) / 1000)); antes = ya; t += dt; tf += dt * veloz; pinta(dt); mira?.(); requestAnimationFrame(cuadro); }; requestAnimationFrame(cuadro);
  const hasta = (f, d) => new Promise(ok => { fase = f; tf = 0; mira = () => { if (tf >= d) { mira = null; ok(); } }; }), toque = (ms = 0) => new Promise(r => { const q = alTocar(g.ui, () => { q(); r(); }, 350); if (ms) setTimeout(() => { q(); r(); }, ms); });
  const saca = async (bola, html, color, gala) => {
    n++; H2.textContent = n > 1 ? '¡Y otra más!' : 'Una máquina de cápsulas'; sg.textContent = 'Toca para girar la manivela'; pr.innerHTML = ''; e.classList.remove('sale'); fase = 'reposo'; await toque(); sg.textContent = ''; H2.textContent = '';
    if (!fija) { tono = bola; veloz = 1; const q = alTocar(g.ui, () => { veloz = 3; }, 400); S.ruleta?.(1); await hasta('gira', 1.05); S.caeCofre(); await hasta('cae', .95); S.carga(1.7); let k = 0; const p = hasta('tiembla', 1.9), paso = setInterval(() => { const i = Math.min(3, Math.floor(tf / 1.9 * 4)); if (i > k) { k = i; S.escalon(i); golpe = .5; } }, 30); await p; clearInterval(paso); blanco = 1; golpe = 1; S.abreCofre(3, false); await hasta('abre', .32); q(); }
    tono = bola; fase = 'premio'; tf = 0; pr.innerHTML = html; pr.style.setProperty('--c', color); e.classList.add('sale'); S.fanfarria(gala); const R = pr.getBoundingClientRect(), p = [R.left + R.width / 2, R.top + R.height * .35]; confeti(...p, 170, [color, '#ffe08a', '#ffffff', '#ff9ad8'], { fuerza: 1.4 }); late(pr, 'late'); sg.textContent = 'Toca para seguir'; await espera(fija ? 0 : 500); await toque(12000);
  };
  const finas = Object.values(c.ivs || {}).filter(v => v >= g.D.genes.ivMax).length;
  await saca(rango.color, `<img src="${fullPortrait(traje(c))}" alt=""><small class="rg">${esc(rango.nombre)}</small><b>${esc(D.nombre)}</b><p>${c.tipos.map(k => `<span style="--t:${TC[k]}">${icon(k, TC[k], 2)}${esc(TN[k])}</span>`).join('')}</p><p>Nivel ${c.nivel}, con ${finas} genes perfectos</p>`, rango.color, true);
  await saca(ROSA, `<i>${icon(pasiva.icono, pasiva.color, 8)}</i><small>Pasiva para esta partida</small><b>${pasiva.nombre}</b><p>${pasiva.texto}</p>`, pasiva.color, true);
  vivo = false; e.classList.add('out'); await espera(260); e.remove();
}
