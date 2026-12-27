// Progreso de los bichos. Sin gráficos ni DOM: solo reglas.
// - Dentro de la run: niveles por experiencia, ataques que se aprenden y evolución. Vive en cada criatura del equipo.
// - Fuera de la run: experiencia de la especie, puntos y desbloqueos. Vive en meta.especies y se guarda con la partida.
// Lo que aprende y desbloquea cada especie está en su ficha (criaturas/bestiario.json) y los números comunes, en criaturas/progreso.json.
// Una familia (un bicho y sus evoluciones) comparte progreso permanente: lo lleva la ficha de la primera forma, su "raíz".
export const STATS = ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'];

// Completa las fichas al cargar: enlaza evoluciones (evolucion.a es el ID), busca la raíz y arma la lista de ataques
export function prepara(criaturas) {
  const porId = Object.fromEntries(Object.entries(criaturas).map(([k, c]) => [c.num, k]));
  for (const [k, c] of Object.entries(criaturas)) { c.ataques = ['golpe', ...c.aprende.map(a => a.ataque)]; const e = c.evolucion, a = e && porId[e.a]; if (a && a !== k) { c.siguiente = a; criaturas[a].previa ??= k; } }
  for (const [k, c] of Object.entries(criaturas)) { let r = k; for (let n = 0; n < 9 && criaturas[r].previa; n++) r = criaturas[r].previa; c.raiz = r; }
}

export class Progreso {
  constructor(D, meta) { this.D = D; this.meta = meta; this.K = D.progreso; meta.especies ||= {}; }
  base(id) { return this.D.criaturas[id]?.raiz || id; }
  ficha(id) { return this.D.criaturas[id]; }

  // ---------- fuera de la run: la especie
  datos(id) { const e = this.meta.especies[this.base(id)] ||= {}; e.xp ||= 0; e.nodos ||= []; return e; }
  // Todo lo que se puede desbloquear en una familia, en orden
  nodos(id) {
    const f = this.ficha(this.base(id)).desbloquea, I = this.K.iv, L = [], n = o => ({ nivelEspecie: o.nivelEspecie || 1, puntos: o.puntos ?? 1 });
    for (const s of STATS) I.tramos.forEach((v, i) => L.push({ k: `iv_${s}_${i + 1}`, t: 'iv', stat: s, iv: v, nivelEspecie: 1, puntos: I.puntos, pide: i ? `iv_${s}_${i}` : null }));
    for (const a of f.ataques) L.push({ k: 'at_' + a.ataque, t: 'ataque', id: a.ataque, nivel: a.nivel, ...n(a) });
    for (const h of f.habilidades) L.push({ k: 'ha_' + h.id, t: 'habilidad', id: h.id, ...n(h) });
    for (const q of f.naturalezas) L.push({ k: 'na_' + q.id, t: 'naturaleza', id: q.id, ...n(q) });
    return L;
  }
  // Lo gratuito se tiene al llegar al nivel; lo demás, al pagarlo
  tiene(id, k) { if (this.datos(id).nodos.includes(k)) return true; const n = this.nodos(id).find(q => q.k === k); return !!n && !n.puntos && this.especie(id).nivel >= n.nivelEspecie; }
  // El tope permite desbloquearlo todo
  nivelMax(id) { const N = this.nodos(id); return Math.max(1 + N.reduce((s, n) => s + n.puntos, 0), ...N.map(n => n.nivelEspecie)); }
  especie(id) {
    const E = this.K.especie, mx = this.nivelMax(id); let n = 1, r = this.datos(id).xp;
    for (;;) { const c = E.base + E.paso * (n - 1); if (n >= mx) return { nivel: n, lleva: c, pide: c, max: true }; if (r < c) return { nivel: n, lleva: r, pide: c, max: false }; r -= c; n++; }
  }
  // Un punto por nivel, menos los gastados
  puntos(id) { const d = this.datos(id); return this.especie(id).nivel - 1 - this.nodos(id).reduce((s, n) => s + (d.nodos.includes(n.k) ? n.puntos : 0), 0); }
  // '' si se puede desbloquear; si no, el motivo
  falta(id, k) {
    const n = this.nodos(id).find(q => q.k === k); if (!n) return 'No existe'; if (this.tiene(id, k)) return 'Ya es tuyo'; if (this.especie(id).nivel < n.nivelEspecie) return `Nivel ${n.nivelEspecie}`;
    if (n.pide && !this.tiene(id, n.pide)) return 'Desbloquea antes el anterior'; const p = n.puntos - this.puntos(id); return p > 0 ? `Falta${p > 1 ? 'n' : ''} ${p} punto${p > 1 ? 's' : ''}` : '';
  }
  desbloquear(id, k) {
    if (this.falta(id, k)) return false; const d = this.datos(id), n = this.nodos(id).find(q => q.k === k); d.nodos.push(k);
    if (n.t === 'habilidad' || n.t === 'naturaleza') d[n.t] = n.id; return true; // lo nuevo queda puesto
  }
  // Habilidades posibles: las de serie de esa forma y las desbloqueadas de la familia
  habilidades(id) { return [...new Set([...this.ficha(id).habilidades, ...this.nodos(id).filter(n => n.t === 'habilidad' && this.tiene(id, n.k)).map(n => n.id)])]; }
  // Fija la habilidad o naturaleza con la que nace. Repetir la elección la quita: la habilidad vuelve a salir al azar y la naturaleza, neutra
  elegir(id, t, v) { const d = this.datos(id); if (!(t === 'habilidad' ? this.habilidades(id).includes(v) : this.tiene(id, 'na_' + v))) return false; d[t] = d[t] === v ? null : v; return true; }
  reiniciar(id) { const d = this.datos(id); d.nodos = []; d.habilidad = d.naturaleza = null; }
  sumar(id, n) { const a = this.especie(id), d = this.datos(id); d.xp += Math.round(n); return { antes: a, ahora: this.especie(id) }; }
  // Con qué nace una criatura tuya. Sin mejoras: IV a 0, naturaleza neutra y una habilidad de serie
  genes(id, rnd = Math.random) {
    const ivs = {}, d = this.datos(id), H = this.habilidades(id); for (const s of STATS) ivs[s] = Math.max(0, ...this.K.iv.tramos.filter((_, i) => this.tiene(id, `iv_${s}_${i + 1}`)));
    return { ivs, naturaleza: d.naturaleza && this.tiene(id, 'na_' + d.naturaleza) ? d.naturaleza : 'seria', habilidad: H.includes(d.habilidad) ? d.habilidad : H[rnd() * H.length | 0] ?? null };
  }
  habilidadDeSerie(id, rnd = Math.random) { const H = this.ficha(id).habilidades; return H[rnd() * H.length | 0] ?? null; }

  // ---------- dentro de la run: ataques y niveles
  // Lo que aprende esa forma por nivel. mio: incluye los ataques que has desbloqueado en la familia
  aprende(id, mio) { const L = [...this.ficha(id).aprende]; if (mio) for (const n of this.nodos(id)) if (n.t === 'ataque' && this.tiene(id, n.k) && !L.some(a => a.ataque === n.id)) L.push({ nivel: n.nivel, ataque: n.id }); return L.sort((a, b) => a.nivel - b.nivel); }
  // Ataques con los que aparece a un nivel: Golpe y los últimos que habría aprendido
  ataques(id, nivel, mio) { return ['golpe', ...this.aprende(id, mio).filter(a => a.nivel <= nivel).map(a => a.ataque).slice(-this.K.partida.ataquesMax)]; }
  nuevos(id, nivel) { return this.aprende(id, true).filter(a => a.nivel === nivel).map(a => a.ataque); }
  // En qué evoluciona a ese nivel, o con ese objeto; null si no toca
  evoluciona(id, nivel, objeto) { const c = this.ficha(id), e = c.evolucion; return c.siguiente && (e.objeto ? e.objeto === objeto : nivel >= e.nivel) ? c.siguiente : null; }
  // Forma que le toca a un rival de ese nivel
  forma(id, nivel) { for (let i = 0; i < 9; i++) { const e = this.evoluciona(id, nivel); if (!e) break; id = e; } return id; }
  // Suma a c la experiencia de un combate y devuelve cuántos niveles sube. No toca sus estadísticas
  ganar(c, nivelRival, mult = 1) {
    const P = this.K.partida, v = Math.round(P.expCombate * mult * Math.max(P.razonMin, Math.min(P.razonMax, nivelRival / c.nivel))); let n = 0;
    c.exp = (c.exp || 0) + v; while (c.exp >= P.expNivel) { c.exp -= P.expNivel; n++; } return n;
  }
}
