// Menú de la partida: un cuaderno con mochila, mapa, equipo, mejoras y Umbrario.
// Uso: this.menu = new Menu(game). La interfaz con el juego está en LEEME.md.
import { icon, TC, TN } from './icons.js';
import { DESC, TXT } from './ui.js';
import { medidas, rutaSprite } from '../criaturas/actor.js';
import { snd } from '../audio/audio.js';
import { arte, hayArte, libro, mapa } from './menu-arte.js';

export const NOMBRE_REGISTRO = 'Umbrario';   // la «pokédex»; se cambia solo aquí
const SEC = [['mochila', 'Mochila', 'i', '#c8743c'], ['mapa', 'Mapa', 'm', '#4c8c8c'], ['equipo', 'Equipo', 'c', '#c0503e'], ['mejoras', 'Mejoras', 'k', '#c8963c'], ['umbrario', NOMBRE_REGISTRO, 'u', '#8058b0']];
const STAT = { vida: 'Vida', ataque: 'Ataque', defensa: 'Defensa', ataqueEsp: 'Atq. esp.', defensaEsp: 'Def. esp.', velocidad: 'Velocidad' }, CAT = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' };
const RAR = { inicial: 'Inicial', comun: 'Común', rara: 'Rara', jefe: 'Jefe' };
const SALA = { inicio: ['Entrada', 'farol', 'Por aquí has bajado.'], combate: ['Combate', 'combate', 'Criaturas salvajes rondan la sala.'], captura: ['Sala de captura', 'planta', 'Criaturas salvajes que puedes capturar.'], entrenador: ['Entrenador', 'combate', 'Alguien te espera con sus criaturas.'], capitan: ['Capitán', 'elite', 'El rival más duro antes del jefe.'], elite: ['Guarida de élite', 'elite', 'Una criatura más fuerte, y guarda una reliquia.'], tesoro: ['Cámara del tesoro', 'cofre', 'Un cofre con una reliquia y provisiones.'], tienda: ['Tienda', 'ceniza', 'Se paga con la Ceniza de esta partida.'], hoguera: ['Hoguera', 'hoguera', 'Descansa y cura al equipo, una sola vez.'], jefe: ['El Umbral', 'jefe', 'El jefe del piso espera.'], secreta: ['Sala secreta', 'ojo', 'No estaba en ningún plano.'] };
const INK = '#3a1a2c', pc = (a, b) => Math.max(0, Math.min(100, a / b * 100));
const mul = m => '×' + String(m).replace('.', ',');

export class Menu {
  constructor(g) {
    this.g = g; this.sec = 'mochila'; this.sel = { mochila: null, mapa: null, equipo: 0, mejoras: null, umbrario: null, tipo: 'fuego' }; this.vista = 'criaturas'; this.on = false; this.obj = { max: 9, lista: [], aparicion: {} };
    this.listo = fetch('roguelike/objetos.json').then(r => r.json()).then(o => { this.obj = o; }).catch(() => { });
    const d = this.dock = document.createElement('div'); d.id = 'dock'; d.innerHTML = SEC.map(([k, n, t]) => `<button data-s="${k}" aria-label="${n}" title="${n}">${arte(k, 2)}<kbd>${t.toUpperCase()}</kbd></button>`).join(''); document.body.append(d);
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.open(b.dataset.s); });
    const b = document.createElement('button'); b.id = 'mn'; b.textContent = 'Menú'; b.onclick = () => this.open(); document.querySelector('#sys')?.prepend(b);
    g.abrirMapa = () => this.open('mapa');
    addEventListener('keydown', e => { if (e.key === 'Tab' && (this.on || this.puede())) e.preventDefault(); });
    addEventListener('resize', () => { if (this.on) { clearTimeout(this.rz); this.rz = setTimeout(() => this.marco(), 80); } });
  }

  // ---------- objetos de la mochila
  get bolsa() { const r = this.g.run; return r ? r.bolsa ||= {} : {}; }
  empezar() { const r = this.g.run; if (!r) return; r.bolsa = {}; for (const id of this.obj.aparicion?.deSalida || []) this.dar(id); }
  // Un objeto al azar según los pesos de objetos.json, o null si no toca
  sortear(sitio, rnd = Math.random) { const a = this.obj.aparicion?.[sitio]; if (!a || (a.probabilidadPorSala !== undefined && rnd() >= a.probabilidadPorSala)) return null; const L = Object.entries(a.pesos).filter(([id]) => this.def(id)); let r = rnd() * L.reduce((s, [, p]) => s + p, 0); for (const [id, p] of L) if ((r -= p) < 0) return id; return L[0]?.[0] ?? null; }
  def(id) { return this.obj.lista.find(o => o.id === id); }
  dar(id, n = 1) { const b = this.bolsa, a = b[id] || 0; b[id] = Math.min(this.obj.max || 9, a + n); return b[id] - a; }
  arte(id, s = 3) { return arte(id, s); }
  // ¿Sirve de algo en esta criatura? Devuelve el motivo si no.
  pega(o, c) { if (this.g.battle) return 'No en combate'; if (o.efecto === 'naturaleza') return c.ivs ? '' : 'No tiene genes'; if (o.efecto === 'revivir') return c.vida > 0 ? 'Sigue en pie' : ''; if (c.vida <= 0) return 'Debilitada'; return c.vida >= c.vidaMax ? 'Vida al máximo' : ''; }
  usar(id, i) {
    const g = this.g, o = this.def(id); if (!o || !(this.bolsa[id] > 0) || g.battle) return; const T = o.efecto === 'curar_equipo' ? g.team.filter(c => !this.pega(o, c)) : [g.team[i]].filter(c => c && !this.pega(o, c)); if (!T.length) return snd('ui_error');
    if (o.efecto === 'naturaleza') { const c = T[0], N = g.D.naturalezas, L = Object.keys(N).filter(n => n !== c.naturaleza); c.naturaleza = L[Math.random() * L.length | 0]; g.setLevel(c, c.nivel); this.aviso = `${c.nombre} ahora es de naturaleza ${N[c.naturaleza].nombre.toLowerCase()}`; }
    else { let sum = 0; for (const c of T) { const v = c.vida; c.vida = Math.min(c.vidaMax, c.vida + Math.max(1, Math.round(c.vidaMax * o.valor))); sum += c.vida - v; } this.aviso = T.length > 1 ? `El equipo recupera ${sum} de vida` : `${T[0].nombre} recupera ${sum} de vida`; }
    if (!--this.bolsa[id]) delete this.bolsa[id]; snd(o.efecto === 'naturaleza' ? 'potenciar' : 'curar'); g.ui.hud(); this.pinta();
  }

  // ---------- abrir y cerrar
  puede() { const g = this.g; return !this.on && !!g.run && !g.ui.hasModal && !g.ui.key && (g.mode === 'explore' || (!!g.battle && !g.ui.cmd.hidden && !!g.ui.cb)); }
  open(sec, i) {
    if (this.on) { if (sec) this.ir(sec); return Promise.resolve(); } if (!this.puede()) return Promise.resolve();
    const g = this.g; this.on = true; this.prev = g.mode; if (!g.battle) g.mode = 'menu'; g.keys = {}; g.ptr = null; g.heroSpd = 0; this.aviso = ''; if (g.battle) this.sel.umbrario = null; if (sec) this.sec = sec; this.sel.equipo = i ?? g.active; this.sel.mapa = null;
    const e = this.el = document.createElement('div'); e.id = 'menu'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Menú');
    e.innerHTML = `<div class="mk"><nav>${SEC.map(([k, n, t, c]) => `<button data-a="sec" data-v="${k}" style="--c:${c}">${arte(k, 2)}<span>${n}</span></button>`).join('')}</nav><div class="lb"><canvas class="bg"></canvas><div class="sc"><section class="pg" id="p1"></section><section class="pg" id="p2"></section></div></div><footer><span class="tc"><kbd>Q</kbd><kbd>E</kbd> cambiar de sección</span><button data-a="mute"></button><button data-a="x">Cerrar <kbd>Esc</kbd></button></footer></div>`;
    e.addEventListener('click', v => { if (v.target === e) return this.close(); const b = v.target.closest('[data-a]'); if (b && !b.disabled) this.act(b.dataset.a, b.dataset.v, v); });
    e.addEventListener('pointerdown', () => { this.tec = false; });
    document.body.append(e); document.body.classList.add('enmenu'); snd('ui_confirmar'); this.marco(); return new Promise(r => { this.fin = r; });
  }
  close() { if (!this.on) return; const g = this.g, e = this.el; this.on = false; if (g.mode === 'menu') g.mode = this.prev; g.keys = {}; g.ptr = null; document.body.classList.remove('enmenu'); e.classList.add('out'); setTimeout(() => e.remove(), 160); snd('ui_cancelar'); this.fin?.(); }
  ir(s) { if (s === this.sec) return; this.sec = s; this.aviso = ''; snd('ui_mover', { rate: .8 }); this.marco(); if (this.tec) this.el.querySelector('nav .on')?.focus({ preventScroll: true }); }
  // El juego llama aquí con cada tecla. Devuelve true si el menú se la queda.
  key(k) {
    if (!this.on) { const s = SEC.find(q => q[2] === k); if ((k === 'Tab' || s) && this.puede()) { this.open(s?.[0]); return true; } return false; }
    this.tec = true; const n = SEC.findIndex(q => q[0] === this.sec), s = SEC.find(q => q[2] === k); if (k === 'Escape' || k === 'Tab' || k === 'Backspace') this.close(); else if (s) s[0] === this.sec ? this.close() : this.ir(s[0]); else if (k === 'q' || k === 'e') this.ir(SEC[(n + (k === 'e' ? 1 : 4)) % 5][0]); else if (k === ' ') document.activeElement?.closest('#menu') && document.activeElement.click(); else if (k.startsWith('Arrow') || 'wasd'.includes(k)) this.mueve({ w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' }[k] || k); return true;
  }
  mueve(k) { // foco al botón más cercano en esa dirección
    const L = [...this.el.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), a = document.activeElement?.closest?.('#menu button'); if (!a) return L.find(b => b.closest('.pg'))?.focus(); const c = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(a), h = k === 'ArrowLeft' || k === 'ArrowRight', sg = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1; let best = null, bd = 1e9;
    for (const b of L) { if (b === a) continue; const [p, q] = c(b), m = ((h ? p - x : q - y)) * sg, o = Math.abs(h ? q - y : p - x); if (m < 6) continue; const d = m + o * 2.4; if (d < bd) { bd = d; best = b; } } if (best) { best.focus(); snd('ui_mover'); }
  }
  act(a, v, ev) {
    const g = this.g; if (a === 'x') return this.close(); if (a === 'sec') return this.ir(v); if (a === 'mute') { g.toggleMute(); return this.pinta(); }
    if (a === 'usar') return this.usar(this.sel.mochila, +v); if (a === 'cambia') return this.cambia(+v); if (a === 'viajar') return this.viaja(v); if (a === 'vista') { this.vista = v; this.mira = 1; } else if (a === 'plano') { const r = ev.currentTarget && this.el.querySelector('.plano canvas').getBoundingClientRect(), id = this.M?.sala((ev.clientX - r.left) / r.width * this.mw, (ev.clientY - r.top) / r.height * this.mh); if (id === undefined) return; this.sel.mapa = id; } else { this.sel[a] = a === 'equipo' ? +v : v; this.aviso = ''; } snd('ui_mover'); this.pinta();
  }
  cambia(j) { // la elegida cambia de sitio con la j. Las posiciones 0 y 1 del equipo salen a combatir
    const g = this.g, T = g.team, i = this.sel.equipo; if (!T[i] || !T[j] || i === j || g.battle) return; if (g.formacion) g.formacion(i, j); else { [T[i], T[j]] = [T[j], T[i]]; const p = g.ally?.pos.clone(); g.active = Math.max(0, T.findIndex(c => c.vida > 0)); g.spawnAlly(T[g.active].id); if (p) g.ally.pos.copy(p); g.ui.hud(); } this.sel.equipo = j; snd('invocar'); this.pinta(); this.el.querySelector(`[data-a=equipo][data-v="${j}"]`)?.focus({ preventScroll: true });
  }
  viaja(id) { const g = this.g, s = this.piso().salas.find(q => String(q.id) === id); if (!s || !g.puedeViajar?.(s.id)) return snd('ui_error'); this.close(); g.viajar(s.id); }

  // ---------- dibujo
  marco() {
    const W = innerWidth, H = innerHeight, movil = W < 820 || H < 480, S = movil ? 2 : 3, L = this.el.querySelector('.lb'); this.movil = movil; this.S = S; this.el.classList.toggle('mov', movil);
    const w = movil ? Math.min(620, W - 8) : Math.min(1180, W - 48), h = movil ? H - 118 : Math.min(690, H - 128); this.w = w - w % S; this.h = h - h % S; L.style.width = this.w + 'px'; L.style.height = this.h + 'px'; libro(L.firstChild, this.w / S, this.h / S, !movil); this.pinta();
  }
  pinta() {
    const e = this.el, f = document.activeElement?.closest?.('#menu [data-a]'), fa = f && [f.dataset.a, f.dataset.v], [p1, p2] = e.querySelectorAll('.pg'), sc = [p1.scrollTop, p2.scrollTop, e.querySelector('.sc').scrollTop], misma = this._sec === this.sec;
    e.querySelectorAll('nav button').forEach(b => { b.classList.toggle('on', b.dataset.v === this.sec); b.setAttribute('aria-current', b.dataset.v === this.sec); }); e.querySelector('[data-a=mute]').textContent = 'Sonido: ' + (this.g.meta.mute ? 'no' : 'sí');
    e.dataset.sec = this.sec; const [a, b] = this[this.sec](); p1.innerHTML = a; p2.innerHTML = b; if (misma) { p1.scrollTop = sc[0]; e.querySelector('.sc').scrollTop = sc[2]; } else { p1.scrollTop = p2.scrollTop = e.querySelector('.sc').scrollTop = 0; e.querySelector('.lb').classList.remove('gira'); void e.offsetWidth; e.querySelector('.lb').classList.add('gira'); } this._sec = this.sec;
    if (this.sec === 'mapa') this.plano(); if (fa) (e.querySelector(`[data-a="${fa[0]}"]${fa[1] === undefined ? '' : `[data-v="${fa[1]}"]`}:not(:disabled)`) || e.querySelector('nav .on'))?.focus({ preventScroll: true });
  }
  // Ventana de 64 con la criatura; las grandes enseñan la cabeza, y salen enteras en grande (s = 2) o reducidas (s = 0, para las siluetas)
  spr(id, s, cls = '') {
    const m = medidas(id), n = m.celda, ent = s > 1 && n > 64, tod = s === 0, z = tod ? 64 / n : ent && (n > 96 || this.movil) ? 1 : s, v = ent || tod ? n : 64, k = q => Math.round(Math.max(0, Math.min(n - v, q - v / 2)));
    return `<span class="spr ${cls}" style="--z:${z};--n:${n};--v:${v};--x:${k(m.cara[0])};--y:${k(m.cara[1])};background-image:url(${rutaSprite(id)})"></span>`;
  }
  tipos(L) { return `<span class="tps">${L.map(t => `<span class="tp" style="--c:${TC[t]}">${icon(t, TC[t], 2)}${TN[t]}</span>`).join('')}</span>`; }
  vida(c) { const p = pc(c.vida, c.vidaMax); return `<span class="vd"><i class="${p < 25 ? 'lo' : p < 50 ? 'md' : ''}" style="width:${p}%"></i></span><span class="vn">${c.vida}/${c.vidaMax}</span>`; }

  mochila() {
    const g = this.g, r = g.run, B = this.bolsa, L = this.obj.lista.filter(o => B[o.id] > 0), fijos = [{ id: 'farol', nombre: 'Farol', n: r.faroles, texto: 'Se lanza en combate para capturar criaturas salvajes. Cuanta menos vida les quede, más fácil es que entren.' }, { id: 'ceniza', nombre: 'Ceniza', n: r.ceniza, texto: `Lo que recoges en esta partida. Al terminar se suma a lo que tienes guardado (${g.meta.ceniza}) y sirve para comprar mejoras permanentes.` }];
    const all = [...L, ...fijos], s = all.find(o => o.id === this.sel.mochila) || all[0]; this.sel.mochila = s.id; const slot = o => `<button class="sl ${o.id === s.id ? 'on' : ''}" data-a="mochila" data-v="${o.id}" aria-label="${o.nombre}">${arte(o.id, this.movil ? 3 : 4)}<b>${o.n ?? B[o.id]}</b></button>`, N = Math.max(8, L.length);
    const a = `<h2>Mochila</h2><div class="sls">${L.map(slot).join('')}${'<span class="sl no"></span>'.repeat(N - L.length)}</div>${L.length ? '' : '<p class="nt">No llevas objetos. Mira en los cofres y rompe vasijas.</p>'}<h3>Siempre encima</h3><div class="sls">${fijos.map(slot).join('')}</div>`;
    const def = this.def(s.id), eq = def?.efecto === 'curar_equipo'; let u = '';
    if (def) { const av = this.aviso ? `<p class="av">${this.aviso}</p>` : ''; u = av + (eq ? (() => { const no = g.battle ? 'No en combate' : g.team.every(c => this.pega(def, c)) ? 'No hace falta ahora' : ''; return `<button class="bt" data-a="usar" data-v="0" ${no ? 'disabled' : ''}>${no || 'Usar en todo el equipo'}</button>`; })() : '<h3>¿En quién?</h3>') + g.team.map((c, i) => { const no = this.pega(def, c), n = g.D.naturalezas?.[c.naturaleza]; return eq ? `<div class="us">${this.spr(c.id, 1)}<b>${c.nombre}</b>${this.vida(c)}</div>` : `<button class="us" data-a="usar" data-v="${i}" ${no ? 'disabled' : ''}>${this.spr(c.id, 1)}<b>${c.nombre}</b>${def.efecto === 'naturaleza' ? `<span class="nn">${n?.nombre || 'Neutra'}</span>` : this.vida(c)}<em>${no || 'Usar'}</em></button>`; }).join(''); } else if (this.aviso) u = `<p class="av">${this.aviso}</p>`;
    return [a, `<div class="ob"><div class="vt">${arte(s.id, this.movil ? 5 : 8)}</div><div><h2>${s.nombre}</h2><p>${s.texto}</p></div></div>${u}`];
  }

  // El piso generado vive en run.mapa; sin él se dibuja el recorrido fijo de la demo
  piso() {
    const g = this.g, m = g.run.mapa, ve = g.sees; if (m?.piso) {
      const has = (L, id) => L?.has ? L.has(id) : !!L?.includes(id), forma = s => { const c = []; s.filas.forEach((f, j) => [...f].forEach((q, i) => q !== '.' && c.push([s.rejilla.x + i, s.rejilla.y + j]))); return c; }, salas = m.piso.salas.map(s => ({ id: s.id, tipo: s.tipo, tema: s.tema, nombre: s.nombre, celdas: forma(s), estado: s.id === m.actual ? 'actual' : has(m.visitadas, s.id) ? 'visitada' : has(m.conocidas, s.id) ? 'conocida' : '', limpia: has(m.limpias, s.id) })).filter(s => s.estado), ok = new Set(salas.map(s => s.id));
      return { salas: salas.map(s => ({ ...s, visible: s.estado !== 'conocida' || ve })), enlaces: m.piso.enlaces.filter(e => ok.has(e.a) && ok.has(e.b) && (has(m.visitadas, e.a) || has(m.visitadas, e.b) || e.a === m.actual || e.b === m.actual)) };
    }
    const S = g.D.partidaDemo.salas, i = g.run.i, P = [[0, 6], [3, 6], [6, 6], [6, 3], [3, 3], [0, 3], [0, 0], [3, 0], [6, 0]]; this.rec ||= {}; if (this.recRun !== g.run) { this.recRun = g.run; this.rec = {}; } this.rec[i] = g.room?.spec?.theme;
    const salas = S.map((t, j) => ({ id: j, tipo: t, x: (P[j] || [j * 3, 0])[0], y: (P[j] || [0, 0])[1], w: 2, h: 2, tema: this.rec[j] || 'aljibe', estado: j === i ? 'actual' : j < i ? 'visitada' : 'conocida', limpia: j < i || (j === i && g.clear), visible: j <= i + 1 || ve || t === 'jefe' })); return { salas, enlaces: S.slice(1).map((_, j) => ({ a: j, b: j + 1 })) };
  }
  mapa() {
    const g = this.g, P = this.piso(), s = P.salas.find(q => String(q.id) === String(this.sel.mapa)) || P.salas.find(q => q.estado === 'actual') || P.salas[0]; this.P = P; this.sel.mapa = s?.id; const n = P.salas.filter(q => q.estado !== 'conocida').length;
    let d = ''; if (s) { const I = s.visible ? SALA[s.tipo] || SALA.combate : ['Sin explorar', 'duda', g.team.length ? 'Entra para saber qué hay. Con Candilo en el equipo lo verías desde aquí.' : ''], v = g.puedeViajar?.(s.id); d = `<div class="fi"><h2>${icon(I[1], INK, 3)}${I[0]}</h2><p class="es">${s.nombre && s.visible && s.nombre !== I[0] ? s.nombre + '. ' : ''}${s.estado === 'actual' ? 'Estás aquí' : s.limpia ? 'Superada' : s.estado === 'visitada' ? 'Visitada' : 'Sin pisar'}</p><p>${s.limpia && s.tipo !== 'inicio' && s.estado !== 'actual' ? 'Ya no queda nada peligroso aquí.' : I[2]}</p>${g.viajar && s.estado !== 'actual' ? `<button class="bt" data-a="viajar" data-v="${s.id}" ${v ? '' : 'disabled'}>${v ? 'Ir hasta aquí' : g.battle ? 'No en combate' : s.estado === 'conocida' ? 'Aún no has llegado' : 'Ahora no puedes'}</button>` : ''}</div>`; }
    return [`<h2>Mapa</h2><p class="nt">${n} ${n === 1 ? 'sala explorada' : 'salas exploradas'}</p>`, `<div class="plano"><canvas data-a="plano"></canvas><div class="mc"></div></div>${d}`];
  }
  plano() {
    const S = this.S, c = this.el.querySelector('.plano'), w = Math.floor((c.clientWidth - (this.movil ? 0 : 300)) / S), h = Math.floor(c.clientHeight / S), cv = c.firstChild; this.mw = w; this.mh = h; const A = this.P.salas; this.M = mapa(cv, w, h, A, this.P.enlaces, this.sel.mapa, { pad: this.movil ? 8 : 24, umax: this.g.run.mapa?.piso ? 7 : 22 }); cv.style.width = w * S + 'px'; cv.style.height = h * S + 'px'; if (!this.M) return;
    c.querySelector('.mc').innerHTML = A.map(s => { const [x, y] = this.M.pos(s), I = s.visible ? (SALA[s.tipo] || SALA.combate)[1] : 'duda', act = s.estado === 'actual', z = this.M.u < 2.2 ? 2 : 3; return `<button data-a="mapa" data-v="${s.id}" class="${s.estado} ${s.limpia ? 'li' : ''} ${String(s.id) === String(this.sel.mapa) ? 'on' : ''}" style="left:${x * S}px;top:${y * S}px" aria-label="${s.visible ? (SALA[s.tipo] || SALA.combate)[0] : 'Sin explorar'}">${act ? `<span class="aq">${arte('farol', 3)}</span>` : icon(I, s.estado === 'conocida' ? '#fff0d0' : s.limpia ? '#e8d0b0' : '#ffe08a', z)}</button>`; }).join('');
  }

  equipo() {
    const g = this.g, T = g.team, i = Math.min(this.sel.equipo, T.length - 1), c = T[i], K = g.D.captura.equipoMax; this.sel.equipo = i;
    const ficha = (q, j) => `<button class="cr ${j === i ? 'on' : ''} ${q.vida <= 0 ? 'ko' : ''}" data-a="equipo" data-v="${j}"><span class="vt">${this.spr(q.id, 1)}</span><span class="in"><b>${q.nombre}</b><small>Nv ${q.nivel}${q.vida <= 0 ? ', debilitada' : ''}</small>${this.vida(q)}</span></button>`, libre = n => '<div class="cr no">Sitio libre</div>'.repeat(Math.max(0, n));
    const a = `<h2>Equipo</h2><h3>Salen a combatir</h3><div class="eq">${T.slice(0, 2).map(ficha).join('')}${libre(2 - T.length)}</div><h3>En reserva</h3><div class="eq">${T.slice(2).map((q, j) => ficha(q, j + 2)).join('')}${libre(K - Math.max(2, T.length))}</div>`;
    if (!c) return [a, '<p class="nt">Todavía no llevas a nadie.</p>']; const O = T.map((q, j) => [q, j]).filter(([, j]) => i < 2 ? j > 1 : j < 2), b = !O.length ? '' : g.battle ? '<p class="nt cb">En combate se cambia con la orden Cambiar.</p>' : `<div class="cb"><span>${i < 2 ? `Cambiar a ${c.nombre} por` : `Sacar a ${c.nombre} en lugar de`}</span>${O.map(([q, j]) => `<button class="bt" data-a="cambia" data-v="${j}">${q.nombre}</button>`).join('')}</div>`;
    return [a + b, `<div class="cab"><span class="vt gr" style="--c:${TC[c.tipos[0]]}">${this.spr(c.id, 2)}</span><div><h2>${c.nombre}</h2>${this.tipos(c.tipos)}${this.nat(c)}</div></div>${this.genes(c)}${this.ataques(c.id, c)}${this.debil(c.tipos)}`];
  }
  nat(c) { if (!c.ivs) return ''; const N = this.g.D.naturalezas?.[c.naturaleza], f = !N?.sube || N.sube === N.baja; return `<p class="na">Naturaleza <b>${(N?.nombre || 'Neutra').toLowerCase()}</b>${f ? ', sin cambios' : `<br><span class="up">+ ${STAT[N.sube]}</span> <span class="dn">− ${STAT[N.baja]}</span>`}</p>`; }
  genes(c) { const N = this.g.D.naturalezas?.[c.naturaleza], V = { vida: c.vidaMax, ataque: c.atk, defensa: c.defBase, ataqueEsp: c.ate, defensaEsp: c.dfe, velocidad: c.vel }, f = !N?.sube || N.sube === N.baja; return `<div class="st">${Object.keys(STAT).map(k => { const v = c.ivs?.[k]; return `<div class="${f ? '' : k === N.sube ? 'up' : k === N.baja ? 'dn' : ''} ${v === 31 ? 'mx' : ''}"><span>${STAT[k]}</span><b>${Math.round(V[k])}</b>${v === undefined ? '' : `<i><u style="width:${v / 31 * 100}%"></u></i><em>IV ${v}</em>`}</div>`; }).join('')}</div>`; }
  ataques(id, c) { const D = this.g.D, q = D.criaturas[id]; return `<div class="at2">${(c?.ataques || q.ataques.filter(a => a !== 'golpe')).map(a => { const x = D.ataques[a], t = x.tipo === 'propio' ? q.tipoGolpe : x.tipo, k = x.coste === 'todo' ? 'toda la carga' : x.coste ? `${x.coste} de carga` : 'gratis'; return `<div>${icon(t, TC[t], 2)}<b>${x.nombre}</b><small>${CAT[x.categoria] || ''}${x.potencia ? ` ${x.potencia}` : ''}${{ area: ', a los dos', aliadas: ', a las dos aliadas' }[x.alcance] || ''}, ${k}</small><p>${TXT[a] || (a === 'golpe' ? 'siempre disponible' : '')}</p></div>`; }).join('')}</div>`; }
  debil(tipos) { const D = this.g.D, G = {}; for (const t in D.tipos) { const m = this.g.M.mult(t, tipos); if (m !== 1) (G[m] ||= []).push(t); } return `<div class="de"><h3>Daño que recibe</h3>${[4, 2, .5, .25, 0].filter(m => G[m]).map(m => `<p class="${m > 1 ? 'dn' : 'up'}"><b>${mul(m)}</b>${G[m].map(t => `<span title="${TN[t]}">${icon(t, TC[t], 2)}</span>`).join('')}</p>`).join('')}</div>`; }

  mejoras() {
    const g = this.g, R = g.run.rel.map(id => g.R.find(r => r.id === id)).filter(Boolean), li = (r, cls = '', ex = '') => `<div class="me ${cls}">${hayArte(r.id) ? arte(r.id, 3) : arte('mejoras', 3)}<div><b>${r.nombre}</b><p>${(r.texto || '').replace(/ \([^)]*timer[^)]*\)/, '')}</p></div>${ex}</div>`, P = g.P.lista;
    const own = P.filter(p => g.meta.buy.includes(p.id)), no = P.filter(p => !g.meta.buy.includes(p.id));
    return [`<h2>Reliquias</h2><p class="nt">Duran hasta el final de esta partida</p>${R.map(r => li(r)).join('') || '<div class="va"><p>Aún no tienes ninguna. Gana un combate o abre un cofre para elegir la primera.</p></div>'}`, `<h2>Permanentes</h2><p class="nt">Se compran con Ceniza antes de bajar. Tienes ${g.meta.ceniza} guardada</p>${own.map(p => li(p, 'ow', '<span class="se">Tuya</span>')).join('')}${no.map(p => li(p, 'lk', `<span class="pr">${arte('ceniza', 1.5)}${p.coste}</span>`)).join('')}`];
  }

  umbrario() {
    const g = this.g, D = g.D, seen = g.meta.seen, jefes = Object.keys(D.partidaDemo.jefes.lista), ids = [...g.ids, ...jefes], eq = new Set(g.team.map(c => c.id)), cap = i => seen.includes(i) || eq.has(i), vis = i => cap(i) || seen.includes('m_' + i), tab = `<div class="tb"><button data-a="vista" data-v="criaturas" class="${this.vista === 'criaturas' ? 'on' : ''}">Criaturas</button><button data-a="vista" data-v="tipos" class="${this.vista === 'tipos' ? 'on' : ''}">Tabla de tipos</button></div>`;
    if (this.vista === 'tipos') return this.tabla(tab);
    const s = ids.includes(this.sel.umbrario) ? this.sel.umbrario : ids.find(i => g.battle ? i === (g.battle.f?.c || g.foeC)?.id : i === g.team[g.active]?.id) || ids[0]; this.sel.umbrario = s; const num = i => String(D.criaturas[i].num).padStart(3, '0'), n = g.ids.filter(cap).length;
    const a = `<h2>${NOMBRE_REGISTRO}</h2>${tab}<p class="nt">${n} de ${g.ids.length} capturadas, ${ids.filter(vis).length} vistas</p><div class="um">${ids.map(i => `<button class="${i === s ? 'on' : ''} ${vis(i) ? '' : 'ig'}" data-a="umbrario" data-v="${i}" aria-label="${vis(i) ? D.criaturas[i].nombre : 'Sin descubrir'}">${this.spr(i, vis(i) ? 1 : 0)}<small>${num(i)}</small>${cap(i) ? `<span class="ca">${arte('farol', 1)}</span>` : ''}</button>`).join('')}</div>`;
    const q = D.criaturas[s]; if (!vis(s)) return [a, `<div class="cab un"><span class="vt gr">${this.spr(s, 2, 'som')}</span><div><h2>Sin descubrir</h2><p>${jefes.includes(s) ? 'Uno de los tres jefes. Aparecerá aquí cuando te espere al final de una partida.' : 'Aún no te la has cruzado. Aparecerá aquí cuando la veas en una sala.'}</p></div></div>`];
    const c = cap(s) || jefes.includes(s), mx = { vida: 110, ataque: 30, defensa: 30, ataqueEsp: 30, defensaEsp: 30, velocidad: 20 }; return [a, `<div class="cab"><span class="vt gr" style="--c:${TC[q.tipos[0]]}">${this.spr(s, 2)}</span><div><p class="nu">N.º ${num(s)}, ${RAR[q.rareza]?.toLowerCase() || ''}</p><h2>${q.nombre}</h2>${this.tipos(q.tipos)}</div></div>${c ? `<p class="ds">${DESC[s] || ''}</p>${`<div class="st ba">${Object.keys(STAT).map(k => `<div><span>${STAT[k]}</span><b>${q[k]}</b><i><u style="width:${pc(q[k], mx[k])}%"></u></i></div>`).join('')}</div>`}${this.ataques(s)}` : '<p class="ds">La has visto, pero no la conoces. Captúrala para apuntar su historia, sus características y sus ataques.</p>'}${this.debil(q.tipos)}`];
  }
  tabla(tab) {
    const D = this.g.D, t = this.sel.tipo, K = Object.keys(TN).filter(k => D.tipos[k]), of = (f, m) => K.filter(k => f(k) === m), row = (f, L) => L.map(([m, n]) => { const G = of(f, m); return G.length ? `<div class="tr"><b>${mul(m)}</b><span>${n}</span><div class="tps">${G.map(k => `<button class="tp" data-a="tipo" data-v="${k}" style="--c:${TC[k]}">${icon(k, TC[k], 2)}${TN[k]}</button>`).join('')}</div></div>` : ''; }).join('') || '<p>Daño normal con todos.</p>';
    return [`<h2>${NOMBRE_REGISTRO}</h2>${tab}<div class="ti">${K.map(k => `<button data-a="tipo" data-v="${k}" class="${k === t ? 'on' : ''}" style="--c:${TC[k]}">${icon(k, TC[k], 2)}${TN[k]}</button>`).join('')}</div>`, `<h2 class="tt2">${icon(t, TC[t], 4)}${TN[t]}</h2><h3>Cuando ataca</h3>${row(k => D.tipos[t].contra[k] ?? 1, [[2, 'Muy eficaz'], [.5, 'Poco eficaz'], [0, 'No afecta']])}<h3>Cuando se defiende</h3>${row(k => D.tipos[k].contra[t] ?? 1, [[2, 'Le duele'], [.5, 'Resiste'], [0, 'Inmune']])}`];
  }
}
export const abrirMenu = (g, sec) => (g.menu ||= new Menu(g)).open(sec);
