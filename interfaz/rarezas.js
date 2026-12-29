// OJO, DESTRIPA: cómo salta y qué enseña cada secreto. Reglas y textos, en roguelike/rarezas.js; estilos, en rarezas.css.
// Son métodos de Game (se añaden a su prototipo en game.js). Todo cuelga de pasaRarezas, que se llama al final de cada paso, y no toca el equilibrio: como mucho cae algo de ceniza.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { rng, angDiff } from '../nucleo/util.js';
import { icon } from './icons.js';
import { snd } from '../audio/audio.js';
import { RAREZAS, AZAR, FRASES, VASIJAS, RESPUESTA, rareza, descubre, completas, saludo, figura, oyente, delDia, bajadas } from '../roguelike/rarezas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), una = L => L[Math.random() * L.length | 0], CENIZA = 10;
const pon = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
const tono = (h, k = 1) => [0, 2 / 3, 1 / 3].map(d => k * Math.min(1, Math.max(0, Math.abs(((h + d) % 1) * 6 - 3) - 1)));
const cartel = (chico, grande) => { document.querySelector('.rz')?.remove(); const e = pon('rz', `${icon('ojo', '#ffd45a', 3)}<div><small>${chico}</small><b>${grande}</b></div>`); document.body.append(e); setTimeout(() => e.remove(), 4600); };

export const Rarezas = {
  // Encuentra un secreto. La primera vez lo celebra y regala un poco de ceniza para el Refugio
  halla(id) {
    if (!descubre(this.meta, id)) return false; const n = Object.keys(this.meta.rarezas).length; this.meta.ceniza += CENIZA; cartel(`Rareza ${n}, y ${CENIZA} de ceniza para el Refugio`, rareza(id).nombre); snd('reliquia');
    if (completas(this.meta) && !this.meta.rarezasFin) { this.meta.rarezasFin = 1; this.meta.arcoiris = 1; setTimeout(() => cartel('Las has encontrado todas', 'El Umbral ya no te esconde nada'), 4800); }
    // En el Refugio la cuenta de ceniza está a la vista
    const b = !this.run && this.mode !== 'title' && document.querySelector('#bag span'); if (b?.lastChild) b.lastChild.textContent = this.meta.ceniza; this.save(); return true;
  },
  // Bocadillo que sigue a algo. v: función que da el punto del mundo
  dice(v, texto, seg = 3) { this.rz.voz?.e.remove(); const e = pon('rzd'); e.textContent = texto; document.body.append(e); this.rz.voz = { e, v, t: seg }; },
  diceHeroe(texto, seg) { this.dice(() => this.hero.position.clone().setY(2.5), texto, seg); },

  tecla(k) {
    const id = this.rz.oye(k); if (!id || this.battle) return; const p = this.hero.position;
    if (id === 'clave') { const on = this.meta.arcoiris = this.meta.arcoiris ? 0 : 1; this.save(); if (!on) this.luzFarol(); snd('potenciar'); this.fx.burst(p.clone().setY(1.2), 60, 'luz', 4, { up: 2 }); this.fx.ring(p, 3, 'vinculo'); if (!this.halla(id)) this.diceHeroe(on ? 'La bola vuelve a perder la cabeza' : 'La bola sienta la cabeza'); }
    if (id === 'palabra') { this.rz.apaga = 1.6; this.diceHeroe(this.meta.rarezas?.palabra ? 'Sigue sin pasar nada.' : 'No pasa nada.'); this.halla(id); }
  },
  // Un toque sobre una de las criaturas que te siguen
  acaricia(x, y) {
    if (this.mode !== 'explore' || this.battle) return; const a = this.allies.find(a => { if (!a) return; const q = this.gfx.project(a.mid); return Math.hypot(q[0] - x, q[1] - y) < 42; }); if (!a) return; const m = this.rz.mimo;
    a.squash(1.18, .84); this.fx.burst(a.top, 7, 'hada', 1.4, { g: -1, up: 1, l: .9 }); snd('curar', { gain: .25, rate: 1.3 }); if (m.a !== a || this.time - m.t > 3) { m.a = a; m.n = 0; } m.t = this.time; if (++m.n >= 5) { m.n = 0; a.celebra = 1.2; this.halla('mimos'); }
  },
  // Una vasija rota durante la partida
  rompeRareza(p) {
    if (!this.run) return; const m = this.meta; m.vasijas = (m.vasijas || 0) + 1;
    if (m.vasijas === VASIJAS) { this.diceHeroe('El gremio de alfareros ha puesto precio a mi vara', 4); this.halla('vasijas'); }
    else if (Math.random() < AZAR.ocupada) { const q = p.clone().setY(1.2); this.dice(() => q, una(FRASES.ocupada)); this.gana(3, p); this.halla('ocupada'); }
  },
  // Algunas salas secretas, además de lo suyo, tienen una fiesta dentro. Siempre la misma sala en la misma partida
  fiesta(s, r) {
    const az = rng(s.semilla + 4242); if (az() > AZAR.fiesta) return; const id = this.team[0].id, L = [];
    for (let i = 0; i < 40 && L.length < 7; i++) { const g = az() * 6.283, d = 2 + az() * 2.6, x = Math.cos(g) * d, z = Math.sin(g) * d; if (!r.free(x, z, .4) || L.some(a => Math.hypot(a.pos.x - x, a.pos.z - z) < 1.1)) continue; const a = this.spawnAct(id); a.pos.set(x, 0, z); a.fase = az() * 6; a.dado = false; L.push(a); }
    if (!L.length) return; this.rz.baile = L; setTimeout(() => { if (this.sala !== s) return; this.ui.room('Aquí no hay ninguna sala', 'La sala que no existe'); setTimeout(() => this.halla('fiesta'), 2400); }, 900);
  },
  // Lo que se le hace al reflejo del Refugio. M: su matriz; seVe: si desde donde estás cae dentro del marco. Si te miras mucho rato, deja de mirarte
  espejoRaro(M, seVe) {
    const z = this.rz, quieto = seVe && this.mode === 'explore' && this.heroSpd < .05; z.mira = quieto ? (z.mira || 0) + (this.rz.dt || 0) : 0; const k = Math.min(1, Math.max(0, (z.mira - 9) / 2.5)); if (!k) return; const h = this.hero.position;
    M.multiply(new THREE.Matrix4().makeTranslation(h.x, 0, h.z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI * k * k * (3 - 2 * k))).multiply(new THREE.Matrix4().makeTranslation(-h.x, 0, -h.z)); if (k === 1 && z.mira > 12.5) this.halla('espejo');
  },

  pasaRarezas(dt) {
    const z = this.rz, h = this.hero, g = this.gfx; if (!z) return; z.dt = dt; z.reloj -= dt; if (z.reloj <= 0) { z.reloj = 20; z.dia = delDia(); }
    if (z.voz) { const q = z.voz; q.t -= dt; const [x, y] = g.project(q.v()); q.e.style.transform = `translate(${Math.round(Math.max(90, Math.min(innerWidth - 90, x)))}px,${Math.round(y)}px) translate(-50%,-100%)`; if (q.t <= 0) { q.e.remove(); z.voz = null; } }
    if (z.apaga > 0) { z.apaga -= dt; g.dim = Math.min(g.dim, .12); }
    if (this.meta.arcoiris) { const c = tono(this.time * .12 % 1, 1.25); for (let i = 0; i < 3; i++) this.lamp.c[i] = .25 + c[i]; }
    this.pintaMotes(); const hub = !this.run && this.mode === 'explore', titulo = this.mode === 'title';
    if (titulo) this.rarezasTitulo(dt); else if (z.lado !== 'titulo') z.ojos = 0;
    const lado = titulo ? 'titulo' : this.run ? 'partida' : hub ? 'hub' : z.lado; if (lado !== z.lado) { z.lado = lado; z.en = 0; document.body.classList.toggle('inocente', z.dia.includes('inocentes')); document.body.classList.toggle('rzcolor', !!this.meta.rarezasFin); }
    if (z.dia.includes('nieve') && !this.run) { const T = g.target; if (Math.random() < dt * 26) this.fx.p(T.x + (Math.random() - .5) * 16, 5, T.z + (Math.random() - .5) * 16, { vy: -.9, vx: .2, l: 6, s: 2, s2: 2, ramp: 'hielo', sw: 1.6, add: 0, dr: .2, floor: 0, r0: 0, r1: .15 }); }
    if (z.dia.includes('difuntos') && Math.random() < dt * 5) { const T = g.target; this.fx.p(T.x + (Math.random() - .5) * 13, .2, T.z + (Math.random() - .5) * 13, { vy: .7, l: 2.6, s: 4, s2: 1, ramp: 'fantasma', sw: 2 }); }
    if (this.mode !== 'explore' || this.battle) { z.quieto = z.giro = 0; z.queja = 30; z.swing = this.swing; return; }
    z.en += dt; if (hub) this.rarezasHub(); else if (this.run) this.rarezasPartida(dt);
    // Peonza: seis vueltas seguidas en el mismo sentido
    const r = h.rotation.y, d = angDiff(z.ry ?? r, r); z.ry = r; if (Math.abs(d) > .004 && Math.abs(d) < 1.5) { z.giro = z.giro * d < 0 ? d : z.giro + d; z.sin = 0; } else if ((z.sin += dt) > .6) z.giro = 0;
    if (Math.abs(z.giro) > 6 * 6.283) { z.giro = 0; g.ab = 1; g.shake = .2; for (const a of [...this.allies]) a?.squash(1.3, .7); this.fx.star(h.position.clone().setY(2.3), 1.2, 'luz', .5); snd('fallo', { rate: .6 }); this.diceHeroe('Todo da vueltas…'); this.halla('mareo'); }
    // Quedarse quieto: primero se quejan y luego se duermen
    if (this.heroSpd > .02 || this.destino) { z.quieto = 0; z.queja = 30; return; } z.quieto += dt; const A = this.allies.filter(Boolean); if (!A.length) return;
    if (z.quieto > z.queja && z.quieto < 75) { z.queja += 17; const a = una(A); a.squash(.88, 1.18); this.dice(() => a.top, una(FRASES.aburrida)); }
    if (z.quieto > 75) { for (const a of A) { a.sy = Math.min(a.sy, .84 + .04 * Math.sin(this.time * 1.6)); a.sx = Math.max(a.sx, 1.1); } if ((z.ronca -= dt) <= 0) { z.ronca = 1.7; this.ui.float(una(A).top, 'z', '#b8d8ff'); } if (z.quieto > 80) this.halla('siesta'); }
  },
  // Con el título solo un rato, se va la luz y algo mira
  rarezasTitulo(dt) {
    const z = this.rz; z.ojos += dt; const t = z.ojos - 45; if (t < 0) return; this.gfx.dim = Math.max(.1, 1 - t * .5); if (t < 2.5) return; z.vio = 1;
    if ((z.abre = (z.abre || 0) - dt) <= 0) { z.abre = 1.8; const e = pon('rzo', '<i></i><i></i>'); e.style.left = 8 + Math.random() * 80 + '%'; e.style.top = 12 + Math.random() * 70 + '%'; document.body.append(e); setTimeout(() => e.remove(), 5000); }
  },
  despiertaTitulo() { const z = this.rz; if (z.vio) { z.vio = 0; for (const e of document.querySelectorAll('.rzo')) e.remove(); this.halla('ojos'); } z.ojos = 0; },
  rarezasHub() {
    const z = this.rz, m = this.meta; if (z.en < 1.2 || z.hecho === 'hub') return; z.hecho = 'hub'; const q = bajadas(m.hitos?.partidas || 0, m.bajadas), dia = id => z.dia.includes(id) && !m.rarezas?.[id];
    if (dia('inocentes')) { this.ui.banner('+9999 de ceniza', 'Regalo del Refugio', 'fuego', true); snd('mejora'); setTimeout(() => { this.diceHeroe('¡Inocente!'); this.halla('inocentes'); }, 2700); return; }
    if (q) { m.bajadas = q.n; this.diceHeroe(q.texto, 5); if (!this.halla('bajadas')) this.save(); return; }
    if (dia('nieve')) { this.diceHeroe('¿Nieve? ¿Aquí abajo?'); this.halla('nieve'); } else if (dia('difuntos')) { this.diceHeroe('Esta noche no bajamos solos.'); this.halla('difuntos'); }
  },
  rarezasPartida(dt) {
    const z = this.rz, R = this.run, s = this.sala, m = this.meta; z.hecho = '';
    // Una sola vez por partida: el nombre y la hora
    if (z.run !== R) { z.run = R; z.en = 0; z.saluda = R.planta === 0 ? 1.4 : 0; z.sala = s; }
    if (z.saluda && z.en > z.saluda) {
      z.saluda = 0; const q = (R.nombres || []).map(saludo).find(Boolean), dia = id => z.dia.includes(id) && !m.rarezas?.[id];
      if (q) { if (q.vista) R.vista = R.planta; this.diceHeroe(q.texto, 5); this.halla('nombres'); } else if (dia('madrugada')) { this.diceHeroe('Son las tres. Deberías estar durmiendo.', 4); this.halla('madrugada'); } else if (dia('martes')) { this.diceHeroe('Hoy es día 13. Mal día para bajar.', 4); this.halla('martes'); }
    }
    z.justo = R.ceniza === RESPUESTA ? z.justo + dt : 0; if (z.justo > 1.2 && !m.rarezas?.respuesta) { this.diceHeroe(`${RESPUESTA}. Ahora solo falta la pregunta.`, 4); this.halla('respuesta'); }
    if (s !== z.sala) { z.sala = s; z.golpes = 0; z.sorteo = 2.5; if (z.baile?.some(a => a.off)) z.baile = null; }
    // Golpes de farol en la tienda, lejos de lo que se vende
    if (this.swing < z.swing && s?.tipo === 'tienda' && !this.punto() && z.callada !== s) { const F = FRASES.tendero; this.dice(() => V(0, 2.2, 0), F[Math.min(z.golpes, F.length - 1)]); if (++z.golpes === F.length) { z.callada = s; this.gana(3, this.hero.position); this.halla('tendero'); } } z.swing = this.swing;
    // La fiesta: bailan, y dan algo la primera vez que te acercas
    if (z.baile) for (const a of z.baile) { if (a.off) continue; const t = this.time * 7 + a.fase; a.y = Math.abs(Math.sin(t)) * .45; a.rot = Math.sin(t * .5) * .16; a.face(Math.sin(this.time * 1.7 + a.fase)); if (!a.dado && a.pos.distanceTo(this.hero.position) < 1.1) { a.dado = true; this.gana(1, a.pos); a.squash(1.3, .7); this.fx.burst(a.top, 10, 'hada', 2, { up: 1 }); snd('recoger', { gain: .5 }); } }
    this.visita(dt, s);
  },
  // En una sala sin peligro, una silueta de tu propia criatura te mira desde lejos. Si te acercas, no estaba
  visita(dt, s) {
    const z = this.rz, h = this.hero.position, a = z.sombra; if (a) { z.dura -= dt; if (a.off) { z.sombra = null; return; } a.tint = [0, 0, 0]; a.lit = 0; a.face(h.clone().sub(a.pos).dot(RIGHT)); if (z.dura < 0 || a.pos.distanceTo(h) < 2.8) { z.sombra = null; snd('fallo', { rate: .5, gain: .6 }); this.fx.burst(a.mid, 26, 'sombra', 1.6, { g: -1 }); this.tween(.35, t => { a.dis = t; }).then(() => a.dispose()); this.halla('visita'); } return; }
    if (!(z.sorteo > 0) || (z.sorteo -= dt) > 0) return; if (!s || s.tipo === 'inicio' || this.foe || this.mata || s.oculta || z.baile || this.pv.hostil(s.id) && !this.clear || Math.random() > (z.dia.includes('martes') ? AZAR.visitaMartes : AZAR.visita)) return;
    for (let i = 0; i < 30; i++) { const x = this.rnd.r(-s.w, s.w), y = this.rnd.r(-s.h, s.h); if (Math.hypot(x - h.x, y - h.z) < 4.2 || !this.room.free(x, y, .6)) continue; const b = z.sombra = this.spawnAct(this.team[0].id); b.pos.set(x, 0, y); b.dis = 1; this.tween(.8, t => { if (z.sombra === b) b.dis = 1 - t; }); z.dura = 14; return; }
  },
  // Motes que cambian la figura. Va después de que cada actor se pinte, así que solo retoca lo que se ve
  pintaMotes() {
    const L = this.battle?.L ? this.battle.A.map(u => [u.c, u.act]) : this.run ? this.team.slice(0, 2).map((c, i) => [c, this.allies[i]]) : [];
    for (const [c, a] of L) { const f = c?.mote && a && !a.off && figura(c.mote); if (!f) continue; const u = a.u; if (f === 'reves') { u.uRot.value += Math.PI; a.m.position.y += a.h - 1.8; } if (f === 'color') u.uTint.value.set(...tono(this.time * .25 % 1, .9).map(v => v + .35)); if (f === 'grande') { u.uXf.value.x *= 1.45; u.uXf.value.y *= 1.45; } if (f === 'mini') { u.uXf.value.x *= .5; u.uXf.value.y *= .5; } if (f === 'negra') u.uTint.value.set(.08, .05, .16); if (this.mode === 'explore' && !this.battle) this.halla('motes'); }
  }
};

export function preparaRarezas(g) {
  g.rz = { oye: oyente(), mimo: { n: 0, t: 0 }, dia: delDia(), reloj: 20, voz: null, ojos: 0, en: 0, quieto: 0, queja: 30, ronca: 0, giro: 0, sin: 0, golpes: 0, justo: 0, swing: 9 };
  addEventListener('keydown', e => { if (g.mode === 'title') g.despiertaTitulo(); if (e.repeat || e.target.closest?.('input, textarea')) return; g.tecla(e.key.length === 1 ? e.key.toLowerCase() : e.key); }, true);
  for (const n of ['pointerdown', 'pointermove']) addEventListener(n, () => { if (g.mode === 'title') g.despiertaTitulo(); }, true);
  document.querySelector('#c').addEventListener('pointerdown', e => g.acaricia(e.clientX, e.clientY));
  console.log('%cUMBRAL%c\nVaya, alguien ha entrado por la puerta de atrás.\nYa que estás, enciende la luz: luz()', 'font-size:28px;color:#ffb84a', 'font-size:14px');
  globalThis.luz = () => { g.halla('consola'); return 'Gracias. Aquí detrás no se veía nada.'; };
}
// Lista de lo encontrado, para la estela de los récords. Lo que falta sale con su pista
export function listaRarezas(meta) {
  const T = meta.rarezas || {}, n = RAREZAS.filter(r => T[r.id]).length; if (!n) return '';
  return `<details class="rzl"><summary>Rarezas encontradas: ${n} de ${RAREZAS.length}</summary><ul>${RAREZAS.map(r => T[r.id] ? `<li class="si">${r.nombre}</li>` : `<li>¿? ${r.pista}</li>`).join('')}</ul></details>`;
}
