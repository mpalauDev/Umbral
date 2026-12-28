// Editor de fichas: bichos, movimientos y zonas de un catálogo. Es una pieza que se monta donde se le diga: dentro del juego
// (en-juego.js) o a página entera (editor.html, con EDITOR.bat). Dónde se guarda lo decide guardar.js.
import { TN, registraTipos } from '../interfaz/icons.js';
import { aFichas, deFichas } from '../contenido/bestiario.js';
import { Catalogos, revisa as revisaPaquete, POR_DEFECTO } from '../contenido/cargador.js';
import { proyecta } from '../contenido/proyeccion.js';
import { capturaDe } from '../motor/captura.js';
import { idZona, avanceDe, pesosComunes, pesosDe, cifrasDe } from '../roguelike/zonas.js';
import { guarda, cambiados, descarga, conMods, guardaMod, paraDescargar } from './guardar.js';
import { diferencia } from '../contenido/cambios.js';
import { borraZip } from '../contenido/mods-origen.js';
import { PROPIO } from '../contenido/mods.js';
import { revisa, claveDe } from './revisar.js';
const J = async f => (await fetch(f, { cache: 'no-store' })).json(), esc = t => String(t ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), num = i => String(i).padStart(3, '0'), copia = o => structuredClone(o);
const STAT = { vida: 'Vida', ataque: 'Ataque', defensa: 'Defensa', ataqueEsp: 'Ataque especial', defensaEsp: 'Defensa especial', velocidad: 'Velocidad' }, RAREZA = { comun: 'Común', rara: 'Rara', inicial: 'Inicial', jefe: 'Jefe' };
const SECCION = { bichos: 'Bichos', movimientos: 'Movimientos', zonas: 'Zonas' }, HOJA = { ficha: 'Ficha', movimientos: 'Movimientos', fuera: 'Fuera de la run', captura: 'Captura y zonas' };
const pct = v => `${v.toLocaleString('es', { maximumFractionDigits: v < 10 ? 1 : 0 })} %`;

// opciones: paquete, especie (clave) con la que se abre, alSalir(guardado): si falta, no hay botón de volver. Devuelve { cerrar }
export async function montaEditor(raiz, { paquete = POR_DEFECTO, especie = null, alSalir = null } = {}) {
  const [ajustes, progreso, plantas] = await Promise.all(['combate/ajustes', 'criaturas/progreso', 'roguelike/plantas'].map(f => J(f + '.json')));
  const C = new Catalogos({ reglas: ajustes }), ref = (await C.detecta()).find(p => p.id === paquete), P = ref && await C.abre(ref); if (!P?.manifest) throw new Error(`No se puede abrir el catálogo "${paquete}"`);
  // En el juego base no se escribe nunca: lo que se edita va a un mod (ver conMods en guardar.js)
  if (P.id === POR_DEFECTO) await conMods(P, { ...ajustes, progreso }); const X = P.mod, SITIO = !X ? '' : X.donde === 'navegador' ? 'tu mod «Mis fichas», en este navegador' : `mods/${X.nombre}`;
  const CARPETA = `paquetes/${P.id}/`, basico = P.manifest.basic_move, ZONAS = plantas.lista.map((p, i) => ({ planta: p, id: idZona(p, i), nombre: p.nombre, avance: avanceDe(plantas.lista, i) })); registraTipos(proyecta(P).tipos);
  let B, M, ataques, dibujo, sucio = false, guardado = false, fotos = {};
  const D = { habilidades: Object.fromEntries(P.tablas.abilities.map(a => [a.id, { nombre: a.name }])), objetos: (P.tablas.items ?? []).filter(o => o.evolves).map(o => ({ id: o.id, nombre: o.name })) };
  function carga() {
    B = aFichas(P.tablas); M = copia(P.tablas.moves); ataques = Object.fromEntries(M.map(m => [m.id, { get nombre() { return m.name; }, m }])); Object.assign(D, { B, ataques });
    dibujo = new Map(P.tablas.assets.filter(a => a.role === 'idle' && a.creature_id && !a.form_id && !a.variant).map(a => [a.creature_id, a])); fotos = {};
  }
  carga();
  const SILUETA = P.tablas.assets.find(a => a.role === 'placeholder')?.path || '/criaturas/sprites/0.gif', rutaDe = p => /^(data|blob):/.test(p) ? p : p.startsWith('/') ? p.slice(1) : CARPETA + p;
  const rutaGif = b => dibujo.get(b.clave)?.path || (P.id === POR_DEFECTO ? `/criaturas/sprites/${b.id}.gif` : `sprites/${b.id}.gif`), foto = b => fotos[b.id]?.url || rutaDe(b.sprite ? rutaGif(b) : SILUETA);
  const S = { seccion: 'bichos', hoja: 'ficha', bicho: B.find(b => b.clave === especie)?.id ?? B[0].id, mov: M.find(m => m.id !== basico)?.id, zona: ZONAS[0].id, q: '' };
  const una = () => B.find(b => b.id === S.bicho), mov = () => M.find(m => m.id === S.mov), $ = s => raiz.querySelector(s);

  // ---------- piezas
  const op = (L, v, vacio) => `${vacio === undefined ? '' : `<option value="">${vacio}</option>`}${L.map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}`;
  const orden = L => L.sort((a, b) => a[1].localeCompare(b[1], 'es')), TIPOS = orden(Object.entries(TN)), HAB = orden(Object.entries(D.habilidades).map(([k, h]) => [k, h.nombre]));
  const tipoDe = m => m.type_id ? TN[m.type_id] ?? m.type_id : 'el tipo del bicho', ATQ = () => orden(M.filter(m => m.id !== basico).map(m => [m.id, `${m.name} (${tipoDe(m)}${m.power ? ', ' + m.power : ''})`]));
  // n: número obligatorio. nv: se puede dejar vacío y entonces vale lo que enseña el hueco. data-r es la ruta dentro de la ficha
  const n = (r, v, min = 1, max = 9999) => `<input type="number" min="${min}" max="${max}" data-r="${r}" value="${v ?? ''}">`, nv = (r, v, hueco, min = 0, max = 9999, paso = 1) => `<input type="number" min="${min}" max="${max}" step="${paso}" data-r="${r}" data-vacio value="${v ?? ''}" placeholder="${hueco}">`, s = (r, L, v, vacio, mas = '') => `<select data-r="${r}" ${mas}>${op(L, v, vacio)}</select>`;
  const filas = (cab, L) => L.length ? `<div class="f-an ${cab.length > 3 && !cab.at(-1) ? 'f-tj' : ''}"><table><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr>${L.map(f => `<tr>${f.map((c, i) => `<td data-l="${cab[i]}">${c}</td>`).join('')}</tr>`).join('')}</table></div>` : '', quita = r => `<button data-quita="${r}">Quitar</button>`, pon = (r, t) => `<button data-pon="${r}">${t}</button>`;
  const tabla = (ruta, L, cols, boton) => filas([...cols.map(c => c[0]), ''], L.map((f, i) => [...cols.map(c => c[1](f, `${ruta}.${i}`)), quita(`${ruta}.${i}`)])) + pon(ruta, boton);
  const costes = [['Caramelos', (f, r) => n(r + '.caramelos', f.caramelos, 0)]];
  const NUEVA = { aprende: () => ({ nivel: 1, ataque: '' }), habilidades: () => '', 'desbloquea.habilidades': () => ({ id: '', caramelos: 5 }) };

  // ---------- hojas de un bicho
  const previa = b => B.find(x => x.id !== b.id && x.evolucion?.a === b.id), familia = b => { const de = previa(b); return de ? `<p class="f-ojo">Es la evolución de ${esc(de.nombre) || 'N.º ' + num(de.id)}. Toda la familia comparte el progreso de fuera de la run y lo marca la primera forma, así que edítalo allí.</p>` : ''; };
  const HOJAS = {
    ficha(b) {
      const e = b.evolucion, modo = !e ? '' : e.objeto !== undefined ? 'objeto' : 'nivel';
      return `<label>Descripción<textarea data-r="descripcion">${esc(b.descripcion)}</textarea></label>
      <h3>Tipo y características</h3><div class="f-rej"><label>Tipo${s('tipos.0', TIPOS, b.tipos[0], 'Sin elegir')}</label><label>Segundo tipo${s('tipos.1', TIPOS, b.tipos[1], 'Ninguno')}</label><label>Tipo del Golpe${s('tipoGolpe', TIPOS, b.tipoGolpe, 'Sin elegir')}</label><label>Rareza${s('rareza', Object.entries(RAREZA), b.rareza)}</label>
        ${Object.entries(STAT).map(([k, t]) => `<label>${t}${n(k, b[k], 0)}</label>`).join('')}<label>Huye en la ronda<input type="number" min="0" data-r="huyeEnRonda" value="${b.huyeEnRonda || ''}" placeholder="Nunca"></label><label class="f-ck"><input type="checkbox" data-r="vuela" ${b.vuela ? 'checked' : ''}>Flota</label></div>
      <h3>Habilidades de serie</h3><p>Nace con una de estas al azar.</p>${tabla('habilidades', b.habilidades, [['Habilidad', (f, r) => s(r, HAB, f, 'Elige')]], 'Añadir habilidad')}
      <h3>Evolución</h3><div class="f-lin"><select data-evo aria-label="Cómo evoluciona">${op([['nivel', 'Al llegar a un nivel'], ['objeto', 'Con un objeto']], modo, 'No evoluciona')}</select>${!e ? '' : `${modo === 'nivel' ? n('evolucion.nivel', e.nivel, 2) : s('evolucion.objeto', D.objetos.map(o => [o.id, o.nombre]), e.objeto)}<span>en</span>${s('evolucion.a', B.filter(x => x.id !== b.id).map(x => [x.id, `${num(x.id)} ${x.nombre || 'Vacía'}`]), e.a, 'Elige')}`}</div>`;
    },
    // Una fila por movimiento, esté donde esté: de serie en la run, desbloqueable fuera o aún sin decidir
    movimientos(b) {
      const T = ATQ(), ya = new Set([...b.aprende.map(a => a.ataque), ...b.desbloquea.ataques.map(a => a.ataque), ...b.puede]), quien = (r, v) => s(r, T.filter(([k]) => k === v || !ya.has(k)), v, 'Elige', 'data-pinta aria-label="Movimiento"');
      const como = (r, v) => `<select data-mueve="${r}" aria-label="Cómo lo consigue">${op([['aprende', 'Dentro de la run'], ['desbloquea.ataques', 'Se desbloquea fuera'], ['puede', 'Sin asignar']], v)}</select>`, no = '<span class="f-no">–</span>';
      return `<p>Todo lo que puede aprender. «Dentro de la run» lo aprende al subir a ese nivel en la partida. «Se desbloquea fuera» hay que comprarlo antes en el Umbrario con caramelos de su especie; con 0 sale gratis. «Sin asignar» se queda en la lista sin usarse.</p>${familia(b)}
      ${filas(['Movimiento', 'Cómo lo consigue', 'Nivel en la run', 'Caramelos', ''], [
        ...b.aprende.map((f, i) => [quien(`aprende.${i}.ataque`, f.ataque), como(`aprende.${i}`, 'aprende'), n(`aprende.${i}.nivel`, f.nivel), no, quita(`aprende.${i}`)]),
        ...b.desbloquea.ataques.map((f, i) => { const r = `desbloquea.ataques.${i}`; return [quien(r + '.ataque', f.ataque), como(r, 'desbloquea.ataques'), n(r + '.nivel', f.nivel), n(r + '.caramelos', f.caramelos, 0), quita(r)]; }),
        ...b.puede.map((a, i) => [quien(`puede.${i}`, a), como(`puede.${i}`, 'puede'), no, no, quita(`puede.${i}`)])])}
      ${pon('aprende', 'Añadir movimiento')}<p class="f-pie">El movimiento básico lo saben todas. Conviene que haya algo a nivel 1.</p>`;
    },
    fuera(b) {
      const X = progreso.caramelos; return `${familia(b)}<p>Capturar a uno da ${X.captura} caramelos de su especie; derrotar a uno, ${X.derrota}, y cada nivel que suba uno de tu equipo, ${X.nivel}. Se gastan en el Umbrario. Subir una característica al IV n cuesta n caramelos, hasta ${progreso.iv.max}, igual para todos. Las naturalezas se consiguen capturando.</p>
      <h3>Movimientos</h3><p>${b.desbloquea.ataques.length ? `Desbloquea ${b.desbloquea.ataques.map(a => esc(ataques[a.ataque]?.nombre ?? 'uno sin elegir')).join(', ')}.` : 'No desbloquea ninguno.'}</p><button data-hoja="movimientos">Editar movimientos</button>
      <h3>Habilidades que se desbloquean</h3>${tabla('desbloquea.habilidades', b.desbloquea.habilidades, [['Habilidad', (f, r) => s(r + '.id', HAB, f.id, 'Elige')], ...costes], 'Añadir habilidad')}`;
    },
    captura(b) {
      if (b.rareza === 'jefe') return '<p>Los jefes no salen salvajes ni se capturan.</p>'; const comun = capturaDe({ rareza: b.rareza }, ajustes.captura);
      return `<h3>Probabilidad de captura</h3><p>En porcentaje. Lo que dejes vacío usa el valor de su rareza. Con la vida entera no se puede capturar.</p><div class="f-rej"><label>Con casi toda la vida${nv('captura.base', b.captura.base, comun.base, 0, 100)}</label><label>Con casi nada de vida<span id="f-baja">${nv('captura.baja', b.captura.baja, '', 0, 100)}</span></label><label>Farol tras vencerla${nv('captura.ultima', b.captura.ultima, comun.ultima, 0, 100)}</label></div><p id="f-cap"></p>
      <h3>Dónde sale</h3><p>El peso compara unos bichos con otros: con peso 6 sale el doble que con peso 3, y con 0 no sale. Si lo dejas vacío, usa el de su rareza en las zonas que le tocan por su total de estadísticas, y 0 en las demás. Solo se cruza así en las salas de captura.</p>
      ${filas(['Zona', 'Peso', 'Probabilidad'], ZONAS.map(z => [esc(z.nombre), peso(b, z), `<b data-p="${b.id}:${z.id}"></b>`]))}`;
    }
  };
  // ---------- zonas
  const Q = () => { const ev = new Set(B.map(b => b.evolucion?.a)); return Object.fromEntries(B.filter(b => b.estado === 'lista').map(b => [b.id, { rareza: b.rareza, num: b.id, zonas: b.zonas, evolucionada: ev.has(b.id), cifras: cifrasDe(b) }])); };
  const comunes = z => pesosComunes(Q(), z.planta, ajustes.captura, z.avance), peso = (b, z, C = comunes(z)) => `<input type="number" min="0" max="9999" step="any" data-z="${b.id}:${z.id}" value="${b.zonas[z.id] ?? ''}" placeholder="${C[b.id] ?? 0}" aria-label="Peso de ${esc(b.nombre)} en ${esc(z.nombre)}">`;
  // Rellena todo lo que se calcula sin volver a pintar, para no perder el foco al escribir
  function calcula() {
    const q = Q(), T = {}; for (const e of raiz.querySelectorAll('[data-p]')) { const [id, z] = e.dataset.p.split(':'), W = T[z] ??= (() => { const Z = ZONAS.find(x => x.id === z), L = pesosDe(q, Z.planta, z, ajustes.captura, Z.avance); return { L, t: Object.values(L).reduce((a, v) => a + v, 0) }; })(), v = W.L[id] ? 100 * W.L[id] / W.t : 0; e.textContent = q[id] ? pct(v) : 'No sale en el juego'; e.classList.toggle('f-no', !v); }
    if (S.seccion === 'zonas') { const Z = ZONAS.find(x => x.id === S.zona), C = comunes(Z), vacia = !Object.entries(q).some(([i, x]) => x.rareza !== 'jefe' && (x.zonas[Z.id] ?? C[i] ?? 0) > 0); $('#f-avisos').innerHTML = vacia ? '<li>No sale nadie en esta zona, así que el juego usará los pesos comunes.</li>' : ''; return; }
    if (S.seccion !== 'bichos') return; const b = una();
    if ($('#f-cap')) { const lim = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '')), c = capturaDe({ rareza: b.rareza, captura: lim(b.captura) }, ajustes.captura), en = v => Math.min(c.tope, Math.round(c.base + (100 - v) * c.porPunto)); $('#f-baja input').placeholder = capturaDe({ rareza: b.rareza, captura: lim({ base: b.captura.base }) }, ajustes.captura).baja; $('#f-cap').textContent = c.baja > 0 ? `Con el 75 % de la vida, ${en(75)} %. Con la mitad, ${en(50)} %. Con el 25 %, ${en(25)} %. Algunos estados suman ${ajustes.captura.bonusEstado}.` : 'Durante el combate no se puede capturar.'; }
    $('#f-avisos').innerHTML = revisa(b, D).map(t => `<li>${esc(t)}</li>`).join('');
  }

  // ---------- páginas
  const PAGINAS = {
    bichos: { lista: () => B.filter(b => casa(num(b.id), b.nombre)).map(b => `<button data-id="${b.id}" class="${b.id === S.bicho ? 'on' : ''}"><small>${num(b.id)}</small><img loading="lazy" alt="" src="${foto(b)}"><span class="${b.estado === 'lista' ? '' : 'f-no'}">${esc(b.nombre) || 'Vacía'}${b.nombre && b.estado !== 'lista' ? ' (sin terminar)' : ''}</span></button>`),
      pagina() { const b = una(); return `<div class="f-cab"><div class="f-foto"><img alt="" src="${foto(b)}"></div><div><input class="f-nom" data-r="nombre" value="${esc(b.nombre)}" placeholder="Nombre" aria-label="Nombre"><div class="f-lin"><span>N.º ${num(b.id)}</span><label class="f-ck"><input type="checkbox" data-r="estado" ${b.estado === 'lista' ? 'checked' : ''}>Sale en el juego</label><button data-gif>Poner GIF</button>${b.sprite ? '<button data-singif>Quitar GIF</button>' : ''}</div></div></div>
        <div class="f-hojas" role="tablist">${Object.entries(HOJA).map(([k, t]) => `<button role="tab" aria-selected="${k === S.hoja}" data-hoja="${k}">${t}</button>`).join('')}</div><ul class="f-av" id="f-avisos"></ul>${HOJAS[S.hoja](b)}`; } },
    movimientos: { lista: () => M.filter(m => casa(m.name, tipoDe(m))).sort((a, b) => a.name.localeCompare(b.name, 'es')).map(m => `<button data-id="${esc(m.id)}" class="f-mv ${m.id === S.mov ? 'on' : ''}"><span>${esc(m.name)}</span><small>${esc(tipoDe(m))}</small></button>`),
      pagina() {
        const m = mov(), E = P.tablas.move_effects.filter(e => e.move_id === m.id), dano = E.some(e => e.effect === 'damage'), fijo = m.charge_cost && typeof m.charge_cost === 'object', L = B.filter(b => [...b.aprende, ...b.desbloquea.ataques].some(a => a.ataque === m.id) || b.puede.includes(m.id));
        return `<div class="f-cab"><div><input class="f-nom" data-r="name" value="${esc(m.name)}" aria-label="Nombre"></div></div><ul class="f-av" id="f-avisos"></ul><label>Descripción<textarea data-r="description">${esc(m.description)}</textarea></label>
        <div class="f-rej"><label>Tipo${s('type_id', TIPOS, m.type_id, 'El del bicho')}</label>${dano ? `<label>Categoría${s('category', [['physical', 'Físico'], ['special', 'Especial']], m.category)}</label><label>Potencia${nv('power', m.power, 'Variable', 0, 999)}</label>` : ''}<label>Precisión${nv('accuracy', m.accuracy, 'No falla', 1, 100)}</label>${m.id === basico || fijo ? '' : `<label>Coste de carga${n('charge_cost', m.charge_cost ?? 0, 0, ajustes.combate.cargaMax)}</label>`}<label>Usos por combate${nv('pp', m.pp, 'Sin límite', 1, 99)}</label><label>Prioridad${n('priority', m.priority ?? 0, -9, 9)}</label></div>
        ${fijo ? '<p>Gasta toda la carga acumulada.</p>' : ''}<h3>Quién lo aprende</h3>${L.length ? `<div class="f-lin">${L.map(b => `<button data-ir="${b.id}">${esc(b.nombre) || num(b.id)}</button>`).join('')}</div>` : `<p>${m.id === basico ? 'Es el movimiento básico: lo saben todas.' : 'Nadie todavía.'}</p>`}`; } },
    zonas: { lista: () => ZONAS.map(z => `<button data-id="${esc(z.id)}" class="f-mv ${z.id === S.zona ? 'on' : ''}"><span>${esc(z.nombre)}</span></button>`),
      pagina() { const Z = ZONAS.find(z => z.id === S.zona), q = Q(), W = pesosDe(q, Z.planta, Z.id, ajustes.captura, Z.avance), C = comunes(Z), L = B.filter(b => q[b.id] && b.rareza !== 'jefe').sort((a, b) => (W[b.id] ?? 0) - (W[a.id] ?? 0) || a.id - b.id);
        return `<h2>${esc(Z.nombre)}</h2><p>Qué bichos salen en las salas de captura de esta zona. Con peso 6 sale el doble que con peso 3, y con 0 no sale. Si lo dejas vacío, solo salen los que tienen un total de estadísticas propio de esta zona: los más flojos al principio y los más fuertes al final. Los que ya llevas en el equipo se cambian por otros, y en la primera sala de la partida solo salen los que encajan con tus iniciales.</p><ul class="f-av" id="f-avisos"></ul>${filas(['', 'Bicho', 'Peso', 'Probabilidad'], L.map(b => [`<img loading="lazy" alt="" src="${foto(b)}">`, `<button class="f-en" data-ir="${b.id}">${esc(b.nombre)}</button>`, peso(b, Z, C), `<b data-p="${b.id}:${Z.id}"></b>`]))}`; } }
  };
  const casa = (...T) => { const q = S.q.trim().toLowerCase(); return !q || T.some(t => String(t).toLowerCase().includes(q)); };
  const lista = () => { $('#f-lista').innerHTML = PAGINAS[S.seccion].lista().join('') || '<p>No hay ninguno.</p>'; };
  function pagina(arriba) { const p = $('.f-pag'), y = p.scrollTop; p.innerHTML = PAGINAS[S.seccion].pagina(); p.scrollTop = arriba ? 0 : y; const im = $('.f-foto img'), z = () => im.classList.toggle('f-dos', im.naturalWidth <= 60 && im.naturalHeight <= 60); if (im) { im.onload = z; if (im.complete) z(); } calcula(); }
  // En pantalla estrecha se ve o la lista o la ficha; en ancha, las dos y esto no cambia nada
  const abre = si => { raiz.classList.toggle('f-abierta', si); $('#f-atras').textContent = `‹ ${SECCION[S.seccion]}`; };
  function ir(seccion, ver = true) { S.seccion = seccion; S.q = $('#f-busca').value = ''; $('#f-busca').hidden = seccion === 'zonas'; raiz.querySelectorAll('[data-seccion]').forEach(b => b.setAttribute('aria-selected', b.dataset.seccion === seccion)); lista(); pagina(true); abre(ver); $('#f-lista .on')?.scrollIntoView({ block: 'center' }); }
  const dice = (t, mal) => { $('#f-estado').textContent = t; $('#f-estado').className = mal ? 'f-mal' : ''; };
  function cambio() { if (!sucio) { sucio = true; $('#f-guardar').disabled = false; } dice('Cambios sin guardar'); }
  const donde = r => { const p = r.split('.'), k = p.pop(); return [p.reduce((o, q) => o[q], S.seccion === 'movimientos' ? mov() : una()), k]; };
  const pieNavegador = () => { $('#f-nav').hidden = !P.cambiado; };

  raiz.classList.add('fichas');
  raiz.innerHTML = `<header><h1>Fichas</h1><button id="f-atras"></button><div class="f-hojas" role="tablist">${Object.entries(SECCION).map(([k, t]) => `<button role="tab" data-seccion="${k}">${t}</button>`).join('')}</div><span id="f-estado" role="status"></span><button id="f-guardar" disabled>Guardar <kbd>Ctrl S</kbd></button>${alSalir ? '<button id="f-salir">Volver al juego</button>' : ''}</header>
    <div id="f-sale" hidden><span>Tienes cambios sin guardar.</span><button data-sale="guarda">Guardar y salir</button><button data-sale="tira">Salir sin guardar</button><button data-sale="sigue">Seguir editando</button></div>
    <div id="f-nav" hidden><span>Tus cambios están guardados en este navegador.</span><button data-nav="copia">Copiar cambios</button>${self === top ? '<button data-nav="baja">Descargar archivos</button>' : ''}<button data-nav="olvida">Volver a las originales</button></div>
    <div class="f-cuerpo"><nav><input id="f-busca" type="search" placeholder="Buscar" aria-label="Buscar"><div id="f-lista"></div></nav><main class="f-pag"></main></div>`;

  // ---------- entradas
  const lee = t => { if (t.type !== 'number') return t.value; if (t.value === '' && t.dataset.vacio !== undefined) return ''; const v = Math.max(t.min === '' ? -1e9 : +t.min, Math.min(t.max === '' ? 1e9 : +t.max, +t.value || 0)); return t.step === 'any' ? Math.round(v * 1000) / 1000 : Math.round(v); };
  $('.f-pag').addEventListener('input', ev => {
    const t = ev.target, r = t.dataset.r, b = una();
    if (t.dataset.evo !== undefined) { const a = b.evolucion?.a ?? ''; b.evolucion = t.value === 'nivel' ? { nivel: 10, a } : t.value ? { objeto: D.objetos[0].id, a } : null; cambio(); return pagina(); }
    if (t.dataset.mueve) { // la fila pasa a otra lista y conserva lo que tenía
      const [o, k] = donde(t.dataset.mueve), [f] = o.splice(+k, 1), de = typeof f === 'string' ? { ataque: f } : f, a = de.ataque, nivel = de.nivel ?? 1, [q, l] = donde(t.value); q[l].push(t.value === 'puede' ? a : t.value === 'aprende' ? { nivel, ataque: a } : { ataque: a, nivel, caramelos: de.caramelos ?? 5 }); cambio(); pagina(); return $(`[data-mueve="${t.value}.${q[l].length - 1}"]`)?.focus();
    }
    if (t.dataset.z) { const [id, z] = t.dataset.z.split(':'), x = B.find(q => q.id === +id); if (t.value === '') delete x.zonas[z]; else x.zonas[z] = lee(t); cambio(); return calcula(); }
    if (!r) return;
    if (r === 'estado') b.estado = t.checked ? 'lista' : 'vacia'; else if (r === 'vuela') b.vuela = t.checked; else if (r === 'huyeEnRonda') { if (+t.value) b.huyeEnRonda = Math.round(+t.value); else delete b.huyeEnRonda; }
    else if (r.startsWith('tipos.')) { b.tipos = [...new Set([0, 1].map(i => $(`[data-r="tipos.${i}"]`).value).filter(Boolean))]; if (!b.tipoGolpe && b.tipos[0]) $('[data-r="tipoGolpe"]').value = b.tipoGolpe = b.tipos[0]; }
    else { const [o, k] = donde(r); const v = r === 'evolucion.a' ? +t.value : lee(t); if (S.seccion === 'movimientos' && v === '') delete o[k]; else o[k] = v; }
    cambio(); if (['nombre', 'estado', 'name', 'type_id'].includes(r)) lista(); if (t.dataset.pinta !== undefined) { pagina(); $(`[data-r="${r}"]`)?.focus(); } else calcula();
  });
  // Al salir de un número se ve el valor que ha quedado, ya dentro de sus límites
  $('.f-pag').addEventListener('change', ev => { const t = ev.target; if (t.type === 'number' && t.value !== '') t.value = lee(t); else if (t.type === 'number' && t.dataset.vacio === undefined && !t.dataset.z && t.dataset.r !== 'huyeEnRonda') t.value = lee(t); });
  $('.f-pag').addEventListener('click', ev => {
    const t = ev.target.closest('button'), d = t?.dataset; if (!t) return; const b = una();
    if (d.hoja) { S.hoja = d.hoja; return pagina(true); } if (d.ir) { S.bicho = +d.ir; if (S.seccion === 'zonas') S.hoja = 'captura'; else if (S.seccion === 'movimientos') S.hoja = 'movimientos'; return ir('bichos'); }
    if (d.pon) { const [o, k] = donde(d.pon); o[k].push(NUEVA[d.pon]()); cambio(); pagina(); return [...raiz.querySelectorAll(`[data-r^="${d.pon}.${o[k].length - 1}"]`)][0]?.focus(); }
    if (d.quita) { const [o, k] = donde(d.quita); o.splice(+k, 1); }
    else if (d.singif !== undefined) { b.sprite = null; delete fotos[b.id]; lista(); } else if (d.gif !== undefined) { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/gif'; f.onchange = () => ponGif(f.files[0]); return f.click(); } else return;
    cambio(); pagina();
  });
  function ponGif(f) { if (!f || S.seccion !== 'bichos') return; if (f.type !== 'image/gif') return dice('Tiene que ser un GIF', true); const b = una(); fotos[b.id] = { url: URL.createObjectURL(f), f }; b.sprite = b.sprite?.aura ? { aura: b.sprite.aura } : {}; cambio(); lista(); pagina(); } // las medidas salen del propio GIF
  raiz.addEventListener('dragover', e => e.preventDefault()); raiz.addEventListener('drop', e => { e.preventDefault(); ponGif(e.dataTransfer.files[0]); });
  $('#f-lista').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; S[{ bichos: 'bicho', movimientos: 'mov', zonas: 'zona' }[S.seccion]] = S.seccion === 'bichos' ? +t.dataset.id : t.dataset.id; $('#f-lista .on')?.classList.remove('on'); t.classList.add('on'); pagina(true); abre(true); });
  $('#f-busca').addEventListener('input', e => { S.q = e.target.value; lista(); });
  raiz.querySelector('header').addEventListener('click', e => { const t = e.target.closest('[data-seccion]'); if (t) ir(t.dataset.seccion, false); else if (e.target.id === 'f-atras') { abre(false); $('#f-lista .on')?.scrollIntoView({ block: 'center' }); } });

  // ---------- guardar y salir
  const tablas = () => { const T = deFichas({ ...P.tablas, moves: M }, B, rutaGif); return T; };
  async function guardar() {
    if (!sucio) return true; const mal = B.find(b => b.estado === 'lista' && revisa(b, D).length);
    if (mal) { S.bicho = mal.id; const t = revisa(mal, D)[0]; S.hoja = /movimiento|veces/.test(t) ? 'movimientos' : /habilidad/.test(t) && mal.desbloquea.habilidades.some(h => !h.id) ? 'fuera' : 'ficha'; ir('bichos'); dice(`${mal.nombre || 'La N.º ' + num(mal.id)}: ${t.toLowerCase()}`, true); return false; }
    if (!X) for (const b of B) if (b.nombre && b.clave.startsWith('bicho_')) b.clave = claveDe(b, B); // la clave se fija con el primer nombre y ya no cambia
    const T = tablas(), deDibujo = id => T.assets.find(a => a.role === 'idle' && !a.form_id && !a.variant && a.creature_id === B.find(x => x.id === +id).clave);
    if (!X) for (const id in fotos) { const a = deDibujo(id); if (!/\.gif$/i.test(a.path)) { a.path = `sprites/${num(id)}.gif`; delete a.frames; } } // sustituye a un PNG o a un dibujo incrustado
    const fallo = revisaPaquete({ ...P, avisos: [], tablas: T }, ajustes).find(a => a.nivel === 'error'); if (fallo) { dice(`No se ha guardado. ${fallo.id ?? fallo.tabla}: ${fallo.texto}`, true); return false; }
    $('#f-guardar').disabled = true; let r; try { r = X ? await guardaMod(P, T, Object.fromEntries(Object.entries(fotos).map(([id, g]) => [id, g.f])), B.filter(b => !b.sprite && dibujo.has(b.clave)).map(b => b.id)) : await guarda(P, T, Object.entries(fotos).map(([id, g]) => { const a = deDibujo(id); return [a.id, g.f, rutaDe(a.path)]; })); } catch (e) { $('#f-guardar').disabled = false; dice(e.message, true); return false; }
    P.tablas = r.tablas; if (!X) { if (r.donde === 'archivos') P.originales = r.tablas; P.cambiado = r.donde === 'navegador'; } sucio = false; guardado = true; carga(); lista(); pagina(); pieNavegador(); dice(`Guardado${X ? ' en ' + (X.donde === 'navegador' ? 'este navegador' : `mods/${X.nombre}`) : ''}. ${alSalir ? 'Se aplica al volver al juego' : 'Recarga el juego para verlo'}`); return true;
  }
  function salir() { if (sucio) { $('#f-sale').hidden = false; $('#f-sale button').focus(); } else fin(); }
  const teclas = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); guardar(); } else if (e.key === 'Escape' && alSalir) { if ($('#f-sale').hidden) salir(); else $('#f-sale').hidden = true; } }, aviso = e => { if (sucio) e.preventDefault(); };
  const cerrar = () => { document.removeEventListener('keydown', teclas, true); removeEventListener('beforeunload', aviso); raiz.innerHTML = ''; raiz.classList.remove('fichas', 'f-abierta'); }, fin = () => { cerrar(); alSalir(guardado); };
  $('#f-guardar').onclick = guardar; if (alSalir) $('#f-salir').onclick = salir; document.addEventListener('keydown', teclas, true); addEventListener('beforeunload', aviso);
  $('#f-sale').onclick = async e => { const v = e.target.dataset.sale; if (!v) return; $('#f-sale').hidden = true; if (v === 'tira') { sucio = false; fin(); } else if (v === 'guarda' && await guardar()) fin(); };
  $('#f-nav').onclick = e => { const t = e.target, v = t.dataset.nav; if (v === 'copia') { const c = JSON.stringify({ catalogo: P.id, cambios: diferencia(P.originales, P.tablas) }); navigator.clipboard.writeText(c).then(() => dice('Copiados. Pégalos en el chat para pasarlos al juego'), () => dice('El navegador no deja copiar', true)); } else if (v === 'baja') { descarga(X ? paraDescargar(P) : cambiados(P, P.tablas)); dice(X ? `Ponlos en una carpeta mods/${PROPIO}` : `Copia los archivos en ${CARPETA}`); } else if (v === 'olvida') { if (!t.dataset.seguro) { t.dataset.seguro = 1; t.textContent = 'Pulsa otra vez para borrar tus cambios'; return; } if (X) borraZip(PROPIO); C.olvidaCambios(P.id); P.tablas = P.originales; if (X) X.json = {}; P.cambiado = false; sucio = false; guardado = true; $('#f-guardar').disabled = true; delete t.dataset.seguro; t.textContent = 'Volver a las originales'; carga(); if (!una()) S.bicho = B[0].id; lista(); pagina(); pieNavegador(); dice('Fichas originales'); } };
  ir('bichos', !!especie); pieNavegador(); if (P.nota) dice(P.nota, true); else if (X) dice(`Se guarda en ${SITIO}`); return { cerrar };
}
