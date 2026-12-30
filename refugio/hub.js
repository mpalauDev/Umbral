// La presala: el refugio de la farolera. Se camina por él y se eligen entrenador y mejoras antes de bajar. La criatura inicial no: la da el profesor, ya abajo (roguelike/eleccion.js).
// El decorado se construye en sala.js.
import * as THREE from '../vendor/three.module.min.js';
import { mat, RIGHT, BACK } from '../render/gfx.js';
import { lerp, damp, angDiff, TAU, camino } from '../nucleo/util.js';
import { enBorde } from '../interfaz/ui.js';
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { verRecords } from './records.js';
import { elegidas } from '../roguelike/iniciales.js';
import { verTalentos } from './talentos.js';
import { verVitrina } from './vitrina.js';
import { verBazar } from './bazar.js';
import { exteriorAbierto, primera } from '../roguelike/regiones.js';
import { Trainer } from '../criaturas/actor.js';
import { enRama, nivelDe } from '../roguelike/talentos.js';
import { SKINS, TRAINER_SKINS, skinGeo, skinReady, skinOwned, wear } from './skins.js';

import { compraEntrenador, PERSONAJES, actualizaEntrenadores, disponible, progresoPersonaje, seleccionaEntrenador, personajeDe } from '../roguelike/personajes.js';

import { buildHub, V, H, MZ } from './sala.js';

// ---------- la presala en marcha
const E = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const css = c => '#' + c.toString(16).padStart(6, '0');
const coarse = () => matchMedia('(pointer:coarse)').matches;

/** Monta la presala y espera a que se cruce la puerta. Devuelve true, false si se sale al título o 'fuera' si se sale al jardín. desde: 'fuera' si se vuelve de allí. */
export async function enterHub(g, desde = 'inicio') {
  const m = g.meta;
  m.skins ||= []; const nuevos = actualizaEntrenadores(m); if (!m.skin || !skinOwned(m, m.skin)) m.skin = m.entrenador; const parejas = elegidas(g.D, m, 2).length > 1; if (!parejas) m.dos = false; g.save();
  g.mode = 'trans'; g.run = null; g.team = []; g.ui.tip(''); (g.ui.dt || []).forEach((_, i) => g.ui.doorTag(i)); if (g.gfx.wipe > 0) { g.gfx.wipeAt = g.hero.position.clone().setY(1); await g.tween(.3, t => { g.gfx.wipe = 1 - t; }); }
  g.setRoom({ theme: 'jardin', kind: 'hub', exits: [], build: () => buildHub(g) }); wear(g, m.skin); g.gfx.sat = 1.08; g.gfx.dim = g.base = g.lampMul = 1; g.music('exploracion'); document.body.classList.remove('title', 'fight', 'dark'); document.body.classList.add('hub');
  const room = g.room, h = g.hero, root = E('div', 'hubui'); g.ui.root.append(root);
  const bag = () => { document.querySelector('#path').innerHTML = document.querySelector('#rel').innerHTML = document.querySelector('#team').innerHTML = ''; document.querySelector('#bag').innerHTML = `<span title="Ceniza">${icon('ceniza', '#ffc94a', 2)}${m.ceniza}</span>`; }; bag();
  h.position.copy(BACK).multiplyScalar(-.6); h.rotation.y = -Math.PI * .75; if (desde === 'fuera') { h.position.copy(room.jardin).add(V(-.2, 0, -1.3)); h.rotation.y = Math.PI; }
  // El jardín: cerrado hasta completar la primera región. La primera vez que se puede, se ve cómo caen las cadenas
  const fuera = exteriorAbierto(g.D.regiones, m), estrena = fuera && !m.regiones.puerta; room.verja.abre(fuera && !estrena ? 1 : 0);

  // Uno o dos jugadores
  const quienes = E('div', 'hdos'); root.append(quienes); quienes.hidden = !parejas;
  const pintaDos = () => { quienes.innerHTML = `<div role="group" aria-label="Jugadores">${[1, 2].map(n => `<button data-n="${n}" aria-pressed="${!!m.dos === n > 1}">${n === 1 ? '1 jugador' : '2 jugadores'}</button>`).join('')}${coarse() ? '' : '<kbd>P</kbd>'}</div>${m.dos ? `<small>Un bicho cada uno en combate y hasta ${g.D.captura.equipoPorJugador} por jugador</small>` : ''}`; };
  const ponDos = v => { if (g.mode !== 'explore' || quienes.hidden || !!m.dos === v) return; m.dos = v; g.save(); snd('ui_confirmar'); pintaDos(); };
  quienes.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); ponDos(b.dataset.n === '2'); }); pintaDos();

  // reflejo: misma malla y mismos huesos, con la x invertida al otro lado del muro
  const rf = new THREE.SkinnedMesh(h.geometry, mat({}, 14)); rf.bind(h.skeleton, new THREE.Matrix4()); rf.bindMode = 'detached'; rf.matrixAutoUpdate = false; rf.frustumCulled = false; rf.visible = false; room.group.add(rf); const MX = -H + .45, FL = new THREE.Matrix4().makeScale(-1, 1, 1).setPosition(2 * MX, 0, 0);
  const lamps = () => { for (const l of room.lamps) { const on = enRama(g.D.talentos, m.talentos, l.rama) >= l.desde; l.on.visible = on; l.off.visible = !on; l.l.base = on ? .85 : 0; if (!on) l.l.i = 0; } }; lamps();

  const ST = [
    { k: 'mir', p: V(-H + 1.75, 0, MZ), r: 1.7, y: 3.75, at: V(-H + .5, 0, MZ), name: 'Entrenadores', verb: 'Elegir entrenador', ic: 'cambio', c: '#8af0dc', go: () => mirror() },
    { k: 'fra', p: room.forge, r: 1.9, y: 2.0, name: 'Fragua', verb: 'Árbol de habilidades', ic: 'ceniza', c: '#ffb35c', go: () => forge() },
    { k: 'bes', p: room.atril, r: 1.8, y: 2.35, name: 'Umbrario', verb: 'Mejorar bichos', ic: 'ojo', c: '#c89cf8', go: () => { snd('ui_confirmar'); g.menu.abrirRefugio(); } },
    { k: 'rec', p: room.estela, r: 1.8, y: 2.9, name: 'Récords', verb: 'Mejores partidas', ic: 'cofre', c: '#ffd45a', go: async () => { snd('ui_confirmar'); g.mode = 'panel'; g.heroSpd = 0; await verRecords(g); g.mode = 'explore'; } },
    { k: 'vit', p: room.vitrina, r: 1.9, y: 3.6, name: 'Medallas', verb: 'Ver las medallas', ic: 'estrella', c: '#ffe08a', go: () => abre(() => verVitrina(g, 'medallas')) },
    { k: 'cla', p: room.repisa, r: 1.8, y: 3.4, name: 'Objetos clave', verb: 'Ver los objetos clave', ic: 'llave', c: '#ffd45a', go: () => abre(() => verVitrina(g, 'claves')) },
    { k: 'baz', p: room.bazar, r: 1.9, y: 3.2, name: g.D.bazar.nombre, verb: 'Comprar', ic: 'ceniza', c: '#ff9a6a', go: () => abre(() => verBazar(g, bag)) },
    { k: 'jar', p: room.jardin, r: 1.7, y: 3.5, name: fuera ? 'Salir al jardín' : 'Puerta cerrada', verb: fuera ? 'Salir al jardín' : 'Mirar la puerta', ic: fuera ? 'planta' : 'cerradura', c: fuera ? '#9cf07c' : '#a890b8', go: () => fuera ? sale() : abre(() => g.ui.modal(`<h2>La puerta del jardín</h2><p>Las cadenas no tienen cerradura, solo un farol grabado. Al otro lado se oye agua.</p><p class="lan">Completa ${primera(g.D.regiones).nombre}: consigue sus ocho medallas y vence a quien espera al final. Llevas ${(g.D.gimnasios?.lideres.lista ?? []).filter(l => !l.region && m.medallas?.[l.id]).length} de 8 medallas.</p><button class="go" data-v="ok" data-k="Escape" data-enter>Volver</button>`)) },
    { k: 'door', p: room.doors[0].pos, r: 2.4, y: 3.1, name: 'Mazmorra', verb: '', ic: 'combate', c: '#5fe0d0', go: () => leave() }
  ];
  const abre = async f => { if (g.mode !== 'explore') return; snd('ui_confirmar'); g.mode = 'panel'; g.heroSpd = 0; g.ptr = null; root.hidden = true; await f(); root.hidden = false; g.mode = 'explore'; };
  if (g.T[g.D.bazar.tendero]) { const t = new Trainer(g, g.D.bazar.tendero); g.actors.add(t); t.pos.copy(room.tendero); t.face(1); }
  const selector = E('button', 'htrainer'); selector.type = 'button'; root.append(selector);
  const pintaEntrenador = () => { const p = personajeDe(m.entrenador); selector.innerHTML = `${icon('cambio', p.color, 2)}<span><b>Entrenadores</b><small>${p.nombre} · ${p.pasiva}</small></span>`; };
  pintaEntrenador(); selector.onclick = () => { if (g.mode === 'explore') { walk = null; g.destino = null; void mirror(true); } };
  // La enciclopedia: todo lo que hay en el juego
  const enc = E('button', 'hencic', `${icon('ojo', '#ffd45a', 2)}Enciclopedia${coarse() ? '' : '<kbd>L</kbd>'}`); enc.type = 'button'; root.append(enc); const verTodo = () => { walk = null; g.destino = null; return abre(() => g.enciclopedia()); }; enc.onclick = () => { enc.blur(); void verTodo(); };
  for (const s of ST) { s.el = E('button', 'htag'); s.el.style.setProperty('--c', s.c); s.el.onclick = () => { if (g.mode === 'explore') near === s ? s.go() : (g.destino = null, walk = s, route = path(h.position, s.p)); }; root.append(s.el); s.w = s.p; }
  let near = null, walk = null, done; const out = new Promise(r => { done = r; }), key = coarse() ? '' : '<kbd>E</kbd>';

  // camino más corto esquivando los muebles, sobre una rejilla de media unidad
  let route = [], stuck = 0; const path = (a, b) => camino(a, b, (x, z) => room.free(x, z, .33));

  // panel lateral con lista: lo usa el espejo
  function panel({ title, sub, items, start = 0, on, act, extra, clase = '' }) {
    return new Promise(res => {
      g.mode = 'panel'; g.heroSpd = 0; g.ptr = null; root.hidden = true; let i = start; const e = E('div', 'hpan ' + clase, `<h2>${title}</h2><p class="sub"></p><div class="ls" role="listbox"></div><p class="tx"></p><button class="go"></button>${extra ? `<button class="hsecondary">${extra}</button>` : ''}<button class="lnk">Volver${coarse() ? '' : ' (Esc)'}</button>`); document.body.append(e);
      const ls = e.querySelector('.ls'), go = e.querySelector('.go');
      const draw = () => { const L = items(); e.querySelector('.sub').innerHTML = sub(); ls.innerHTML = L.map((x, j) => `<button role="option" aria-selected="${j === i}" class="${j === i ? 'on' : ''} ${x.dim ? 'dim' : ''}">${x.pic}<b>${x.name}</b><i>${x.tag}</i></button>`).join(''); [...ls.children].forEach((b, j) => { b.onclick = () => sel(j); }); const x = L[i]; e.querySelector('.tx').textContent = x.text; go.innerHTML = x.btn; go.disabled = !x.can; ls.children[i].scrollIntoView({ block: 'nearest' }); };
      const sel = j => { const n = items().length; j = (j + n) % n; if (j === i) return; i = j; snd('ui_mover'); draw(); on?.(i); }, ok = async () => { if (e.classList.contains('out') || go.disabled) { snd('ui_error'); return; } if (!items()[i].can) { snd('ui_error'); return; } if (await act(i)) fin(); else draw(); }, fin = (resultado) => { if (e.classList.contains('out')) return; g.ui.key = null; e.classList.add('out'); setTimeout(() => e.remove(), 180); root.hidden = false; res(resultado); };
      go.onclick = ok; if (extra) e.querySelector('.hsecondary').onclick = () => fin('extra'); e.querySelector('.lnk').onclick = () => { snd('ui_cancelar'); fin(); }; g.ui.key = k => { if (['ArrowDown', 'ArrowRight', 's', 'd'].includes(k)) sel(i + 1); else if (['ArrowUp', 'ArrowLeft', 'w', 'a'].includes(k)) sel(i - 1); else if (['Enter', 'e', ' '].includes(k)) ok(); else if (k === 'Escape') { snd('ui_cancelar'); fin(); } }; draw();
    });
  }
  const price = n => `${icon('ceniza', '#ffc94a', 2)}${n}`;
  async function mirror(directo = false) {
    if (g.mode !== 'explore') return;
    const spot = directo ? h.position.clone() : V(-H + 2.0, 0, MZ - 1.45), from = h.position.clone();
    cam = { p: spot, y: 1.05, ry: Math.PI * .25 }; walkTo = { a: from, b: spot }; snd('ui_confirmar');
    const fx = () => { g.fx.burst(h.position.clone().setY(1), 22, 'vinculo', 2.2, { g: -1, l: .7 }); g.fx.ring(h.position, 1.2, 'vinculo'); h.material.uniforms.uFlash.value = .9; g.heroCast = 1; setTimeout(() => { g.heroCast = 0; }, 260); cam.ry += TAU; };
    const muestra = id => { wear(g, id); rf.geometry = h.geometry; fx(); };
    const swatch = s => `<span class="sw">${s.muestra.map(c => `<u style="background:${css(c)}"></u>`).join('')}</span>`;
    muestra(m.entrenador);
    const resultado = await panel({ title: 'Elige entrenador', clase: 'hpersonajes', extra: 'Aspectos clásicos',
      sub: () => `${PERSONAJES.filter(p => disponible(m,p.id)).length} / ${PERSONAJES.length} desbloqueados <span>${price(m.ceniza)}</span>`, start: Math.max(0, PERSONAJES.findIndex(p => p.id === m.entrenador)),
      items: () => PERSONAJES.map(p => {
        const o = disponible(m,p.id), elegido = p.id === m.entrenador, w = elegido && m.skin === p.id, skin = TRAINER_SKINS.find(s => s.id === p.id);
        const progreso = p.pide ? Math.min(p.pide.n, progresoPersonaje(m, p.pide.tipo)) : 0;
        return { name: p.nombre, dim: !o, pic: swatch(skin), tag: elegido ? 'Elegido' : o ? 'Disponible' : `🔒 ${progreso}/${p.pide.n}`,
          text: `${p.titulo} · ${p.pasiva}: ${p.texto}${o ? '' : ' · ' + (p.id === 'rix' ? `Entrenadores ${Math.min(25,m.hitos?.rivales || 0)}/25 · Especies ${Math.min(15,progresoPersonaje(m,'especies'))}/15` : p.pide.texto + ' (' + progreso + '/' + p.pide.n + ')') + (p.coste ? ' o compra por ' + p.coste + ' de ceniza' : '')}`,
          btn: w ? 'Entrenador seleccionado' : o ? (elegido ? 'Restaurar aspecto' : 'Elegir entrenador') : !p.coste ? p.pide.texto : m.ceniza >= p.coste ? 'Comprar y elegir · ' + price(p.coste) : 'Te faltan ' + (p.coste - m.ceniza) + ' de ceniza', can: o ? !w : !!p.coste && m.ceniza >= p.coste };
      }),
      on: i => { muestra(PERSONAJES[i].id); snd('cambio', { gain: .5 }); },
      act: i => {
        const p = PERSONAJES[i];
        if (!disponible(m, p.id)) {
          if (!window.confirm(`¿Desbloquear a ${p.nombre} por ${p.coste} de ceniza? También puedes conseguirlo gratis cumpliendo su misión.`) || !compraEntrenador(m, p.id)) return false;
          bag();
        }
        if (!seleccionaEntrenador(m, p.id)) return false; g.save(); pintaEntrenador(); snd('ui_confirmar'); muestra(m.skin); return true; }
    });
    if (resultado === 'extra') {
      // Los aspectos que ya tenías siguen disponibles, sin modificar la pasiva elegida.
      const elegidos = [{ id: m.entrenador, nombre: 'Aspecto del entrenador', texto: 'Vuelve a su diseño original.', muestra: TRAINER_SKINS.find(s => s.id === m.entrenador).muestra }, ...SKINS];
      muestra(m.skin);
      await panel({ title: 'Aspectos clásicos', sub: () => `Solo modifican la apariencia <span>${price(m.ceniza)}</span>`, start: Math.max(0, elegidos.findIndex(s => s.id === m.skin)),
        items: () => elegidos.map(s => { const o = skinOwned(m,s.id), w = m.skin === s.id; return { name:s.nombre, dim:!o, pic:swatch(s), tag:w?'Puesto':o?'Tuyo':s.requiere?'Bloqueado':price(s.coste), text:s.texto, btn:w?'Lo llevas puesto':o?'Equipar aspecto':s.requiere?s.falta:`Comprar por ${s.coste}`, can:!w&&(o||(!s.requiere&&m.ceniza>=s.coste)) }; }),
        on: i => muestra(elegidos[i].id),
        act: i => { const s = elegidos[i]; if (!skinOwned(m,s.id)) { m.ceniza -= s.coste; m.skins.push(s.id); bag(); } m.skin = s.id; g.save(); muestra(m.skin); snd('ui_confirmar'); return true; }
      });
    }
    wear(g, m.skin); rf.geometry = h.geometry; cam = null; walkTo = null; g.mode = 'explore'; pintaEntrenador();
  }
  // La Fragua: el árbol de talentos. Las bolas que cuelgan sobre ella se encienden según crece cada rama
  async function forge() {
    const f = room.forge.clone().setY(.4); snd('ui_confirmar'); cam = { p: room.forge.clone().addScaledVector(BACK, -.2), y: 1.9, ry: -Math.PI * .75 }; g.mode = 'panel'; g.heroSpd = 0; g.ptr = null; root.hidden = true;
    await verTalentos(g, t => { bag(); lamps(); if (!t) return; for (const l of room.lamps) if (l.rama === t.rama) { l.sw += 2; l.kick = 1; } g.fx.burst(f, 50, 'fuego', 4, { up: 3 }); g.fx.ring(h.position, 1.6, 'luz'); h.material.uniforms.uFlash.value = .7; g.gfx.shake = .08; });
    root.hidden = false; cam = null; g.mode = 'explore';
  }
  const sale = () => { if (g.mode !== 'explore') return; g.mode = 'trans'; g.heroSpd = 0; snd('escaleras'); room.off(); done('fuera'); };
  // Las cadenas caen y la puerta se abre. Cualquier tecla o toque lo acelera
  async function estreno() {
    g.mode = 'panel'; root.hidden = true; let salta = false; const t0 = performance.now(), rapida = () => { if (performance.now() - t0 > 300) salta = true; }; g.ui.key = rapida; addEventListener('pointerdown', rapida); const j = room.jardin, espera = async s => { for (let t = 0; t < s && !salta; t += .1) await g.wait(.1); };
    cam = { p: j.clone(), y: .9, ry: Math.atan2(j.x - h.position.x, j.z - h.position.z) }; await espera(1.1); for (let i = 0; i < 3 && !salta; i++) { snd('golpe', { gain: .6, rate: .8 + i * .15 }); g.gfx.shake = .1 + i * .05; g.fx.burst(j.clone().add(V(0, 1.2, .8)), 14, 'luz', 2.4); await espera(.42); }
    snd('cofre'); g.fx.burst(j.clone().add(V(0, 1.2, .8)), 60, 'luz', 5, { up: 2 }); g.gfx.shake = .3; await g.tween(salta ? .1 : 1.1, t => room.verja.abre(Math.max(.01, t * t * (3 - 2 * t)))); room.verja.abre(1); m.regiones.puerta = 1; delete m.regiones.estreno; g.save(); snd('mejora'); g.ui.banner('La puerta del jardín está abierta', 'Al otro lado se oye el mar', 'luz', true); await espera(1.3);
    removeEventListener('pointerdown', rapida); if (g.ui.key === rapida) g.ui.key = null; cam = null; root.hidden = false; g.mode = 'explore';
  }
  // Echarse atrás en la puerta: un par de pasos hacia dentro y a seguir en el Refugio
  const atras = () => { h.position.addScaledVector(BACK, -2); walk = null; g.mode = 'explore'; };
  async function leave() {
    if (g.mode !== 'explore') return; g.mode = 'trans'; g.heroSpd = 0; g.salida = 0; const B = g.D.talentos.lista.filter(p => p.mundo && nivelDe(m.talentos, p));
    // Con un montacargas comprado se elige en qué mundo empezar
    if (B.length) { const K = g.D.piso.bajada, W = [1, ...B.map(p => p.mundo)], v = +await g.ui.modal(`<h2>¿Hasta dónde bajas?</h2><div class="cards mun">${W.map((w, i) => { const q = g.D.mundos[w - 1], k = g.D.plantas.findIndex(p => p.mundo === w); return `<button class="card" style="--c:${q.color}" data-v="${k}" data-k="${i + 1}" ${i ? '' : 'data-enter'}><kbd>${i + 1}</kbd>${icon(i ? 'escalera' : 'bola', q.color, 5)}<b>${q.nombre}</b><span>${i ? `Equipo a nivel ${1 + Math.min(k, K.tope) * K.nivelPorPlanta}, ${Math.ceil(Math.min(k, K.tope) * K.reliquias)} reliquias, ${Math.ceil(Math.min(k, K.tope) * K.mechas)} mechas y ${Math.ceil(Math.min(k, K.tope) * K.mejoras)} mejoras` : 'Desde el principio, planta a planta'}</span></button>`; }).join('')}</div><button class="lnk" data-v="-1" data-k="Escape">Volver al Refugio</button>`); if (v < 0) { return atras(); } g.salida = v; }
    // Tras terminar una partida se puede bajar con más sombra: más difícil y con más ceniza
    if (m.sombras) { const S = g.D.riesgos.sombras.lista, max = Math.min(m.sombras, S.length); let n = Math.min(m.sombra ?? 0, max); for (;;) { const v = await g.ui.modal(`<h2>¿Con cuánta sombra?</h2><div class="aj som"><button data-v="-" data-k="ArrowLeft" ${n ? '' : 'disabled'}>−</button><i>${S.map((_, i) => `<u class="${i < n ? 'on' : i >= max ? 'no' : ''}"></u>`).join('')}</i><button data-v="+" data-k="ArrowRight" ${n < max ? '' : 'disabled'}>+</button></div><div class="sos">${n ? S.slice(0, n).map((q, i) => `<p>${i + 1}. ${q.texto}</p>`).join('') + `<p class="lo">Ganas un ${S.slice(0, n).reduce((s, q) => s + (q.efectos.ceniza || 0), 0)}% más de ceniza</p>` : '<p>Sin sombra: la bajada de siempre.</p>'}</div>${max < S.length ? `<p class="nt2">Termina la partida con sombra ${max} para abrir la siguiente</p>` : ''}<button class="go" data-v="ok" data-k="1" data-enter>Bajar</button><button class="lnk" data-v="no" data-k="Escape">Volver al Refugio</button>`, 0, 'ajus'); if (v === '-') n--; else if (v === '+') n++; else if (v === 'no') { return atras(); } else break; } m.sombra = n; g.save(); }
    if (!await g.pideNombres(m.dos ? 2 : 1)) return atras();
    snd('escaleras'); room.off(); done(true);
  }

  // entrar en acción: E o Enter cerca de algo o el botón del móvil
  const act = document.querySelector('#act'), actT = act.textContent, onKey = e => { if (e.key.toLowerCase() === 'p' && !e.repeat && g.mode === 'explore' && !g.ui.key) return ponDos(!m.dos); if (e.key.toLowerCase() === 'l' && !e.repeat && g.mode === 'explore' && !g.ui.key) return void verTodo(); if (e.repeat || g.mode !== 'explore' || g.ui.key || !near || near.k === 'door') return; const k = e.key.toLowerCase(); if (k === 'e' || k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); near.go(); } }; addEventListener('keydown', onKey, true);
  g.swipe = () => { if (g.mode === 'explore' && near && (near.k !== 'door' || coarse())) near.go(); else Object.getPrototypeOf(g).swipe.call(g); };
  let cam = null, walkTo = null, idle = [...TRAINER_SKINS, ...SKINS].map(s => s.id), it = 0;
  room.off = () => { removeEventListener('keydown', onKey, true); delete g.swipe; act.textContent = actT; root.remove(); document.body.classList.remove('hub'); rf.visible = false; h.material.uniforms.uFlash.value = 0; g.heroCast = 0; room.off = null; };
  room.alTitulo = () => { room.off(); done(false); };
  room.tick = dt => {
    if (!room.off) return; const T = g.time;
    room.lamps.forEach((l, i) => { l.kick = Math.max(0, (l.kick || 0) - dt * .7); const s = .05; l.g.rotation.set(Math.sin(T * 1.7 + l.sw) * (s + l.kick * .5), 0, Math.cos(T * 1.4 + l.sw) * (s + l.kick * .4)); });
    h.material.uniforms.uFlash.value = Math.max(0, h.material.uniforms.uFlash.value - dt * 4);
    if (Math.random() < dt * 5) { const p = room.forge; g.fx.p(p.x + (Math.random() - .5) * .6, .25, p.z + (Math.random() - .5) * .6, { vy: .5, l: 1.4, s: 2, s2: 1, ramp: 'polvo', add: 0, a: .6, sw: 2 }); }
    // caminar solo hasta lo que se ha pulsado
    if (walk) { const K = g.keys, d = walk.p.clone().sub(h.position).setY(0); if (g.mode !== 'explore' || g.ptr || g.destino || K.w || K.a || K.s || K.d || K.ArrowUp || K.ArrowDown || K.ArrowLeft || K.ArrowRight) walk = null; else if (near === walk && walk.k !== 'door') { const s = walk; walk = null; g.heroSpd = 0; s.go(); } else { while (route.length && Math.hypot(route[0].x - h.position.x, route[0].z - h.position.z) < .3) route.shift(); if (route.length) d.set(route[0].x - h.position.x, 0, route[0].z - h.position.z); d.normalize(); const p0 = h.position.clone(); h.position.addScaledVector(d, 4.5 * dt); room.move(h.position, .32); stuck = dt && h.position.distanceTo(p0) < dt ? stuck + dt : 0; if (stuck > .6) { stuck = 0; walk = null; g.heroSpd = 0; return; } h.rotation.y += angDiff(h.rotation.y, Math.atan2(d.x, d.z)) * (1 - Math.exp(-16 * dt)); g.heroSpd = 1; } }
    // paneles: cámara cerca y protagonista mirando
    if (g.mode === 'panel' && cam) { const G2 = g.gfx, wide = innerWidth > 760, off = wide ? 170 * G2.dpr / G2.zoom / 32 : 0, dn = wide ? 0 : innerHeight * .24 * G2.dpr / G2.zoom / 32; const to = cam.p.clone().setY(cam.y).addScaledVector(RIGHT, off).addScaledVector(V(0, 1, 0), -dn * 1.15); G2.target.lerp(to, 1 - Math.exp(-7 * dt)); G2.zoom = lerp(G2.zoom, G2.zB, 1 - Math.exp(-7 * dt)); if (Math.abs(G2.zoom - G2.zB) < .012) G2.zoom = G2.zB; h.rotation.y = damp(h.rotation.y, h.rotation.y + angDiff(h.rotation.y, cam.ry), 9, dt); if (walkTo) { const d = walkTo.b.clone().sub(h.position).setY(0), l = d.length(); g.heroSpd = l > .1 ? .8 : 0; if (l > .02) h.position.addScaledVector(d.normalize(), Math.min(l, dt * 4)); } }
    if (g.mode === 'explore' && innerWidth >= innerHeight) g.gfx.target.lerp(V(-5, 0, -5).lerp(h.position, .55), 1 - Math.exp(-6 * dt)); // en horizontal se ve casi entera: la cámara acompaña a medias. En vertical va con quien caminas
    // reflejo
    const rx = h.position.x - MX; rf.visible = rx < 3.2 && Math.abs(h.position.z - MZ) < 2.6; if (rf.visible) { h.updateMatrixWorld(true); rf.matrix.copy(FL); g.espejoRaro(rf.matrix, Math.abs(h.position.z - MZ + rx) < .7); rf.matrixWorldNeedsUpdate = true; rf.geometry = h.geometry; }
    // cercanía y etiquetas
    near = null; if (g.mode === 'explore') { let b = 1e9; for (const s of ST) { const d = Math.hypot(h.position.x - s.p.x, h.position.z - s.p.z); if (d < s.r && d / s.r < b) { b = d / s.r; near = s; } } }
    act.textContent = near?.k === 'door' ? (coarse() ? 'Bajar' : actT) : near ? 'Usar' : actT;
    for (const s of ST) { const n = near === s;
      const html = s.k === 'door' ? `${icon(s.ic, s.c, 2)}<b>${n ? 'Bajar' : s.name}</b>` : `${n ? key : ''}${icon(s.ic, s.c, 2)}<b>${n && s.verb ? s.verb : s.name}</b>`; if (s.h !== html) { s.h = html; s.el.innerHTML = html; } const p = (s.at || s.p).clone().setY(s.y), [x, y] = g.gfx.project(p), alto = innerWidth < innerHeight, guia = (alto || coarse()) && s.k === 'door', far = !n && !guia && (y < (alto ? 150 : 24) || x < -40 || x > innerWidth + 40); s.el.hidden = far; s.el.classList.toggle('on', n); if (far) continue; const w = s.el.offsetWidth / 2 + 8; const [a, b] = enBorde(s.el, [x, y], w, alto ? 166 : 80, guia, false); s.el.style.transform = `translate(${Math.round(a)}px,${Math.round(b)}px) translate(-50%,-100%)`; }
    if (g.mode === 'explore' && Math.hypot(h.position.x - room.doors[0].pos.x, h.position.z - room.doors[0].pos.z) < 1.15) leave();
    // esculpe las skins que faltan de una en una, con la sala ya en pantalla
    if ((it += dt) > .5 && idle.length && g.heroSpd === 0) { it = 0; const id = idle.shift(); if (!skinReady(id)) skinGeo(h, id); }
  };
  g.gfx.target.copy(h.position).addScaledVector(BACK, 1.3); g.gfx.zoom = g.gfx.zE; room.tick(0); g.ui.room('Antes de bajar', 'El Refugio'); g.gfx.wipeAt = h.position.clone().setY(1); await g.tween(.42, t => { g.gfx.wipe = t; }); g.gfx.wipeAt = null; g.mode = 'explore'; if (estrena) await estreno();
  if (nuevos.length) g.ui.banner(nuevos.map(p => p.nombre).join(', '), 'Nuevo entrenador disponible', 'luz', true);
  if (!m.hub) { m.hub = 1; g.save(); g.ui.tip(coarse() ? 'Toca «Mazmorra» para bajar. También puedes tocar el suelo o mantener el dedo para caminar.' : '<kbd>WASD</kbd> o clic para moverte, <kbd>E</kbd> para usar lo que tengas delante'); g.wait(7).then(() => { if (g.room === room) g.ui.tip(''); }); }
  return out;
}
