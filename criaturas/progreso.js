// Progreso de los bichos. Sin gráficos ni DOM: solo reglas.
// - Dentro de la run: niveles por experiencia, ataques que se aprenden y evolución. Vive en cada criatura del equipo.
// - Fuera de la run: caramelos de la especie, IV, desbloqueos y naturalezas conseguidas. Vive en meta.especies y se guarda con la partida.
// Lo que aprende y desbloquea cada especie sale del paquete activo (learnsets.json, abilities.json y evolutions.json) y los números comunes, en criaturas/progreso.json.
// Una familia (un bicho y sus evoluciones) comparte progreso permanente: lo lleva la ficha de la primera forma, su "raíz".
import { STATS } from '../motor/estadisticas.js';
import { puedeAprender } from '../motor/aprendizaje.js';
import { evolucionQueToca } from '../motor/evolucion.js';
export { STATS };

export class Progreso {
  constructor(D, meta) { this.D = D; this.meta = meta; this.K = D.progreso; meta.especies ||= {}; for (const id of Object.keys(meta.especies)) if (D.criaturas[id]) this.devuelve(id); }
  // Un movimiento que se compró y ahora se aprende solo: se quita de lo comprado y vuelven sus caramelos
  devuelve(id) {
    const d = this.datos(id), N = this.nodos(id), sin = d.nodos.filter(k => !N.some(n => n.k === k)); if (!sin.length || !sin.every(k => k.startsWith('at_') && this.ficha(this.base(id)).aprende.some(a => 'at_' + a.ataque === k))) return;
    const v = Math.max(0, d.gasto - STATS.reduce((s, q) => s + this.iv(id, q) * (this.iv(id, q) + 1) / 2, 0) - N.filter(n => d.nodos.includes(n.k)).reduce((s, n) => s + n.caramelos, 0)); d.nodos = d.nodos.filter(k => !sin.includes(k)); d.c += v; d.gasto -= v;
  }
  base(id) { return this.D.criaturas[id]?.raiz || id; }
  ficha(id) { return this.D.criaturas[id]; }

  // ---------- fuera de la run: la especie
  // { c: caramelos sin gastar, gasto: los gastados, iv: { vida: 3... }, nodos: movimientos y habilidades comprados, nat: naturalezas conseguidas, habilidad, naturaleza: las elegidas }
  datos(id) { const e = this.meta.especies[this.base(id)] ||= {}; if ('xp' in e) this.convierte(e); e.c ||= 0; e.gasto ||= 0; e.iv ||= {}; e.nodos ||= []; e.nat ||= []; return e; }
  // Partidas guardadas con el sistema anterior, de experiencia y puntos: cada 5 de experiencia, un caramelo, y conserva lo desbloqueado
  convierte(e) {
    const N = e.nodos || [], iv = {}; for (const s of STATS) { const n = N.filter(k => k.startsWith(`iv_${s}_`)).length; if (n) iv[s] = [10, 20, 31][Math.min(n, 3) - 1]; }
    Object.assign(e, { c: Math.floor(e.xp / 5), gasto: 0, iv, nat: N.filter(k => k.startsWith('na_')).map(k => k.slice(3)), nodos: N.filter(k => /^(at|ha)_/.test(k)) }); delete e.xp;
  }
  caramelos(id) { return this.datos(id).c; }
  sumar(id, n) { this.datos(id).c += n; }
  // Movimientos y habilidades que se compran en una familia, en orden
  nodos(id) { const f = this.ficha(this.base(id)).desbloquea; return [...f.ataques.map(a => ({ k: 'at_' + a.ataque, t: 'ataque', id: a.ataque, nivel: a.nivel, caramelos: a.caramelos })), ...f.habilidades.map(h => ({ k: 'ha_' + h.id, t: 'habilidad', id: h.id, caramelos: h.caramelos }))]; }
  // Los IV suben de uno en uno, y llegar al IV n cuesta n caramelos. Al máximo no queda siguiente
  iv(id, stat) { return this.datos(id).iv[stat] || 0; }
  siguienteIv(id, stat) { const iv = this.iv(id, stat) + 1; return iv > this.K.iv.max ? null : { k: 'iv_' + stat, t: 'iv', stat, iv, caramelos: iv }; }
  nodo(id, k) { return k.startsWith('iv_') ? STATS.includes(k.slice(3)) ? this.siguienteIv(id, k.slice(3)) : null : this.nodos(id).find(q => q.k === k); }
  // Lo que cuesta 0 se tiene desde el principio
  tiene(id, k) { return this.datos(id).nodos.includes(k) || this.nodos(id).some(q => q.k === k && !q.caramelos); }
  // '' si se puede comprar; si no, el motivo
  falta(id, k) { const n = this.nodo(id, k); if (!n) return 'No hay más'; if (n.t !== 'iv' && this.tiene(id, k)) return 'Ya es tuyo'; const p = n.caramelos - this.caramelos(id); return p > 0 ? `Falta${p > 1 ? 'n' : ''} ${p} caramelo${p > 1 ? 's' : ''}` : ''; }
  // ¿Le llega para algo?
  alcanza(id) { return [...STATS.map(s => 'iv_' + s), ...this.nodos(id).map(n => n.k)].some(k => !this.falta(id, k)); }
  desbloquear(id, k) {
    if (this.falta(id, k)) return false; const d = this.datos(id), n = this.nodo(id, k); d.c -= n.caramelos; d.gasto += n.caramelos;
    if (n.t === 'iv') d.iv[n.stat] = n.iv; else d.nodos.push(k); if (n.t === 'habilidad') d.habilidad = n.id; return true; // la habilidad nueva queda puesta
  }
  // Devuelve todos los caramelos gastados. Las naturalezas no cuestan y se conservan
  reiniciar(id) { const d = this.datos(id); d.c += d.gasto; d.gasto = 0; d.iv = {}; d.nodos = []; d.habilidad = null; }
  // Habilidades posibles: las de serie de esa forma y las desbloqueadas de la familia
  habilidades(id) { return [...new Set([...this.ficha(id).habilidades, ...this.nodos(id).filter(n => n.t === 'habilidad' && this.tiene(id, n.k)).map(n => n.id)])]; }
  // Naturalezas: se consiguen capturando a uno que la traiga. Devuelve si era nueva
  naturalezas(id) { return this.datos(id).nat.filter(n => this.D.naturalezas[n]); }
  consigue(id, nat) { const d = this.datos(id); if (!this.D.naturalezas[nat] || d.nat.includes(nat)) return false; d.nat.push(nat); return true; }
  naturaleza(id) { const n = this.datos(id).naturaleza; return this.naturalezas(id).includes(n) ? n : null; }
  // Con cuál aparece un salvaje: la que hayas elegido para su especie o, si no, una al azar
  naturalezaSalvaje(id, rnd = Math.random) { const N = Object.keys(this.D.naturalezas); return this.naturaleza(id) ?? N[rnd() * N.length | 0]; }
  // Fija la habilidad o la naturaleza. Repetir la elección la quita, y vuelve a salir al azar
  elegir(id, t, v) { const d = this.datos(id); if (!(t === 'habilidad' ? this.habilidades(id) : this.naturalezas(id)).includes(v)) return false; d[t] = d[t] === v ? null : v; return true; }
  // Con qué nace una criatura tuya. Sin mejoras: IV a 0, naturaleza neutra y una habilidad de serie
  genes(id, rnd = Math.random) { const d = this.datos(id), H = this.habilidades(id); return { ivs: Object.fromEntries(STATS.map(s => [s, this.iv(id, s)])), naturaleza: this.naturaleza(id) ?? 'seria', habilidad: H.includes(d.habilidad) ? d.habilidad : H[rnd() * H.length | 0] ?? null }; }
  habilidadDeSerie(id, rnd = Math.random) { const H = this.ficha(id).habilidades; return H[rnd() * H.length | 0] ?? null; }

  // ---------- dentro de la run: ataques y niveles
  // Lo que aprende esa forma por nivel. mio: incluye los ataques que has desbloqueado en la familia
  aprende(id, mio) { const L = [...this.ficha(id).aprende]; if (mio) for (const n of this.nodos(id)) if (n.t === 'ataque' && this.tiene(id, n.k) && !L.some(a => a.ataque === n.id)) L.push({ nivel: n.nivel, ataque: n.id }); return L.sort((a, b) => a.nivel - b.nivel); }
  // Ataques con los que aparece a un nivel: Golpe y los últimos que habría aprendido
  ataques(id, nivel, mio) { return [this.D.basico, ...this.aprende(id, mio).filter(a => a.nivel <= nivel).map(a => a.ataque).slice(-this.K.partida.ataquesMax)]; }
  // Los que toca aprender justo a ese nivel. c: la criatura, por si la fila pide alguna condición más
  nuevos(id, nivel, c = null) { const F = this.ficha(id).aprendizaje; return this.aprende(id, true).filter(a => a.nivel === nivel && !F.some(f => f.move_id === a.ataque && f.acquisition_method === 'level_up' && !puedeAprender(f, { nivel, criatura: c }))).map(a => a.ataque); }
  // Los que puede aprender ahora por otro medio: 'training_item', 'tutor', 'evolution'... x: { item, tutor, event, padres }
  porMetodo(c, metodo, x = {}) { return this.ficha(c.id).aprendizaje.filter(f => f.acquisition_method === metodo && !c.ataques.includes(f.move_id) && puedeAprender(f, { nivel: c.nivel, criatura: c, ...x })).map(f => f.move_id); }
  // En qué evoluciona a ese nivel, o con ese objeto; null si no toca
  evoluciona(id, nivel, objeto, criatura = null) { return evolucionQueToca(this.ficha(id).evoluciones, { nivel, objeto, criatura }); }
  // Forma que le toca a un rival de ese nivel
  // Todas las formas a las que puede pasar solo por nivel. Con más de una, elige el jugador
  ramas(id, nivel) { return this.ficha(id).evoluciones.filter(r => r.condiciones.length && r.condiciones.every(q => q.kind === 'level' && nivel >= q.value)).map(r => r.a); }
  forma(id, nivel) { for (let i = 0; i < 9; i++) { const e = this.evoluciona(id, nivel); if (!e) break; id = e; } return id; }
  // Suma a c la experiencia de un combate y devuelve cuántos niveles sube. No toca sus estadísticas
  ganar(c, nivelRival, mult = 1) {
    const P = this.K.partida, v = Math.round(P.expCombate * mult * Math.max(P.razonMin, Math.min(P.razonMax, nivelRival / c.nivel))); let n = 0;
    c.exp = (c.exp || 0) + v; while (c.exp >= P.expNivel) { c.exp -= P.expNivel; n++; } return n;
  }
}
