// Qué hace cada objeto de la mochila. Los efectos y sus números están en items.json, en el catálogo; aquí solo se aplican.
import { pasiva } from './personajes.js';
const cura = o => o.vida || o.vidaPct;

// Motivo por el que no sirve en la criatura c, o '' si sirve
export function noSirve(o, c, g) {
  if (o.donde === 'combate' && !g.battle) return 'Solo en combate'; if (o.donde === 'fuera' && g.battle) return 'No en combate';
  if (o.mapa) return g.run?.vista === g.run?.planta ? 'Ya la conoces' : ''; if (o.equipa) return c.objeto === o.id ? 'Ya lo lleva' : g.battle ? 'No en combate' : '';
  if (o.revive) return g.run?.hardcore ? 'En Hardcore nada la levanta' : c.vida > 0 ? 'Sigue en pie' : ''; if (c.vida <= 0) return 'Debilitada';
  if (o.nivel || o.naturaleza) return ''; if (o.evoluciona) return g.prog.evoluciona(c.id, c.nivel, o.id, c) ? '' : 'No le hace nada';
  if (o.ensena) return g.prog.porMetodo(c, 'training_item', { item: o.id }).length ? '' : 'No puede aprenderlo';
  if (cura(o) && c.vida < c.vidaMax || o.quita?.some(e => g.M.estados.tiene(c, e)) || o.carga && c.ataques.some(a => g.M.ppQuedan(c, a) < g.D.ataques[a].pp) || o.anima && !g.M.estados.tiene(c, 'animo')) return '';
  return cura(o) ? 'Vida al máximo' : o.quita ? 'No lo necesita' : o.carga ? 'PP al máximo' : 'Ya tiene ánimo';
}
// Aplica lo inmediato y devuelve qué ha pasado: { vida, texto }. Subir de nivel y evolucionar van aparte, en crecer.js
export function aplicar(o, c, g) {
  const v = c.vida, T = [];
  if (o.revive) { c.vida = Math.max(1, Math.round(c.vidaMax * (g.alLevantar?.(o.revive) ?? o.revive))); T.push('se levanta'); }
  else if (cura(o)) { c.vida = Math.min(c.vidaMax, c.vida + Math.round(((o.vida || 0) + c.vidaMax * (o.vidaPct || 0)) * (1 + pasiva(g.run?.entrenador,'alquimia')))); if (c.vida > v) T.push(`recupera ${c.vida - v} de vida`); }
  if (o.quita && g.M.estados.quita(c, o.quita)) { T.push('se libra de su estado'); }
  if (o.carga && g.M.daPP(c, o.carga)) T.push('recupera PP'); // "charge" en items.json: cuántos PP devuelve a cada movimiento
  if (o.anima && g.M.estados.pon(c, 'animo')) { T.push('se anima'); }
  if (o.naturaleza) { const N = g.D.naturalezas, L = Object.keys(N).filter(n => n !== c.naturaleza); c.naturaleza = L[Math.random() * L.length | 0]; g.setLevel(c, c.nivel); T.push(`ahora es de naturaleza ${N[c.naturaleza].nombre.toLowerCase()}`); }
  return { vida: c.vida - v, texto: T.join(' y ') };
}
// Un objeto al azar de los que salen en ese sitio, o null. K: objetos.json. Primero se decide si es para equipar; si lo es, su rareza, y después cuál.
// Una rareza sin nadie que pueda salir deja su parte a las demás
export function sorteaObjeto(objetos, K, sitio, rnd = Math.random, filtro = () => true) {
  const L = objetos.filter(o => o.pesos[sitio] > 0 && filtro(o)), uno = (H, peso) => { let r = rnd() * H.reduce((s, o) => s + peso(o), 0); for (const o of H) if ((r -= peso(o)) < 0) return o; return H[H.length - 1] ?? null; }, de = H => uno(H, o => o.pesos[sitio])?.id ?? null;
  const E = L.filter(o => o.equipa), N = L.filter(o => !o.equipa); if (!E.length || !K?.rarezas) return de(L);
  if (N.length && rnd() >= (K.equipables?.[sitio] ?? .3)) return de(N);
  const R = Object.keys(K.rarezas).filter(r => E.some(o => o.rareza === r)); if (!R.length) return de(E);
  const r = uno(R, q => K.rarezas[q].peso); return de(E.filter(o => o.rareza === r));
}
// Con qué probabilidad sale una rareza cuando toca objeto para equipar, en %
export const probRareza = (K, r) => 100 * K.rarezas[r].peso / Object.values(K.rarezas).reduce((s, q) => s + q.peso, 0);
