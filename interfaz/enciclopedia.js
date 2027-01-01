// La pantalla de la enciclopedia: todo lo que hay en el juego, por secciones, con buscador y el detalle de cada cosa. Se abre en el Refugio (tecla L), en el título y en Ajustes.
// Qué secciones hay y qué se dice de cada fila, en contenido/enciclopedia.js; estilos, en interfaz/enciclopedia.css.
import { icon } from './icons.js';
import { arte, hayArte, tieneSuyo } from './menu-arte.js';
import { efectos } from './ficha-ui.js';
import { queHace } from './combate-ui.js';
import { relDib } from './ui.js';
import { snd } from '../audio/audio.js';
import { necesita } from '../criaturas/actor.js';
import { SKINS, skinOwned } from '../refugio/skins.js';
import { PERSONAJES } from '../roguelike/personajes.js';
import { premios } from '../roguelike/cofres.js';
import { enciclopedia, busca } from '../contenido/enciclopedia.js';

// Los textos de D ya vienen con sus signos cambiados: aquí solo se cierran los que podrían abrir una etiqueta, sin tocar los demás
const T = t => String(t ?? '').replace(/[<>"]/g, c => `&#${c.charCodeAt(0)};`), mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
const VER = [['todo', 'Todo'], ['tuyo', 'Lo tengo'], ['falta', 'Me falta']], conEstado = s => s.filas.some(f => f.tuyo !== undefined);
const dib = (f, s) => f.reliquia ? relDib(f.crudo, s) : f.dibujo && (f.bola || tieneSuyo(f.dibujo) || f.icono === 'reliquia' && hayArte(f.dibujo)) ? arte(f.dibujo, s) : icon(f.icono, f.color || '#ffe08a', s);
let ultima = null; // por dónde ibas, mientras no se cierre el juego

/** Abre la enciclopedia y acaba al cerrarla. No toca la partida: solo enseña */
export function verEnciclopedia(g) {
  const S = enciclopedia(g.D, { meta: g.meta, run: g.run, reliquias: g.reliquias, premios, personajes: PERSONAJES.filter(p => p.oficio), aspectos: SKINS.map(s => ({ ...s, tuyo: skinOwned(g.meta, s.id) })), fichas: g.T, cuenta: g.cuenta() }), dedo = matchMedia('(pointer:coarse)').matches;
  for (const f of S.find(s => s.id === 'estados').filas) f.texto = mayus(queHace(g.D.estadosAlterados[f.estado], g.M) || '');
  let { sec = S[0].id, sel = null, q = '', ver = 'todo' } = ultima ?? {}, crudo = false; const total = S.reduce((n, s) => n + s.filas.length, 0);
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'modal encic'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Enciclopedia');
    e.innerHTML = `<div class="in"><header><h2>Enciclopedia</h2><label class="bq">${icon('lupa', '#b8a4cc', 2)}<input type="search" placeholder="Buscar en ${total} cosas" aria-label="Buscar" autocomplete="off" spellcheck="false"></label><div class="vr" role="group" aria-label="Qué se ve"></div><button class="cerrar" aria-label="Cerrar">✕</button></header><nav aria-label="Secciones"></nav><select aria-label="Sección"></select><div class="ls"></div><article></article></div>`;
    document.body.append(e); g.ui.hasModal = true; const $ = s => e.querySelector(s), en = $('input'); en.value = q;
    const actual = () => S.find(s => s.id === sec) ?? S[0]; let L = [];
    const detalle = f => {
      if (!f) return '<p class="nada">Elige algo de la lista para ver qué hace.</p>'; const s = actual(), mas = f.movimiento ? efectos(g, f.movimiento) : '';
      return `<div class="cb" style="--c:${T(f.color || '#ffe08a')}"><span class="dv">${f.criatura ? '<img class="cr" alt="">' : dib(f, 6)}</span><div><h3>${T(f.nombre)}</h3><code data-literal>${T(f.id)}</code></div></div>${f.texto ? `<p>${T(mayus(f.texto))}</p>` : ''}${mas}${f.datos.length ? `<dl>${f.datos.map(([k, v]) => `<div><dt>${T(k)}</dt><dd>${T(v)}</dd></div>`).join('')}</dl>` : ''}${f.pasos?.length ? `<ol>${f.pasos.map(p => `<li>${T(p)}</li>`).join('')}</ol>` : ''}<details ${crudo ? 'open' : ''}><summary>Datos del archivo</summary><code data-literal>${T(s.de)}</code><pre data-literal>${T(JSON.stringify(f.crudo, null, 1))}</pre></details>`;
    };
    const pintaFicha = () => {
      const f = L.find(x => x.id === sel), a = $('article'); a.innerHTML = detalle(f); a.scrollTop = 0; const d = $('details'); if (d) d.ontoggle = () => { crudo = d.open; };
      if (f?.criatura) necesita([f.criatura]).then(() => { const i = $('article .cr'); if (i && sel === f.id) i.src = g.ui.pt(f.criatura); }).catch(() => { });
    };
    const pinta = (arriba = true) => {
      const s = actual(), N = S.map(x => busca(x, q, ver).length); L = busca(s, q, ver); if (!L.some(f => f.id === sel)) sel = L[0]?.id ?? null;
      let grupo = ''; $('nav').innerHTML = S.map((x, i) => `${x.grupo !== grupo ? `<h4>${grupo = x.grupo}</h4>` : ''}<button data-s="${x.id}" aria-current="${x === s}" class="${N[i] ? '' : 'va'}">${icon(x.icono, x === s ? '#ffd45a' : '#b8a4cc', 2)}<span>${T(x.nombre)}</span><i>${N[i]}</i></button>`).join('');
      grupo = ''; $('select').innerHTML = S.map((x, i) => `${x.grupo !== grupo ? `${grupo ? '</optgroup>' : ''}<optgroup label="${grupo = x.grupo}">` : ''}<option value="${x.id}" ${x === s ? 'selected' : ''}>${T(x.nombre)} (${N[i]})</option>`).join('') + '</optgroup>';
      $('.vr').innerHTML = VER.map(([k, n]) => `<button data-ver="${k}" aria-pressed="${ver === k}">${n}</button>`).join('');
      const otra = L.length ? null : S.find((x, i) => N[i]);
      $('.ls').innerHTML = `${ver !== 'todo' && !conEstado(s) ? '<p class="nada">De esta sección no se guarda qué tienes: se ve entera.</p>' : ''}${L.map(f => `<button data-id="${T(f.id)}" aria-pressed="${f.id === sel}" class="${f.tuyo === false ? 'no' : ''}" style="--c:${T(f.color || '#ffe08a')}"><span class="dv">${dib(f, 3)}</span><span class="tx"><b>${T(f.nombre)}</b>${f.texto ? `<small>${T(mayus(f.texto))}</small>` : ''}</span><i>${f.marca ? T(f.marca) : f.tuyo ? 'Tuyo' : f.clase ? T(f.clase) : ''}</i></button>`).join('') || `<p class="nada">Aquí no hay nada así.${otra ? ` <button class="lnk" data-s="${otra.id}">Mira en ${T(otra.nombre)}</button>` : ''}</p>`}`;
      if (arriba) $('.ls').scrollTop = 0; $('nav [aria-current=true]')?.scrollIntoView({ block: 'nearest' }); pintaFicha();
    };
    const elige = id => { if (!id || id === sel) return; sel = id; snd('ui_mover'); for (const b of e.querySelectorAll('.ls [data-id]')) { const on = b.dataset.id === id; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest' }); } pintaFicha(); };
    const cambia = id => { if (!id || id === sec) return; sec = id; sel = null; snd('ui_mover', { rate: .8 }); pinta(); }, salta = d => { const V = S.filter(s => s.id === sec || busca(s, q, ver).length), i = V.findIndex(s => s.id === sec); cambia(V[(i + d + V.length) % V.length].id); };
    const sal = () => { ultima = { sec, sel, q, ver }; g.ui.key = null; g.ui.hasModal = false; snd('ui_cancelar'); e.classList.add('out'); setTimeout(() => e.remove(), 180); res(); };
    e.addEventListener('click', v => { if (v.target === e) return sal(); const b = v.target.closest('button'); if (!b) return; if (b.className === 'cerrar') sal(); else if (b.dataset.id) elige(b.dataset.id); else if (b.dataset.s) cambia(b.dataset.s); else if (b.dataset.ver && b.dataset.ver !== ver) { ver = b.dataset.ver; snd('ui_mover'); pinta(); } });
    $('select').onchange = v => { cambia(v.target.value); v.target.blur(); };
    // Lo que se escribe no llega al juego. Escape borra la búsqueda y después sale de ella; flecha abajo pasa a la lista
    en.oninput = () => { q = en.value; pinta(); }; en.addEventListener('keydown', v => { v.stopPropagation(); if (v.key === 'Escape') { v.preventDefault(); if (q) { en.value = q = ''; pinta(); } else en.blur(); } else if (v.key === 'ArrowDown' || v.key === 'Enter') { v.preventDefault(); en.blur(); } });
    const mueve = d => { const i = L.findIndex(f => f.id === sel); elige(L[Math.max(0, Math.min(L.length - 1, i + d))]?.id); };
    g.ui.key = k => { if (document.activeElement === $('select')) return; if (k === 'Escape') sal(); else if (k === 'ArrowDown' || k === 's') mueve(1); else if (k === 'ArrowUp' || k === 'w') mueve(-1); else if (k === 'PageDown') mueve(8); else if (k === 'PageUp') mueve(-8); else if (['ArrowRight', 'e', 'd'].includes(k)) salta(1); else if (['ArrowLeft', 'q', 'a'].includes(k)) salta(-1); else if (k === '/' || k === 'f') setTimeout(() => en.focus()); };
    pinta(); $('.ls [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); if (!dedo) document.activeElement?.blur();
  });
}
