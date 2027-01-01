// Reglas de las regiones: cuál es cada planta, cuáles están abiertas, qué se gana al completar una, el paso del día, la herencia, el Hardcore, las victorias seguidas y el Salón de la Fama.
// Sin gráficos ni DOM ni nombres propios. Los datos están en regiones.json (K). Lo guardado vive en meta.regiones y meta.salon.

export const VERSION = 1;
const jugables = K => K.lista.filter(r => !r.misterio);
export const regionDe = (K, id) => K?.lista.find(r => r.id === id) ?? null;
export const primera = K => K.lista[0];

// ---------- plantas
// Primer y último puesto de una región en la lista de plantas; null si aún no se puede jugar
export function tramoDe(plantas, r) { if (!r?.desde) return null; const desde = plantas.findIndex(p => p.id === r.desde), hasta = plantas.findIndex(p => p.id === r.hasta); return desde < 0 || hasta < desde ? null : { desde, hasta }; }
// La región de la planta i. Los mundos del montacargas no están en ningún tramo: son de la primera. Vale también una que aún esté cerrada, mientras tenga plantas
export const regionEn = (K, plantas, i) => K.lista.find(r => { const t = tramoDe(plantas, r); return t && i >= t.desde && i <= t.hasta; }) ?? primera(K);
// ¿Es la planta p de una región que aún no se ha abierto? Entonces no se nombra en ningún sitio del menú
export const oculta = (K, plantas, p) => !!p && !!regionEn(K, plantas, plantas.indexOf(p)).misterio;
// Puesto de la planta dentro de su región, desde 0. En la primera es el de siempre, también en los mundos del montacargas
export function puestoEn(K, plantas, i) { const r = regionEn(K, plantas, i); return r === primera(K) ? i : i - tramoDe(plantas, r).desde; }
// Lo que es solo de otra región (rivales, iniciales, líderes) no sale en esta. x.region: id, o nada si es de la primera
export const deRegion = (K, x, r) => (x?.region ?? primera(K).id) === (r?.id ?? primera(K).id);

// ---------- lo conseguido
const vacio = () => ({ v: VERSION, hechas: {}, cadena: 0, premios: [] });
export const conseguido = (meta, id) => meta.regiones?.hechas?.[id] ?? null;
export const completada = (meta, id, hardcore = false) => (conseguido(meta, id)?.[hardcore ? 'hardcore' : 'normal'] || 0) > 0;
export const abierta = (K, meta, id) => { const r = regionDe(K, id); return !!r && !r.misterio && (!r.tras || completada(meta, r.tras) || completada(meta, r.tras, true)); };
export const hardcoreAbierto = (K, meta, id) => abierta(K, meta, id) && completada(meta, id);
export const exteriorAbierto = (K, meta) => completada(meta, primera(K).id);
export const siguiente = (K, id) => { const i = K.lista.findIndex(r => r.id === id), r = K.lista[i + 1]; return i >= 0 && r && !r.misterio ? r : null; };

// Apunta una región completada. sello: distinto en cada partida; con uno repetido no cuenta dos veces. Devuelve { nueva, primera, abre: [id], cadena, premios, ceniza } o { nueva: false }
export function completa(K, meta, id, { hardcore = false, seg = 0, fecha = 0, sello = '', cadena = 1 } = {}) {
  const R = meta.regiones ||= vacio(), modo = hardcore ? 'hardcore' : 'normal'; if (sello && R.ultimo === sello) return { nueva: false, primera: false, abre: [], premios: [], ceniza: 0, cadena: R.cadena };
  const antes = K.lista.filter(r => abierta(K, meta, r.id)).map(r => r.id), q = R.hechas[id] ||= { normal: 0, hardcore: 0 }, primeraVez = !q[modo];
  q[modo]++; q.fecha ||= fecha; if (seg > 0) { const m = hardcore ? 'mejorHardcore' : 'mejor'; q[m] = q[m] ? Math.min(q[m], seg) : seg; }
  if (sello) R.ultimo = sello; R.cadena = Math.max(R.cadena || 0, cadena); const premios = premiosCadena(K, R, cadena);
  return { nueva: true, primera: primeraVez, abre: K.lista.filter(r => abierta(K, meta, r.id) && !antes.includes(r.id)).map(r => r.id), cadena, premios, ceniza: premios.reduce((s, p) => s + (p.ceniza || 0), 0) };
}
// Los premios por n regiones seguidas que aún no se habían dado; quedan apuntados
function premiosCadena(K, R, n) {
  const total = jugables(K).length, L = K.cadenas.lista.filter(p => !R.premios.includes(p.id) && (p.todas ? total > 1 && n >= total : n >= p.n)); R.premios.push(...L.map(p => p.id)); return L;
}
export const titulos = (K, meta) => K.cadenas.lista.filter(p => p.titulo && meta.regiones?.premios?.includes(p.id)).map(p => p.titulo);

// ---------- partidas guardadas de antes
// Quien ya había terminado la primera región la tiene completada desde el principio. Solo cuenta lo que consta: no se inventan equipos ganadores. Devuelve si ha cambiado algo
export function migra(K, meta, plantas, lideres = []) {
  if (meta.regiones?.v === VERSION) return false; const R = meta.regiones = { ...vacio(), ...meta.regiones, v: VERSION }, r = primera(K), t = tramoDe(plantas, r), suyos = lideres.filter(l => deRegion(K, l, r));
  const finales = (Array.isArray(meta.records) ? meta.records : []).filter(q => q.fin && t && q.planta === t.hasta + 1), medallas = suyos.length > 0 && suyos.every(l => meta.medallas?.[l.id]);
  if (!R.hechas[r.id] && (finales.length || meta.mundos?.mundo_1?.fin || meta.hitos?.historia || medallas && meta.jefe)) {
    const seg = Math.min(...finales.map(q => q.seg).filter(s => s > 0)); R.hechas[r.id] = { normal: Math.max(1, finales.length), hardcore: 0, antigua: true, ...(Number.isFinite(seg) ? { mejor: seg } : {}), ...(finales[0]?.fecha ? { fecha: finales[0].fecha } : {}) };
  }
  return true;
}

// ---------- el paso del día
// «al amanecer o de día»: v es el id de una fase o una lista
export const cuando = (K, v) => v ? K.ciclo.fases.filter(f => [].concat(v).includes(f.id)).map(f => f.cuando).join(' o ') : '';
// salas: ids de sala ya contadas en la partida. Cada una cuenta una sola vez, así que volver a entrar no mueve el día
export const faseDe = (K, n) => { const C = K.ciclo; return C.fases[Math.floor(n / C.salas) % C.fases.length]; };
export function cuentaSala(K, run, clave) { const D = run.dia ||= { n: 0, vistas: [] }; if (D.vistas.includes(clave)) return null; const antes = faseDe(K, D.n); D.vistas.push(clave); D.n++; const f = faseDe(K, D.n); return f === antes ? null : f; }
// Los pesos de las salvajes con lo que cambia la fase: cada una, por el tipo suyo que más sube
export const pesosFase = (fase, pesos, tiposDe) => Object.fromEntries(Object.entries(pesos).map(([id, w]) => [id, w * Math.max(1, ...tiposDe(id).map(t => fase.tipos[t] || 1))]));
// Reparte los pesos para que las de fuera de la región sumen el tanto por ciento que toca. suya(id): si es de la región. Si solo hay de un lado, no toca nada
export function mezcla(pesos, suya, fuera) {
  const E = Object.entries(pesos), a = E.filter(([id]) => suya(id)).reduce((s, [, w]) => s + w, 0), b = E.reduce((s, [, w]) => s + w, 0) - a; if (!(a > 0) || !(b > 0)) return pesos;
  return Object.fromEntries(E.map(([id, w]) => [id, suya(id) ? w / a * (100 - fuera) : w / b * fuera]));
}

// ---------- herencia: una criatura del equipo que ganó pasa a la región siguiente
// Las que pueden heredarse: ni legendarias, ni singulares, ni caídas en Hardcore, y una por familia. C: criaturas del catálogo. base(id): la primera de su familia
export function heredables(K, C, base, equipo, legendarios = [], j = null) {
  const L = new Set(legendarios), no = new Set(K.herencia.rarezas), vale = id => C[id] && !no.has(C[id].rareza) && !L.has(C[id].num), vistas = new Set();
  return equipo.filter(c => { if (c.muerta || j != null && (c.j ?? 0) !== j) return false; const b = base(c.id); if (!vale(c.id) || !vale(b) || vistas.has(b)) return false; vistas.add(b); return true; });
}
// Lo que conserva: su naturaleza, sus genes, su variante y su mote. Vuelve a la primera forma, sin objeto, experiencia, marca ni movimientos avanzados
export const heredada = (base, c) => ({ id: base(c.id), ...(c.ivs ? { ivs: structuredClone(c.ivs) } : {}), ...(c.naturaleza ? { naturaleza: c.naturaleza } : {}), ...(c.variante ? { variante: c.variante } : {}), ...(c.mote ? { mote: c.mote } : {}) });
// El sorteo depende solo del sello de la partida ganada: recargar la página da siempre lo mismo
export function sorteaHerencia(lista, rnd) { return lista.length ? lista[Math.min(lista.length - 1, Math.floor(rnd() * lista.length))] : null; }

// ---------- Hardcore
export const efectoHardcore = (K, run, clave) => run?.hardcore ? K.hardcore.efectos[clave] || 0 : 0;
// Las que han caído se apartan del equipo para siempre. Devuelve las que acaban de caer
export function entierra(run, equipo) { const L = equipo.filter(c => c.vida <= 0); for (const c of L) c.muerta = true; if (L.length) (run.caidas ||= []).push(...L.map(c => ({ id: c.id, nivel: c.nivel, ...(c.mote ? { mote: c.mote } : {}), planta: run.planta }))); return L; }

// ---------- Salón de la Fama
const limpia = c => JSON.parse(JSON.stringify({ id: c.id, nivel: c.nivel, mote: c.mote, naturaleza: c.naturaleza, ivs: c.ivs, ataques: c.ataques, habilidad: c.habilidad, marca: c.marca, variante: c.variante, j: c.j }));
// Una copia del equipo que ha ganado: lo que le pase después a la partida no la cambia
export const placa = ({ region, run, equipo, entrenador, skin, medallas = [], fecha = 0 }) => ({ sello: run.sello ?? '', region, hardcore: !!run.hardcore, entrenador, skin, fecha, seg: Math.round(run.seg || 0), semilla: run.seed, dos: !!run.dos, ...(run.nombres?.length ? { nombres: [...run.nombres] } : {}), medallas: [...medallas], caidas: (run.caidas || []).length, equipo: equipo.filter(c => !c.muerta).map(limpia) });
export function alSalon(K, meta, p) {
  const S = meta.salon ||= { equipos: [], caidas: [] }; if (p.sello && S.equipos.some(q => q.sello === p.sello)) return false; S.equipos.push(p);
  while (S.equipos.length > K.salon.equipos) { const mejor = new Map(); for (const q of S.equipos) { const k = q.region + q.hardcore, m = mejor.get(k); if (!m || q.seg < m.seg) mejor.set(k, q); } const guarda = new Set(mejor.values()), i = S.equipos.findIndex(q => !guarda.has(q)); S.equipos.splice(Math.max(0, i), 1); }
  return true;
}
// Las caídas de una partida en Hardcore, se gane o se pierda
export function alMemorial(K, meta, region, run, fecha = 0) { const S = meta.salon ||= { equipos: [], caidas: [] }, L = (run.caidas || []).map(c => ({ ...c, region, fecha })); if (!L.length || run.sello && S.ultimoMemorial === run.sello) return 0; S.ultimoMemorial = run.sello ?? ''; S.caidas = [...S.caidas, ...L].slice(-K.salon.caidas); return L.length; }
