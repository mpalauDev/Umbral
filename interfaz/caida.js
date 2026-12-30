// El final de la partida, en dos tiempos: la muerte (escenaMuerte) y, al aceptarla, el recuento de todo lo ganado (escenaBotin). Estilos, en caida.css; sonidos, en audio/premios.js; qué barras salen, en roguelike/metas.js.
// Un toque o una tecla lo acelera. Con «menos movimiento» del sistema se ve directamente el resultado.
import { traje } from '../criaturas/trajes.js';
import { icon } from './icons.js';
import { vuelveMusica, snd } from '../audio/audio.js';
import { BACK, RIGHT, UP } from '../render/gfx.js';
import { alTocar, confeti, espera, late, monedas, particula, pon, PX, quieto } from './festejos.js';
import * as S from '../audio/premios.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), azar = (a, b) => a + Math.random() * (b - a), tope = v => Math.max(0, Math.min(1, v)), suave = v => (v = tope(v)) * v * (3 - 2 * v), pct = (v, m) => `${m ? Math.round(v / m * 1000) / 10 : 0}%`;
// Reloj de una escena: anda(d, f) llama a f(0..1) durante d segundos; con prisa va más rápido
function reloj() {
  const q = { veloz: quieto() ? 1e4 : 1, prisa(k = 6) { q.veloz = Math.max(q.veloz, k); } };
  q.anda = (d, f = () => {}) => new Promise(ok => { let t = 0, antes = performance.now(); f(0); const paso = ya => { t += Math.min(.05, Math.max(.001, (ya - antes) / 1000)) * q.veloz; antes = ya; f(tope(t / d)); if (t < d) requestAnimationFrame(paso); else ok(); }; requestAnimationFrame(paso); });
  return q;
}
// Espera al botón de la escena, con el dedo, el ratón o el teclado
function pulsa(ui, b) { return new Promise(ok => { let ya = false; const va = () => { if (ya) return; ya = true; ui.key = null; b.disabled = true; snd('ui_confirmar'); ok(); }; b.onclick = va; b.onpointerenter = () => snd('ui_mover'); ui.key = k => { if (['Enter', ' ', '1'].includes(k)) va(); }; b.focus({ preventScroll: true }); }); }

// ---------- partículas: ceniza que cae y brillos de cuatro puntas
function pavesas(viva) {
  if (quieto()) return; for (let i = 0; i < 46; i++) { const q = { x: azar(0, innerWidth) / PX, y: azar(-innerHeight, innerHeight * .3) / PX, v: azar(9, 24), g: azar(.6, 1.8), s: Math.random() < .3 ? 2 : 1 }, c = ['#6a5a78', '#8a7a98', '#4a3a58', '#b06a4a'][i % 4]; let t = azar(0, 6); particula((dt, x) => { t += dt; q.y += q.v * dt; q.x += Math.sin(t * q.g) * 9 * dt; if (q.y > innerHeight / PX) { if (!viva()) return false; q.y = -3; q.x = azar(0, innerWidth) / PX; } if (!viva()) return false; x.fillStyle = c; x.fillRect(q.x | 0, q.y | 0, q.s, q.s); return true; }); }
}
function brillo(x, y, c, s = 3, espera = 0) {
  let t = -espera; const d = azar(.35, .6); particula((dt, X) => { t += dt; if (t < 0) return true; const k = t / d; if (k >= 1) return false; const r = Math.round(Math.sin(k * Math.PI) * s), a = x / PX | 0, b = y / PX | 0; X.fillStyle = c; X.fillRect(a - r, b, r * 2 + 1, 1); X.fillRect(a, b - r, 1, r * 2 + 1); X.fillStyle = '#fff'; if (r > 1) X.fillRect(a - 1, b - 1, 3, 3); return true; });
}
const ALMA = [.5, .95, 1.05];
const ORO = ['#ffe08a', '#ffffff', '#ffc94a', '#8af0dc'];
// Brillos repartidos por el borde de un elemento
function brillos(e, n, C = ORO) { if (quieto()) return; const r = e.getBoundingClientRect(); for (let i = 0; i < n; i++) brillo(r.left + azar(-6, r.width + 6), Math.random() < .5 ? r.top + azar(-8, 8) : r.bottom + azar(-8, 8), C[i % C.length], azar(2, 5) | 0, azar(0, .45)); }

// ---------- la muerte. por: quién te ha vencido; donde: «planta 2 de 8»
export async function escenaMuerte(g, { por, causa, donde }) {
  const ui = g.ui, G = g.gfx, h = g.hero, R = reloj(), C0 = g.lamp.c.slice(), z0 = G.zoom, d0 = G.dim, t0 = G.target.clone(), L = 'Has muerto', EQ = g.team, giro = h.rotation.y; let viva = true;
  ui.tip(''); ui.hasModal = true; document.body.classList.add('muerte'); g.mode = 'trans'; g.heroSpd = 0;
  const e = pon('cai', `<h2 aria-label="${L}">${[...L].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h2><div class="ab"><p class="po">${por ? `Te ha vencido <b>${esc(por)}</b>, en la ${esc(donde)}` : causa ? `${esc(causa)}, en la ${esc(donde)}` : `Has caído en la ${esc(donde)}`}</p><div class="eq">${EQ.map((c, i) => `<span style="--i:${i}"><img src="${ui.pt(traje(c))}" alt="${esc(c.nombre)}"></span>`).join('')}</div><button class="go" disabled>Vale, he muerto</button></div>`);
  document.body.append(e); const suelta = alTocar(ui, () => R.prisa(4), 500);
  // El golpe: destello rojo, sacudida y todo se queda sin color
  const pecho = () => h.position.clone().setY(1); S.mazazo(); g.slow(.3, .5); G.flash = .8; G.flashC = [.9, .12, .16]; G.shake = .4; G.ab = 2.5; G.shock = { t: 0, p: pecho(), a: 9 }; g.fx.burst(pecho(), 50, 'sangre', 4, { up: 1 });
  let a = Math.atan2(-BACK.x, -BACK.z) - giro; a = Math.atan2(Math.sin(a), Math.cos(a)); const mira = h.position.clone().addScaledVector(UP, innerHeight < 520 ? 0 : .3).addScaledVector(RIGHT, .7), zz = G.zB * 1.55;
  G.wipeAt = h.position.clone().setY(.5); let cae = false, humo = 0;
  await R.anda(2.5, t => {
    const s = t * 2.5, k = suave(s / 1.5); G.target.lerpVectors(t0, mira, k); G.zoom = z0 + (zz - z0) * k; G.sat = 1.08 - .86 * suave(s / .5); h.rotation.y = giro + a * suave(s / .8);
    // De rodillas, aguanta un momento y se desploma. El farol parpadea y se apaga al tocar el suelo
    g.cae = s < 1.15 ? .5 * suave((s - .25) / .6) : .5 + .5 * tope((s - 1.15) / .42) ** 2; const luz = s < 1.55 ? 1 - .45 * suave(s / 1.2) - (Math.sin(s * 37) > .55 ? .35 : 0) : Math.max(0, 1 - (s - 1.55) / .5) * (Math.sin(s * 60) > 0 ? .5 : .15); const ve = suave((s - 1.9) / .6); g.lamp.c = C0.map((v, i) => v * luz + ALMA[i] * ve); g.lampMul = 1 - .75 * suave((s - .6) / 1.4); G.dim = d0 + (.6 - d0) * suave(s / 2); // apagado, solo queda un resto de luz fría sobre el cuerpo
    G.wipe = 1 - .62 * suave((s - .7) / 1.5);
    if (!cae && s > 1.57) { cae = true; S.desplome(); G.shake = .22; const p = h.position.clone().setY(.15); g.fx.burst(p, 34, 'polvo', 2.6, { up: .6 }); g.fx.ring(p, 1.6, 'polvo'); }
    if (s > 1.7 && s - humo > .05) { humo = s; const p = g.lampPos(); g.fx.p(p.x, p.y + .2, p.z, { vy: .9, l: 1.6, s: 3, s2: 5, ramp: 'polvo', sw: 1.2, fade: 1 }); }
  });
  G.wipe = .38; e.classList.add('sal'); pavesas(() => viva);
  // Las letras se encienden como faroles y se van apagando una a una. Después cae el equipo
  await R.anda(1.35, (n => t => { while (n < L.length && t * 1.35 > n * .075) { if (L[n] !== ' ') S.letra(n); n++; } })(0));
  S.soplo(); e.classList.add('frio'); const alma = h.position.clone().setY(.4), sp = setInterval(() => { if (!viva || quieto() || document.hidden) return; g.fx.p(alma.x + azar(-.2, .2), alma.y, alma.z + azar(-.2, .2), { vy: azar(.5, 1), l: 2.4, s: 3, s2: 1, ramp: 'vinculo', sw: 1.6, fade: 1 }); }, 110);
  await R.anda(.35); e.classList.add('eqv'); await R.anda(.25 + EQ.length * .16, (n => t => { while (n < EQ.length && t > n / EQ.length) S.toc(n++); })(0));
  suelta(); const b = e.querySelector('.go'); b.disabled = false; e.classList.add('listo'); await pulsa(ui, b);
  // Al aceptarlo, lo que queda de luz sube y la pantalla se cierra
  viva = false; clearInterval(sp); e.classList.add('out'); S.alma(); g.fx.burst(alma, 40, 'vinculo', 2.4, { up: 3, l: 1.2 }); await R.anda(.55, t => { G.wipe = .38 * (1 - suave(t)); }); e.remove(); ui.hasModal = false; document.body.classList.remove('muerte');
}

// ---------- todo lo ganado. ceniza: { gana, antes, ahora }; cifras: [[valor, nombre]]; metas: las barras de roguelike/metas.js; especies: [{ id, n, total, nat, meta }]; notas: frases sueltas
export async function escenaBotin(g, { titulo, frase, record, ceniza, cifras, metas, especies, notas, boton = 'Volver al Refugio' }) {
  const ui = g.ui, D = g.D, R = reloj(), num = v => typeof v === 'number', fila = (m, cl, img) => `<div class="mt ${cl}" ${m.marca ? `style="--m:${pct(m.marca, m.max)}"` : ''}>${img}<b>${esc(m.nombre)}</b><em>${m.de}/${m.max}</em><span>${esc(m.dice)}</span><div class="ba ${m.marca ? 'mk' : ''}"><s style="width:${pct(m.de, m.max)}"></s></div><u>${esc(m.sello || '¡Conseguido!')}</u><i class="br"></i></div>`;
  const e = pon('bot', `<div class="ray"></div><div class="ray dos"></div><div class="in"><h2>${esc(titulo)}</h2>${frase ? `<p class="fr">${esc(frase)}</p>` : ''}${record ? `<p class="re"><b>${esc(record)}</b></p>` : ''}<div class="cu">${icon('ceniza', '#ffc94a', 6)}<b>+0</b></div><p class="ti">Tienes <b>${ceniza.antes}</b> de ceniza para gastar en la Fragua</p>
<div class="su">${cifras.map(([v, n]) => `<span><b>${num(v) ? 0 : v}</b>${n}</span>`).join('')}</div>${metas.length ? `<h3>Tus tareas</h3><div class="ms">${metas.map(m => fila(m, '', `<i class="ico">${icon(m.icono || 'sube', '#ffd45a', 3)}</i>`)).join('')}</div>` : ''}${especies.length ? `<h3>Caramelos</h3><div class="ms ca">${especies.map(f => { const q = f.meta, n = q && (q.t === 'ataque' ? D.ataques : D.habilidades)?.[q.id]?.nombre; return `<div class="mt ${q ? '' : 'sin'}"><img src="${ui.pt(f.id)}" alt=""><b>${esc(D.criaturas[f.id].nombre)}</b><em class="cr">${icon('caramelo', '#ff9ac0', 2)}<k>+0</k></em><span>${q ? `${q.de}/${q.max} para ${esc(n || 'lo siguiente')}` : `Tienes ${f.total}`}</span><div class="ba"><s style="width:${q ? pct(q.de, q.max) : 0}"></s></div><u>¡Ya te llega!</u>${f.nat.map(k => `<span class="na">Naturaleza ${esc(D.naturalezas[k].nombre.toLowerCase())} desbloqueada</span>`).join('')}<i class="br"></i></div>`; }).join('')}</div>${especies.some(f => g.prog.alcanza(f.id)) ? '<p class="nt">Gasta los caramelos en el Umbrario del Refugio</p>' : ''}` : ''}${notas.map(t => `<p class="lo">${esc(t)}</p>`).join('')}<button class="go" disabled>${boton}</button></div>`);
  ui.hasModal = true; document.body.append(e); vuelveMusica(); const $ = s => e.querySelector(s), dentro = $('.in'), suelta = alTocar(ui, () => R.prisa(), 400), medio = q => { const r = q.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const ve = q => { if (dentro.scrollHeight > dentro.clientHeight + 4) { const r = q.getBoundingClientRect(); dentro.scrollTo({ top: dentro.scrollTop + r.top + r.height / 2 - innerHeight / 2, behavior: R.veloz > 1 ? 'auto' : 'smooth' }); } };
  S.fanfarria(!!record); confeti(innerWidth / 2, innerHeight * .2, record ? 130 : 80, ORO, { fuerza: 1.4 }); await R.anda(.55); if (record) { brillos($('.re'), 14); await R.anda(.25); }
  // La ceniza: monedas que suben a la cuenta
  const cu = $('.cu'), cb = cu.querySelector('b'), ti = $('.ti b'), n = quieto() || !ceniza.gana ? 0 : Math.min(34, 8 + ceniza.gana), van = k => { cb.textContent = `+${Math.round(ceniza.gana * k)}`; ti.textContent = Math.round(ceniza.antes + (ceniza.ahora - ceniza.antes) * k); late(cu); };
  if (n) { const m = monedas([innerWidth / 2, innerHeight * .72], () => { const r = cu.getBoundingClientRect(); return [r.left + 24, r.top + r.height / 2]; }, n, i => { S.moneda(i); van((i + 1) / n); }); let vivo = true; m.fin.then(() => { vivo = false; }); R.anda(9, () => { if (vivo && R.veloz > 1) m.prisa(); }); await m.fin; S.caja(); brillos(cu, 16); } else van(1);
  await R.anda(.2);
  // Las cifras, una a una
  const su = [...e.querySelectorAll('.su span')]; for (const [i, q] of su.entries()) { q.classList.add('sal'); S.toc(i, 1); const [v] = cifras[i]; if (num(v)) { const b = q.firstElementChild; R.anda(.35, t => { b.textContent = Math.round(v * t); }); } if (v) brillos(q, 3); await R.anda(.11); }
  await R.anda(.25);
  // Una barra: se llena, suelta chispas por la punta y, si se completa, estalla
  const llena = async (q, m, d, i, alir) => {
    ve(q); q.classList.add('sal'); if (!m) { await R.anda(.16, alir); return; } const s = q.querySelector('s'), ba = s.parentNode; let son = 0; await R.anda(.14); q.classList.add('va');
    if (m.a > m.de) await R.anda(d, t => { const k = 1 - (1 - t) ** 2, v = m.de + (m.a - m.de) * k; s.style.width = pct(v, m.max); alir?.(k, v); const ya = performance.now(); if (t < 1 && ya - son > 50) { son = ya; S.tic(v / m.max); const r = ba.getBoundingClientRect(); if (!quieto()) brillo(r.left + r.width * v / m.max, r.top + azar(0, r.height), ORO[son % 4 | 0], 2 + Math.random() * 2 | 0); } }); else alir?.(1, m.a);
    q.classList.remove('va'); if (m.hecha) { q.classList.add('ok'); late(q, 'pum'); S.nivel(i); brillos(q, 12); confeti(...medio(q), 34, ORO, { fuerza: .9 }); await R.anda(.34); }
  };
  const F = [...e.querySelectorAll('.ms:not(.ca) .mt')]; let logro = 0; for (const [i, q] of F.entries()) { const m = metas[i], c = q.querySelector('em'); await llena(q, m, .5 + .5 * (m.a - m.de) / m.max, m.hecha ? logro++ : 0, (k, v) => { c.textContent = `${Math.round(v)}/${m.max}`; }); await R.anda(.08); }
  const P = [...e.querySelectorAll('.ca .mt')]; for (const [i, q] of P.entries()) { const f = especies[i], m = f.meta, c = q.querySelector('k'), t = q.querySelector('span'), x = t.textContent.replace(/^\d+/, ''); await llena(q, m, .4, m?.hecha ? logro++ : 0, (k, v) => { c.textContent = `+${Math.round(f.n * k)}`; if (m) t.textContent = Math.round(v) + x; }); }
  // Remate: lluvia de confeti y a por otra
  suelta(); e.classList.add('fin'); const b = $('.go'); b.disabled = false; ve(b); S.caja(); if (!quieto()) { confeti(0, 0, 90, ORO, { lluvia: true }); brillos(b, 10); } const chis = setInterval(() => { if (quieto() || document.hidden) return; const L = [...e.querySelectorAll('.mt.ok,.cu,.re')], q = L[Math.random() * L.length | 0]; if (q) brillos(q, 2); }, 420);
  await pulsa(ui, b); clearInterval(chis); e.classList.add('out'); await espera(240); e.remove(); ui.hasModal = false;
}
