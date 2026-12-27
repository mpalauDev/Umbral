// Pantalla de catálogos: ver los que hay, con su informe de integridad, elegir el activo e importar o descargar paquetes.
// Todo lo que viene de un paquete se escribe con textContent: un importado no puede meter HTML.
import { Catalogos, POR_DEFECTO, revisa } from '../contenido/cargador.js';
import { hayErrores } from '../contenido/validador.js';
import { importa, aUnJSON, aCSVs } from '../contenido/importar.js';
import { guardaBase, borraBase } from '../contenido/base.js';
const $ = s => document.querySelector(s), E = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos.filter(h => h !== null && h !== undefined && h !== false)); return e; };
const dice = (t, mal) => { $('#estado').textContent = t; $('#estado').className = mal ? 'mal' : ''; }, plural = (n, uno, varios) => `${n.toLocaleString('es')} ${n === 1 ? uno : varios}`;
const reglas = await (await fetch('combate/ajustes.json')).json(), C = new Catalogos({ reglas });
const baja = async L => { for (const [nombre, texto] of L) { const url = URL.createObjectURL(new Blob([texto])); E('a', { href: url, download: nombre }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000); await new Promise(r => setTimeout(r, 120)); } };
function informe(avisos) {
  const orden = [...avisos].sort((a, b) => (a.nivel === 'error' ? 0 : 1) - (b.nivel === 'error' ? 0 : 1)), n = avisos.filter(a => a.nivel === 'error').length, m = avisos.length - n; if (!avisos.length) return E('p', { textContent: 'Sin errores de integridad.' });
  return E('details', { open: n > 0 }, E('summary', { textContent: [n && plural(n, 'error', 'errores'), m && plural(m, 'aviso', 'avisos')].filter(Boolean).join(' y ') }), E('ul', { className: 'av1' }, ...orden.slice(0, 200).map(a => E('li', { className: a.nivel }, E('b', { textContent: [a.tabla, a.id].filter(Boolean).join(' ') }), a.texto)), orden.length > 200 && E('li', { textContent: `Y ${orden.length - 200} más` })));
}
function pieza(p, activo) {
  const T = p.tablas, M = p.manifest ?? {}, V = Array.isArray(M.content_versions) ? M.content_versions : [], enUso = p.id === activo.id, huecos = T.creatures.filter?.(c => c?.status === 'draft').length ?? 0, elegida = enUso ? activo.version : M.default_content_version ?? V[0];
  const ver = V.length > 1 && E('select', { onchange: () => { if (enUso) usa(); } }, ...V.map(v => E('option', { value: v, textContent: v, selected: v === elegida }))), usa = () => { C.elige(p.id, ver ? ver.value : undefined); pinta(); dice(`En uso: ${M.name}`); };
  const borrar = p.origen === 'base' && E('button', { textContent: 'Borrar', className: 'peligro', onclick: async e => { if (!e.target.dataset.seguro) { e.target.dataset.seguro = 1; e.target.textContent = 'Pulsa otra vez para borrarlo'; return; } await borraBase(p.id); if (C.elegido.id === p.id) C.elige(POR_DEFECTO); await pinta(); dice('Catálogo borrado'); } });
  return E('article', {}, E('h2', {}, M.name ?? p.id, E('small', { textContent: [M.version, p.origen === 'base' ? 'importado en este navegador' : `paquetes/${p.id}`].filter(Boolean).join(', ') }), enUso && E('small', { className: 'uso', textContent: 'En uso' })), M.description && E('p', { textContent: M.description }),
    E('p', { className: 'num', textContent: [plural(T.creatures.length - huecos, 'criatura', 'criaturas') + (huecos ? ` y ${plural(huecos, 'hueco', 'huecos')} por rellenar` : ''), plural(T.moves.length ?? 0, 'movimiento', 'movimientos'), plural(T.types.length ?? 0, 'tipo', 'tipos'), plural(T.abilities.length ?? 0, 'habilidad', 'habilidades'), plural(T.learnsets.length ?? 0, 'aprendizaje', 'aprendizajes'), plural(T.evolutions.length ?? 0, 'evolución', 'evoluciones')].join(', ') }),
    E('div', { className: 'acc' }, !enUso && E('button', { className: 'usar', textContent: 'Usar este catálogo', disabled: !p.vale, onclick: usa }), ver && E('label', {}, 'Versión de contenido', ver), p.manifest && E('button', { textContent: 'Descargar JSON', onclick: () => baja([[p.id + '.json', aUnJSON(p)]]) }), p.manifest && E('button', { textContent: 'Descargar CSV', onclick: () => baja(aCSVs(p)) }), borrar), informe(p.avisos));
}
let turno = 0; async function pinta() { const t = ++turno, L = await Promise.all((await C.detecta()).map(r => C.abre(r))); if (t !== turno) return; let a = null; try { a = await C.activo(); } catch { /* el informe ya lo cuenta */ } if (t !== turno) return; $('#catalogos').replaceChildren(...L.map(p => pieza(p, a ?? {}))); if (a?.aviso) dice(`${a.aviso}. Se usa ${a.manifest.name}`, true); }
async function trae(F) {
  if (!F.length) return; dice('Revisando los archivos'); const p = importa(await Promise.all([...F].map(async f => ({ nombre: f.name, texto: await f.text() })))), id = p.manifest?.id; p.avisos = revisa(p, reglas);
  if ((await C.detecta()).some(r => r.id === id && r.origen === 'carpeta')) p.avisos.push({ nivel: 'error', tabla: 'manifest', id: null, texto: `Ya hay un catálogo "${id}" en la carpeta paquetes. Cambia el "id" del manifest` });
  $('#informe').replaceChildren(informe(p.avisos)); if (hayErrores(p.avisos)) return dice('No se ha importado: hay errores', true);
  try { await guardaBase(p); } catch (e) { return dice(`No se ha podido guardar: ${e.message}`, true); } await pinta(); dice(`Importado: ${p.manifest.name}`);
}
$('#elige').onclick = () => $('#archivos').click(); $('#archivos').onchange = e => { trae([...e.target.files]); e.target.value = ''; };
const Z = $('#trae'); addEventListener('dragover', e => { e.preventDefault(); Z.classList.add('encima'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) Z.classList.remove('encima'); }); addEventListener('drop', e => { e.preventDefault(); Z.classList.remove('encima'); trae([...e.dataTransfer.files]); });
await pinta();
