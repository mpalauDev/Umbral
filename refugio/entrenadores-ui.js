// Elegir entrenador: a pantalla completa, con el personaje en grande en el propio Refugio, su habilidad al lado y los ocho abajo. Las reglas (quién hay, qué pide y qué cuesta) están en roguelike/personajes.js.
import * as THREE from '../vendor/three.module.min.js';
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { jugables, disponible, progresoPersonaje, compraEntrenador, seleccionaEntrenador } from '../roguelike/personajes.js';
import { rasgoDe } from '../roguelike/rasgos.js';
import { skinGeo } from './skins.js';

const ICONO = { cazador: 'bola', reves: 'flechas', rebobina: 'reloj', cria: 'huevo', explora: 'lupa', hurto: 'ganzua', baraja_salvajes: 'dado', botiquin: 'botiquin' };
const CUANDO = { continuo: 'Siempre activa', combate: 'Se recarga en cada combate', planta: 'Se recarga en cada planta', partida: 'Una vez por partida' };
// Lo que dice si es una habilidad que se pulsa, o que pasa sola
const USO = { cria: 'Al empezar la partida', explora: 'Al llegar a cada planta' };
const dedo = () => matchMedia('(pointer:coarse)').matches;

// ---------- retratos: el modelo de cada uno, de medio cuerpo, dibujado una vez en pequeño para que se vea en píxeles
const memo = {}, RW = 72, RH = 72;
export function retrato(g, id) {
  if (memo[id]) return memo[id]; const r = g.gfx.r, src = skinGeo(g.hero, id), geo = new THREE.BufferGeometry(), A = src.attributes.acol, n = A.count, c = new Float32Array(n * 3), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = 1 + A.getW(i) * .9; c[i * 3] = A.getX(i) * k; c[i * 3 + 1] = A.getY(i) * k; c[i * 3 + 2] = A.getZ(i) * k; e[i] = A.getW(i); }
  geo.setAttribute('position', src.attributes.position); geo.setAttribute('normal', src.attributes.normal); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (src.index) geo.setIndex(src.index);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), S = new THREE.Scene(), q = new THREE.Mesh(geo, m), sol = new THREE.DirectionalLight(0xfff0d8, 2.6), cam = new THREE.OrthographicCamera(-.66, .66, .66, -.66, .1, 20), t = new THREE.WebGLRenderTarget(RW, RH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  q.rotation.y = -.35; sol.position.set(-2, 3, 4); S.add(q, sol, new THREE.HemisphereLight(0xc8c0ff, 0x503848, 1.9)); cam.position.set(0, 1.6, 6); cam.lookAt(0, 1.38, 0);
  const antes = r.getRenderTarget(), color = r.getClearColor(new THREE.Color()).clone(), alfa = r.getClearAlpha(), auto = r.autoClear; r.setRenderTarget(t); r.setClearColor(0, 0); r.autoClear = true; r.clear(); r.render(S, cam); const px = new Uint8Array(RW * RH * 4); r.readRenderTargetPixels(t, 0, 0, RW, RH, px); r.setRenderTarget(antes); r.setClearColor(color, alfa); r.autoClear = auto;
  const cv = document.createElement('canvas'); cv.width = RW; cv.height = RH; const x = cv.getContext('2d'), im = x.createImageData(RW, RH), lleno = (i, j) => i >= 0 && j >= 0 && i < RW && j < RH && px[((RH - 1 - j) * RW + i) * 4 + 3] > 127;
  for (let j = 0; j < RH; j++) for (let i = 0; i < RW; i++) { const o = (j * RW + i) * 4, p = ((RH - 1 - j) * RW + i) * 4; if (lleno(i, j)) { for (let k = 0; k < 3; k++) im.data[o + k] = Math.min(255, Math.pow(px[p + k] / 255, .62) * 255); im.data[o + 3] = 255; } else if (lleno(i - 1, j) || lleno(i + 1, j) || lleno(i, j - 1) || lleno(i, j + 1)) im.data.set([18, 9, 26, 255], o); }
  x.putImageData(im, 0, 0); t.dispose(); m.dispose(); geo.dispose(); return memo[id] = cv.toDataURL();
}

const falta = (m, p) => p.pide.tipo === 'hurtos' ? [[Math.min(25, m.hitos?.rivales || 0), 25, 'entrenadores vencidos'], [Math.min(15, progresoPersonaje(m, 'especies')), 15, 'especies']] : [[Math.min(p.pide.n, progresoPersonaje(m, p.pide.tipo)), p.pide.n, p.pide.texto]];

/** Abre la pantalla. alMirar(id): a quién se está mirando, para vestir al protagonista. Devuelve 'elegido', 'aspectos' o undefined si se cierra */
export function eligeEntrenador(g, { alMirar, alGastar }) {
  const m = g.meta, L = jugables(); let i = Math.max(0, L.findIndex(p => p.id === m.entrenador)), seguro = false;
  return new Promise(res => {
    const e = document.createElement('section'); e.className = 'hsel'; e.setAttribute('aria-label', 'Elige entrenador');
    e.innerHTML = `<header><h2>Elige entrenador</h2><span class="ce"></span></header><div class="pj" aria-live="polite"></div><div class="tira" role="listbox" aria-label="Entrenadores">${L.map((p, j) => `<button role="option" data-j="${j}" style="--c:${p.color}"><img alt="" src="${retrato(g, p.id)}"><b>${p.oficio}</b><small>${p.nombre}</small></button>`).join('')}</div><footer><button class="lnk" data-a="aspectos">Cambiar de aspecto${dedo() ? '' : ' <kbd>C</kbd>'}</button><button class="lnk" data-a="volver">Volver${dedo() ? '' : ' <kbd>Esc</kbd>'}</button></footer>`; document.body.append(e);
    const pj = e.querySelector('.pj'), tira = [...e.querySelectorAll('.tira button')];
    const pinta = () => {
      const p = L[i], q = rasgoDe(p.id), o = disponible(m, p.id), es = p.id === m.entrenador, llega = !!p.coste && m.ceniza >= p.coste; e.style.setProperty('--c', p.color); e.querySelector('.ce').innerHTML = `${icon('ceniza', '#ffc94a', 2)}${m.ceniza}`;
      pj.innerHTML = `<p class="quien">${p.nombre}, ${p.titulo.toLowerCase()}</p><h3>${p.oficio}</h3><div class="hb"><span class="ico">${icon(ICONO[q?.efecto] ?? 'farol', p.color, 7)}</span><div><b>${p.pasiva}</b><i>${USO[q?.efecto] ?? CUANDO[q?.ambito] ?? 'Siempre activa'}</i></div></div><p class="tx">${p.texto}</p>${o ? '' : `<div class="fa">${falta(m, p).map(([a, b, t]) => `<span>${icon('cerradura', '#ffd45a', 2)}${t}<u><s style="width:${Math.round(a / b * 100)}%"></s></u>${a}/${b}</span>`).join('')}</div>`}<button class="go" ${o || llega ? '' : 'disabled'}>${es && m.skin === p.id ? 'Seguir con este' : o ? 'Elegir' : !p.coste ? 'Bloqueado' : seguro ? `¿Seguro? Gastar ${p.coste} de ceniza` : llega ? `Comprar ahora por ${icon('ceniza', '#7a3a10', 2)}${p.coste}` : `O cómpralo: te faltan ${p.coste - m.ceniza} de ceniza`}</button>`;
      pj.querySelector('.go').onclick = ok; tira.forEach((b, j) => { const r = L[j]; b.setAttribute('aria-selected', j === i); b.classList.toggle('no', !disponible(m, r.id)); b.classList.toggle('es', r.id === m.entrenador); }); tira[i].scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    const mira = j => { j = (j + L.length) % L.length; if (j === i) return; i = j; seguro = false; snd('cambio', { gain: .5 }); pinta(); pj.classList.remove('entra'); void pj.offsetWidth; pj.classList.add('entra'); alMirar(L[i].id); };
    const fin = v => { if (e.classList.contains('out')) return; g.ui.key = null; e.classList.add('out'); setTimeout(() => e.remove(), 180); res(v); };
    const ok = () => {
      const p = L[i]; if (!disponible(m, p.id)) { if (!p.coste || m.ceniza < p.coste) return snd('ui_error'); if (!seguro) { seguro = true; snd('ui_mover'); return pinta(); } if (!compraEntrenador(m, p.id)) return snd('ui_error'); snd('mejora'); alGastar(); }
      if (!seleccionaEntrenador(m, p.id)) return snd('ui_error'); g.save(); snd('ui_confirmar'); fin('elegido');
    };
    tira.forEach((b, j) => { b.onclick = () => { b.blur(); mira(j); }; }); e.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { snd(b.dataset.a === 'volver' ? 'ui_cancelar' : 'ui_confirmar'); fin(b.dataset.a === 'volver' ? undefined : 'aspectos'); }; });
    g.ui.key = k => { if (['ArrowRight', 'ArrowDown', 'd', 's'].includes(k)) mira(i + 1); else if (['ArrowLeft', 'ArrowUp', 'a', 'w'].includes(k)) mira(i - 1); else if (['Enter', 'e', ' '].includes(k)) ok(); else if (k === 'c' || k === 'x') { snd('ui_confirmar'); fin('aspectos'); } else if (k === 'Escape') { snd('ui_cancelar'); fin(); } else if ('12345678'.includes(k)) { if (L[+k - 1]) mira(+k - 1); } };
    pinta(); alMirar(L[i].id);
  });
}
