// Captura adaptativa: qué salvajes se esconden en una sala de hierba, según la fuerza de tu pareja titular. Sin gráficos ni nombres propios.
// En combate entran dos, así que las reservas no cuentan. Los porcentajes guían la selección: si nadie los cumple, sale lo que menos se pase.
import { sortea } from './zonas.js';
import { delante, enPie } from './caidas.js';

export const fuerza = c => c.vidaMax / 4 + Math.max(c.atk, c.ate) + .4 * Math.min(c.atk, c.ate) + .65 * (c.def + c.dfe) + .45 * c.vel;
// Lo más que quita un solo movimiento de c a alguien de la pareja, en tanto por uno de su vida. Sin azar, y contando todos los golpes que puede dar
export function amenaza(g, c, pareja) {
  const campo = g.M.campo(); let peligro = 0;
  for (const t of pareja) for (const id of c.ataques) { const a = g.D.ataques[id]; if (!a.dano) continue; const h = a.dano.hits, golpes = Array.isArray(h) ? Math.max(...h) : h || 1; peligro = Math.max(peligro, g.M.dano(c, t, id, campo, { azar: false }) * golpes / t.vidaMax); }
  return peligro;
}
// Por cuánto se multiplica la vida o el ataque (que) de los rivales en la planta i de la partida, desde 0. K: partidaDemo.enemigos. riesgo: el % de más de augurios y sombras
// primera: alivio de la primera planta (el líder no lo lleva). veterania: lo que suman los rivales según la parte del árbol de talentos comprada (arbol, de 0 a 1); no se añade a lo que ya suben las sombras, cuenta lo mayor de los dos
export const veteraniaEn = (K, que, arbol) => K?.veterania ? Math.max(0, arbol - K.veterania.desde) / Math.max(.01, 1 - K.veterania.desde) * K.veterania[que] : 0;
export const durezaEn = (K, que, i, riesgo = 0, arbol = 0, lider = false) => (1 + (K?.crece?.[que] || 0) * i) * (i || lider ? 1 : K?.primera?.[que] ?? 1) * (1 + Math.max(riesgo, veteraniaEn(K, que, arbol)) / 100);
// Las fases: el primer encuentro o la primera sala; menos de tres victorias; y el resto, que sube con la planta hasta la tercera (i: planta de la partida, desde 0)
export function fase(r, prof, i) {
  if (r.first || !i && prof === 1) return { id: 'inicio', tope: .89, limite: .30, nivel: 0, pico: 1, soloComunes: true };
  if (r.wins < 3) return { id: 'suave', tope: 1.02, limite: .46, nivel: 1, pico: 1.2, soloComunes: true };
  const k = Math.min(2, i); return { id: 'resto', tope: 1.13 + .045 * k, limite: .64 + .04 * k, nivel: 1, pico: 1.6, soloComunes: false };
}
// El grupo de la sala s, ya creado: [criatura]. g: la partida (Game).
// i: planta de la partida, desde 0. nivelExtra: niveles que suma un augurio, aparte del límite. dureza y brio: por cuánto se multiplican su vida y su ataque. marca: la de la primera. rara: la primera tiene que ser rara, si hay. entre: solo entre estos ids, si queda alguno. cuantos: dos, que son los que pelean; más, solo para elegir a uno entre ellos, que saldrá solo. pesos: { id: peso } de los que pueden salir; si falta, los de la planta. legendaria: la que sale en el primer hueco, si toca (camara.js)
export function encuentro(g, s, { i = g.run.planta, nivelExtra = 0, dureza = 1, brio = 1, marca = '', rara = false, entre = [], cuantos = 2, legendaria = null, pesos: todas = g.pesosSalvajes() } = {}) {
  const r = g.run, pareja = delante(g.team).slice(0, 2).filter((c, i) => !i || enPie(c)), K = g.D.partidaDemo, F = fase(r, s.prof, i), media = f => pareja.reduce((x, c) => x + f(c), 0) / pareja.length;
  const nivel = Math.min(g.nivelSala() - nivelExtra, Math.ceil(media(c => c.nivel)) + F.nivel) + nivelExtra, n = cuantos;
  const ajuste = F.id === 'inicio' ? K.primera : K.salvaje;
  const familia = id => g.prog.base(id), propias = new Set(g.team.map(c => familia(c.id))), anteriores = new Set((s.anteriores || []).map(familia)), recientes = r.recientes || [];
  const dentro = Object.keys(todas).filter(id => entre.includes(id)), P = dentro.length ? Object.fromEntries(dentro.map(id => [id, todas[id]])) : todas;
  const suya = media(fuerza), pega = Math.max(...pareja.map(c => Math.max(c.atk, c.ate))), sube = 1 + g.D.combate.nivelBonus * (nivel - 1), pesos = {}, fuera = {};
  for (const id of Object.keys(P)) {
    const q = g.D.criaturas[id], f = fuerza({ vidaMax: q.vida * sube, atk: q.ataque * sube, ate: q.ataqueEsp * sube, def: q.defensa, dfe: q.defensaEsp, vel: q.velocidad }) / suya;
    fuera[id] = Math.max(f / F.tope, Math.max(q.ataque, q.ataqueEsp) * sube / (pega * F.pico)); pesos[id] = P[id] * Math.exp(-5 * Math.abs(f - (F.tope - .12)));
  }
  // Las que no se pasan de fuerza; si no llegan para que sean distintas, también unas pocas de las que menos se pasen, para que no salgan siempre las mismas
  const aptas = (L, m = n) => { const A = L.filter(id => fuera[id] <= 1); return new Set(A.map(familia)).size >= m ? A : [...L].sort((a, b) => fuera[a] - fuera[b]).slice(0, A.length ? A.length + n : Math.max(n, 8)); }, ids = Object.keys(P), raras = ids.filter(id => g.D.criaturas[id].rareza === 'rara'), comunes = ids.filter(id => g.D.criaturas[id].rareza === 'comun');
  const normales = aptas(F.soloComunes && comunes.length ? comunes : ids), salida = [], elegidas = new Set();
  for (let k = 0; k < n; k++) {
    if (!k && legendaria && F.id === 'resto') { salida.push(g.mk(legendaria, nivel, { multVida: ajuste.multVida * dureza, multAtaque: ajuste.multAtaque * brio, ivs: g.M.tirarGenes(0, false).ivs, naturaleza: g.prog.naturalezaSalvaje(legendaria, g.rnd) })); elegidas.add(familia(legendaria)); continue; }
    // Mejor si no es de una familia tuya, ni de la vez anterior, ni de las últimas que han salido
    const lista = !k && rara && raras.length ? aptas(raras, 1) : normales, libres = lista.filter(id => !elegidas.has(familia(id))), otras = libres.filter(id => !propias.has(familia(id))), distintas = otras.filter(id => !anteriores.has(familia(id))), nuevas = distintas.filter(id => !recientes.includes(familia(id)));
    const pool = [nuevas, distintas, otras, libres, lista].find(l => l.length).slice(), con = k ? '' : marca; let mejor, riesgo = Infinity;
    while (pool.length && riesgo > F.limite) {
      const id = sortea(pool, pesos, g.rnd); pool.splice(pool.indexOf(id), 1);
      const c = g.mk(id, nivel, { marca: con, multVida: ajuste.multVida * dureza * (con ? g.D.marcas.vida : 1), multAtaque: ajuste.multAtaque * brio, ivs: g.M.tirarGenes(0, false).ivs, naturaleza: g.prog.naturalezaSalvaje(id, g.rnd) }), v = amenaza(g, c, pareja); // un salvaje no trae mejoras, pero sí naturaleza
      if (v < riesgo) { mejor = c; riesgo = v; }
    }
    salida.push(mejor); elegidas.add(familia(mejor.id));
  }
  r.recientes = [...recientes, ...elegidas].slice(-30); return salida;
}
