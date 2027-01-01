// Menú de la partida: un cuaderno con mochila, mapa, equipo, mejoras y Umbrario.
// Uso: this.menu = new Menu(game). La interfaz con el juego está en LEEME.md.
import { arrastre } from './arrastre.js';
import { anotaCurativo } from '../roguelike/rasgos.js';
import { pasivaDe } from '../roguelike/origen.js';
import { pasivasAves } from '../roguelike/aves.js';
import { pasivasLugares } from '../roguelike/lugares.js';
import { pasivasLeyendas } from '../roguelike/leyendas.js';
import { icon, TC, TN } from './icons.js';
import { noSirve, aplicar, sorteaObjeto, probRareza } from '../roguelike/objetos.js';
import { cumple } from '../motor/condiciones.js';
import { medidas, rutaSprite, SPR } from '../criaturas/actor.js';
import { snd } from '../audio/audio.js';
import { panelVolumen, nivelSonido } from './volumen.js';
import { arte, dibujoDe, hayArte, libro, mapa } from './menu-arte.js';
import { vistas, paginaIslas, pintaIslas, fondoIsla, notaIsla } from './carta.js';
import { registro, entrada, repasa, marca, filtradas, dexNuevo, PAGINAS } from './umbrario.js';
import { equipo, mochila, RESUMEN } from './equipo-ui.js';
import { album } from './discos-ui.js';
import { clavesMejoras } from './claves-ui.js';
import { signo as mul } from './ficha-ui.js';
import { abreFichas } from '../editor/en-juego.js';
import { medalla } from './escenas.js';
import { liderDe } from '../roguelike/lideres.js';
import { oculta } from '../roguelike/regiones.js';
import { diarioMisiones } from './misiones-ui.js';
import { estado, textoDe as textoTalento } from '../roguelike/talentos.js';

export const NOMBRE_REGISTRO = 'Umbrario';   // el registro de criaturas; se cambia solo aquí
const SEC = [['mochila', 'Mochila', 'i', '#c8743c'], ['mapa', 'Mapa', 'm', '#4c8c8c'], ['equipo', 'Equipo', 'c', '#c0503e'], ['mejoras', 'Mejoras', 'k', '#c8963c'], ['misiones', 'Misiones', 'n', '#5a8c4c'], ['umbrario', NOMBRE_REGISTRO, 'u', '#8058b0']];
const SALA = { inicio: ['Entrada', 'bola', 'Por aquí has bajado.'], combate: ['Combate', 'combate', 'Criaturas salvajes rondan la sala.'], captura: ['Sala de captura', 'planta', 'Entre la hierba alta se esconden criaturas. Puedes capturar a una en cualquier momento del combate.'], entrenador: ['Entrenador', 'combate', 'Alguien te espera con sus criaturas.'], capitan: ['Capitán', 'elite', 'El rival más duro antes del jefe.'], elite: ['Guarida de élite', 'elite', 'Una criatura más fuerte, y guarda una reliquia.'], tesoro: ['Cámara del tesoro', 'cofre', 'Un cofre. Los de hierro piden llave; los malditos, un poco de vida.'], tienda: ['Tienda', 'ceniza', 'Se paga con la Ceniza de esta partida.'], hoguera: ['Hoguera', 'hoguera', 'Descansar, entrenar a una criatura o que aprenda un movimiento de otra. Solo una de las tres.'], jefe: ['El Umbral', 'jefe', 'El jefe del piso espera.'], secreta: ['Sala secreta', 'ojo', 'No estaba en ningún plano.'], altar: ['Altar de las mechas', 'mecha', 'Aquí eliges un poder para esta partida.'], boveda: ['Cámara sellada', 'cerradura', 'Se abre con una llave. Dentro hay un cofre dorado.'], encuentro: ['Encuentro', 'ojo', 'Alguien, o algo, propone un trato.'], zona: ['Zona', 'escalera', 'Trampas, alturas y un mecanismo que abre las rejas. Con los rivales puedes pelear o pasar sin que te vean.'], guardian: ['Guardián dormido', 'jefe', 'Una pelea solo para ti, sin criaturas. Guarda un cofre dorado.'], guarida: ['Guarida de bandidos', 'jaula', 'Tienen una criatura enjaulada. Vence a todos y es tuya.'], maestro: ['Maestro de la torre', 'elite', 'Guarda la escalera al piso de arriba. Hasta ganar o caer no se sale.'] };
const FARO = ['El faro', 'agua', 'Su rueda sube y baja la marea.'], deSala = s => s.faro ? FARO : SALA[s.tipo] || SALA.combate;
const INK = '#3a1a2c', pc = (a, b) => Math.max(0, Math.min(100, a / b * 100));

export class Menu {
  constructor(g) {
    this.g = g; this.sec = 'mochila'; this.sel = { mochila: null, mapa: null, equipo: 0, mejoras: null, umbrario: null, tipo: Object.keys(g.D.tipos).includes('fuego') ? 'fuego' : Object.keys(g.D.tipos)[0] }; this.vista = 'criaturas'; this.hoja = 'datos'; this.pagina = 'info'; this.bolsillo = 'objetos'; this.dex = dexNuevo(); this.dentro = false; this.on = false; this.hub = false; this.obj = { max: 9, probabilidadPorSala: {} };
    this.obj = g.D.reglasObjetos; this.listo = Promise.resolve();
    const d = this.dock = document.createElement('div'); d.id = 'dock'; d.innerHTML = SEC.map(([k, n, t]) => `<button data-s="${k}" aria-label="${n}" title="${n}">${arte(k, 2)}<kbd>${t.toUpperCase()}</kbd></button>`).join(''); document.body.append(d);
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.open(b.dataset.s); });
    const b = document.createElement('button'); b.id = 'mn'; b.textContent = 'Menú'; b.onclick = () => { b.blur(); this.g.run ? this.open() : this.g.ajustes(); }; document.querySelector('#sys')?.prepend(b);
    g.abrirMapa = () => this.open('mapa');
    addEventListener('keydown', e => { if (e.key === 'Tab' && (this.on || this.puede())) e.preventDefault(); });
    addEventListener('resize', () => { if (this.on) { clearTimeout(this.rz); this.rz = setTimeout(() => this.marco(), 80); } });
  }

  // ---------- objetos de la mochila
  get bolsa() { const r = this.g.run; return r ? r.bolsa ||= {} : {}; }
  empezar() { const r = this.g.run; if (!r) return; r.bolsa = {}; for (const id of this.g.D.deSalida || []) this.dar(id); }
  // Un objeto al azar según los pesos de cada uno (items.json), o null si no toca
  sortear(sitio, rnd = Math.random, filtro = () => true) { const k = this.obj.probabilidadPorSala?.[sitio]; if (k !== undefined && rnd() >= k) return null; return sorteaObjeto(this.g.D.objetos, this.obj, sitio, rnd, o => filtro(o) && !(o.revive && this.g.run?.hardcore) && (!o.pide || this.g.team.some(c => cumple(o.pide, { self: c })))); }
  // Rareza de un objeto para equipar: { nombre, color, prob }, o null
  rareza(o) { const r = o?.rareza && this.obj.rarezas?.[o.rareza]; return r ? { ...r, prob: probRareza(this.obj, o.rareza) } : null; }
  def(id) { return (this.ix ||= new Map(this.g.D.objetos.map(o => [o.id, o]))).get(id); }
  dar(id, n = 1) { const b = this.bolsa, a = b[id] || 0; b[id] = Math.min(this.obj.max || 9, a + n); return b[id] - a; }
  arte(id, s = 3) { return arte(id, s); }
  // ¿Sirve de algo en esta criatura? Devuelve el motivo si no.
  pega(o, c) { return noSirve(o, c, this.g); }
  dib(o) { return dibujoDe(o); }
  // Los que quedan sin contar los que ya has mandado usar en esta ronda
  quedan(id) { return (this.bolsa[id] || 0) - (this.g.battle?.ordenes || []).filter(q => q.k === 'obj' && q.id === id).length; }
  gasta(id) { if (!--this.bolsa[id]) delete this.bolsa[id]; }
  usar(id, i) {
    const g = this.g, o = this.def(id); if (!o || !(this.quedan(id) > 0)) return; const T = (o.todos ? g.team : [g.team[i]]).filter(c => c && !this.pega(o, c)); if (!T.length) return snd('ui_error');
    if (g.battle) { const cb = g.ui.cb; this.close(); return cb?.({ k: 'obj', id, c: o.todos ? null : T[0] }); } // en combate es la orden de esa criatura
    if (o.equipa) return this.equipa(id, T[0]);
    this.gasta(id); if (o.mapa) { g.revelaPlanta(); this.aviso = 'Ves la planta entera, con sus secretos'; snd('reliquia'); return this.ir('mapa'); } if (o.nivel || o.evoluciona) { this.close(); return g.creceCon(o, T[0]); }
    anotaCurativo(g,o);
    const R = T.map(c => aplicar(o, c, g)); this.aviso = T.length > 1 ? `El equipo recupera ${R.reduce((s, r) => s + r.vida, 0)} de vida` : `${T[0].nombre} ${R[0].texto}`;
    snd(o.naturaleza ? 'potenciar' : 'curar'); g.ui.hud(); this.pinta();
  }

  // Un objeto por criatura. El que llevara vuelve a la mochila; id vacío, se lo quita
  equipa(id, c) { const g = this.g; if (g.battle || !c) return snd('ui_error'); const antes = c.objeto; if (antes && !((this.bolsa[antes] || 0) < (this.obj.max || 9))) { this.aviso = 'No te cabe en la mochila'; snd('ui_error'); return this.pinta(); } if (id) this.gasta(id); c.objeto = id || null; if (antes) this.dar(antes); this.aviso = id ? `${c.nombre} lleva ${this.def(id).nombre}${antes ? ` y devuelve ${this.def(antes)?.nombre}` : ''}` : `${this.def(antes)?.nombre} vuelve a la mochila`; snd('ui_confirmar'); g.ui.hud(); this.pinta(); }

  // ---------- abrir y cerrar
  puede() { const g = this.g; return !this.on && !!g.run && !g.ui.hasModal && !g.ui.key && (g.mode === 'explore' || (!!g.battle && !g.ui.cmd.hidden && !!g.ui.cb)); }
  // En el Refugio se abre por el Umbrario, con el diario de misiones al lado, y ahí se gastan los caramelos de cada especie
  abrirRefugio(id) { if (this.on || this.g.run || this.g.ui.hasModal) return Promise.resolve(); this.hub = true; this.vista = 'criaturas'; this.dentro = !!id; if (id) this.sel.umbrario = id; return this.open('umbrario'); }
  get secs() { return this.hub ? SEC.filter(s => ['umbrario', 'misiones'].includes(s[0])).reverse() : SEC; }
  open(sec, i) {
    if (this.on) { if (sec) this.ir(sec); return Promise.resolve(); } if (!this.hub && !this.puede()) return Promise.resolve();
    const g = this.g; this.on = true; this.prev = g.mode; if (!g.battle) g.mode = 'menu'; g.keys = {}; g.ptr = null; g.heroSpd = 0; this.aviso = ''; this.carta = this.pideCarta ? 'islas' : ''; this.pideCarta = false; this.sel.isla = null; if (g.battle) this.sel.umbrario = null; if (sec) this.sec = sec; this.sel.equipo = i ?? g.active; this.sel.mapa = null; this.dentro = i !== undefined || this.hub && this.dentro; this.listado = '';
    const e = this.el = document.createElement('div'); e.id = 'menu'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Menú');
    e.innerHTML = `<div class="mk"><nav>${this.secs.map(([k, n, t, c]) => `<button data-a="sec" data-v="${k}" style="--c:${c}">${arte(k, 2)}<span>${n}</span></button>`).join('')}</nav><div class="lb"><canvas class="bg"></canvas><div class="sc"><section class="pg" id="p1"></section><section class="pg" id="p2"></section></div></div><footer><span class="tc">${this.hub ? '' : '<kbd>Q</kbd><kbd>E</kbd> cambiar de sección'}</span>${this.hub ? '<button data-a="mute"></button>' : '<button data-a="ajustes">Ajustes</button><button data-a="mute"></button>'}<button data-a="x">Cerrar <kbd>Esc</kbd></button></footer></div>`;
    e.addEventListener('click', v => { if (v.target === e) return this.close(); const b = v.target.closest('[data-a]'); if (b && !b.disabled) this.act(b.dataset.a, b.dataset.v, v); });
    e.addEventListener('pointerdown', () => { this.tec = false; }); if (!this.hub) arrastre(this, e);
    // El buscador del Umbrario: sus teclas no llegan al juego, salvo Escape, que sale de él
    e.addEventListener('keydown', v => { if (!v.target.matches('[data-f]')) return; if (['Escape', 'Enter', 'ArrowDown', 'Tab'].includes(v.key)) { v.preventDefault(); this.tec = true; const b = e.querySelector('.dxl .on') || e.querySelector('.dxl button'); b ? b.focus({ preventScroll: true }) : v.target.blur(); } v.stopPropagation(); });
    e.addEventListener('input', v => { if (v.target.matches('[data-f]')) { this.dex.q = v.target.value; repasa(this); } });
    document.body.append(e); document.body.classList.add('enmenu'); snd('ui_confirmar'); this.marco(); return new Promise(r => { this.fin = r; });
  }
  close() { if (!this.on) return; const g = this.g, e = this.el; this.on = false; this.hub = false; if (g.mode === 'menu') g.mode = this.prev; g.keys = {}; g.ptr = null; document.body.classList.remove('enmenu'); e.classList.add('out'); setTimeout(() => e.remove(), 160); snd('ui_cancelar'); this.fin?.(); }
  ir(s) { if (s === this.sec) return; this.sec = s; this.aviso = ''; this.dentro = false; snd('ui_mover', { rate: .8 }); this.marco(); if (this.tec) this.el.querySelector('nav .on')?.focus({ preventScroll: true }); }
  // El juego llama aquí con cada tecla. Devuelve true si el menú se la queda.
  key(k) {
    if (!this.on) { const s = SEC.find(q => q[2] === k); if (k === 'Tab' && !this.g.run) { this.g.ajustes(); return true; } if ((k === 'Tab' || s) && this.puede()) { this.open(s?.[0]); return true; } return false; }
    this.tec = true; const S = this.secs, n = S.findIndex(q => q[0] === this.sec), s = S.find(q => q[2] === k); if (k === 'Escape' || k === 'Tab' || k === 'Backspace') this.close(); else if (s) s[0] === this.sec ? this.close() : this.ir(s[0]); else if (k === 'q' || k === 'e') this.ir(S[(n + (k === 'e' ? 1 : S.length - 1)) % S.length][0]); else if (this.hojas && +k >= 1 && +k <= this.hojas.length) this.hojaN(+k - 1); else if (k === 'PageUp' || k === 'PageDown') this.paso(k === 'PageUp' ? -1 : 1); else if (k === ' ') document.activeElement?.closest('#menu') && document.activeElement.click(); else if (k.startsWith('Arrow') || 'wasd'.includes(k)) this.mueve({ w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' }[k] || k); return true;
  }
  mueve(k) { // foco al botón más cercano en esa dirección
    const L = [...this.el.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), a = document.activeElement?.closest?.('#menu button'); if (!a) return L.find(b => b.closest('.pg'))?.focus(); const c = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(a), h = k === 'ArrowLeft' || k === 'ArrowRight', sg = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1; let best = null, bd = 1e9;
    for (const b of L) { if (b === a) continue; const [p, q] = c(b), m = ((h ? p - x : q - y)) * sg, o = Math.abs(h ? q - y : p - x); if (m < 6) continue; const d = m + o * 2.4; if (d < bd) { bd = d; best = b; } } if (best) { best.focus(); if (['umbrario', 'equipo', 'mochila', 'mov'].includes(best.dataset.a) && !best.closest('.fam')) this.act(best.dataset.a, best.dataset.v); else snd('ui_mover'); }
  }
  // Páginas de la ficha que hay a la derecha, si las hay
  get hojas() { return this.sec === 'equipo' ? RESUMEN : this.sec === 'umbrario' && this.vista === 'criaturas' ? PAGINAS : null; }
  hojaN(n) { const b = this.el.querySelectorAll('.pst button')[n]; if (b && !b.disabled) this.act(b.dataset.a, b.dataset.v); }
  // La anterior o la siguiente: de la lista del Umbrario tal como esté filtrada, o del equipo
  paso(d) {
    const g = this.g; if (this.sec === 'equipo' && g.team.length) return this.act('equipo', (this.sel.equipo + d + g.team.length) % g.team.length); if (this.sec !== 'umbrario' || this.vista !== 'criaturas') return;
    const L = filtradas(this), i = L.indexOf(this.sel.umbrario); if (L.length) this.act('umbrario', L[i < 0 ? 0 : (i + d + L.length) % L.length]);
  }
  act(a, v, ev) {
    const g = this.g; if (a === 'x') return this.close(); if (a === 'sec') return this.ir(v); if (a === 'mute') return panelVolumen(g).then(() => { if (this.on) this.pinta(); }); if (a === 'ajustes') { this.close(); return g.ajustes(); }
    if (a === 'usar') return this.usar(this.sel.mochila, +v); if (a === 'ensena') { const id = this.sel.mochila; if (g.battle) return snd('ui_error'); this.close(); return g.usaDisco(id, g.team[+v]); } if (a === 'cambia') return this.cambia(+v); if (a === 'quitar') return this.equipa(null, g.team[+v]); if (a === 'ajusta') return this.ajusta(v); if (a === 'llevar') { this.sel.mochila = v; this.bolsillo = 'equipar'; this.ir('mochila'); if (this.movil) { this.dentro = true; this.pinta(); } return; } if (a === 'paso') return this.paso(+v); const F = this.dex; if (a === 'viajar') return this.viaja(v); if (a === 'carta') { this.carta = v; snd('ui_mover'); return this.pinta(); } if (a === 'zarpa' || a === 'hogar') { if (a === 'zarpa' ? !g.puedeZarpar : !g.puedeIrHoguera(v)) return snd('ui_error'); this.close(); return a === 'zarpa' ? g.zarpa(v) : g.vaHoguera(v); } if (['nodo', 'elige', 'reinicia', 'don', 'serie'].includes(a)) return this.mejora(a, v); if (a === 'traje') { const ok = g.prog.ponTraje(this.sel.umbrario, v === 'shiny' ? v : null); snd(ok ? 'ui_confirmar' : 'ui_error'); if (ok) g.save(); this.listado = ''; return this.pinta(); } if (a === 'editar') { this.close(); return abreFichas(g, v, 'refugio').catch(() => { }); } if (a === 'fuera') this.dentro = false; else if (a === 'vista') this.vista = v; else if (a === 'ver') F.ver = F.ver === v ? 'todas' : v; else if (a === 'orden') F.orden = F.orden === 'num' ? 'abc' : 'num'; else if (a === 'modo') F.modo = F.modo === 'lista' ? 'cuadros' : 'lista'; else if (a === 'abretipos') F.abre = !F.abre; else if (a === 'filtipo') { F.tipo = F.tipo === v ? '' : v; F.abre = false; } else if (a === 'bolsillo') { this.bolsillo = v; this.sel.mochila = null; this.aviso = ''; } else if (a === 'pagina') { this.pagina = v; this.sel.mov = null; } else if (a === 'plano') { const r = ev.currentTarget && this.el.querySelector('.plano canvas').getBoundingClientRect(), id = this.M?.sala((ev.clientX - r.left) / r.width * this.mw, (ev.clientY - r.top) / r.height * this.mh); if (id === undefined) return; this.sel.mapa = id; } else if (a === 'hoja') { this.hoja = v; this.sel.mov = null; } else { this.sel[a] = a === 'equipo' ? +v : v; this.aviso = ''; if (['equipo', 'umbrario', 'mochila'].includes(a)) { this.dentro = true; this.sel.mov = null; } } snd('ui_mover'); this.pinta();
  }
  // Gasta caramelos, pone o quita lo desbloqueado, o devuelve los caramelos gastados
  mejora(a, v) {
    const g = this.g, P = g.prog, id = this.sel.umbrario; if (!this.hub) return; let ok = true; if (a === 'nodo') ok = P.desbloquear(id, v); else if (a === 'don') ok = P.ponDon(id, v); else if (a === 'serie') ok = P.ponSerie(id, v); else if (a === 'elige') ok = P.elegir(id, ...v.split(':')); else P.reiniciar(id);
    snd(!ok ? 'ui_error' : a === 'nodo' ? 'mejora' : 'ui_confirmar'); if (ok) { g.save(); this.listado = ''; } this.pinta();
  }
  // Cambia un movimiento, la naturaleza o la habilidad de la criatura elegida: 'ataque:id', 'naturaleza:id' o 'habilidad:id'. El movimiento entra donde esté el marcado, o en un hueco libre
  ajusta(v) {
    const g = this.g, c = g.team[this.sel.equipo], [que, id] = v.split(':'), ok = !!c && g.ajustaCriatura(c, que, id, que === 'ataque' && c.ataques.length - 1 >= g.prog.K.partida.ataquesMax ? this.sel.mov : null);
    snd(ok ? 'ui_confirmar' : 'ui_error'); if (ok && que === 'ataque') this.sel.mov = id; this.pinta();
  }
  cambia(j) { // la elegida cambia de sitio con la j. Las posiciones 0 y 1 del equipo salen a combatir
    const g = this.g, T = g.team, i = this.sel.equipo, c = T[i]; if (!c || !T[j] || i === j || g.battle) return; if (g.formacion) g.formacion(i, j); else { [T[i], T[j]] = [T[j], T[i]]; const p = g.ally?.pos.clone(); g.active = Math.max(0, T.findIndex(c => c.vida > 0)); g.spawnAlly(T[g.active].id); if (p) g.ally.pos.copy(p); g.ui.hud(); } this.sel.equipo = j = g.team.indexOf(c); snd('invocar'); this.pinta(); this.el.querySelector(`[data-a=equipo][data-v="${j}"]`)?.focus({ preventScroll: true });
  }
  viaja(id) { const g = this.g, s = this.piso().salas.find(q => String(q.id) === id); if (!s || !g.puedeViajar?.(s.id)) return snd('ui_error'); this.close(); g.viajar(s.id); }

  // ---------- dibujo
  marco() {
    const W = innerWidth, H = innerHeight, movil = W < 820 || H < 480, S = movil ? 2 : 3, L = this.el.querySelector('.lb'); this.movil = movil; this.S = S; this.el.classList.toggle('mov', movil);
    const w = movil ? Math.min(620, W - 8) : Math.min(1260, W - 48), h = movil ? H - 118 : Math.min(750, H - 128); this.w = w - w % S; this.h = h - h % S; L.style.width = this.w + 'px'; L.style.height = this.h + 'px'; libro(L.firstChild, this.w / S, this.h / S, !movil); this.listado = ''; this.pinta();
  }
  pinta() {
    const e = this.el, f = document.activeElement?.closest?.('#menu [data-a]'), fa = f && [f.dataset.a, f.dataset.v], [p1, p2] = e.querySelectorAll('.pg'), sc = [p1.scrollTop, p2.scrollTop, e.querySelector('.sc').scrollTop], misma = this._sec === this.sec && this._el === e;
    e.querySelectorAll('nav button').forEach(b => { b.classList.toggle('on', b.dataset.v === this.sec); b.setAttribute('aria-current', b.dataset.v === this.sec); }); e.querySelector('[data-a=mute]').textContent = 'Sonido: ' + nivelSonido(this.g);
    e.dataset.sec = this.sec; const [a, b] = this[this.sec](), clave = [this.sel.umbrario, this.hoja, this.vista, this.sec === 'equipo' && this.sel.equipo + this.pagina, this.bolsillo, this.dentro].join(); const li = e.querySelector('.dxl, .obs'), ly = li?.scrollTop, mls = e.querySelector('.mls')?.scrollTop, pgn = e.querySelector('.pgn')?.scrollTop;
    // En el móvil, la lista y la ficha son dos pantallas: se entra tocando una fila y se vuelve con su botón
    const dos = this.movil && (['equipo', 'mochila'].includes(this.sec) || this.sec === 'umbrario' && this.vista === 'criaturas'); e.classList.toggle('lista', dos && !this.dentro); e.classList.toggle('den', dos && this.dentro);
    if (a !== null) p1.innerHTML = a; p2.innerHTML = b; if (a !== null && ly) { const n = p1.querySelector('.dxl, .obs'); if (n && this._lista === this.listaDe) n.scrollTop = ly; } this._lista = this.listaDe; if (clave === this._clave) for (const [q, y] of [['.mls', mls], ['.pgn', pgn]]) { const n = p2.querySelector(q); if (n && y) n.scrollTop = y; }
    if (!this.movil) { const l = p2.querySelector('.mls'), o = l?.querySelector('.on'); if (o) { const y = o.offsetTop - l.offsetTop; if (y < l.scrollTop) l.scrollTop = y - 3; else if (y + o.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = y + o.offsetHeight - l.clientHeight + 3; } } if (this.sec === 'umbrario' && this.vista === 'criaturas') marca(this, this.sel.umbrario); if (misma) { p1.scrollTop = sc[0]; if (clave === this._clave) p2.scrollTop = sc[1]; else { p2.scrollTop = 0; p2.classList.remove('pasa'); void p2.offsetWidth; p2.classList.add('pasa'); } const c = e.querySelector('.sc'); if (this.movil && this.dentro !== this._den) { if (this.dentro) { this.yLista = sc[2]; c.scrollTop = 0; } else c.scrollTop = this.yLista || 0; } else c.scrollTop = sc[2]; } else { p1.scrollTop = p2.scrollTop = e.querySelector('.sc').scrollTop = 0; e.querySelector('.lb').classList.remove('gira'); void e.offsetWidth; e.querySelector('.lb').classList.add('gira'); } this._sec = this.sec; this._el = e; this._clave = clave; this._den = this.dentro;
    if (this.sec === 'mapa') this.plano(); if (fa) (e.querySelector(`[data-a="${fa[0]}"]${fa[1] === undefined ? '' : `[data-v="${fa[1]}"]`}:not(:disabled)`) || e.querySelector('nav .on'))?.focus({ preventScroll: true });
  }
  // Ventana de 64 con la criatura, con su GIF tal cual; las grandes enseñan la cabeza, y salen enteras en grande (s = 2) o reducidas (s = 0, para las siluetas)
  spr(id, s, cls = '') {
    const m = medidas(id), n = m.celda, foto = `background-image:url(${rutaSprite(id)})`;
    if (![64, 96, 192].includes(SPR[id].celda) || m.celdaX && m.celdaX !== n) { const z = s > 1 ? 2 : 1, W = SPR[id].celdaX || SPR[id].celda; return `<span class="spr cabe ${cls}" style="--z:${z};${W && Math.max(W, n) <= 64 ? `background-size:${W * z}px ${n * z}px;` : ''}${foto}"></span>`; } // GIF de cualquier tamaño: entero y a píxel exacto si cabe
    const ent = s > 1 && n > 64, tod = s === 0, z = tod ? 64 / n : ent && (n > 96 || this.movil) ? 1 : s, v = ent || tod ? n : 64, k = q => Math.round(Math.max(0, Math.min(n - v, q - v / 2)));
    return `<span class="spr ${cls}" style="--z:${z};--n:${n};--v:${v};--x:${k(m.cara[0])};--y:${k(m.cara[1])};${foto}"></span>`;
  }
  tipos(L) { return `<span class="tps">${L.map(t => `<span class="tp" style="--c:${TC[t]}">${icon(t, TC[t], 2)}${TN[t]}</span>`).join('')}</span>`; }
  vida(c) { const p = pc(c.vida, c.vidaMax); return `<span class="vd"><i class="${p < 25 ? 'lo' : p < 50 ? 'md' : ''}" style="width:${p}%"></i></span><span class="vn">${c.vida}/${c.vidaMax}</span>`; }

  mochila() { return mochila(this); }

  // El piso generado vive en run.mapa; sin él se dibuja el recorrido fijo de la demo
  piso() {
    const g = this.g, m = g.run.mapa; if (m?.piso) {
      const has = (L, id) => L?.has ? L.has(id) : !!L?.includes(id), forma = s => { const c = []; s.filas.forEach((f, j) => [...f].forEach((q, i) => q !== '.' && c.push([s.rejilla.x + i, s.rejilla.y + j]))); return c; }, salas = m.piso.salas.filter(s => !s.oculta).map(s => ({ id: s.id, tipo: s.tipo, tema: s.tema, faro: s.id === m.piso.faro, nombre: s.nombre, celdas: forma(s), estado: s.id === m.actual ? 'actual' : has(m.visitadas, s.id) ? 'visitada' : has(m.conocidas, s.id) ? 'conocida' : '', limpia: has(m.limpias, s.id), resto: g.conResto(s) })).filter(s => s.estado), ok = new Set(salas.map(s => s.id));
      return { salas: salas.map(s => ({ ...s, visible: g.sabe(s) })), enlaces: m.piso.enlaces.filter(e => ok.has(e.a) && ok.has(e.b) && (g.run.vista === g.run.planta || has(m.visitadas, e.a) || has(m.visitadas, e.b) || e.a === m.actual || e.b === m.actual)) };
    }
    const S = g.D.partidaDemo.salas, i = g.run.i, P = [[0, 6], [3, 6], [6, 6], [6, 3], [3, 3], [0, 3], [0, 0], [3, 0], [6, 0]]; this.rec ||= {}; if (this.recRun !== g.run) { this.recRun = g.run; this.rec = {}; } this.rec[i] = g.room?.spec?.theme;
    const salas = S.map((t, j) => ({ id: j, tipo: t, x: (P[j] || [j * 3, 0])[0], y: (P[j] || [0, 0])[1], w: 2, h: 2, tema: this.rec[j], estado: j === i ? 'actual' : j < i ? 'visitada' : 'conocida', limpia: j < i || (j === i && g.clear), visible: j <= i })); return { salas, enlaces: S.slice(1).map((_, j) => ({ a: j, b: j + 1 })) };
  }
  mapa() {
    if (this.carta && this.g.archipielago) return paginaIslas(this); const g = this.g, P = this.piso(), s = P.salas.find(q => String(q.id) === String(this.sel.mapa)) || P.salas.find(q => q.estado === 'actual') || P.salas[0]; this.P = P; this.sel.mapa = s?.id; const n = P.salas.filter(q => q.estado !== 'conocida').length;
    let d = ''; if (s) { const I = s.visible ? deSala(s) : ['Sin explorar', 'duda', g.team.length ? 'Entra para saber qué hay. Si hay un enemigo, la puerta se cerrará detrás de ti.' : ''], v = g.puedeViajar?.(s.id); d = `<div class="fi"><h2>${icon(I[1], INK, 3)}${I[0]}</h2><p class="es">${s.nombre && s.visible && s.nombre !== I[0] ? s.nombre + '. ' : ''}${s.estado === 'actual' ? 'Estás aquí' : s.limpia ? 'Superada' : s.estado === 'visitada' ? 'Visitada' : 'Sin pisar'}</p><p>${s.resto ? 'La marea ha dejado algo aquí.' : s.limpia && s.tipo !== 'inicio' && s.estado !== 'actual' ? 'Ya no queda nada peligroso aquí.' : s.tipo === 'inicio' && g.archipielago ? 'Aquí atraca el barco.' : I[2]}</p>${g.viajar && s.estado !== 'actual' ? `<button class="bt" data-a="viajar" data-v="${s.id}" ${v ? '' : 'disabled'}>${v ? g.vuela(s.id) ? 'Volar hasta aquí' : 'Ir hasta aquí' : g.battle ? 'No en combate' : s.estado === 'conocida' ? 'Aún no has llegado' : 'Ahora no puedes'}</button>` : ''}</div>`; }
    if (g.archipielago) return [vistas(this) + notaIsla(this), `<div class="plano"><canvas data-a="plano"></canvas><div class="mc"></div></div>${d}`]; const { n: N, i: I, plantas: Pl } = g.recorrido; return [`<h2>${g.planta.nombre} <small>planta ${I + 1} de ${N}${g.D.mundos?.[g.planta.mundo - 1] ? `, ${g.D.mundos[g.planta.mundo - 1].nombre}` : ''}</small></h2><div class="pisos">${Pl.map((p, i) => `<span class="${i < I ? 'ok' : i === I ? 'on' : ''}" title="${p.nombre}">${i + 1}</span>`).join('<i></i>')}</div><p class="nt">${g.lugar()}. ${I === N - 1 ? 'Es la última: vence a su jefe para salir' : g.lider ? `Vence a ${g.T[g.lider.id].nombre} para ganar su medalla y bajar` : 'Vence a su jefe para bajar a la siguiente'}</p><dl class="cta">${g.estadisticas().filter(([t]) => t !== 'Planta').map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`, `<div class="plano"><canvas data-a="plano"></canvas><div class="mc"></div></div>${d}`];
  }
  plano() {
    if (this.carta && this.g.archipielago) return pintaIslas(this);
    const S = this.S, c = this.el.querySelector('.plano'), w = Math.floor((c.clientWidth - (this.movil ? 0 : this.g.archipielago ? 232 + 120 : 300 + 232)) / S), h = Math.floor(c.clientHeight / S), cv = c.firstChild; this.mw = w; this.mh = h; const A = this.P.salas; this.M = mapa(cv, w, h, A, this.P.enlaces, this.sel.mapa, { pad: this.movil ? 8 : 24, umax: this.g.run.mapa?.piso ? 7 : 22, fondo: this.g.archipielago ? fondoIsla(this.g) : undefined, arriba: this.g.archipielago && !this.movil }); cv.style.width = w * S + 'px'; cv.style.height = h * S + 'px'; if (!this.M) return;
    c.querySelector('.mc').innerHTML = A.map(s => { const [x, y] = this.M.pos(s), I = s.visible ? deSala(s)[1] : 'duda', act = s.estado === 'actual', z = this.M.u < 2.2 ? 2 : 3; return `<button data-a="mapa" data-v="${s.id}" class="${s.estado} ${s.limpia && !s.resto ? 'li' : ''} ${s.resto ? 'mr' : ''} ${String(s.id) === String(this.sel.mapa) ? 'on' : ''}" style="left:${x * S}px;top:${y * S}px" aria-label="${s.visible ? deSala(s)[0] : 'Sin explorar'}">${act ? `<span class="aq">${arte('bola_1', 3)}</span>` : icon(I, s.estado === 'conocida' ? '#fff0d0' : s.limpia ? '#e8d0b0' : '#ffe08a', z)}</button>`; }).join('');
  }

  equipo() { return equipo(this); }

  misiones() { return diarioMisiones(this); }

  mejoras() {
    const g = this.g, R = g.run.rel.map(id => g.R.find(r => r.id === id)).filter(Boolean), li = (r, cls = '', ex = '') => `<div class="me ${cls}">${hayArte(r.id) ? arte(r.id, 3) : arte('mejoras', 3)}<div><b>${r.nombre}</b><p>${(r.texto || '').replace(/ \([^)]*timer[^)]*\)/, '')}</p></div>${ex}</div>`;
    const dones = clavesMejoras(this, INK); const W = g.mechas(), KM = g.D.poderes, me = W.map(m => `<div class="me"><span class="art">${icon(m.icono, m.color, 3)}</span><div><b>${m.nombre}</b><p>${m.dice}</p></div><span class="se" style="--c:${m.color}">${'●'.repeat(m.nivel)}${'○'.repeat(KM.max - m.nivel)}${m.prendida ? ' +1' : ''}</span></div>`).join(''); const KT = g.D.talentos, tal = KT.lista.map(t => ({ t, e: estado(KT, g.meta.talentos, t), c: KT.ramas.find(r => r.id === t.rama).color })).filter(q => q.e.nivel).map(({ t, e, c }) => `<div class="me ${e.nivel ? '' : 'lk'}"><span class="art">${icon(t.icono, e.nivel ? c : INK, 3)}</span><div><b>${t.nombre}</b><p>${textoTalento(t, e.nivel || 1)}</p></div><span class="se" style="--c:${c}">${'●'.repeat(e.nivel)}${'○'.repeat(e.max - e.nivel)}</span></div>`).join('') || '<div class="va"><p>Aún no has aprendido ninguna.</p></div>'; const LE = g.lecciones(), pips = m => `<span class="se" style="--c:${m.color}">${'●'.repeat(m.nivel)}${'○'.repeat(m.max - m.nivel)}</span>`, fila = (m, cls, t, ex = '') => `<div class="me ${cls}"><span class="art">${icon(m.icono, cls ? INK : m.color, 3)}</span><div><b>${m.nombre}</b><p>${t}</p></div>${ex}</div>`, senda = m => `${m.texto}${m.lore ? `. <i>«${m.lore}»</i>` : ''}<br>${m.niveles.map((q, i) => `<span class="${i < m.nivel ? 'nsi' : 'nno'}"><b>Nv. ${i + 1}</b> ${q.texto}</span>`).join('<br>')}`, tope = !LE.some(m => m.cabe && !m.nivel), mias = LE.filter(m => m.nivel).map(m => fila(m, '', senda(m), pips(m))).join(''), otras = LE.filter(m => !m.nivel && m.abierta).map(m => fila(m, 'ow', senda(m))).join(''), cerradas = LE.filter(m => !m.abierta).map(m => fila(m, 'lk', `${m.falta} (${m.llevas} de ${m.pide.n}). ${senda(m)}`)).join(''); return [`<h2>Tributos</h2><p class="nt">Tuyos, no de tus criaturas. Eliges uno al empezar y otro en cada planta: uno nuevo o subir uno que ya llevas. Puedes combinar ${g.D.entrenador.maxClases}. Duran esta partida</p>${mias || '<div class="va"><p>Aún no has elegido ninguno.</p></div>'}${otras ? `<h3>${tope ? 'Ya no caben más en esta partida' : 'Pueden tocarte'}</h3>${otras}` : ''}${cerradas ? `<h3>Por desbloquear</h3>${cerradas}` : ''}<h2 class="h2b">Mechas</h2><p class="nt">Dos de la misma llama la prenden: valen un nivel más. Duran esta partida</p>${me || '<div class="va"><p>Aún no llevas ninguna mecha. Busca un altar.</p></div>'}${(p => p ? `<h2 class="h2b">Regalo de la cámara</h2><p class="nt">Dura hasta el final de esta partida</p>${fila(p, '', p.texto)}` : '')(pasivaDe(g.run.origen?.pasiva))}${(L => L.length ? `<h2 class="h2b">Lo que dejaron las aves</h2><p class="nt">Dura hasta el final de esta partida</p>${L.map(p => fila(p, '', p.texto)).join('')}` : '')(pasivasAves(g.run.aves))}${(L => L.length ? `<h2 class="h2b">Lo que dejaron las islas</h2><p class="nt">Dura hasta el final de esta partida</p>${L.map(p => fila(p, '', p.texto)).join('')}` : '')([...pasivasLugares(g.run.lugares), ...pasivasLeyendas(g.run.leyendas)])}<h2 class="h2b">Objetos clave</h2><p class="nt">Los da cada líder la primera vez que le vences, y algunas misiones. Los llevas siempre contigo</p>${dones}<h2 class="h2b">Reliquias</h2><p class="nt">Duran hasta el final de esta partida</p>${R.map(r => li(r)).join('') || '<div class="va"><p>Aún no tienes ninguna. Gana un combate o abre un cofre para elegir la primera.</p></div>'}`, `<h2>Permanentes</h2><p class="nt">Son de tu árbol de habilidades. Se compran con ceniza en la Fragua, antes de bajar. Tienes ${g.meta.ceniza} guardada</p>${tal}`];
  }

  // Lo que decide si la lista de la izquierda hay que volver a pintarla. Con mil especies, cambiar de una a otra solo mueve la marca
  get listaDe() { const { ver, tipo, modo, orden, abre } = this.dex; return this.sec === 'umbrario' ? [this.vista, ver, tipo, modo, orden, abre].join() : this.sec + this.bolsillo; }
  umbrario() {
    const g = this.g, tab = `<div class="tb">${[['criaturas', 'Criaturas'], ['tipos', 'Tabla de tipos'], ['discos', 'Discos'], ['diario', 'Diario']].map(([k, n]) => `<button data-a="vista" data-v="${k}" class="${this.vista === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (this.vista !== 'criaturas') { this.listado = ''; return this.vista === 'discos' ? album(this, tab) : this.vista === 'tipos' ? this.tabla(tab) : this.diario(tab); }
    if (!g.D.criaturas[this.sel.umbrario]) this.sel.umbrario = (this.hub ? g.meta.starters?.[0] : g.prog.base(g.team[0]?.id)) || Object.keys(g.D.criaturas)[0];
    const b = entrada(this), k = this.listaDe; if (this.listado === k && this.el.querySelector('.dxl')) return [null, b]; const a = registro(this, tab); this.listado = k; return [a, b];
  }
  // Lo que sabes de cada mundo: su historia, cómo acabó y las inscripciones que has leído
  diario(tab) {
    const g = this.g, V = g.meta.mundos || {}, L = g.meta.voces || [], W = (g.D.mundos || []).filter((m, i) => { const P = g.D.plantas.filter(p => p.mundo === i + 1); return V[m.id] || !P.length || !P.every(p => oculta(g.D.regiones, g.D.plantas, p)); }), hoja = m => { const v = V[m.id], n = m.voces?.length || 0, k = (m.voces || []).filter((_, i) => L.includes(`${m.id}.${i}`)).length; if (!v) return '<div class="di no"><h3>Sin descubrir</h3><p>Baja más para saber qué hay aquí.</p></div>';
      return `<div class="di" style="--c:${m.color}"><h3>${m.nombre}</h3><p class="nt">${m.texto}</p>${m.historia.map(t => `<p>${t}</p>`).join('')}${v.fin ? `<h4>Cómo acabó</h4>${m.desenlace.map(t => `<p>${t.replaceAll('{jefe}', v.fin)}</p>`).join('')}` : ''}<h4>Inscripciones: ${k} de ${n}</h4>${(m.voces || []).map((q, i) => L.includes(`${m.id}.${i}`) ? `<p><b>${q.titulo}.</b> ${q.texto}</p>` : '').join('')}</div>`; };
    const [a, ...b] = W.map(hoja); return [`${tab}${this.medallas()}${a || ''}`, b.join('')];
  }
  // Quién da un objeto clave: el líder de su planta o el jefe
  quienEnsena(d) { const g = this.g; if (d.mision) return `«${g.D.misiones.lista.find(m => m.id === d.mision)?.nombre ?? 'por descubrir'}»`; const p = g.D.plantas.find(p => p.id === d.planta), l = liderDe(g.D.gimnasios, p); return l ? g.T[l.id].nombre : `quien guarda ${p?.nombre ?? 'su planta'}`; }
  // La vitrina de medallas, con las que faltan en gris
  medallas() { const g = this.g, L = (g.D.gimnasios?.lideres.lista ?? []).filter(l => g.run ? g.deAqui(l) : !l.region), M = g.meta.medallas ?? {}; return L.length ? `<h4>Medallas: ${L.filter(l => M[l.id]).length} de ${L.length}</h4><div class="mds">${L.map(l => `<span title="${M[l.id] ? l.medalla.nombre : 'Sin conseguir'}">${medalla(l, 2, !!M[l.id], !!g.meta.medallasDuras?.[l.id])}${M[l.id] ? g.T[l.id].nombre : '?'}</span>`).join('')}</div>` : ''; }
  tabla(tab) {
    const D = this.g.D, t = this.sel.tipo, K = Object.keys(TN).filter(k => D.tipos[k]), of = (f, m) => K.filter(k => f(k) === m), row = (f, L) => L.map(([m, n]) => { const G = of(f, m); return G.length ? `<div class="tr"><b>${mul(m)}</b><span>${n}</span><div class="tps">${G.map(k => `<button class="tp" data-a="tipo" data-v="${k}" style="--c:${TC[k]}">${icon(k, '#fffaf0', 2)}${TN[k]}</button>`).join('')}</div></div>` : ''; }).join('') || '<p>Daño normal con todos.</p>';
    return [`${tab}<div class="ti">${K.map(k => `<button data-a="tipo" data-v="${k}" class="${k === t ? 'on' : ''}" style="--c:${TC[k]}">${icon(k, '#fffaf0', 2)}${TN[k]}</button>`).join('')}</div>`, `<h2 class="tt2">${icon(t, TC[t], 4)}${TN[t]}</h2><h3>Cuando ataca</h3>${row(k => D.tipos[t].contra[k] ?? 1, [[2, 'Muy eficaz'], [.5, 'Poco eficaz'], [0, 'No afecta']])}<h3>Cuando se defiende</h3>${row(k => D.tipos[k].contra[t] ?? 1, [[2, 'Le duele'], [.5, 'Resiste'], [0, 'Inmune']])}`];
  }
}
export const abrirMenu = (g, sec) => (g.menu ||= new Menu(g)).open(sec);
