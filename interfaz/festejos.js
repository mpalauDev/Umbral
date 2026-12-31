// Los premios de la partida, a lo grande: ceniza al ganar, experiencia y niveles, y la criatura que acabas de capturar. Estilos, en festejos.css; sonidos, en audio/premios.js.
// Todas las escenas se aceleran o se saltan con un toque o una tecla, y respetan «menos movimiento» del sistema.
import { traje } from '../criaturas/trajes.js';
import { icon, TC, TN } from './icons.js';
import { fullPortrait } from '../criaturas/actor.js';
import { vuelveMusica } from '../audio/audio.js';
import * as S from '../audio/premios.js';
import { estrellas } from './destello.js';

export const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches, pon = (c, h) => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
const azar = (a, b) => a + Math.random() * (b - a);
export const espera = ms => new Promise(r => setTimeout(r, ms));
// Un toque o una tecla llama a f. Devuelve cómo dejar de escuchar. Los primeros milisegundos no cuentan: suelen ser del toque anterior
export function alTocar(ui, f, desde = 300) {
  const t0 = performance.now(), va = () => { if (performance.now() - t0 > desde) f(); }; ui.key = va; addEventListener('pointerdown', va);
  return () => { if (ui.key === va) ui.key = null; removeEventListener('pointerdown', va); };
}

// ---------- capa de píxeles por encima de la interfaz: monedas y confeti
export const PX = 3;
const FALTA = ['.....', '#6b3a12', '#ffc94a', '#fff3b0', '#d98a24'];
const CARAS = ['..1111111..|.122222221.|12333222241|12322122241|12322112241|12221112241|12221112241|12222122241|12222222441|.122244441.|..1111111..', '..11111..|.1222221.|123322241|123212241|122112241|122112241|122212241|122222441|.1224441.|..11111..', '..111..|.12221.|1232241|1232241|1222241|1222241|1222241|.12441.|..111..', '.11.|1231|1231|1231|1221|1221|1241|1241|.11.'].map(f => f.split('|'));
let lienzo, cx, vivas = [], corre = false, sellos, tanda = 0; // al cambiar la tanda, el confeti que quede se deshace
function pinta() {
  if (lienzo) return; lienzo = document.createElement('canvas'); lienzo.id = 'fes'; document.body.append(lienzo); cx = lienzo.getContext('2d');
  sellos = CARAS.map(F => { const c = document.createElement('canvas'); c.width = F[0].length; c.height = F.length; const x = c.getContext('2d'); F.forEach((l, j) => [...l].forEach((q, i) => { if (q !== '.') { x.fillStyle = FALTA[q]; x.fillRect(i, j, 1, 1); } })); return c; });
}
function anima() {
  if (corre) return; corre = true; let antes = performance.now();
  const paso = t => {
    const dt = Math.min(.05, (t - antes) / 1000), W = Math.ceil(innerWidth / PX), H = Math.ceil(innerHeight / PX); antes = t; if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; } else cx.clearRect(0, 0, W, H);
    vivas = vivas.filter(p => p(dt)); if (vivas.length) requestAnimationFrame(paso); else { corre = false; cx.clearRect(0, 0, W, H); }
  };
  requestAnimationFrame(paso);
}
// Una partícula suelta: f(dt, contexto) la mueve y la dibuja, en píxeles de PX, y devuelve si sigue viva
export function particula(f) { pinta(); vivas.push(dt => f(dt, cx)); anima(); }
// Confeti desde un punto de la pantalla. Con lluvia, cae desde arriba a todo lo ancho
export function confeti(x, y, n, colores, { fuerza = 1, lluvia = false } = {}) {
  if (quieto()) return; pinta(); for (let i = 0; i < n; i++) {
    const a = azar(0, 6.283), v = azar(40, 190) * fuerza, q = lluvia ? { x: azar(0, innerWidth) / PX, y: azar(-60, -4), vx: azar(-12, 12), vy: azar(30, 80) } : { x: x / PX, y: y / PX, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * fuerza }, c = colores[i % colores.length], s = 1 + (Math.random() * 3 | 0), g = azar(4, 14), vida = azar(.9, 1.9) * (lluvia ? 1.6 : 1), mia = tanda; let t = 0;
    vivas.push(dt => { t += mia === tanda ? dt : dt * 6; q.vx *= Math.exp(-1.6 * dt); q.vy = q.vy * Math.exp(-1.1 * dt) + 150 * dt; q.x += (q.vx + Math.sin(t * g) * 10) * dt; q.y += q.vy * dt; if (t > vida || q.y > innerHeight / PX) return false; if (t > vida * .75 && (t * 24 | 0) % 2) return true; cx.fillStyle = c; cx.fillRect(q.x | 0, q.y | 0, s, Math.max(1, Math.abs(Math.cos(t * g)) * (s + 1) | 0)); return true; });
  } anima();
}
// n monedas saltan de [x, y], botan y vuelan a donde diga hacia(). llega(i): ha entrado la i-ésima. Devuelve { fin, prisa }
export function monedas([x, y], hacia, n, llega) {
  pinta(); let k = 0, veloz = 1, ok; const fin = new Promise(r => { ok = r; });
  for (let i = 0; i < n; i++) {
    const suelo = y / PX + azar(14, 34), sale = .5 + i * Math.min(.06, 1.1 / n) + azar(0, .05), vuelo = azar(.36, .48), giro = azar(9, 16), q = { x: x / PX, y: y / PX, vx: azar(-75, 75), vy: azar(-190, -90) }; let t = 0, de = null;
    vivas.push(dt => {
      dt *= veloz; t += dt; if (t < sale) { q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > suelo && q.vy > 0) { q.y = suelo; q.vy *= -.5; q.vx *= .6; } }
      else { de ??= { ...q, c: azar(-40, 40) }; const u = Math.min(1, (t - sale) / vuelo), e = u * u * (3 - 2 * u) * u ** .4, [hx, hy] = hacia(); q.x = de.x + (hx / PX - de.x) * e + Math.sin(u * Math.PI) * de.c; q.y = de.y + (hy / PX - de.y) * e - Math.sin(u * Math.PI) * 14; if (u >= 1) { llega(k++); if (k === n) ok(); return false; } }
      const s = sellos[[0, 1, 2, 3, 2, 1][(t * giro | 0) % 6]]; cx.drawImage(s, Math.round(q.x - s.width / 2), Math.round(q.y - s.height / 2)); return true;
    });
  } anima(); return { fin, prisa: () => { veloz = 3; } };
}
// Clases que se vuelven a disparar aunque ya estén puestas
export const late = (e, c = 'late') => { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };

// ---------- ganar un combate. filas: [de qué, cuánta]; antes: la que tenías; punto: de dónde saltan; gala: entrenador o jefe
export async function escenaPremio(g, { filas, antes, gana, nombre, gala, punto }) {
  const ui = g.ui, total = filas.reduce((s, f) => s + f[1], 0), bolsa = () => document.querySelector('#bag .cen'), acaba = () => { ui.cenVista = undefined; ui.hud(); };
  if (!total) return acaba();
  document.querySelector('.vic')?.remove();
  const e = gana || gala ? pon(`vic ${gala ? 'gala' : ''}`, `<h2>¡Victoria!</h2>${gala ? `${nombre ? `<p class="de">Has vencido a ${nombre}</p>` : ''}<div class="cu">${icon('ceniza', '#ffc94a', 6)}<b>+0</b></div><div class="fi">${filas.map(([t, n], i) => `<span style="--i:${i}">${t} <b>+${n}</b></span>`).join('')}</div><p class="ti">Ya tienes <b>${antes}</b> de ceniza para gastar en la tienda</p>` : `<p class="de">+${total} de ceniza</p>`}`) : null;
  if (e) { document.body.append(e); if (gala) { const [x, y] = g.gfx.project(punto); confeti(x, y, 70, ['#ffd45a', '#fff3c0', '#ff9a4a', '#8af0dc']); g.gfx.shake = Math.max(g.gfx.shake || 0, .14); } }
  const cuenta = e?.querySelector('.cu b'), tengo = e?.querySelector('.ti b'), n = quieto() ? 0 : gala ? Math.min(40, 14 + total) : Math.min(10, 4 + total);
  const pinta = k => { const v = Math.round(total * k); ui.cenVista = antes + v; const b = bolsa(); if (b) { b.lastElementChild.textContent = antes + v; late(b); } if (cuenta) { cuenta.textContent = `+${v}`; late(cuenta.parentNode); } if (tengo) tengo.textContent = antes + v; };
  const quita = () => { e?.classList.add('out'); setTimeout(() => e?.remove(), 260); };
  if (n) {
    if (gala) await espera(260);
    const m = monedas(g.gfx.project(punto), () => { const r = bolsa()?.getBoundingClientRect(); return r?.width ? [r.left + 12, r.top + r.height / 2] : [innerWidth / 2, 20]; }, n, i => { S.moneda(i); pinta((i + 1) / n); }), suelta = gala ? alTocar(ui, m.prisa) : null;
    await m.fin; suelta?.();
  } else pinta(1);
  if (gala || !n) S.caja(); acaba(); if (!gala) { setTimeout(quita, 500); return; }
  e.classList.add('ya'); let suelta; await Promise.race([espera(1500), new Promise(r => { suelta = alTocar(ui, r, 150); })]); suelta(); quita();
}

// ---------- experiencia. L: [{ c, antes: copia de c sin subir, exp0 y exp: barra al empezar y al acabar (0 a 1), sube: niveles, nuevos: ataques }]. car: caramelos, [[especie, cuántos]]. alSubir(fila): se llama al subir cada nivel
const SUBEN = [['vidaMax', 'Vida'], ['atk', 'Ataque'], ['defBase', 'Defensa'], ['ate', 'Atq. esp.'], ['dfe', 'Def. esp.'], ['vel', 'Velocidad']];
export async function escenaExp(ui, L, car = [], alSubir) {
  document.querySelector('.fex')?.remove(); if (!L.length) return; const D = ui.g.D, g = ui.g.gfx, pct = v => `${Math.round(v * 100)}%`;
  const e = pon('fex', `<h2>¡Subida de nivel!</h2><div class="fl">${L.map(f => `<div class="fc"><i class="br"></i><img src="${ui.pt(traje(f.c))}" alt=""><b>${f.c.nombre}</b><span class="nv">Nivel <u>${f.antes.nivel}</u></span><div class="ba"><s style="width:${pct(f.exp0)}"></s></div><small class="xp">+0 exp.</small><div class="es">${f.sube ? SUBEN.map(([k, t]) => [t, Math.round(f.c[k] - f.antes[k])]).filter(q => q[1] > 0).map(([t, n], i) => `<span style="--i:${i}">${t} <b>+${n}</b></span>`).join('') : ''}${f.nuevos.map(a => `<em>¡Aprende ${D.ataques[a].nombre}!</em>`).join('')}</div></div>`).join('')}</div>${car.length ? `<p class="car">${car.map(([id, n]) => `<span><img src="${ui.pt(id)}" alt="${D.criaturas[id].nombre}">${icon('caramelo', '#ff9ac0', 2)}+${n}</span>`).join('')}</p>` : ''}`);
  ui.root.append(e); const C = [...e.querySelectorAll('.fc')], q = L.map((f, i) => ({ f, i, e: C[i], barra: C[i].querySelector('s'), xp: C[i].querySelector('.xp'), num: C[i].querySelector('u'), U: f.sube + f.exp - f.exp0, n: 0, sale: i * .13, dura: .75 + .3 * Math.min(f.sube, 5) })), uno = ui.g.prog.K.partida.expNivel;
  let subidas = 0, prisa = false; const suelta = alTocar(ui, () => { prisa = true; });
  const sube = r => {
    r.n++; r.num.textContent = r.f.antes.nivel + r.n; r.e.classList.add('up'); late(r.e, 'pum'); S.nivel(r.i); if (r.n === r.f.sube) alSubir?.(r.f);
    if (!subidas++) { e.classList.add('up'); g.flash = Math.max(g.flash || 0, .25); g.flashC = [1, .9, .5]; g.shake = Math.max(g.shake || 0, .12); }
    const b = r.e.getBoundingClientRect(); confeti(b.left + b.width / 2, b.top + b.height * .3, 26, ['#ffe08a', '#ffffff', '#9cf07c', TC[r.f.c.tipos[0]]], { fuerza: .8 });
  };
  await new Promise(ok => {
    let t = quieto() ? 99 : -.15, antes = performance.now(), son = 0; const paso = ya => {
      t += Math.min(.05, (ya - antes) / 1000) * (prisa ? 4 : 1); antes = ya; let queda = false, llena = 0;
      for (const r of q) { const k = Math.max(0, Math.min(1, (t - r.sale) / r.dura)), v = r.U * (1 - (1 - k) ** 1.7), total = r.f.exp0 + v; if (k < 1) queda = true; while (r.n < r.f.sube && (k === 1 || total >= r.n + 1)) sube(r); const b = k === 1 ? r.f.exp : Math.min(1, total - r.n); r.barra.style.width = pct(b); r.e.classList.toggle('va', k > 0 && k < 1); if (k > 0 && k < 1) llena = Math.max(llena, b); if (r.U > 0) r.xp.textContent = `+${Math.round(v * uno)} exp.`; }
      if (llena && ya - son > 55) { son = ya; S.tic(llena); } if (queda) requestAnimationFrame(paso); else ok();
    }; requestAnimationFrame(paso);
  });
  suelta(); e.classList.add('fin'); const quita = () => { e.classList.add('out'); setTimeout(() => e.remove(), 250); };
  let calla; await Promise.race([espera(subidas ? 1500 : 500), new Promise(r => { calla = alTocar(ui, r, 150); })]); calla(); setTimeout(quita, subidas ? 500 : 1100);
}

// ---------- captura. c: la criatura; estrena: especie que no tenías; old: la tuya de la misma familia, con la que se funde; mias: tu equipo antes de que entre
export async function escenaCaptura(g, c, { estrena, old, mias }) {
  const ui = g.ui, D = g.D.criaturas[c.id], m = g.marcaDe(c.marca), bri = traje(c) !== c.id, rara = D.rareza !== 'comun' || !!m || bri, gala = estrena || rara, col = m?.color || TC[D.tipos[0]] || '#8af0dc', hueco = !old && mias.length < g.cupo;
  const e = pon(`atra ${rara ? 'rara' : ''} ${bri ? 'bri' : ''} ${c.bola ? 'ini' : 'ini sin'}`, `<div class="ray"></div><div class="ray dos"></div><div class="es"><div class="bo">${c.bola ? ui.dibBola(c.bola, 9) : ''}</div><i class="on"></i><i class="on b"></i><img class="cr" src="${fullPortrait(traje(c))}" alt=""></div><div class="tx"><h2>${bri && c.bola ? '¡Shiny capturado!' : c.bola ? '¡Capturado!' : '¡Se une a ti!'}</h2><b class="no">${D.nombre}</b><p class="ty2"><span>Nivel ${c.nivel}</span>${D.tipos.map(t => `<span style="--t:${TC[t]}">${icon(t, TC[t], 2)}${TN[t]}</span>`).join('')}</p><p class="se">${[estrena && ['¡Especie nueva!', '#ffe08a'], D.rareza !== 'comun' && ['¡Rara!', '#ff9ad8'], traje(c) !== c.id && ['¡Shiny!', '#fff2a0'], m && [m.nombre, m.color]].filter(Boolean).map(([t, k], i) => `<u style="--k:${k};--i:${i}">${t}</u>`).join('')}</p><div class="eq">${mias.map(q => `<span class="${q === old ? 'fu' : ''}"><img src="${ui.pt(traje(q))}" alt=""></span>`).join('')}${hueco ? `<span class="nu"><img src="${ui.pt(traje(c))}" alt=""></span>` : ''}${Array.from({ length: Math.max(0, g.cupo - mias.length - (hueco ? 1 : 0)) }, () => '<span></span>').join('')}</div><p class="di">${old ? `Se funde con ${old.nombre} y lo hace más fuerte` : hueco ? `Entra en tu equipo: ${mias.length + 1} de ${g.cupo}` : 'Tu equipo está completo: ahora eliges quién le deja sitio'}</p></div>`);
  e.style.setProperty('--c', col); document.body.append(e); const CO = [col, '#ffe08a', '#ffffff', '#8af0dc', ...(rara ? ['#ff9ad8', '#ffd45a'] : [])], centro = () => { const r = e.querySelector('.es').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  let abre, suelta; const TENSA = quieto() ? 0 : c.bola ? gala ? 1250 : 850 : 250;
  if (TENSA > 300) { e.style.setProperty('--te', TENSA + 'ms'); S.redoble(TENSA / 1000); } suelta = alTocar(ui, () => abre()); await Promise.race([espera(TENSA), new Promise(r => { abre = r; })]); suelta();
  e.classList.replace('ini', 'ya'); S.fanfarria(gala); if (bri) { S.titilo(); [0, 500, 1200].forEach((t, i) => setTimeout(() => e.isConnected && estrellas(...centro(), 60, i > 1), t)); } confeti(...centro(), gala ? 200 : 120, CO, { fuerza: 1.5 }); g.gfx.shake = .2;
  const T = [setTimeout(() => confeti(...centro(), gala ? 90 : 50, CO, { fuerza: 1.2 }), 650), ...(gala ? [700, 1300, 1900] : [900]).map(ms => setTimeout(() => confeti(0, 0, 60, CO, { lluvia: true }), ms))];
  let fin; suelta = alTocar(ui, () => fin(), 700); await Promise.race([espera(gala ? 4000 : 3000), new Promise(r => { fin = r; })]); suelta(); T.forEach(clearTimeout); tanda++;
  e.classList.add('out'); setTimeout(() => e.remove(), 260); vuelveMusica(); await espera(120);
}
