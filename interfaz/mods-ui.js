// Mods en pantalla: el aviso del título cuando alguno no se ha podido cargar y el panel para importar, activar, ordenar y quitar.
// Los cambios se aplican al volver a cargar el juego, así que nunca tocan una partida a medias. La lectura está en contenido/mods.js y mods-origen.js.
import { fuentes, leeUno, leeOrden, guardaOrden, ordena, deZip, guardaZip, borraZip } from '../contenido/mods-origen.js';
import { leeMod, PROPIO } from '../contenido/mods.js';
import { TOPES } from '../contenido/zip.js';
import { snd } from '../audio/audio.js';
// Los nombres y los avisos salen de archivos de otros: nunca se escriben como HTML
const seguro = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const E = (t, p = {}, ...h) => { const { dataset, ...r } = p, e = Object.assign(document.createElement(t), r); Object.assign(e.dataset, dataset); e.append(...h.filter(Boolean)); return e; };

export function avisoMods(mods) {
  const M = mods.filter(m => !m.vale); if (!M.length) return ''; const m = M[0];
  return `<p class="mm">${M.length === 1 ? `El mod «${seguro(m.nombre)}» no se ha cargado` : `${M.length} mods no se han cargado`}. ${M.length === 1 ? `${seguro(m.errores[0])}. ` : ''}El juego sigue sin ${M.length === 1 ? 'él' : 'ellos'}: los detalles están en Mods.</p>`;
}

const enCarpeta = async (metodo, nombre, cuerpo) => { try { const r = await fetch('mods/' + encodeURIComponent(nombre), { method: metodo, headers: { 'X-Umbral': 'editor' }, body: cuerpo }); return r.status === 204; } catch { return false; } };

export async function panelMods(g) {
  const caja = E('div', { className: 'in' }), fondo = E('div', { className: 'modal mods' }, caja); fondo.setAttribute('role', 'dialog'); fondo.setAttribute('aria-label', 'Mods'); document.body.append(fondo); g.ui.hasModal = true;
  let cambiado = false, nota = '', mal = false, seguroDe = null, ocupado = false, F = [], L = []; const estado = leeOrden(), info = new Map(g.mods.map(m => [m.fuente, m]));
  const relee = async () => { F = await fuentes(); L = ordena(F.map(f => f.nombre), estado); for (const f of F) if (!info.has(f.nombre)) { const m = await leeUno(f, false); info.set(f.nombre, { ...m, vale: !m.errores.length, sinProbar: true }); } };
  const guarda = () => { estado.orden = L; estado.no = estado.no.filter(n => L.includes(n)); guardaOrden(estado); cambiado = true; }, dice = (t, e = false) => { nota = t; mal = e; snd(e ? 'ui_error' : 'ui_confirmar'); };
  async function importa(f) {
    if (!f) return; if (!/\.zip$/i.test(f.name)) return dice('Tiene que ser un archivo .zip', true); if (f.size > TOPES.zip) return dice(`Pesa más de ${Math.round(TOPES.zip / 1e6)} MB`, true);
    const buf = await f.arrayBuffer(); let m; try { m = await leeMod(await deZip(f.name, buf)); } catch (e) { return dice(`No se puede abrir: ${e.message}`, true); }
    if (m.errores.length) return dice(`«${m.nombre}» no vale: ${m.errores[0]}`, true);
    const nombre = m.id + '.zip', igual = F.find(q => q.nombre !== nombre && info.get(q.nombre)?.id === m.id && !(m.version.localeCompare(info.get(q.nombre).version, 'en', { numeric: true }) > 0)); if (igual) return dice(`Ya tienes ese mod en «${igual.nombre}». Quítalo antes de poner otra versión`, true);
    const era = F.some(q => q.nombre === nombre); if (!await enCarpeta('PUT', nombre, buf)) try { await guardaZip(nombre, buf); } catch { return dice('El navegador no deja guardar un mod tan grande', true); }
    info.delete(nombre); estado.no = estado.no.filter(n => n !== nombre); await relee(); guarda(); dice(era ? `«${m.nombre}» se ha actualizado` : `«${m.nombre}» añadido`);
  }
  async function borra(f) {
    if (seguroDe !== f.nombre) { seguroDe = f.nombre; return; } seguroDe = null; const n = info.get(f.nombre)?.nombre ?? f.nombre;
    if (f.donde === 'navegador') await borraZip(f.nombre); else if (!await enCarpeta('DELETE', f.nombre)) return dice(`«${n}» está en la carpeta mods del juego: bórralo de ahí`, true);
    info.delete(f.nombre); await relee(); guarda(); dice(f.donde === 'navegador' ? `«${n}» borrado` : `«${n}» quitado. Está en mods/_quitados por si lo quieres recuperar`);
  }
  const pinta = () => {
    const mueve = (i, d) => { const j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; guarda(); snd('ui_mover'); pinta(); }, boton = (t, haz, x = {}) => E('button', { type: 'button', textContent: t, onclick: async () => { if (ocupado) return; ocupado = true; try { await haz(); } finally { ocupado = false; } pinta(); }, ...x });
    const fila = (n, i) => { const f = F.find(q => q.nombre === n), m = info.get(n) ?? {}, on = !estado.no.includes(n), T = [...(m.errores ?? []).map(t => ['e', t]), ...(m.avisos ?? []).map(t => ['a', t])];
      return E('li', { className: on ? m.vale === false ? 'mal' : 'on' : '' }, E('div', { className: 'q' }, E('b', { textContent: m.nombre || n }), E('small', { textContent: [m.version && `versión ${m.version}`, on ? m.vale === false ? 'no se ha cargado' : m.sinProbar ? 'se cargará al aplicar' : 'activo' : 'desactivado', n === PROPIO ? 'tus fichas, siempre encima' : f?.donde === 'navegador' ? 'en este navegador' : `mods/${n}`].filter(Boolean).join(', ') })),
        E('div', { className: 'b' }, n !== PROPIO && boton('▲', () => mueve(i, -1), { title: 'Subir', ariaLabel: `Subir ${m.nombre}`, disabled: !i }), n !== PROPIO && boton('▼', () => mueve(i, 1), { title: 'Bajar', ariaLabel: `Bajar ${m.nombre}`, disabled: i === L.length - 1 || L[i + 1] === PROPIO }), boton(on ? 'Desactivar' : 'Activar', () => { estado.no = on ? [...estado.no, n] : estado.no.filter(q => q !== n); guarda(); snd('ui_confirmar'); }), boton(seguroDe === n ? '¿Seguro?' : 'Quitar', () => borra(f), { className: seguroDe === n ? 'si' : '' })),
        T.length && E('ul', {}, ...T.slice(0, 8).map(([c, t]) => E('li', { className: c, textContent: t })), T.length > 8 && E('li', { textContent: `…y ${T.length - 8} avisos más` }))); };
    const archivo = E('input', { type: 'file', accept: '.zip,application/zip', hidden: true, onchange: async () => { ocupado = true; try { await importa(archivo.files[0]); } finally { ocupado = false; } pinta(); } });
    caja.replaceChildren(E('h2', { textContent: 'Mods' }), E('p', { textContent: 'Cambian bichos, movimientos, objetos y dibujos sin tocar el juego. Copia la carpeta o el .zip en «mods», o impórtalo aquí. Si dos cambian lo mismo, manda el que está más abajo.' }),
      L.length ? E('ol', { className: 'lm' }, ...L.map(fila)) : E('p', { className: 'va', textContent: 'No tienes ningún mod.' }), nota && E('p', { className: mal ? 'mm' : 'bien', textContent: nota }), archivo,
      E('div', { className: 'r2' }, E('button', { className: 'go', type: 'button', textContent: 'Importar .zip', onclick: () => archivo.click() }), E('button', { className: 'go', type: 'button', textContent: cambiado ? 'Aplicar y recargar' : 'Volver', onclick: () => cierra() })));
  };
  let cierra; const fin = new Promise(r => { cierra = () => { if (cambiado) return location.reload(); g.ui.key = null; g.ui.hasModal = false; fondo.remove(); snd('ui_cancelar'); r(); }; }); g.ui.key = k => { if (k === 'Escape') cierra(); };
  caja.append(E('p', { textContent: 'Mirando qué mods hay…' })); await relee(); pinta(); return fin;
}
