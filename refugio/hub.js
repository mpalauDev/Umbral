// La presala: el refugio de la farolera. Se camina por él y se elige starter, skin y mejoras antes de bajar.
// El decorado se construye en sala.js.
import * as THREE from '../vendor/three.module.min.js';
import { mat, RIGHT, BACK } from '../render/gfx.js';
import { clamp, lerp, damp, angDiff, TAU, camino } from '../nucleo/util.js';
import { Actor, fullPortrait } from '../criaturas/actor.js';
import { DESC, TXT, deQuien, enBorde } from '../interfaz/ui.js';
import { icon, TC, TN } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { verRecords } from './records.js';
import { abierta, elegidas, mundoDe } from '../roguelike/iniciales.js';
import { verTalentos } from './talentos.js';
import { SKINS, TRAINER_SKINS, skinGeo, skinReady, skinOwned, wear } from './skins.js';

import { PERSONAJES, actualizaEntrenadores, disponible, progresoPersonaje, seleccionaEntrenador, personajeDe } from '../roguelike/personajes.js';

import { buildHub, V, H, MZ } from './sala.js';

const ICO = { farol_extra: 'bola', volver_a_elegir: 'cambio', vitrina: 'cofre', reliquia_inicial: 'reliquia', llave_inicial: 'llave', mecha_inicial: 'mecha', buen_cliente: 'ceniza', bajada_2: 'escalera', bajada_3: 'escalera' };
// ---------- la presala en marcha
const E = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const css = c => '#' + c.toString(16).padStart(6, '0');
const coarse = () => matchMedia('(pointer:coarse)').matches;

/** Monta la presala y espera a que se cruce la puerta. Devuelve los ids elegidos: uno, o uno por jugador si sois dos. Si se sale al título, null. */
export async function enterHub(g) {
  const m = g.meta, own = id => abierta(g.D, m, id);
  m.skins ||= []; const nuevos = actualizaEntrenadores(m); if (!m.skin || !skinOwned(m, m.skin)) m.skin = m.entrenador; m.starters = elegidas(g.D, m, m.dos ? 2 : 1); if (m.starters.length < 2) m.dos = false; g.save();
  g.mode = 'trans'; g.run = null; g.team = []; g.ui.tip(''); (g.ui.dt || []).forEach((_, i) => g.ui.doorTag(i)); if (g.gfx.wipe > 0) { g.gfx.wipeAt = g.hero.position.clone().setY(1); await g.tween(.3, t => { g.gfx.wipe = 1 - t; }); }
  g.setRoom({ theme: 'jardin', kind: 'hub', exits: [], build: () => buildHub(g) }); wear(g, m.skin); g.gfx.sat = 1.08; g.gfx.dim = g.base = g.lampMul = 1; g.music('exploracion'); document.body.classList.remove('title', 'fight', 'dark'); document.body.classList.add('hub');
  const room = g.room, h = g.hero, root = E('div', 'hubui'), card = E('div', 'hcard'); card.hidden = true; g.ui.root.append(root); document.body.append(card);
  const bag = () => { document.querySelector('#path').innerHTML = document.querySelector('#rel').innerHTML = document.querySelector('#team').innerHTML = ''; document.querySelector('#bag').innerHTML = `<span title="Ceniza">${icon('ceniza', '#ffc94a', 2)}${m.ceniza}</span>`; }; bag();
  h.position.copy(BACK).multiplyScalar(-3.4); h.rotation.y = -Math.PI * .75; let pal = null; const crew = [null, null], put = (i, id) => { if (!id) { pal?.dispose(); return crew[1] = pal = null; } const a = i ? (pal?.dispose(), pal = new Actor(g, id, g.D.criaturas[id])) : g.spawnAlly(id); return crew[i] = a; };
  const llega = i => { const a = put(i, m.starters[i]); a.pos.copy(h.position).addScaledVector(RIGHT, i ? 1.3 : -1.3); room.move(a.pos, .4); a.face(i ? -1 : 1); return a; }; m.starters.forEach((_, i) => llega(i));

  // Uno o dos jugadores. Cada uno elige una criatura: la primera es del jugador 1 y la segunda, del jugador 2
  const quienes = E('div', 'hdos'), nom = i => g.D.criaturas[m.starters[i]].nombre; root.append(quienes); quienes.hidden = elegidas(g.D, m, 2).length < 2;
  const pintaDos = () => { quienes.innerHTML = `<div role="group" aria-label="Jugadores">${[1, 2].map(n => `<button data-n="${n}" aria-pressed="${!!m.dos === n > 1}">${n === 1 ? '1 jugador' : '2 jugadores'}</button>`).join('')}${coarse() ? '' : '<kbd>P</kbd>'}</div>${m.dos ? `<button data-x title="Cambiaros la criatura">${[0, 1].map(j => deQuien({ j }) + nom(j)).join(icon('cambio', '#ffe08a', 2))}</button><small>Un bicho cada uno en combate y hasta ${g.D.captura.equipoPorJugador} por jugador</small>` : ''}`; };
  const ponDos = v => { if (g.mode !== 'explore' || quienes.hidden || !!m.dos === v) return; m.dos = v; m.starters = elegidas(g.D, m, v ? 2 : 1); g.save(); cardOf = null; snd('ui_confirmar'); if (v) { const a = llega(1); a.flash = 1; a.squash(.6, 1.5); } else put(1, null); for (const q of room.peds) q.a.vis = !m.starters.includes(q.id); pintaDos(); };
  const cruza = () => { if (g.mode !== 'explore') return; const P = crew.map(a => a.pos.clone()); m.starters.reverse(); g.save(); cardOf = null; for (const i of [0, 1]) { const a = put(i, m.starters[i]); a.pos.copy(P[1 - i]); a.flash = 1; } snd('cambio'); pintaDos(); };
  quienes.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.n) ponDos(b.dataset.n === '2'); else cruza(); }); pintaDos();

  // criaturas en su pedestal; la elegida baja y te sigue
  for (const q of room.peds) { q.a = new Actor(g, q.id, g.D.criaturas[q.id]); q.a.pos.copy(q.p); q.a.y = .5; q.a.vis = !m.starters.includes(q.id); q.a.lit = .7; q.a.update(0); }
  // reflejo: misma malla y mismos huesos, con la x invertida al otro lado del muro
  const rf = new THREE.SkinnedMesh(h.geometry, mat({}, 14)); rf.bind(h.skeleton, new THREE.Matrix4()); rf.bindMode = 'detached'; rf.matrixAutoUpdate = false; rf.frustumCulled = false; rf.visible = false; room.group.add(rf); const MX = -H + .45, FL = new THREE.Matrix4().makeScale(-1, 1, 1).setPosition(2 * MX, 0, 0);
  const lamps = () => { for (const l of room.lamps) { const on = m.buy.includes(l.id); l.on.visible = on; l.off.visible = !on; l.l.base = on ? .85 : 0; if (!on) l.l.i = 0; } }; lamps();

  const ST = [
    ...room.peds.map(q => ({ k: 'ped', q, p: q.p, r: 1.75, y: 2.75, name: g.D.criaturas[q.id].nombre, ic: own(q.id) ? g.D.criaturas[q.id].tipos[0] : 'cerradura', c: TC[g.D.criaturas[q.id].tipos[0]], go: () => { if (!own(q.id)) snd('ui_error'); else if (!m.dos) pick(q); } })),
    { k: 'mir', p: V(-H + 1.75, 0, MZ), r: 1.7, y: 3.75, at: V(-H + .5, 0, MZ), name: 'Entrenadores', verb: 'Elegir entrenador', ic: 'cambio', c: '#8af0dc', go: () => mirror() },
    { k: 'fra', p: room.forge, r: 1.9, y: 2.0, name: 'Fragua', verb: 'Mejoras permanentes', ic: 'ceniza', c: '#ffb35c', go: () => forge() },
    { k: 'bes', p: room.atril, r: 1.8, y: 2.35, name: 'Umbrario', verb: 'Mejorar bichos', ic: 'ojo', c: '#c89cf8', go: () => { snd('ui_confirmar'); g.menu.abrirRefugio(); } },
    { k: 'rec', p: room.estela, r: 1.8, y: 2.9, name: 'Récords', verb: 'Mejores partidas', ic: 'cofre', c: '#ffd45a', go: async () => { snd('ui_confirmar'); g.mode = 'panel'; g.heroSpd = 0; await verRecords(g); g.mode = 'explore'; } },
    { k: 'door', p: room.doors[0].pos, r: 2.4, y: 3.1, name: 'Mazmorra', verb: '', ic: 'combate', c: '#5fe0d0', go: () => leave() }
  ];
  const selector = E('button', 'htrainer'); selector.type = 'button'; root.append(selector);
  const pintaEntrenador = () => { const p = personajeDe(m.entrenador); selector.innerHTML = `${icon('cambio', p.color, 2)}<span><b>Entrenadores</b><small>${p.nombre} · ${p.pasiva}</small></span>`; };
  pintaEntrenador(); selector.onclick = () => { if (g.mode === 'explore') { walk = null; g.destino = null; void mirror(true); } };
  for (const s of ST) { s.el = E('button', 'htag'); s.el.style.setProperty('--c', s.c); s.el.onclick = () => { if (g.mode === 'explore') near === s ? s.go() : (g.destino = null, walk = s, route = path(h.position, s.p)); }; root.append(s.el); s.w = s.p; }
  let near = null, walk = null, done, cardOf = ''; const out = new Promise(r => { done = r; }), key = coarse() ? '' : '<kbd>E</kbd>';

  const lejos = id => g.D.mundos?.find(w => w.id === mundoDe(g.D, id))?.nombre ?? 'otro mundo';
  const cardHtml = q => { const c = g.D.criaturas[q.id], mine = m.starters.includes(q.id), ok = own(q.id); return `<img class="pp" src="${fullPortrait(q.id)}" alt=""><div><h3>${c.nombre} <small>${c.tipos.map(t => `<span style="color:${TC[t]}">${icon(t, TC[t], 2)} ${TN[t]}</span>`).join(' ')} ${icon('caramelo', '#ff9ac0', 2)} ${g.prog.caramelos(q.id)} ${icon('elite', '#ffd45a', 2)} ${(r => `${r.hechos}/${r.total}`)(g.prog.rango(q.id))}</small></h3><p>${DESC[q.id] || ''}</p><ul>${c.ataques.filter(a => a !== g.D.basico).map(a => { const A = g.D.ataques[a], t = A.tipo === 'propio' ? c.tipoGolpe : A.tipo; return `<li>${icon(t, TC[t], 2)}<b>${A.nombre}</b> ${TXT[a] || ''}</li>`; }).join('')}</ul></div><div class="hb">${mine ? '<button class="go" disabled>Va contigo</button>' : !ok ? `<small>Se abre al llegar a</small><button class="go" disabled>${lejos(q.id)}</button>` : !m.dos ? `<button class="go" data-i="0">${key} Elegir</button>` : '<small>Entra en lugar de</small>' + [0, 1].map(i => `<button class="go" data-i="${i}">${coarse() ? '' : `<kbd>${i + 1}</kbd> `}${deQuien({ j: i })}${nom(i)}</button>`).join('')}</div>`; };
  const show = q => { const k = q ? q.id + m.starters + m.ceniza : ''; if (k === cardOf) return; cardOf = k; card.hidden = !q; if (q) { card.innerHTML = cardHtml(q); card.style.setProperty('--c', TC[g.D.criaturas[q.id].tipos[0]]); card.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { if (g.mode === 'explore') pick(q, +b.dataset.i); }; }); } };

  // camino más corto esquivando los muebles, sobre una rejilla de media unidad
  let route = [], stuck = 0; const path = (a, b) => camino(a, b, (x, z) => room.free(x, z, .33));
  async function pick(q, i = 0) {
    if (m.starters.includes(q.id) || g.mode !== 'explore') return; if (!own(q.id)) return snd('ui_error');
    g.mode = 'trans'; g.heroSpd = 0; const old = room.peds.find(x => x.id === m.starters[i]), from = crew[i].pos.clone(); m.starters[i] = q.id; g.save(); pintaDos(); show(null); const jump = (a, A, y0, B, y1, t, up) => { a.pos.lerpVectors(A, B, t); a.y = lerp(y0, y1, t) + Math.sin(t * Math.PI) * up; a.sy = 1 + Math.sin(t * Math.PI) * .12; };
    snd('ui_confirmar'); snd('invocar', { gain: .6 }); q.a.vis = false; const land = h.position.clone().sub(q.p).setY(0).normalize(), to = h.position.clone().addScaledVector(V(land.z, 0, -land.x), 1.15); room.move(to, .4); const a = put(i, q.id); a.pos.copy(q.p); a.y = .5; a.face(to.clone().sub(q.p).dot(RIGHT)); g.fx.burst(q.p.clone().setY(.7), 26, 'luz', 2.6, { up: 1.5 }); q.ring.material.uniforms.uFlash.value = 1;
    if (old) { old.a.vis = true; old.a.pos.copy(from); old.a.y = 0; old.a.face(old.p.clone().sub(from).dot(RIGHT)); }
    await g.tween(.42, t => { jump(a, q.p, .5, to, 0, t, 1.1); if (old) jump(old.a, from, 0, old.p, .5, t, 1.5); }); a.squash(1.25, .75); a.y = 0; g.fx.dust(to, 8); g.fx.ring(to, 1.5, 'luz'); if (old) { old.a.squash(1.2, .8); old.a.y = .5; } g.gfx.shake = .06; snd('paso'); g.ui.float(a.top, `¡${g.D.criaturas[q.id].nombre}!`, TC[g.D.criaturas[q.id].tipos[0]]); g.mode = 'explore';
  }

  // panel lateral con lista: lo usan el espejo y la fragua
  function panel({ title, sub, items, start = 0, on, act, extra, clase = '' }) {
    return new Promise(res => {
      g.mode = 'panel'; g.heroSpd = 0; g.ptr = null; show(null); root.hidden = true; let i = start; const e = E('div', 'hpan ' + clase, `<h2>${title}</h2><p class="sub"></p><div class="ls" role="listbox"></div><p class="tx"></p><button class="go"></button>${extra ? `<button class="hsecondary">${extra}</button>` : ''}<button class="lnk">Volver${coarse() ? '' : ' (Esc)'}</button>`); document.body.append(e);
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
      sub: () => `${PERSONAJES.filter(p => disponible(m,p.id)).length} / ${PERSONAJES.length} desbloqueados`, start: Math.max(0, PERSONAJES.findIndex(p => p.id === m.entrenador)),
      items: () => PERSONAJES.map(p => {
        const o = disponible(m,p.id), elegido = p.id === m.entrenador, w = elegido && m.skin === p.id, skin = TRAINER_SKINS.find(s => s.id === p.id);
        const progreso = p.pide ? Math.min(p.pide.n, progresoPersonaje(m, p.pide.tipo)) : 0;
        return { name: p.nombre, dim: !o, pic: swatch(skin), tag: elegido ? 'Elegido' : o ? 'Disponible' : `🔒 ${progreso}/${p.pide.n}`,
          text: `${p.titulo} · ${p.pasiva}: ${p.texto}${o ? '' : ' · ' + p.pide.texto + ' (' + progreso + '/' + p.pide.n + ')'}`,
          btn: w ? 'Entrenador seleccionado' : o ? (elegido ? 'Restaurar aspecto' : 'Elegir entrenador') : p.pide.texto, can: o && !w };
      }),
      on: i => { muestra(PERSONAJES[i].id); snd('cambio', { gain: .5 }); },
      act: i => { if (!seleccionaEntrenador(m, PERSONAJES[i].id)) return false; g.save(); pintaEntrenador(); snd('ui_confirmar'); muestra(m.skin); return true; }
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
  // Lo que hay que hacer antes de poder comprar una mejora; '' si ya se puede
  const falta = p => p.llegar && (m.marca?.planta || 0) < p.llegar ? `Llega a la planta ${p.llegar}` : p.fin && !m.mundos?.[p.fin]?.fin ? `Antes, termina ${g.D.mundos.find(w => w.id === p.fin)?.nombre ?? 'el mapa anterior'}` : '';
  // La Fragua: los talentos y, en la otra pestaña, los faroles que cuelgan sobre ella
  async function forge() {
    const c = room.forge.clone().addScaledVector(BACK, -.2), f = room.forge.clone().setY(.4); snd('ui_confirmar');
    for (;;) {
      cam = { p: c, y: 1.9, ry: -Math.PI * .75 }; g.mode = 'panel'; g.heroSpd = 0; g.ptr = null; show(null); root.hidden = true;
      const v = await verTalentos(g, () => { bag(); cardOf = ''; g.fx.burst(f, 50, 'fuego', 4, { up: 3 }); g.fx.ring(h.position, 1.6, 'luz'); h.material.uniforms.uFlash.value = .7; g.gfx.shake = .08; }); if (v !== 'faroles') break; await faroles();
    }
    root.hidden = false; cam = null; g.mode = 'explore';
  }
  async function faroles() {
    const L = room.lamps.map(l => g.P.lista.find(p => p.id === l.id)); if (!L.length) return; const c = room.forge.clone().addScaledVector(BACK, -.2); cam = { p: c, y: 1.9, ry: -Math.PI * .75 }; snd('ui_confirmar'); let cur = 0; hang = 0;
    await panel({ title: 'Faroles', sub: () => `Se encienden una vez <span>${price(m.ceniza)}</span>`, on: i => { hang = i; },
      items: () => L.map(p => { const o = m.buy.includes(p.id), lejos = !o && falta(p); return lejos ? { name: p.nombre, pic: icon(ICO[p.id] || 'reliquia', '#6a5a7a', 3), dim: true, tag: 'Bloqueada', text: p.texto, btn: lejos, can: false } : { name: p.nombre, pic: icon(ICO[p.id] || 'reliquia', o ? '#ffd45a' : '#b8a4cc', 3), dim: !o && m.ceniza < p.coste, tag: o ? 'Encendida' : price(p.coste), text: p.texto || p.requiere || '', btn: o ? 'Ya es tuya' : m.ceniza >= p.coste ? `Encender por ${p.coste}` : `Te falta${p.coste - m.ceniza === 1 ? '' : 'n'} ${p.coste - m.ceniza} de ceniza`, can: !o && m.ceniza >= p.coste }; }),
      act: async i => { const p = L[i]; if (m.buy.includes(p.id) || m.ceniza < p.coste || falta(p)) return; m.ceniza -= p.coste; m.buy.push(p.id); g.save(); bag(); const l = room.lamps[i], q = l.g.position.clone().add(V(0, -.6, 0)), f = room.forge.clone().setY(.4); snd('potenciar'); for (let k = 0; k < 26; k++) g.fx.p(f.x, f.y, f.z, { to: q, vx: (Math.random() - .5) * 2, vy: Math.random() * 1.5, vz: (Math.random() - .5) * 2, l: .35 + Math.random() * .35, s: 4, s2: 2, ramp: 'fuego' }); await g.wait(.55); lamps(); l.sw += 2; l.kick = 1; g.fx.burst(q, 46, 'luz', 3, { up: 1 }); g.fx.glow(q, 2.2, 'luz', .4); g.gfx.shake = .08; snd('reliquia'); } });
    hang = -1;
  }
  // Echarse atrás en la puerta: un par de pasos hacia dentro y a seguir en el Refugio
  const atras = () => { h.position.addScaledVector(BACK, -2); walk = null; g.mode = 'explore'; };
  async function leave() {
    if (g.mode !== 'explore') return; g.mode = 'trans'; g.heroSpd = 0; g.salida = 0; const B = g.P.lista.filter(p => p.mundo && m.buy.includes(p.id));
    // Con un montacargas comprado se elige en qué mundo empezar
    if (B.length) { const K = g.D.piso.bajada, W = [1, ...B.map(p => p.mundo)], v = +await g.ui.modal(`<h2>¿Hasta dónde bajas?</h2><div class="cards mun">${W.map((w, i) => { const q = g.D.mundos[w - 1], k = g.D.plantas.findIndex(p => p.mundo === w); return `<button class="card" style="--c:${q.color}" data-v="${k}" data-k="${i + 1}" ${i ? '' : 'data-enter'}><kbd>${i + 1}</kbd>${icon(i ? 'escalera' : 'farol', q.color, 5)}<b>${q.nombre}</b><span>${i ? `Equipo a nivel ${1 + Math.min(k, K.tope) * K.nivelPorPlanta}, ${Math.ceil(Math.min(k, K.tope) * K.reliquias)} reliquias, ${Math.ceil(Math.min(k, K.tope) * K.mechas)} mechas y ${Math.ceil(Math.min(k, K.tope) * K.mejoras)} mejoras` : 'Desde el principio, planta a planta'}</span></button>`; }).join('')}</div><button class="lnk" data-v="-1" data-k="Escape">Volver al Refugio</button>`); if (v < 0) { return atras(); } g.salida = v; }
    // Tras terminar una partida se puede bajar con más sombra: más difícil y con más ceniza
    if (m.sombras) { const S = g.D.riesgos.sombras.lista, max = Math.min(m.sombras, S.length); let n = Math.min(m.sombra ?? 0, max); for (;;) { const v = await g.ui.modal(`<h2>¿Con cuánta sombra?</h2><div class="aj som"><button data-v="-" data-k="ArrowLeft" ${n ? '' : 'disabled'}>−</button><i>${S.map((_, i) => `<u class="${i < n ? 'on' : i >= max ? 'no' : ''}"></u>`).join('')}</i><button data-v="+" data-k="ArrowRight" ${n < max ? '' : 'disabled'}>+</button></div><div class="sos">${n ? S.slice(0, n).map((q, i) => `<p>${i + 1}. ${q.texto}</p>`).join('') + `<p class="lo">Ganas un ${S.slice(0, n).reduce((s, q) => s + (q.efectos.ceniza || 0), 0)}% más de ceniza</p>` : '<p>Sin sombra: la bajada de siempre.</p>'}</div>${max < S.length ? `<p class="nt2">Termina la partida con sombra ${max} para abrir la siguiente</p>` : ''}<button class="go" data-v="ok" data-k="1" data-enter>Bajar</button><button class="lnk" data-v="no" data-k="Escape">Volver al Refugio</button>`, 0, 'ajus'); if (v === '-') n--; else if (v === '+') n++; else if (v === 'no') { return atras(); } else break; } m.sombra = n; g.save(); }
    if (!await g.pideNombres(m.dos && m.starters.length > 1 ? 2 : 1)) return atras();
    snd('escaleras'); show(null); room.off(); done(m.starters.slice());
  }

  // entrar en acción: E, Enter, Espacio cerca de algo o el botón del móvil
  const act = document.querySelector('#act'), actT = act.textContent, onKey = e => { if (e.key.toLowerCase() === 'p' && !e.repeat && g.mode === 'explore' && !g.ui.key) return ponDos(!m.dos); if (e.repeat || g.mode !== 'explore' || g.ui.key || !near || near.k === 'door') return; const k = e.key.toLowerCase(); if (near.k === 'ped' && m.dos && (k === '1' || k === '2')) { e.stopImmediatePropagation(); pick(near.q, k - 1); return; } if (k === 'e' || k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); near.go(); } }; addEventListener('keydown', onKey, true);
  g.swipe = () => { if (g.mode === 'explore' && near && (near.k !== 'door' || coarse())) near.go(); else Object.getPrototypeOf(g).swipe.call(g); };
  let cam = null, walkTo = null, hang = -1, idle = [...TRAINER_SKINS, ...SKINS].map(s => s.id), it = 0;
  const kill = () => { pal?.dispose(); pal = null; };
  room.off = () => { removeEventListener('keydown', onKey, true); delete g.swipe; act.textContent = actT; root.remove(); card.remove(); document.body.classList.remove('hub'); rf.visible = false; h.material.uniforms.uFlash.value = 0; g.heroCast = 0; for (const q of room.peds) if (q.a) { q.a.dispose(); q.a = null; } room.off = null; kill(); };
  room.alTitulo = () => { show(null); room.off(); done(null); };
  room.tick = dt => {
    if (!room.off) return; const T = g.time;
    for (const q of room.peds) { const a = q.a, d = h.position.clone().sub(a.pos); if (g.mode === 'explore' && Math.abs(d.dot(RIGHT)) > .5) a.face(d.dot(RIGHT)); if (g.mode !== 'trans') { q.hop = damp(q.hop || 0, near?.q === q ? 1 : 0, 9, dt); a.y = .5 + Math.abs(Math.sin(T * 6.5)) * .16 * q.hop; } const ok = own(q.id); a.tint = ok ? [1, 1, 1] : [.22, .18, .32]; a.lit = ok ? .7 : 0; a.update(dt); const u = q.ring.material.uniforms.uFlash; u.value = damp(u.value, near?.q === q ? .35 + .2 * Math.sin(T * 6) : 0, 8, dt); }
    room.lamps.forEach((l, i) => { l.kick = Math.max(0, (l.kick || 0) - dt * .7); const s = hang === i ? .16 : .05; l.g.rotation.set(Math.sin(T * 1.7 + l.sw) * (s + l.kick * .5), 0, Math.cos(T * 1.4 + l.sw) * (s + l.kick * .4)); if (hang === i && !l.on.visible && Math.random() < dt * 14) { const p = l.g.position; g.fx.p(p.x + (Math.random() - .5) * .5, p.y - .9, p.z + (Math.random() - .5) * .5, { vy: .6, l: .7, s: 2, s2: 1, ramp: 'luz' }); } });
    h.material.uniforms.uFlash.value = Math.max(0, h.material.uniforms.uFlash.value - dt * 4);
    if (Math.random() < dt * 5) { const p = room.forge; g.fx.p(p.x + (Math.random() - .5) * .6, .25, p.z + (Math.random() - .5) * .6, { vy: .5, l: 1.4, s: 2, s2: 1, ramp: 'polvo', add: 0, a: .6, sw: 2 }); }
    // caminar solo hasta lo que se ha pulsado
    if (walk) { const K = g.keys, d = walk.p.clone().sub(h.position).setY(0); if (g.mode !== 'explore' || g.ptr || g.destino || K.w || K.a || K.s || K.d || K.ArrowUp || K.ArrowDown || K.ArrowLeft || K.ArrowRight) walk = null; else if (near === walk && walk.k !== 'door') { const s = walk; walk = null; g.heroSpd = 0; if (s.k !== 'ped') s.go(); } else { while (route.length && Math.hypot(route[0].x - h.position.x, route[0].z - h.position.z) < .3) route.shift(); if (route.length) d.set(route[0].x - h.position.x, 0, route[0].z - h.position.z); d.normalize(); const p0 = h.position.clone(); h.position.addScaledVector(d, 4.5 * dt); room.move(h.position, .32); stuck = dt && h.position.distanceTo(p0) < dt ? stuck + dt : 0; if (stuck > .6) { stuck = 0; walk = null; g.heroSpd = 0; return; } h.rotation.y += angDiff(h.rotation.y, Math.atan2(d.x, d.z)) * (1 - Math.exp(-16 * dt)); g.heroSpd = 1; } }
    // la segunda criatura camina al otro lado de la farolera
    if (pal) { const a = pal; if (g.mode === 'explore' || g.mode === 'panel') { const s = -(g.fside || 1), T = (walkTo ? walkTo.b.clone().addScaledVector(RIGHT, 2.9) : h.position.clone().add(V(-Math.sin(h.rotation.y), 0, -Math.cos(h.rotation.y)).multiplyScalar(.55)).addScaledVector(RIGHT, s * 1.3)), v = T.sub(a.pos).setY(0), l = v.length(); a.run = damp(a.run || 0, l > .4 ? 1 : 0, 10, dt); if (l > .12) { v.normalize(); a.pos.addScaledVector(v, Math.min(l, dt * (l > 2 ? 7 : 4.8) * Math.min(1, l * 2))); room.move(a.pos, .3); const q = v.dot(RIGHT); if (Math.abs(q) > .25 && l > .3) a.face(q); } a.hp = (a.hp || 0) + dt * 10 * a.run; a.y = Math.abs(Math.sin(a.hp)) * .3 * a.run * (a.fly ? .4 : 1); } else g.mode === 'trans' || (a.y = damp(a.y, 0, 10, dt)); a.update(dt); }
    // paneles: cámara cerca y protagonista mirando
    if (g.mode === 'panel' && cam) { const G2 = g.gfx, wide = innerWidth > 760, off = wide ? 170 * G2.dpr / G2.zoom / 32 : 0, dn = wide ? 0 : innerHeight * .24 * G2.dpr / G2.zoom / 32; const to = cam.p.clone().setY(cam.y).addScaledVector(RIGHT, off).addScaledVector(V(0, 1, 0), -dn * 1.15); G2.target.lerp(to, 1 - Math.exp(-7 * dt)); G2.zoom = lerp(G2.zoom, G2.zB, 1 - Math.exp(-7 * dt)); if (Math.abs(G2.zoom - G2.zB) < .012) G2.zoom = G2.zB; h.rotation.y = damp(h.rotation.y, h.rotation.y + angDiff(h.rotation.y, cam.ry), 9, dt); if (walkTo) { const d = walkTo.b.clone().sub(h.position).setY(0), l = d.length(); g.heroSpd = l > .1 ? .8 : 0; if (l > .02) h.position.addScaledVector(d.normalize(), Math.min(l, dt * 4)); } if (g.ally) { g.ally.y = damp(g.ally.y, 0, 10, dt); const d = g.ally.pos.clone().sub(h.position).setY(0); if (walkTo) { const w = walkTo.b.clone().addScaledVector(RIGHT, 1.6).addScaledVector(BACK, -.9); g.ally.pos.lerp(w, 1 - Math.exp(-5 * dt)); g.ally.face(d.dot(RIGHT) > 0 ? -1 : 1); } } }
    if (g.mode === 'explore' && innerWidth >= innerHeight) g.gfx.target.lerp(V(-1.1, 0, -1.1), 1 - Math.exp(-3.2 * dt)); // en vertical no cabe la sala entera: la cámara sigue a la farolera
    // reflejo
    const rx = h.position.x - MX; rf.visible = rx < 3.2 && Math.abs(h.position.z - MZ) < 2.6; if (rf.visible) { h.updateMatrixWorld(true); rf.matrix.copy(FL); g.espejoRaro(rf.matrix, Math.abs(h.position.z - MZ + rx) < .7); rf.matrixWorldNeedsUpdate = true; rf.geometry = h.geometry; }
    // cercanía y etiquetas
    near = null; if (g.mode === 'explore') { let b = 1e9; for (const s of ST) { const d = Math.hypot(h.position.x - s.p.x, h.position.z - s.p.z); if (d < s.r && d / s.r < b) { b = d / s.r; near = s; } } }
    show(near?.k === 'ped' ? near.q : null); act.textContent = near?.k === 'door' ? (coarse() ? 'Bajar' : actT) : near && near.k !== 'ped' ? 'Usar' : actT;
    for (const s of ST) { const n = near === s, hide = s.k === 'ped' && (m.starters.includes(s.q.id) || !n && innerWidth < innerHeight); // en vertical no caben los nombres de todas: solo el de la que tengas delante
      const html = s.k === 'door' ? `${icon(s.ic, s.c, 2)}<b>${n ? `Bajar con ${m.starters.map((id, j) => (m.dos ? deQuien({ j }) : '') + g.D.criaturas[id].nombre).join(' y ')}` : s.name}</b>` : `${n && s.k !== 'ped' ? key : ''}${icon(s.ic, s.c, 2)}<b>${n && s.verb ? s.verb : s.name}</b>`; if (s.h !== html) { s.h = html; s.el.innerHTML = html; } const p = (s.at || s.p).clone().setY(s.y), [x, y] = g.gfx.project(p), alto = innerWidth < innerHeight, guia = (alto || coarse()) && s.k === 'door', far = !n && !guia && (y < (alto ? 130 : 24) || x < -40 || x > innerWidth + 40); s.el.hidden = hide || far; s.el.classList.toggle('on', n); if (hide || far) continue; const w = s.el.offsetWidth / 2 + 8; const [a, b] = enBorde(s.el, [x, y], w, alto ? 146 : 80, guia, false); s.el.style.transform = `translate(${Math.round(a)}px,${Math.round(b)}px) translate(-50%,-100%)`; }
    if (g.mode === 'explore' && Math.hypot(h.position.x - room.doors[0].pos.x, h.position.z - room.doors[0].pos.z) < 1.15) leave();
    // esculpe las skins que faltan de una en una, con la sala ya en pantalla
    if ((it += dt) > .5 && idle.length && g.heroSpd === 0) { it = 0; const id = idle.shift(); if (!skinReady(id)) skinGeo(h, id); }
  };
  g.gfx.target.copy(h.position).addScaledVector(BACK, 1.3); g.gfx.zoom = g.gfx.zE; room.tick(0); g.ui.room('Antes de bajar', 'El Refugio'); g.gfx.wipeAt = h.position.clone().setY(1); await g.tween(.42, t => { g.gfx.wipe = t; }); g.gfx.wipeAt = null; g.mode = 'explore';
  if (nuevos.length) g.ui.banner(nuevos.map(p => p.nombre).join(', '), 'Nuevo entrenador disponible', 'luz', true);
  if (!m.hub) { m.hub = 1; g.save(); g.ui.tip(coarse() ? 'Toca «Mazmorra» para bajar. También puedes tocar el suelo o mantener el dedo para caminar.' : '<kbd>WASD</kbd> o clic para moverte, <kbd>E</kbd> para usar lo que tengas delante'); g.wait(7).then(() => { if (g.room === room) g.ui.tip(''); }); }
  return out;
}
