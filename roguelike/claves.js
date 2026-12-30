// Objetos clave: cuáles tienes, qué mecánicas de combate abren y con qué pieza. Sin gráficos ni DOM.
// Los objetos están en dones.json; las mecánicas, en claves.json; las piezas (piedras y cristales), en bazar.json. Los tuyos: meta.dones y meta.piezas.
export const tengoClave = (D, meta, efecto) => (D.dones ?? []).some(d => d.efecto === efecto && meta.dones?.includes(d.id));
// Mecánicas que ya puedes usar, en su orden
// presta: las que abre solo por esta partida una pieza encontrada en un cofre (run.presta)
export const mecanicas = (D, meta, presta = []) => (D.claves?.lista ?? []).filter(k => tengoClave(D, meta, k.id) || presta.includes(k.id));
export const misPiezas = (D, meta) => (D.bazar?.lista ?? []).filter(p => meta.piezas?.includes(p.id));
// Con qué puede usar la criatura c la mecánica k: { pieza, tipos }, o null si le falta algo. Con dos piedras para la misma criatura vale la última que compraste
export function conQue(D, meta, k, c) {
  const P = misPiezas(D, meta).filter(p => p.para === k.id);
  if (k.clase === 'forma') { const de = i => meta.piezas.indexOf(i.id), pieza = P.filter(p => p.criatura === c.id).sort((a, b) => de(b) - de(a))[0]; return pieza ? { pieza, tipos: [] } : null; }
  if (k.clase === 'unico') { const mios = new Set(c.ataques.map(a => D.ataques[a]).filter(a => a && a.categoria !== 'estado').map(a => a.tipo === 'propio' ? c.tipoGolpe : a.tipo)), tipos = [...new Set(P.map(p => p.tipo).filter(t => mios.has(t)))]; return tipos.length ? { pieza: null, tipos } : null; }
  return { pieza: null, tipos: [] };
}
// Lo que puede usar c ahora mismo. usadas: { id: true } de este combate, también las que ya has pedido en esta ronda
export const opciones = (D, meta, c, usadas = {}, presta = []) => c.despierto || c.vida <= 0 ? [] : mecanicas(D, meta, presta).filter(k => !usadas[k.id]).map(k => ({ k, x: conQue(D, meta, k, c) })).filter(q => q.x);
// Quien ya tenía la medalla de un líder antes de que diera su objeto clave de ahora lo recibe. Devuelve los nuevos
export function repasaClaves(D, meta) {
  const L = []; for (const l of D.gimnasios?.lideres.lista ?? []) if (meta.medallas?.[l.id] && D.dones?.some(d => d.id === l.don) && !meta.dones?.includes(l.don)) { (meta.dones ||= []).push(l.don); L.push(l.don); } return L;
}
