// El historial de actualizaciones: todo lo que ha cambiado en el juego, contado despacio y con fotos. Se abre desde «Buscar actualizaciones», en el título.
// Lo que se cuenta está en interfaz/historial/entradas.json y las fotos, en interfaz/historial/fotos/. Su «nota» explica cada campo. Estilos, en historial.css. Cómo se añade una entrada: COLABORAR.md, apartado 4.
import { icon } from './icons.js';
import { snd } from '../audio/audio.js';

const RAIZ = 'interfaz/historial/', MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), dia = f => { const [a, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
const foto = n => (window.recurso ?? (s => s))(`${RAIZ}fotos/${n}.webp`), llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), color = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffd83c';
let datos = null, ultima = null;
const carga = () => datos ??= fetch(RAIZ + 'entradas.json').then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).catch(e => { datos = null; throw e; });

// Un texto: se escapa siempre, **así** resalta y {bicho:144} pone el nombre que esa criatura tenga ahora, el del juego base o el de un mod
const textos = D => { const N = {}; for (const c of Object.values(D.criaturas)) if (!c.formaDe) N[c.num] ??= c.nombre; return t => esc(String(t ?? '').replace(/\{bicho:(\d+)\}/g, (_, n) => N[n] ?? 'una criatura')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); };

function bloques(L, T, titulo) {
  const F = (f, pie) => `<figure><button class="ft" data-foto="${esc(f)}" data-pie="${T(pie)}" aria-label="Ampliar la foto"><img src="${esc(foto(f))}" alt="${T(pie || titulo)}" width="960" height="540" loading="lazy" decoding="async"></button>${pie ? `<figcaption>${T(pie)}</figcaption>` : ''}</figure>`;
  const uno = b => {
    if (typeof b === 'string') return `<p>${T(b)}</p>`;
    if (b.h) return `<h4>${T(b.h)}</h4>`;
    if (b.foto) return F(b.foto, b.pie);
    if (b.fotos) return `<div class="fts">${b.fotos.map(f => F(...f)).join('')}</div>`;
    if (b.lista) return `<ul>${b.lista.map(t => `<li>${T(t)}</li>`).join('')}</ul>`;
    if (b.pasos) return `<ol>${b.pasos.map(t => `<li>${T(t)}</li>`).join('')}</ol>`;
    if (b.tabla) return `<div class="tb"><table><thead><tr>${b.tabla[0].map(t => `<th>${T(t)}</th>`).join('')}</tr></thead><tbody>${b.tabla.slice(1).map(f => `<tr>${f.map((t, i) => i ? `<td>${T(t)}</td>` : `<th scope="row">${T(t)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (b.tarjetas) return `<div class="tj">${b.tarjetas.map(t => `<div style="--c:${color(t.color)}">${t.cifra ? `<em>${T(t.cifra)}</em>` : ''}<strong>${T(t.t)}</strong>${t.x ? `<span>${T(t.x)}</span>` : ''}</div>`).join('')}</div>`;
    if (b.secreto) return `<details class="sc"><summary>${icon('ojo', '#ff9bd0', 2)}<span>${T(b.secreto)}</span></summary><div>${b.dentro.map(uno).join('')}</div></details>`;
    if (b.diapos) return `<section class="dp" data-i="0" aria-roledescription="pase de diapositivas"><div class="ds">${b.diapos.map((d, i) => `<div class="di ${d.foto ? '' : 'solo'}" style="--c:${color(d.color)}" ${i ? 'hidden' : ''}>${d.foto ? `<button class="ft" data-foto="${esc(d.foto)}" data-pie="${T(d.t)}" aria-label="Ampliar la foto"><img src="${esc(foto(d.foto))}" alt="${T(d.t)}" width="960" height="540" ${i ? 'loading="lazy"' : ''} decoding="async"></button>` : ''}<div class="tx">${d.cifra ? `<em>${T(d.cifra)}</em>` : ''}<h5>${T(d.t)}</h5>${(d.x ?? []).map(t => `<p>${T(t)}</p>`).join('')}</div></div>`).join('')}</div><div class="dm"><button data-dp="-1" aria-label="Diapositiva anterior">◀</button><span class="pt">${b.diapos.map((_, i) => `<button data-ir="${i}" aria-label="Diapositiva ${i + 1}" ${i ? '' : 'aria-current="true"'}></button>`).join('')}</span><small>1 de ${b.diapos.length}</small><button data-dp="1" aria-label="Diapositiva siguiente">▶</button></div></section>`;
    return '';
  };
  return L.map(uno).join('');
}

const todoElTexto = e => llano(JSON.stringify([e.titulo, e.resumen, e.bloques]));

/** Lo que se abre con «Buscar actualizaciones»: el historial y, en la web, también buscar una versión nueva */
export async function panelActualizaciones(g) {
  const L = await carga().then(d => d.entradas, () => null);
  for (;;) {
    const nuevas = L ? cuantasNuevas(g, L) : 0, web = globalThis.umbralWeb, e = L?.[0], portada = L?.find(x => x.foto)?.foto; // la última puede ir sin foto
    const v = await g.ui.modal(`<h2>Actualizaciones</h2>${e ? `<button class="hg" data-v="ver" data-k="1" data-enter>${portada ? `<img src="${esc(foto(portada))}" alt="" width="960" height="540">` : ''}<span><b>Todo lo que ha cambiado</b><small>${L.length} actualizaciones, contadas con detalle</small><small>La última: ${esc(e.titulo)}</small>${nuevas ? `<i>${nuevas === 1 ? '1 nueva' : `${nuevas} nuevas`}</i>` : ''}</span></button>` : '<p>No se ha podido leer el historial. Prueba otra vez.</p>'}${web ? '<button class="go ot" data-v="web" data-k="2">Buscar una versión nueva</button>' : '<p class="nw">Esta copia del juego no se actualiza sola. Para tener lo último, juega en la web o pide la versión nueva.</p>'}<button class="lnk" data-v="" data-k="Escape">Volver</button>`, 0, 'actz');
    if (v === 'ver') await verHistorial(g); else { if (v === 'web') web.actualizaciones(); return; }
  }
}
// La primera vez no se marca nada: todo sería nuevo
const cuantasNuevas = (g, L) => { const i = L.findIndex(e => e.id === g.meta.historial); return Math.max(0, i); };

/** Abre el historial a pantalla completa y acaba al cerrarlo */
export async function verHistorial(g) {
  const { entradas: L } = await carga(), T = textos(g.D), nuevas = new Set(L.slice(0, cuantasNuevas(g, L)).map(e => e.id)); let sel = L.some(e => e.id === ultima) ? ultima : L[0].id, q = '', solo = false, V = L;
  if (g.meta.historial !== L[0].id) { g.meta.historial = L[0].id; g.save(); }
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'modal histo'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Historial de actualizaciones');
    e.innerHTML = `<div class="in"><header><button class="vl" data-m="lista">◀ Lista</button><h2>Historial</h2><label class="bq">${icon('lupa', '#b8a4cc', 2)}<input type="search" placeholder="Buscar en ${L.length} actualizaciones" aria-label="Buscar" autocomplete="off" spellcheck="false"></label><button class="gr" aria-pressed="false" data-m="solo">★ Las grandes</button><button class="cerrar" data-m="sal" aria-label="Cerrar">✕</button></header><nav aria-label="Actualizaciones"></nav><article tabindex="-1"></article></div>`;
    document.body.append(e); g.ui.hasModal = true; const $ = s => e.querySelector(s), en = $('input'), art = $('article');
    const pinta = () => {
      const p = llano(q.trim()).split(/\s+/).filter(Boolean); V = L.filter(x => (!solo || x.fuerte) && p.every(w => todoElTexto(x).includes(w))); let d = '';
      $('nav').innerHTML = V.map(x => `${x.fecha !== d ? `<h3>${dia(d = x.fecha)}</h3>` : ''}<button data-id="${esc(x.id)}" class="${x.fuerte ? 'fu' : ''} ${x.foto ? '' : 'sf'}" aria-current="${x.id === sel}">${x.foto ? `<img src="${esc(foto(x.foto))}" alt="" width="960" height="540" loading="lazy" decoding="async">` : ''}<span><b>${x.fuerte ? '<i>★</i> ' : ''}${T(x.titulo)}</b>${nuevas.has(x.id) ? '<small class="nv">Nueva</small>' : ''}</span></button>`).join('') || '<p class="nada">No hay ninguna así.</p>';
      $('.gr').setAttribute('aria-pressed', solo);
    };
    const articulo = () => {
      const x = L.find(y => y.id === sel), i = V.indexOf(x), otro = (y, t, c) => y ? `<button class="${c}" data-id="${esc(y.id)}"><small>${t}</small>${T(y.titulo)}</button>` : '<span></span>';
      art.innerHTML = `<div class="ct"><div class="po ${x.foto ? '' : 'sf'}">${x.foto ? `<img src="${esc(foto(x.foto))}" alt="" width="960" height="540">` : ''}<div><small>${dia(x.fecha)}${x.fuerte ? '<i>★ Actualización grande</i>' : ''}</small><h3>${T(x.titulo)}</h3></div></div><p class="en">${T(x.resumen)}</p>${x.destripa ? `<div class="av">${icon('ojo', '#ff9bd0', 4)}<p>${T(x.destripa)}</p><button class="go" data-m="destapa">Contármelo todo</button></div><div class="tp" hidden>${bloques(x.bloques, T, x.titulo)}</div>` : bloques(x.bloques, T, x.titulo)}<footer>${otro(V[i - 1], 'Más nueva', 'an')}${otro(i < 0 ? null : V[i + 1], 'Más antigua', 'sg')}</footer></div>`; art.scrollTop = 0;
    };
    const marca = () => { for (const b of e.querySelectorAll('nav [data-id]')) { const on = b.dataset.id === sel; b.setAttribute('aria-current', on); if (on) b.scrollIntoView({ block: 'nearest' }); } };
    const elige = id => { if (!id) return; sel = id; nuevas.delete(id); e.classList.add('lee'); snd('ui_mover'); articulo(); marca(); };
    const diapo = (s, i) => { const D = [...s.querySelectorAll('.di')]; i = Math.max(0, Math.min(D.length - 1, i)); s.dataset.i = i; D.forEach((d, k) => { d.hidden = k !== i; }); s.querySelectorAll('[data-ir]').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); s.querySelector('.dm small').textContent = `${i + 1} de ${D.length}`; s.querySelector('[data-dp="-1"]').disabled = !i; s.querySelector('[data-dp="1"]').disabled = i === D.length - 1; snd('ui_mover'); };
    const amplia = b => { const a = document.createElement('div'); a.className = 'amp'; a.innerHTML = `<img src="${esc(foto(b.dataset.foto))}" alt=""><p></p><button aria-label="Cerrar la foto">✕</button>`; a.querySelector('p').textContent = b.dataset.pie; a.onclick = () => a.remove(); e.append(a); snd('ui_confirmar'); };
    const sal = () => { ultima = sel; g.ui.key = null; g.ui.hasModal = false; snd('ui_cancelar'); e.classList.add('out'); setTimeout(() => e.remove(), 180); res(); };
    e.addEventListener('click', v => {
      if (v.target === e) return sal(); const b = v.target.closest('button'); if (!b || b.closest('.amp')) return; const { id, foto: f, dp, ir, m } = b.dataset, s = b.closest('.dp');
      if (id) elige(id); else if (f) amplia(b); else if (dp) diapo(s, +s.dataset.i + +dp); else if (ir) diapo(s, +ir); else if (m === 'sal') sal(); else if (m === 'lista') { e.classList.remove('lee'); marca(); } else if (m === 'solo') { solo = !solo; snd('ui_mover'); pinta(); } else if (m === 'destapa') { b.closest('.av').remove(); $('.tp').hidden = false; snd('ui_confirmar'); }
    });
    // Lo que se escribe no llega al juego. Escape borra la búsqueda y después sale de ella
    en.oninput = () => { q = en.value; e.classList.remove('lee'); pinta(); }; en.addEventListener('keydown', v => { v.stopPropagation(); if (v.key === 'Escape') { v.preventDefault(); if (q) { en.value = q = ''; pinta(); } else en.blur(); } else if (v.key === 'Enter') { v.preventDefault(); en.blur(); elige(V[0]?.id); } });
    const salta = d => { const i = V.findIndex(x => x.id === sel); elige(V[Math.max(0, Math.min(V.length - 1, i + d))]?.id); }, baja = d => art.scrollBy({ top: d, behavior: 'smooth' });
    g.ui.key = k => { const a = $('.amp'); if (a) { if (['Escape', 'Enter', ' '].includes(k)) a.remove(); return; } if (k === 'Escape') { if (e.classList.contains('lee') && matchMedia('(max-width:860px)').matches) e.classList.remove('lee'); else sal(); } else if (k === 'ArrowDown' || k === 's') baja(120); else if (k === 'ArrowUp' || k === 'w') baja(-120); else if (k === 'PageDown') baja(art.clientHeight * .85); else if (k === 'PageUp') baja(-art.clientHeight * .85); else if (k === 'ArrowRight' || k === 'd') salta(1); else if (k === 'ArrowLeft' || k === 'a') salta(-1); else if (k === '/') setTimeout(() => en.focus()); };
    pinta(); articulo(); marca(); if (!matchMedia('(pointer:coarse)').matches) document.activeElement?.blur();
  });
}
