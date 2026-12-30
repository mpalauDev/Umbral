// Progreso de los bichos. Sin gráficos ni DOM: solo reglas.
// - Dentro de la run: niveles por experiencia, ataques que se aprenden y evolución. Vive en cada criatura del equipo.
// - Fuera de la run: caramelos de la especie, IV, desbloqueos, naturalezas conseguidas y desafíos de su linaje (linaje.json). Vive en meta.especies y se guarda con la partida.
// Lo que aprende y desbloquea cada especie sale del paquete activo (learnsets.json, abilities.json y evolutions.json) y los números comunes, en criaturas/progreso.json.
// Una familia (un bicho y sus evoluciones) comparte progreso permanente: lo lleva la ficha de la primera forma, su "raíz".
import { STATS } from '../motor/estadisticas.js';
import { puedeAprender } from '../motor/aprendizaje.js';
import { evolucionQueToca, REQUISITOS } from '../motor/evolucion.js';
export { STATS };

export class Progreso {
  constructor(D, meta) { this.D = D; this.meta = meta; this.K = D.progreso; meta.especies ||= {}; this.junta(); for (const id of Object.keys(meta.especies)) if (D.criaturas[id]) { this.devuelve(id); if (D.linaje) this.revisa(id); } }
  // Una criatura guardada cuando aún no tenía familia: sus caramelos, también los gastados, y sus naturalezas pasan a la primera forma, que queda conseguida
  junta() {
    for (const id of Object.keys(this.meta.especies)) {
      const b = this.base(id); if (b === id) continue; const e = this.meta.especies[id]; if ('xp' in e) this.convierte(e); delete this.meta.especies[id];
      const d = this.datos(b); d.c += (e.c || 0) + (e.gasto || 0); d.nat = [...new Set([...d.nat, ...(e.nat || [])])]; if (e.shiny) d.shiny = 1; if (this.meta.veces?.[id]) { this.meta.veces[b] = (this.meta.veces[b] || 0) + this.meta.veces[id]; delete this.meta.veces[id]; }
      if (this.meta.seen?.includes(id) && !this.meta.seen.includes(b)) this.meta.seen.push(b);
    }
  }
  // Algo que se compró y la familia ya no vende (se aprende solo, o un mod lo ha cambiado): se quita de lo comprado y vuelven sus caramelos. Si la familia no vende nada, falta el mod y se deja como está
  devuelve(id) {
    const d = this.datos(id), N = this.nodos(id), sin = d.nodos.filter(k => !N.some(n => n.k === k)); if (!sin.length || !N.length && !sin.every(k => k.startsWith('at_') && this.ficha(this.base(id)).aprende.some(a => 'at_' + a.ataque === k))) return;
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
  // La habilidad que se compra es una por familia y cambia con cada forma: ids dice cuál es en cada una, y k lleva la de la primera que la trae
  // Entran los de todas sus formas. formas: las que lo traen; lo usan ellas y las que vengan detrás. Si está en varias, manda la primera
  nodos(id) {
    const b = this.base(id); if (this._nodos?.[b]) return this._nodos[b]; const N = new Map(), pon = (n, f) => { const q = N.get(n.k); if (q) q.formas.push(f); else N.set(n.k, { ...n, formas: [f] }); };
    for (const f of this.familia(b)) { const d = this.ficha(f).desbloquea; for (const a of d.ataques) pon({ k: 'at_' + a.ataque, t: 'ataque', id: a.ataque, nivel: a.nivel, caramelos: a.caramelos }, f); d.habilidades.forEach((h, i) => { const p = this.camino(f).slice(1).map(q => this.ficha(q).desbloquea.habilidades[i] && [...N.values()].find(n => n.ids?.[q] === this.ficha(q).desbloquea.habilidades[i].id)).find(Boolean); if (p) { p.formas.push(f); p.ids[f] = h.id; } else { pon({ k: 'ha_' + h.id, t: 'habilidad', id: h.id, caramelos: h.caramelos }, f); (N.get('ha_' + h.id).ids ??= {})[f] = h.id; } }); }
    return (this._nodos ??= {})[b] = [...N.values()].sort((p, q) => (p.t === 'habilidad') - (q.t === 'habilidad'));
  }
  // Todas las formas de la familia, de la primera a las últimas
  familia(id) { const L = [this.base(id)]; for (const f of L) for (const e of this.ficha(f).evoluciones ?? []) if (this.D.criaturas[e.a] && this.base(e.a) === L[0] && !L.includes(e.a)) L.push(e.a); return L; }
  // La forma y las que ha pasado para llegar a ella
  camino(id) { const L = [id]; for (let p; (p = this.ficha(L.at(-1))?.previa) && this.D.criaturas[p] && !L.includes(p);) L.push(p); return L; }
  // Los de la familia que le sirven a esa forma, con su versión de cada habilidad
  nodosDe(id) { const C = this.camino(id); return this.nodos(id).filter(n => n.formas.some(f => C.includes(f))).map(n => n.ids ? { ...n, id: n.ids[C.find(f => n.ids[f])] } : n); }
  // La habilidad elegida, tal como es en esa forma
  elegida(id) { const h = this.datos(id).habilidad, n = h && !this.ficha(id).habilidades.includes(h) && this.nodos(id).find(q => q.ids && Object.values(q.ids).includes(h) && this.tiene(id, q.k)); return n ? this.nodosDe(id).find(q => q.k === n.k)?.id ?? h : h; }
  // Lo que solo trae una evolución se abre al alcanzarla una vez. Devuelve la forma que falta, o null
  cerrado(id, k) { const n = this.nodos(id).find(q => q.k === k), b = this.base(id); return !n || n.formas.some(f => f === b || this.meta.seen?.includes(f)) ? null : n.formas[0]; }
  // Los IV suben de uno en uno, y llegar al IV n cuesta n caramelos. Al máximo no queda siguiente
  iv(id, stat) { return this.datos(id).iv[stat] || 0; }
  siguienteIv(id, stat) { const iv = this.iv(id, stat) + 1; return iv > this.K.iv.max ? null : { k: 'iv_' + stat, t: 'iv', stat, iv, caramelos: iv }; }
  nodo(id, k) { return k.startsWith('iv_') ? STATS.includes(k.slice(3)) ? this.siguienteIv(id, k.slice(3)) : null : this.nodos(id).find(q => q.k === k); }
  // Lo que cuesta 0 se tiene desde el principio
  tiene(id, k) { return this.datos(id).nodos.includes(k) || this.nodos(id).some(q => q.k === k && !q.caramelos); }
  // '' si se puede comprar; si no, el motivo
  falta(id, k) { const n = this.nodo(id, k); if (!n) return 'No hay más'; if (n.t !== 'iv' && this.tiene(id, k)) return 'Ya es tuyo'; if (n.t === 'iv' && n.iv > this.topeIv(id)) return `Supera ${this.rango(id).faltan} desafío${this.rango(id).faltan > 1 ? 's' : ''} más de su linaje`; const z = n.t !== 'iv' && this.cerrado(id, k); if (z) return `Llega antes a ${this.ficha(z).nombre} en una partida`; const p = n.caramelos - this.caramelos(id); return p > 0 ? `Falta${p > 1 ? 'n' : ''} ${p} caramelo${p > 1 ? 's' : ''}` : ''; }
  // ¿Le llega para algo?
  alcanza(id) { return [...STATS.map(s => 'iv_' + s), ...this.nodosDe(id).map(n => n.k)].some(k => !this.falta(id, k)); }
  desbloquear(id, k) {
    if (this.falta(id, k)) return false; const d = this.datos(id), n = this.nodo(id, k); d.c -= n.caramelos; d.gasto += n.caramelos;
    if (n.t === 'iv') d.iv[n.stat] = n.iv; else d.nodos.push(k); if (n.t === 'habilidad') d.habilidad = n.id; return true; // la habilidad nueva queda puesta
  }
  // Devuelve todos los caramelos gastados. Las naturalezas no cuestan y se conservan
  reiniciar(id) { const d = this.datos(id); d.c += d.gasto; d.gasto = 0; d.iv = {}; d.nodos = []; d.habilidad = null; }
  // Habilidades posibles: las de serie de esa forma y las desbloqueadas de la familia
  habilidades(id) { return [...new Set([...this.ficha(id).habilidades, ...this.nodosDe(id).filter(n => n.t === 'habilidad' && this.tiene(id, n.k)).map(n => n.id)])]; }
  // Naturalezas: se consiguen capturando a uno que la traiga. Devuelve si era nueva
  naturalezas(id) { return this.datos(id).nat.filter(n => this.D.naturalezas[n]); }
  consigue(id, nat) { const d = this.datos(id); if (!this.D.naturalezas[nat] || d.nat.includes(nat)) return false; d.nat.push(nat); return true; }
  naturaleza(id) { const n = this.datos(id).naturaleza; return this.naturalezas(id).includes(n) ? n : null; }
  // Con cuál aparece un salvaje: la que hayas elegido para su especie o, si no, una al azar
  naturalezaSalvaje(id, rnd = Math.random) { const N = Object.keys(this.D.naturalezas); return this.naturaleza(id) ?? N[rnd() * N.length | 0]; }
  // Con cuál sale tu inicial: igual que un salvaje. Sin naturalezas en el paquete, la de siempre
  naturalezaInicial(id, rnd = Math.random) { const n = this.naturalezaSalvaje(id, rnd); return n ? { naturaleza: n } : {}; }
  // Fija la habilidad o la naturaleza. Repetir la elección la quita, y vuelve a salir al azar
  elegir(id, t, v) { const d = this.datos(id); if (!(t === 'habilidad' ? this.habilidades(id) : this.naturalezas(id)).includes(v)) return false; d[t] = (t === 'habilidad' ? this.elegida(id) : d[t]) === v ? null : v; return true; }
  // Shiny: el otro color de la familia. Se desbloquea cuando sale una, y entonces se elige: datos.shiny, desbloqueado; datos.traje, el que se ponen las próximas
  shiny(id) { return !!this.datos(id).shiny; }
  abreShiny(id) { const d = this.datos(id); if (d.shiny) return false; d.shiny = 1; return true; }
  traje(id) { const d = this.datos(id); return d.shiny && d.traje || null; }
  ponTraje(id, v) { const d = this.datos(id); if (v && !d.shiny) return false; if (v) d.traje = v; else delete d.traje; return true; }
  // Con qué nace una criatura tuya. Sin mejoras: IV a 0, naturaleza neutra y una habilidad de serie
  genes(id, rnd = Math.random) { const h = this.elegida(id), H = this.habilidades(id); return { ivs: Object.fromEntries(STATS.map(s => [s, this.iv(id, s)])), naturaleza: this.naturaleza(id) ?? 'seria', habilidad: H.includes(h) ? h : H[rnd() * H.length | 0] ?? null }; }
  // Al pasar de una forma a otra: movimientos comprados que solo trae la nueva y que ya le tocan por nivel, y la habilidad comprada que le toca (hab: la que lleva; pasa a ser la de la forma nueva)
  estrena(de, a, nivel, hab = null) {
    const ya = this.nodosDe(de), T = this.nodosDe(a), N = T.filter(n => !ya.some(q => q.k === n.k) && this.tiene(a, n.k)), h = this.elegida(a), v = !this.ficha(de).habilidades.includes(hab) && ya.find(n => n.t === 'habilidad' && n.id === hab); return { ataques: N.filter(n => n.t === 'ataque' && n.nivel <= nivel).map(n => n.id), habilidad: N.some(n => n.t === 'habilidad' && n.id === h) ? h : v ? T.find(n => n.k === v.k)?.id ?? null : null };
  }

  // ---------- linaje: desafíos de la familia, que dan dones y suben hasta dónde llegan los IV
  // datos.h: { cuenta: cuánto lleva }; datos.des: desafíos cumplidos; datos.dones: los de los dones puestos
  // Una familia que ya venía de antes empieza con lo que se sabe de ella
  hitos(id) { const d = this.datos(id); d.des ||= []; d.dones ||= []; return d.h ||= (this.familia(id).some(f => f !== this.base(id) && !this.ficha(f).evoluciones?.length && this.meta.seen?.includes(f)) ? { evolucion: 1 } : {}); }
  suyos(id) { const ev = this.familia(id).length > 1; return (this.D.linaje?.desafios ?? []).filter(d => !d.si || (d.si === 'evoluciona') === ev); }
  // [{ ...desafío, dice, van, hecho, puesto }]
  desafios(id) { const h = this.hitos(id), d = this.datos(id); return this.suyos(id).map(q => ({ ...q, dice: q.texto.replace('{n}', q.n), van: Math.min(q.n, h[q.que] || 0), hecho: d.des.includes(q.id), puesto: d.dones.includes(q.id) })); }
  // Suma a una cuenta ('nivel' se queda con el mayor). Devuelve cuánto ha subido y los desafíos que se cumplen con ello
  avanza(id, que, n = 1) { const h = this.hitos(id), antes = h[que] || 0; h[que] = que === 'nivel' ? Math.max(antes, n) : antes + n; return { suma: h[que] - antes, nuevos: this.revisa(id) }; }
  // Cobra los desafíos cumplidos: caramelos, y el don puesto si hay hueco
  revisa(id) {
    const h = this.hitos(id), d = this.datos(id), L = this.suyos(id).filter(q => !d.des.includes(q.id) && (h[q.que] || 0) >= q.n);
    for (const q of L) { d.des.push(q.id); d.c += q.caramelos || 0; if (d.dones.length < this.rango(id).huecos) d.dones.push(q.id); } return L;
  }
  // { hechos, total, iv: tope de IV, huecos: dones a la vez, sig: el rango siguiente o null, faltan: desafíos para llegar a él }
  rango(id) {
    const R = this.D.linaje?.rangos; if (!R) return { hechos: 0, total: 0, iv: this.K.iv.max, huecos: 0, sig: null, faltan: 0 }; this.hitos(id); const S = this.suyos(id), n = S.filter(q => this.datos(id).des.includes(q.id)).length, i = R.findLastIndex(r => n >= r.de), sig = R[i + 1] ?? null;
    return { hechos: n, total: S.length, iv: Math.min(this.K.iv.max, R[i].iv), huecos: R[i].huecos, sig, faltan: sig ? sig.de - n : 0 };
  }
  topeIv(id) { return this.rango(id).iv; }
  // Pone o quita el don de un desafío cumplido. false si no se puede
  ponDon(id, k) { this.hitos(id); const d = this.datos(id), i = d.dones.indexOf(k); if (i >= 0) { d.dones.splice(i, 1); return true; } if (!d.des.includes(k) || d.dones.length >= this.rango(id).huecos) return false; d.dones.push(k); return true; }
  // Lo que suman los dones puestos: { vida: 10, precoz: 2... }, o null
  dones(id) { if (!this.D.linaje) return null; const T = {}; for (const q of this.desafios(id)) if (q.hecho && q.puesto) for (const [k, v] of Object.entries(q.don.efectos)) T[k] = (T[k] || 0) + v; return Object.keys(T).length ? T : null; }

  // ---------- movimientos de serie: los que eliges en el Umbrario y se ponen solos cada vez que esa familia entra en el equipo. Van en datos.serie
  // extra(id): otros que también puede aprender esa forma, como [{ ataque, nivel }]. Lo pone el juego con tus discos
  extra() { return []; }
  // Todo lo que esa forma puede llegar a saber con lo que tienes: [{ ataque, nivel }], por nivel
  puedeSaber(id) { const L = new Map(); for (const f of this.camino(id)) for (const a of this.aprende(f, true)) if (a.ataque !== this.D.basico && !(L.get(a.ataque)?.nivel <= a.nivel)) L.set(a.ataque, a); for (const a of this.extra(id)) if (!L.has(a.ataque) && a.ataque !== this.D.basico) L.set(a.ataque, a); return [...L.values()].sort((a, b) => a.nivel - b.nivel); }
  serie(id) { return this.datos(id).serie ?? []; }
  // Pone o quita uno. false si no lo puede saber o ya no caben más
  ponSerie(id, a) { const d = this.datos(id), L = [...this.serie(id)], i = L.indexOf(a); if (i >= 0) L.splice(i, 1); else { const S = L.filter(q => this.familia(id).some(f => this.puedeSaber(f).some(p => p.ataque === q))); if (!this.puedeSaber(id).some(q => q.ataque === a) || S.length >= this.K.partida.ataquesMax) return false; L.splice(0, L.length, ...S, a); } if (L.length) d.serie = L; else delete d.serie; return true; }
  // Los de serie que esa forma ya sabe a ese nivel. solo: los que le tocan justo en él
  serieEn(id, nivel, solo = false) { const S = this.serie(id); if (!S.length) return []; const P = new Map(this.puedeSaber(id).map(a => [a.ataque, a.nivel])); return S.filter(a => P.has(a) && (solo ? P.get(a) === nivel : P.get(a) <= nivel)); }
  // Movimientos con los que entra en tu equipo: los de serie y, en los huecos que queden, los últimos que habría aprendido
  deSerie(id, nivel) { const L = this.ataques(id, nivel, true), S = this.serieEn(id, nivel); if (!S.length) return L; const n = this.K.partida.ataquesMax - S.length, R = L.filter(a => a !== this.D.basico && !S.includes(a)); return [this.D.basico, ...S, ...(n > 0 ? R.slice(-n) : [])]; }

  // ---------- dentro de la run: cambiar lo que lleva una criatura por otra cosa que ya tengas
  // Movimientos que sabe y no lleva puestos: los de su nivel, los de tus discos que ya has enseñado y los que ha dejado
  sabe(c) { return [...new Set([...this.camino(c.id).flatMap(f => this.aprende(f, true)).filter(a => a.nivel <= c.nivel).map(a => a.ataque), ...(c.sabidos ?? [])])].filter(a => a !== this.D.basico && this.D.ataques[a] && !c.ataques.includes(a)); }
  // Pone el movimiento a en lugar de quita (o en un hueco libre). Los PP gastados se conservan: guardar uno y sacarlo no lo recarga
  cambiaAtaque(c, a, quita = null) {
    if (!this.sabe(c).includes(a)) return false; const libre = c.ataques.length - 1 < this.K.partida.ataquesMax, i = quita ? c.ataques.indexOf(quita) : -1; if (quita === this.D.basico || i < 0 && !libre) return false;
    const G = c.guardados ??= {}; this.apunta(c, a); if (i >= 0 && quita) { this.apunta(c, quita); if (c.pp?.[quita] !== undefined) G[quita] = c.pp[quita]; if (c.pp) delete c.pp[quita]; c.ataques = c.ataques.map(q => q === quita ? a : q); } else c.ataques = [...c.ataques, a];
    if (this.D.ataques[a].pp) (c.pp ??= {})[a] = G[a] ?? this.D.ataques[a].pp; delete G[a]; return true;
  }
  // Recuerda un movimiento que ha sabido, para poder volver a ponerlo
  apunta(c, a) { if (a !== this.D.basico && !c.sabidos?.includes(a)) (c.sabidos ??= []).push(a); }
  // Naturalezas y habilidades que se le pueden poner: las suyas de nacimiento y las conseguidas. nuevas: las de lo capturado en esta partida
  natDe(c, nuevas = []) { c.nat0 ??= c.naturaleza; return [...new Set([c.nat0, c.naturaleza, ...this.naturalezas(c.id), ...nuevas])].filter(n => n && this.D.naturalezas[n]); }
  habDe(c) { return [...new Set([c.habilidad, ...this.habilidades(c.id)])].filter(h => h && this.D.habilidades[h]); }

  habilidadDeSerie(id, rnd = Math.random) { const H = this.ficha(id).habilidades; return H[rnd() * H.length | 0] ?? null; }

  // ---------- dentro de la run: ataques y niveles
  // Lo que aprende esa forma por nivel. mio: incluye los ataques que has desbloqueado en la familia
  aprende(id, mio) { const L = [...this.ficha(id).aprende]; if (mio) for (const n of this.nodosDe(id)) if (n.t === 'ataque' && this.tiene(id, n.k) && !L.some(a => a.ataque === n.id)) L.push({ nivel: n.nivel, ataque: n.id }); return L.sort((a, b) => a.nivel - b.nivel); }
  // Ataques con los que aparece a un nivel: Golpe y los últimos que habría aprendido
  ataques(id, nivel, mio) { return [this.D.basico, ...this.aprende(id, mio).filter(a => a.nivel <= nivel).map(a => a.ataque).slice(-this.K.partida.ataquesMax)]; }
  // Los que toca aprender justo a ese nivel. c: la criatura, por si la fila pide alguna condición más
  nuevos(id, nivel, c = null) { const F = this.ficha(id).aprendizaje; return this.aprende(id, true).filter(a => a.nivel === nivel && !F.some(f => f.move_id === a.ataque && f.acquisition_method === 'level_up' && !puedeAprender(f, { nivel, criatura: c }))).map(a => a.ataque); }
  // Los que la forma nueva ya se habría aprendido a ese nivel y la anterior no aprende sola: al evolucionar se le ofrecen los últimos
  alEvolucionar(de, a, nivel, n = 2) { const ya = new Set(this.aprende(de, true).map(q => q.ataque)); return this.ficha(a).aprende.filter(q => q.nivel <= nivel && !ya.has(q.ataque)).sort((p, q) => p.nivel - q.nivel).slice(-n).map(q => q.ataque); }
  // Los que puede aprender ahora por otro medio: 'training_item', 'tutor', 'evolution'... x: { item, tutor, event, padres }
  porMetodo(c, metodo, x = {}) { return this.ficha(c.id).aprendizaje.filter(f => f.acquisition_method === metodo && !c.ataques.includes(f.move_id) && puedeAprender(f, { nivel: c.nivel, criatura: c, ...x })).map(f => f.move_id); }
  // En qué evoluciona a ese nivel, o con ese objeto; null si no toca
  evoluciona(id, nivel, objeto, criatura = null) { return evolucionQueToca(this.ficha(id).evoluciones, { nivel, objeto, criatura, fase: this.fase }); }
  // Todas las formas a las que puede pasar solo por nivel. Con más de una, elige el jugador
  ramas(id, nivel) { return this.ficha(id).evoluciones.filter(r => r.condiciones.length && r.condiciones.every(q => q.kind === 'level' ? nivel >= q.value : q.kind === 'phase' && REQUISITOS.phase.cumple(q.value, this))).map(r => r.a); }
  // Forma que le toca a un rival de ese nivel. Las que piden un objeto cambian desde partida.nivelObjeto
  forma(id, nivel) { for (let i = 0; i < 9; i++) { const e = this.evoluciona(id, nivel) ?? (nivel >= (this.K.partida.nivelObjeto ?? Infinity) ? this.conObjeto(id)[0]?.a : null); if (!e) break; id = e; } return id; }
  // Evoluciones que se consiguen con un objeto: [{ a, objeto }]
  conObjeto(id) { return this.ficha(id).evoluciones.flatMap(r => { const o = r.condiciones.find(q => q.kind === 'item'); return o ? [{ a: r.a, objeto: o.value }] : []; }); }
  // Suma a c la experiencia de un combate y devuelve cuántos niveles sube. No toca sus estadísticas
  ganar(c, nivelRival, mult = 1) {
    const P = this.K.partida, mas = c.nivel - nivelRival, v = Math.round(P.expCombate * mult * (mas > 0 ? Math.max(0, 1 - mas / (P.margen.base + P.margen.parte * nivelRival)) : Math.min(P.razonMax, nivelRival / c.nivel))); let n = 0;
    c.exp = (c.exp || 0) + v; while (c.exp >= P.expNivel) { c.exp -= P.expNivel; n++; } return n;
  }
}
