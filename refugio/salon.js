// El Salón de la Fama: una sala de mármol con los equipos que completaron cada región y el rincón de las que cayeron en Hardcore.
// Lo que enseña está en meta.salon (lo apunta roguelike/viaje.js con las reglas de regiones.js). Son copias: nada de lo que pase aquí toca una partida.
import { traje } from '../criaturas/trajes.js';
import * as THREE from '../vendor/three.module.min.js';
import { surfaceNets } from '../render/sculpt.js';
import { mat, ENV } from '../render/gfx.js';
import { hero } from '../render/models.js';
import { rng, noise, hex, TAU } from '../nucleo/util.js';
import { col, merge, at, block } from '../escenario/world.js';
import { caja, tubo, bola, cono } from '../escenario/muebles.js';
import { lisa, aro } from '../escenario/oriental.js';
import { icon, TC, TN } from '../interfaz/icons.js';
import { medalla } from '../interfaz/escenas.js';
import { necesita, medidas } from '../criaturas/actor.js';
import { regionDe, titulos } from '../roguelike/regiones.js';
import { snd } from '../audio/audio.js';
import { TRAINER_SKINS, SKINS, skinGeo } from './skins.js';
import { V } from './piezas-exterior.js';
import { pasea } from './paseo.js';

const H = 8.4, PI2 = Math.PI / 2, ORO = 0xe0a840, MARMOL = [0xd8ccdc, 0xe8deea, 0xc0b0cc], esc = t => String(t ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), num = c => parseInt(c.slice(1), 16);
const TH = { name: 'Salón de la Fama', f: [0x6a5a80, 0x7c6a92, 0xa898b4, 0xc0b0c8, 0x584868, 0xfff0d0], m1: 0x6a5a80, m2: 0xffd45a, wall: MARMOL, leaf: [0xffd45a, 0xfff0b0, 0xe0a840], sunC: [.5, .44, .5], aT: [.3, .26, .4], aB: [.2, .15, .3], s1: [.06, .04, .13], s2: [.3, .2, .4], ray: .2, torch: [1.3, .9, .45], ramp: 'fuego' };
const reloj = s => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`, dia = t => t ? new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
// Dónde va cada pedestal: seis en arco, y en el centro quien los llevaba
const PEDESTALES = [0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI * .75 + (i - 2.5) * .5; return [Math.cos(a) * 3.1 - 1, Math.sin(a) * 3.1 - 1]; }), CENTRO = [-.5, -.5];

export function buildSalon(game, { banderas = [], caidas = 0 } = {}) {
  const R = rng(777), th = TH, G = new THREE.Group(), room = { spec: { theme: 'jardin', kind: 'salon' }, th, group: G, H, lights: [], torches: [], colliders: [], doors: [], jars: [], motes: [] }, M = [], B = [], S = [], coll = (x, z, r) => room.colliders.push({ x, z, r }), luz = (p, c, r, i, x = {}) => room.lights.push({ p, c, r, i, base: i, fl: R() * 9, slow: 1, ...x });
  th.f.forEach((c, i) => ENV.uF.value[i].set(...hex(c))); ENV.uM1.value.set(...hex(th.m1)); ENV.uM2.value.set(...hex(th.m2)); ENV.uPool.value.forEach(q => q.set(0, 0, 0, 0));
  const edge = room.edge = (x, z) => { const qx = Math.abs(x) - H + 1.2, qz = Math.abs(z) - H + 1.2; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 1.2; };
  { const s = surfaceNets((x, y, z) => { const dn = Math.max(0, -y); return Math.max(y, (edge(x, z) + dn * .45 + (noise(x * .7, y + z * .7) - .5) * Math.min(1, dn) * 1.6) * .8); }, [-H - 1, -4.5, -H - 1], [H + 1, .6, H + 1], .32), g = new THREE.BufferGeometry(); for (let i = 1; i < s.P.length; i += 3) if (s.P[i] > -.17) s.P[i] = 0; g.setAttribute('position', new THREE.Float32BufferAttribute(s.P, 3)); g.setAttribute('acol', new THREE.BufferAttribute(new Float32Array(s.P.length / 3 * 4), 4)); g.setIndex(s.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat({ FLOOR: 1 }, 2)); m.frustumCulled = false; G.add(m); }
  // muros de mármol con columnas, ventanales y friso
  const W = (lado, u, y, o = 0) => lado === 'x' ? [-H + o, y, u] : [u, y, -H + o], ry = l => l === 'x' ? PI2 : 0, pon = (L, g, lado, u, y, o, c, e = 0) => L.push(col(at(g, ...W(lado, u, y, o), ry(lado)), c, e));
  for (const l of ['x', 'z']) { for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const u = -H + (i + .5) * 1.9 + (j % 2 ? .5 : 0); if (u > H) continue; pon(S, block(1.86, .54, .5, .05), l, u, .27 + j * .56, -.05 + R.r(-.02, .02), R.pick(MARMOL)); } pon(M, new THREE.BoxGeometry(H * 2, .3, .8), l, 0, 5.2, 0, ORO); pon(M, new THREE.BoxGeometry(H * 2, .5, .95), l, 0, 5.5, 0, MARMOL[1]); pon(M, new THREE.BoxGeometry(H * 2, .35, .66), l, 0, .17, .05, 0x5a4a70);
    for (const u of [-7.6, -3.8, 0, 3.8, 7.6]) { const p = W(l, u, 0, .62); M.push(tubo(.3, .36, 4.5, p[0], 2.6, p[2], MARMOL[1], 0, 12), caja(.95, .3, .95, p[0], .2, p[2], MARMOL[2]), caja(.9, .22, .9, p[0], 4.85, p[2], ORO)); for (let k = 0; k < 6; k++) M.push(tubo(.03, .035, 4.3, p[0] + Math.cos(k * TAU / 6 + .4) * .32, 2.6, p[2] + Math.sin(k * TAU / 6 + .4) * .32, MARMOL[2], 0, 4)); coll(p[0], p[2], .5); }
    for (const u of [-1.9, 1.9]) { pon(B, new THREE.BoxGeometry(1.3, 2.4, .08), l, u, 3.1, .24, 0x8a9ae8, .4); for (const q of [-.62, 0, .62]) pon(M, new THREE.BoxGeometry(.1, 2.5, .12), l, u + q, 3.1, .3, ORO); for (const y of [2, 2.8, 3.6, 4.3]) pon(M, new THREE.BoxGeometry(1.4, .09, .12), l, u, y, .3, ORO); pon(B, new THREE.OctahedronGeometry(.3), l, u, 3.2, .3, 0xffe9a8, .9); } }
  // banderas de las regiones completadas, entre columnas
  banderas.slice(0, 4).forEach((b, i) => { const l = i % 2 ? 'x' : 'z', u = i < 2 ? 5.7 : -5.7, g = new THREE.PlaneGeometry(1.5, 2.9, 4, 10); const m = new THREE.Mesh(col(g, b.color, .06), mat({ CLOTH: 1 }, 0)); m.position.set(...W(l, u, 3.1, .42)); m.rotation.y = ry(l); G.add(m); pon(M, new THREE.CylinderGeometry(.05, .05, 1.8, 6).rotateZ(PI2), l, u, 4.6, .42, ORO); pon(B, new THREE.OctahedronGeometry(.36), l, u, 3.3, .5, b.oro ? 0xffd45a : 0xfff0d0, b.oro ? .9 : .4); });
  // alfombra, estrado y pedestales
  M.push(tubo(3.9, 4.05, .16, -1, .08, -1, MARMOL[2], 0, 40), tubo(3.6, 3.6, .04, -1, .17, -1, 0x7c2c54, 0, 40), aro(3.5, .05, -1, .2, -1, ORO, 0, 0, PI2)); for (let i = 0; i < 9; i++) M.push(lisa(1.5, .03, .9, 2.4 + i * .62, .02, 2.4 + i * .62, i % 2 ? 0x8c3460 : 0x7c2c54, 0, Math.PI / 4)); for (const q of [-1, 1]) for (let i = 0; i < 9; i++) M.push(lisa(.09, .035, .9, 2.4 + i * .62 + q * .53, .02, 2.4 + i * .62 - q * .53, ORO, 0, Math.PI / 4));
  for (const [x, z] of PEDESTALES) { M.push(tubo(.62, .7, .22, x, .11, z, MARMOL[2], 0, 12), tubo(.46, .52, .5, x, .46, z, MARMOL[1], 0, 12), tubo(.6, .56, .14, x, .77, z, ORO, 0, 12)); coll(x, z, .62); } room.pie = .85; M.push(tubo(.85, .95, .3, CENTRO[0], .3, CENTRO[1], MARMOL[1], 0, 16), aro(.88, .05, CENTRO[0], .44, CENTRO[1], ORO, 0, 0, PI2)); coll(CENTRO[0], CENTRO[1], .9);
  luz(V(-1, 3.4, -1), [1.15, .95, .6], 8, 1.5, { pri: 2 }); luz(V(3.2, 2, 3.2), [1, .8, .6], 6, .8);
  // el libro de los equipos, en un atril delante del estrado
  { const x = 2.1, z = 2.1, r = Math.PI / 4, P = (g, a, y, d, c, e = 0, L = M) => L.push(col(at(g, x + (a + d) * Math.SQRT1_2, y, z + (d - a) * Math.SQRT1_2, r), c, e)); P(new THREE.CylinderGeometry(.13, .24, 1, 8), 0, .5, 0, ORO); P(new THREE.BoxGeometry(1.1, .1, .8).rotateX(.5), 0, 1.12, 0, 0x7a4a30); for (const q of [-1, 1]) P(new THREE.BoxGeometry(.46, .07, .6).rotateX(.5), q * .25, 1.22, .02, 0xf8ecd0, .15); for (let k = 0; k < 4; k++) for (const q of [-1, 1]) P(new THREE.BoxGeometry(.32, .02, .03).rotateX(.5), q * .25, 1.36 - k * .055, -.12 + k * .1, k ? 0xa8784e : ORO, k ? 0 : .5, B); room.libro = V(x + .5, 0, z + .5); coll(x, z, .5); }
  // el rincón del memorial: un muro bajo con velas, una por cada caída
  { const x0 = -6.6, z0 = 5.2; M.push(caja(.7, 1.5, 3.2, x0, .75, z0, 0x6a5c7c), caja(.9, .18, 3.5, x0, 1.55, z0, 0x8a7a9c), caja(1.2, .3, 3.6, x0 + .25, .15, z0, 0x584a68)); for (let k = 0; k < 5; k++) M.push(caja(.04, .16, .9 - (k % 2) * .2, x0 + .37, 1.2 - k * .2, z0 + (k % 2) * .15, 0x4a3c58)); const n = Math.min(24, Math.max(3, caidas)); for (let i = 0; i < n; i++) { const h = R.r(.14, .34), arriba = i % 3 === 0, x = arriba ? x0 + R.r(-.2, .2) : x0 + .7 + R.r(-.1, .35), z = z0 + R.r(-1.5, 1.5), y = arriba ? 1.64 : .3; M.push(tubo(.05, .06, h, x, y + h / 2, z, 0xf0dcc0, 0, 6)); if (i < caidas) B.push(cono(.035, .13, x, y + h + .07, z, 0xffd070, 1, 5)); } luz(V(x0 + 1.2, 1.3, z0), [.65, .6, 1.15], 4, caidas ? 1.1 : .5); room.memorial = V(x0 + 1.75, 0, z0); for (const q of [-1.3, -.4, .4, 1.3]) coll(x0 + .1, z0 + q, .75); }
  // la vitrina de títulos y trofeos, en el otro lado
  { const z0 = -6.6, x0 = 5.2; M.push(caja(3.2, .9, .8, x0, .45, z0, 0x6a4434), caja(3.4, .1, .95, x0, .95, z0, ORO)); banderas.forEach((b, i) => { const x = x0 - 1.1 + i * .75; if (i > 3) return; M.push(tubo(.16, .2, .1, x, 1.05, z0, 0x3a2c40, 0, 8), tubo(.05, .07, .2, x, 1.18, z0, b.oro ? 0xffd45a : 0xc8d0dc, 0, 6), tubo(.24, .1, .32, x, 1.42, z0, b.oro ? 0xffd45a : 0xc8d0dc, 0, 9)); B.push(bola(.1, x, 1.66, z0, b.color, .7)); for (const q of [-1, 1]) M.push(aro(.1, .025, x + q * .24, 1.44, z0, b.oro ? 0xffd45a : 0xc8d0dc)); }); luz(V(x0, 2, z0 + 1.2), [1.2, .95, .5], 4, .9); room.trofeos = V(x0, 0, z0 + 1.6); for (const q of [-1.2, -.4, .4, 1.2]) coll(x0 + q, z0, .6); }
  for (const [x, z] of [[-3.9, 7.1], [7.1, -3.9], [7.2, 3.4], [3.4, 7.2]]) { M.push(tubo(.1, .16, 1.1, x, .55, z, ORO, 0, 8), tubo(.36, .2, .26, x, 1.2, z, 0x4a3c50, 0, 9)); room.torches.push({ p: V(x, 1.4, z), s: 1.3 }); luz(V(x, 1.8, z), th.torch, 5, 1.2, { slow: 0 }); coll(x, z, .35); }
  room.salida = V(6.1, 0, 6.1); { const r = Math.PI / 4; for (const q of [-1, 1]) { const x = 6.8 + q * .9, z = 6.8 - q * .9; M.push(caja(.4, .9, .4, x, .45, z, MARMOL[1], 0, r), bola(.2, x, 1.05, z, ORO)); coll(x, z, .35); } }
  const sm = mat({ STONE: 1 }, 0); sm.uniforms.uMoss.value = 9; for (const [L, m] of [[S, sm], [M, mat({}, 0)], [B, mat({}, 1)]]) { const q = new THREE.Mesh(merge(L), m); q.frustumCulled = false; G.add(q); if (L === B) room.glow = q; }
  room.free = (x, z, m = .5) => edge(x, z) < -m - .1 && x > -H + .5 + m && z > -H + .5 + m && !room.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + m);
  room.move = (p, r) => { for (const c of room.colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } const L = H - .45 - r; p.x = Math.min(L, Math.max(-H + .5 + r, p.x)); p.z = Math.min(L, Math.max(-H + .5 + r, p.z)); };
  room.dispose = () => { room.off?.(); G.traverse(o => { if (o.isSkinnedMesh) return; o.geometry?.dispose(); o.material?.dispose(); }); };
  return room;
}

const nombreSkin = id => [...TRAINER_SKINS, ...SKINS].find(s => s.id === id)?.nombre ?? 'Alguien';
// La ficha entera de un equipo ganador
async function verPlaca(g, p) {
  const D = g.D, C = D.criaturas, r = regionDe(D.regiones, p.region), nat = n => D.naturalezas?.lista?.find?.(q => q.id === n)?.nombre ?? D.naturalezas?.[n]?.nombre ?? n; await necesita(p.equipo.filter(c => C[c.id]).map(traje));
  const gen = c => c.ivs ? Object.values(c.ivs).filter(v => typeof v === 'number') : [], ficha = c => { const q = C[c.id]; if (!q) return `<article style="--c:#6a5a7a"><b>Ya no está en el juego</b><small>Nivel ${c.nivel}</small></article>`; const L = gen(c); return `<article style="--c:${TC[q.tipos[0]]}"><img src="${g.ui.pt(traje(c))}" alt=""><b>${esc(c.mote || q.nombre)}</b><small>${c.mote ? esc(q.nombre) + ', nivel' : 'Nivel'} ${c.nivel}, ${q.tipos.map(t => TN[t].toLowerCase()).join(' y ')}${c.variante ? '. Shiny' : ''}</small><p>${[c.naturaleza ? `Naturaleza ${esc(nat(c.naturaleza)).toLowerCase()}` : '', L.length ? `Genes ${L.join('·')}` : '', (c.ataques || []).map(a => D.ataques[typeof a === 'string' ? a : a.id]?.nombre).filter(Boolean).join(', ')].filter(Boolean).join('.<br>')}.</p></article>`; };
  const L = (D.gimnasios?.lideres.lista ?? []).filter(l => p.medallas?.includes(l.id));
  await g.ui.modal(`<h2>${esc(r?.nombre ?? 'Región')}${p.hardcore ? ' en Hardcore' : ''}</h2><p>${[p.nombres?.length ? esc(p.nombres.join(' y ')) : '', nombreSkin(p.entrenador), dia(p.fecha), reloj(p.seg), p.dos ? 'dos jugadores' : '', p.caidas ? `${p.caidas} ${p.caidas === 1 ? 'caída' : 'caídas'}` : p.hardcore ? 'sin perder a nadie' : '', `semilla ${p.semilla}`].filter(Boolean).join(' · ')}</p><div class="mm-m">${L.map(l => medalla(l, 2, true, p.hardcore)).join('')}</div><div class="pla">${p.equipo.map(ficha).join('')}</div><button class="go" data-v="" data-k="Escape" data-enter>Volver</button>`, 0, 'salon');
}
async function lista(g, elegida) {
  const D = g.D, L = [...(g.meta.salon?.equipos ?? [])].reverse(); await necesita(L.flatMap(p => p.equipo).filter(c => D.criaturas[c.id]).map(traje));
  const v = await g.ui.modal(`<h2>Equipos del Salón</h2><p>${L.length ? 'Elige uno y subirá a los pedestales.' : 'Aún no hay ningún equipo. Aquí quedará el que lleves cuando completes una región.'}</p><ol class="fl">${L.map((p, i) => { const r = regionDe(D.regiones, p.region); return `<li><button class="${p.hardcore ? 'oro' : ''}" style="--c:${r?.color ?? '#6a5a7a'}" data-v="${i}" data-k="${i + 1}" ${i ? '' : 'data-enter'}><span><b>${esc(r?.nombre ?? 'Región')}${p.hardcore ? ' en Hardcore' : ''}${p.sello === elegida ? ' (en los pedestales)' : ''}</b><small>${[p.nombres?.length ? esc(p.nombres.join(' y ')) : nombreSkin(p.entrenador), dia(p.fecha), reloj(p.seg)].filter(Boolean).join(', ')}</small></span><span class="fq">${p.equipo.map(c => D.criaturas[c.id] ? `<img src="${g.ui.pt(traje(c))}" alt="${esc(D.criaturas[c.id].nombre)}">` : icon('duda', '#a890c0', 3)).join('')}</span></button></li>`; }).join('')}</ol><button class="${L.length ? 'lnk' : 'go'}" data-v="" data-k="Escape">Volver</button>`, 0, 'salon'); return v === '' || v == null ? null : L[+v];
}
async function verMemorial(g) {
  const D = g.D, L = [...(g.meta.salon?.caidas ?? [])].reverse(); await necesita(L.filter(c => D.criaturas[c.id]).map(traje));
  await g.ui.modal(`<h2>Las que se quedaron en el camino</h2><p>${L.length ? 'Cada vela es una criatura que cayó en Hardcore.' : 'Las velas están apagadas. Que sigan así.'}</p><div class="mem">${L.map(c => { const q = D.criaturas[c.id]; return `<figure>${q ? `<img src="${g.ui.pt(traje(c))}" alt="">` : icon('duda', '#a890c0', 4)}<b>${esc(c.mote || q?.nombre || 'Alguien')}</b><small>Nivel ${c.nivel}<br>${esc(D.plantas[c.planta]?.nombre ?? '')}</small></figure>`; }).join('')}</div><button class="go" data-v="" data-k="Escape" data-enter>Volver</button>`, 0, 'salon');
}
async function verTrofeos(g) {
  const K = g.D.regiones, m = g.meta, T = titulos(K, m), R = m.regiones; await g.ui.modal(`<h2>Trofeos y títulos</h2>${T.length ? `<p class="lan">${T.map(esc).join(', ')}</p>` : ''}<ul class="vtl">${K.lista.filter(r => !r.misterio).map(r => { const q = R.hechas?.[r.id] ?? {}; return `<li class="${q.normal || q.hardcore ? '' : 'no'}"><span class="dv">${icon('cofre', q.hardcore ? '#ffd45a' : q.normal ? '#c8d0dc' : '#6a5a7a', 3)}</span><div><b>${esc(r.nombre)}</b><small>${q.normal ? `${q.normal} ${q.normal === 1 ? 'victoria' : 'victorias'}` : 'Sin completar'}${q.hardcore ? `, ${q.hardcore} en Hardcore` : ''}</small></div></li>`; }).join('')}${K.lista.filter(r => R.sombras?.[r.id]).map(r => `<li><span class="dv">${icon('luz', '#b08aff', 3)}</span><div><b>Farol sin dueño de ${esc(r.nombre)}</b><small>Venciste a la sombra que esperaba al final, en Hardcore</small></div></li>`).join('')}${K.cadenas.lista.filter(p => p.todas || p.n <= K.lista.filter(r => !r.misterio).length).map(p => { const mia = R.premios?.includes(p.id); return `<li class="${mia ? '' : 'no'}"><span class="dv">${icon('estrella', mia ? '#ffd45a' : '#6a5a7a', 3)}</span><div><b>${esc(p.nombre)}</b><small>${esc(p.texto)}${p.ceniza ? `. ${p.ceniza} de ceniza` : ''}</small></div></li>`; }).join('')}</ul><button class="go" data-v="" data-k="Escape" data-enter>Volver</button>`, 0, 'vit');
}

// Entra al Salón y espera a que se salga. Devuelve true, o false si se sale al título
export function enSalon(g) {
  const m = g.meta, K = g.D.regiones, S = m.salon ?? { equipos: [], caidas: [] }; let puesta = null, estatua = null, tanda = 0;
  const sube = async (p, placa) => {
    const n = ++tanda; puesta = placa; for (const a of p.puestas ?? []) a.dispose(); p.puestas = []; if (estatua) { p.room.group.remove(estatua); estatua = null; } if (!placa) return;
    const L = placa.equipo.filter(c => g.D.criaturas[c.id]).slice(0, 6); await necesita(L.map(traje)); if (n !== tanda || g.room !== p.room) return;
    estatua = hero(); try { estatua.geometry = skinGeo(estatua, placa.skin ?? placa.entrenador); } catch { /* un aspecto que ya no está: el de siempre */ } estatua.position.set(CENTRO[0], .46, CENTRO[1]); estatua.rotation.y = Math.PI / 4; p.room.group.add(estatua);
    const orden = [2, 3, 1, 4, 0, 5]; L.forEach((c, i) => { const [x, z] = PEDESTALES[orden[i]], a = g.spawnAct(traje(c)); a.lit = .35; a.pos.set(x, 0, z); a.alza = p.room.pie; const k = medidas(traje(c)).alto; if (k > 74) a.agranda(74 / k); a.face(x - z < 0 ? 1 : -1); a.flash = 1; a.squash(.6, 1.5); p.puestas.push(a); }); g.fx.ring(V(-1, .3, -1), 4, 'luz'); snd('invocar', { gain: .5 });
  };
  return pasea(g, {
    build: () => buildSalon(g, { banderas: K.lista.filter(r => m.regiones.hechas?.[r.id]).map(r => ({ color: num(r.color), oro: !!m.regiones.hechas[r.id].hardcore })), caidas: S.caidas.length }), titulo: 'Salón de la Fama', sub: 'Quienes llegaron al final', inicio: [5.1, 5.1, -Math.PI * .75],
    sitios: p => { const r = p.room; return [
      { k: 'libro', p: r.libro, r: 1.5, y: 2.1, name: 'Equipos', verb: 'Elegir equipo', ic: 'elite', c: '#ffd45a', go: () => p.abre(async () => { const q = await lista(g, puesta?.sello); if (q) { if (q !== puesta) await sube(p, q); await verPlaca(g, q); } }) },
      { k: 'mem', p: r.memorial, r: 1.7, y: 2.4, name: 'Memorial', verb: 'Recordar', ic: 'fantasma', c: '#a8a0ff', go: () => p.abre(() => verMemorial(g)) },
      { k: 'tro', p: r.trofeos, r: 1.7, y: 2.4, name: 'Trofeos', verb: 'Ver los trofeos', ic: 'cofre', c: '#ffe08a', go: () => p.abre(() => verTrofeos(g)) },
      { k: 'sal', p: r.salida, r: 1.1, y: 1.8, name: 'Salir', verb: 'Salir al jardín', ic: 'escalera', c: '#9cf07c', solo: true, go: () => { snd('escaleras'); p.fin(true); } }
    ]; },
    alMontar: p => sube(p, S.equipos.at(-1) ?? null),
    tick: dt => { estatua?.pose(dt, { spd: 0, swing: 9, cast: 0 }); if (Math.random() < dt * 3) g.fx.p(-1 + (Math.random() - .5) * 6, .3, -1 + (Math.random() - .5) * 6, { vy: .4, l: 2.4, s: 2, s2: 1, ramp: 'luz', sw: 1.5, fade: 1 }); }
  });
}
