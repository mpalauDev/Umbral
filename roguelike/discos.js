// Discos de movimiento: coleccionables que se compran en el Bazar del Refugio (bazar.js) y se quedan para siempre. Cada uno enseña su movimiento las veces que quieras, en cualquier partida.
// Arriba, las reglas, sin gráficos; abajo, los métodos de Game (se añaden a su prototipo en game.js). Los números están en discos.json. Los tuyos, en meta.discos: ids de movimiento.
import { TC } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';

// Movimientos que sabe o puede saber cada familia, sea como sea que los aprenda
const memo = new WeakMap();
function familias(D) {
  if (!memo.has(D.criaturas)) { const F = new Map(); for (const [id, c] of Object.entries(D.criaturas)) { const k = c.raiz || id; if (!F.has(k)) F.set(k, new Set()); for (const f of c.aprendizaje) F.get(k).add(f.move_id); } memo.set(D.criaturas, F); }
  return memo.get(D.criaturas);
}
const media = a => a.potencia * (a.precision ?? 100) / 100;
// escala: la de las potencias del catálogo (combate.escalaPotencia)
export const claseDe = (K, a, escala = 1) => K.clases.find(c => a.categoria === 'estado' ? c.estado : !c.estado && media(a) * escala >= c.potencia[0] && media(a) * escala < c.potencia[1]) ?? null;
// La colección entera, por tipos y de menos a más: [{ id, tipo, clase, num }]
export function catalogo(D, K) {
  const n = {}; for (const L of familias(D).values()) for (const a of L) n[a] = (n[a] || 0) + 1;
  const mejor = {}; for (const [id, a] of Object.entries(D.ataques)) { if (id === D.basico || !D.tipos[a.tipo] || (n[id] || 0) < K.familiasMin) continue; const c = claseDe(K, a, D.combate?.escalaPotencia), k = c && `${a.tipo}.${c.id}`; if (c && (!mejor[k] || n[id] > n[mejor[k]])) mejor[k] = id; }
  return Object.keys(D.tipos).flatMap(tipo => K.clases.filter(c => mejor[`${tipo}.${c.id}`]).map(clase => ({ id: mejor[`${tipo}.${clase.id}`], tipo, clase }))).map((d, i) => ({ ...d, num: i + 1 }));
}
// Un disco que ya es tuyo sigue valiendo aunque el catálogo haya cambiado y ya no se venda
export function coleccion(D, K, tengo = []) {
  const L = catalogo(D, K), ya = new Set(L.map(d => d.id)); return [...L, ...tengo.filter(id => D.ataques[id] && !ya.has(id)).map((id, i) => ({ id, tipo: D.ataques[id].tipo, clase: claseDe(K, D.ataques[id], D.combate?.escalaPotencia) ?? K.clases[0], num: L.length + i + 1 }))];
}
// ¿Puede llegar a aprenderlo? Si es de uno de sus tipos, si es normal o si alguien de su familia lo aprende
export const compatible = (D, id, disco) => { const c = D.criaturas[id]; return disco.tipo === 'normal' || c.tipos.includes(disco.tipo) || !!familias(D).get(c.raiz || id)?.has(disco.id); };
// Por qué no se le puede enseñar ahora a la criatura c, o '' si se puede
export const noAprende = (D, c, disco) => c.ataques.includes(disco.id) ? 'Ya lo sabe' : !compatible(D, c.id, disco) ? 'No puede aprenderlo' : c.nivel < disco.clase.nivel ? `Al nivel ${disco.clase.nivel}` : '';
// Los que saca una tienda, de los que te faltan. El primero lo puede aprender alguien de tu equipo, si queda alguno así
export function ofrece(D, K, tengo, equipo, rnd) {
  const L = catalogo(D, K).filter(d => !tengo.includes(d.id)).map(d => [rnd(), d]).sort((a, b) => a[0] - b[0]).map(q => q[1]), i = L.findIndex(d => equipo.some(c => !noAprende(D, c, d)));
  if (i > 0) L.unshift(...L.splice(i, 1)); return L.slice(0, K.enTienda);
}

export const Discos = {
  get misDiscos() { return this.meta.discos ||= []; },
  discos() { return coleccion(this.D, this.D.discos, this.misDiscos); },
  // Se guarda al momento. Lo que cuesta se quita también de la partida guardada: salir al título y continuar no devuelve la ceniza
  ganaDisco(id, precio = 0) { if (this.misDiscos.includes(id)) return false; this.misDiscos.push(id); const R = this.meta.partida?.run; if (R) R.ceniza = Math.max(0, (R.ceniza || 0) - precio); this.save(); return true; },
  async compraDisco(d, precio) {
    if (!this.ganaDisco(d.id, precio)) return false; const p = this.hero.position, n = this.discos(); this.ui.hud(); snd('mejora'); this.fx.burst(p.clone().setY(1.2), 60, d.tipo, 4, { up: 2 }); this.fx.ring(p, 3, d.tipo);
    if (await this.ui.disco(d, n.filter(q => this.misDiscos.includes(q.id)).length, n.length, this.team.some(c => !noAprende(this.D, c, d))) === 'ya') { const c = await this.ui.elige('¿Quién lo aprende?', this.team.filter(c => !noAprende(this.D, c, d))); if (c) await this.pasaDisco(d, c); }
    return true;
  },
  // Los tuyos que puede aprender una especie, para sus movimientos de serie (criaturas/progreso.js)
  discosDe(id) { return this.misDiscos.length ? this.discos().filter(d => this.misDiscos.includes(d.id) && compatible(this.D, id, d)).map(d => ({ ataque: d.id, nivel: d.clase.nivel })) : []; },
  // Enseña el movimiento. Con los huecos llenos pregunta cuál olvida; el disco no se gasta
  async pasaDisco(d, c) {
    const cola = []; this.ensena(c, [d.id], cola); await this.preguntaYEvoluciona(cola, []); this.ui.hud(); if (!c.ataques.includes(d.id)) return false;
    const a = this.allies[this.team.indexOf(c)]; if (a && !a.off) { a.flash = 1; a.squash(.8, 1.3); this.fx.rise(a.pos, .8, d.tipo, 30); } snd('potenciar'); this.ui.float(this.hero.position.clone().setY(2.4), `${c.nombre} aprende ${this.D.ataques[d.id].nombre}`, TC[d.tipo]); return true;
  },
  // Desde la mochila
  async usaDisco(id, c) { const d = this.discos().find(q => q.id === id); if (!d || !c || this.battle || !this.misDiscos.includes(id) || noAprende(this.D, c, d)) return snd('ui_error'); this.mode = 'choice'; await this.pasaDisco(d, c); this.mode = 'explore'; }
};
