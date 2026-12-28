// Qué hace cada objeto de la mochila. Los efectos y sus números están en items.json, en el catálogo; aquí solo se aplican.
const cura = o => o.vida || o.vidaPct;

// Motivo por el que no sirve en la criatura c, o '' si sirve
export function noSirve(o, c, g) {
  if (o.donde === 'combate' && !g.battle) return 'Solo en combate'; if (o.donde === 'fuera' && g.battle) return 'No en combate';
  if (o.mapa) return g.run?.vista === g.run?.planta ? 'Ya la conoces' : ''; if (o.equipa) return c.objeto === o.id ? 'Ya lo lleva' : g.battle ? 'No en combate' : '';
  if (o.revive) return c.vida > 0 ? 'Sigue en pie' : ''; if (c.vida <= 0) return 'Debilitada';
  if (o.nivel || o.naturaleza) return ''; if (o.evoluciona) return g.prog.evoluciona(c.id, c.nivel, o.id, c) ? '' : 'No le hace nada';
  if (o.ensena) return g.prog.porMetodo(c, 'training_item', { item: o.id }).length ? '' : 'No puede aprenderlo';
  if (cura(o) && c.vida < c.vidaMax || o.quita?.some(e => g.M.estados.tiene(c, e)) || o.carga && c.ataques.some(a => g.M.ppQuedan(c, a) < g.D.ataques[a].pp) || o.anima && !g.M.estados.tiene(c, 'animo')) return '';
  return cura(o) ? 'Vida al máximo' : o.quita ? 'No lo necesita' : o.carga ? 'PP al máximo' : 'Ya tiene ánimo';
}
// Aplica lo inmediato y devuelve qué ha pasado: { vida, texto }. Subir de nivel y evolucionar van aparte, en crecer.js
export function aplicar(o, c, g) {
  const v = c.vida, T = [];
  if (o.revive) { c.vida = Math.max(1, Math.round(c.vidaMax * o.revive)); T.push('se levanta'); }
  else if (cura(o)) { c.vida = Math.min(c.vidaMax, c.vida + (o.vida || 0) + Math.round(c.vidaMax * (o.vidaPct || 0))); if (c.vida > v) T.push(`recupera ${c.vida - v} de vida`); }
  if (o.quita && g.M.estados.quita(c, o.quita)) { T.push('se libra de su estado'); }
  if (o.carga && g.M.daPP(c, o.carga)) T.push('recupera PP'); // "charge" en items.json: cuántos PP devuelve a cada movimiento
  if (o.anima && g.M.estados.pon(c, 'animo')) { T.push('se anima'); }
  if (o.naturaleza) { const N = g.D.naturalezas, L = Object.keys(N).filter(n => n !== c.naturaleza); c.naturaleza = L[Math.random() * L.length | 0]; g.setLevel(c, c.nivel); T.push(`ahora es de naturaleza ${N[c.naturaleza].nombre.toLowerCase()}`); }
  return { vida: c.vida - v, texto: T.join(' y ') };
}
