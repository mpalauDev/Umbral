// Un solo rasgo por portador, independiente de lecciones, reliquias y dones.
// Los efectos no conocen nombres propios: el id decide qué regla y carga lleva la partida.
export const RASGOS = {
  vesper_eclipse: { nombre: 'Marca del verdugo', efecto: 'remate', ambito: 'combate', valor: .25, umbral: .30, texto: 'Primer impacto contra un rival con menos del 30% de vida: +25% de daño (una vez por combate).' },
  aurelia: { nombre: 'Último amanecer', efecto: 'salva', ambito: 'planta', texto: 'La primera criatura aliada que fuera a caer por un ataque directo aguanta a 1 PS (una vez por planta).' },
  nerea: { nombre: 'Purga de sal', efecto: 'purga', ambito: 'combate', texto: 'Evita el primer estado alterado negativo que fuera a recibir tu equipo (una vez por combate).' },
  kairos: { nombre: 'Segunda oportunidad', efecto: 'baraja', ambito: 'planta', texto: 'Renueva gratis las opciones de mejora de entrenador antes de elegir (una vez por planta).' },
  vulkan: { nombre: 'Temple de hierro', efecto: 'conserva', ambito: 'planta', limite: 10, texto: 'El primer curativo sencillo de hasta 10 de ceniza usado en combate no se gasta (una vez por planta).' },
  sylva: { nombre: 'Raíces vivas', efecto: 'relevo', ambito: 'combate', valor: .12, texto: 'La primera sustitución voluntaria recupera hasta un 12% de vida de quien entra (una vez por combate).' },
  astra: { nombre: 'Lectura del laberinto', efecto: 'revela', ambito: 'planta', texto: 'Revela el tipo de una sala adyacente accesible aún no explorada (una vez por planta).' },
  morvan: { nombre: 'Toxina espectral', efecto: 'residual', ambito: 'combate', valor: .50, estados: ['quema', 'veneno', 'veneno_grave'], texto: 'El primer tic de veneno o quemadura causado por tu equipo hace un 50% más de daño (una vez por combate).' }
};
export const rasgoDe = id => Object.hasOwn(RASGOS, id) ? RASGOS[id] : null;
const clave = (r, q) => q.ambito === 'planta' ? r.planta : r.combateRasgo;
export function disponible(r, efecto) {
  const q = rasgoDe(r?.entrenador);
  return q?.efecto === efecto && clave(r, q) !== undefined && r.rasgos?.[efecto] !== clave(r, q) ? q : null;
}
export function consume(r, efecto) {
  const q = disponible(r, efecto); if (!q) return null;
  (r.rasgos ||= {})[efecto] = clave(r, q); return q;
}
export function nuevoCombate(r) { if (r) r.combateRasgo = (r.combateRasgo || 0) + 1; }
export function activa(g, efecto, condicion = () => true, anuncia = true) {
  const q = disponible(g.run, efecto); if (!q || !condicion(q)) return null;
  consume(g.run, efecto);
  if (anuncia && g.ui && g.hero) g.ui.float(g.hero.position.clone().setY(2.4), q.nombre, '#ffe08a');
  return q;
}
export function conservaCurativo(g, o) {
  return activa(g, 'conserva', q => !!(o.vida || o.vidaPct) && !o.todos && !o.equipa && !o.revive && o.precio > 0 && o.precio <= q.limite);
}
export function curaRelevo(g, c) {
  const q = activa(g, 'relevo'); if (!q || c.vida <= 0) return 0;
  const n = Math.min(c.vidaMax - c.vida, Math.round(c.vidaMax * q.valor)); c.vida += n; return n;
}
export function salaRevelada(g) {
  const r = g.run, m = r?.mapa;
  if (!m || !g.pv || !rasgoDe(r.entrenador) || rasgoDe(r.entrenador).efecto !== 'revela') return null;
  // Conserva la misma revelación al regenerar la planta de una partida guardada.
  if (r.revelacionRasgo?.planta === r.planta) return r.revelacionRasgo.id;
  const id = g.pv.enlaces(m.actual).filter(p => !p.e.secreto && (!p.e.barrera || p.abierto)).map(p => g.pv.otro(p, m.actual)).find(k => !m.visitadas.includes(k) && m.conocidas.includes(k));
  if (id === undefined || !activa(g, 'revela')) return null;
  r.revelacionRasgo = { planta: r.planta, id }; return id;
}
// Ganchos pequeños del motor: una consulta no consume usos; solamente los efectos efectivos.
export function ganchosRasgo(g) {
  const propia = c => !!c && g.team?.includes(c);
  return {
    dano(atq, def, n) {
      if (!propia(atq) || propia(def) || n <= 0) return n;
      const q = activa(g, 'remate', q => def.vida / def.vidaMax < q.umbral);
      return q ? Math.round(n * (1 + q.valor)) : n;
    },
    salva(atq, def) { return propia(def) && !propia(atq) && !!activa(g, 'salva'); },
    bloqueaEstado(c, d) { return propia(c) && !d.beneficial && !!activa(g, 'purga'); },
    marcaEstado(c, quien, id) { const q = rasgoDe(g.run?.entrenador); return q?.efecto === 'residual' && propia(quien) && !propia(c) && q.estados.includes(id); },
    residual(c, marca, n) {
      if (!marca || propia(c) || c.vida <= 0) return n;
      const q = activa(g, 'residual'); return q ? Math.round(n * (1 + q.valor)) : n;
    }
  };
}
