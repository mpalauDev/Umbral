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
  rix: { nombre: 'Hurto espectral', efecto: 'hurto', ambito: 'partida', valor: 1, texto: 'Tras vencer a un entrenador normal, elige una de sus criaturas una vez por partida.' },
  bruna: { nombre: 'Cerrajera maestra', efecto: 'cerrajera', ambito: 'planta', valor: 1, texto: 'Abre el primer cofre con cerradura de cada planta sin gastar llave.' },
  naia: { nombre: 'Regreso del más allá', efecto: 'regreso', ambito: 'partida', valor: .25, texto: 'Una vez por partida, revive a una criatura con un 25% de vida al final de una ronda.',
    duro: { nombre: 'Último aliento', efecto: 'salva', texto: 'En Hardcore, una vez por partida, la primera criatura tuya que fuera a caer por un ataque directo aguanta a 1 PS.' } },
  taro: { nombre: 'Ritmo de guerra', efecto: 'ritmo', ambito: 'continuo', valor: .15, texto: 'Cada tercer ataque consecutivo que acierta inflige un 15% más de daño.' },
  luma: { nombre: 'Alquimia avanzada', efecto: 'alquimia', ambito: 'continuo', valor: .2, texto: 'Los objetos de curación restauran un 20% más de vida.' },
  basal: { nombre: 'Fortaleza ancestral', efecto: 'fortaleza', ambito: 'combate', valor: .2, texto: 'Reduce un 20% el primer golpe recibido por el equipo en cada combate.' },
  sira: { nombre: 'Hilo protector', efecto: 'hilo', ambito: 'combate', valor: .25, texto: 'Reduce un 25% el daño del primer crítico recibido por el equipo en cada combate.' },
  duna: { nombre: 'Maestra del regateo', efecto: 'descuento', ambito: 'continuo', valor: .1, texto: 'Los precios de las tiendas de la mazmorra bajan un 10%.' },
  nilo: { nombre: 'Captura experta', efecto: 'devolucion', ambito: 'planta', valor: 1, texto: 'Recupera la primera bola que falle en cada planta.' },
  iria: { nombre: 'Punto débil', efecto: 'debil', ambito: 'combate', valor: .1, texto: 'El primer ataque supereficaz de tu equipo en cada combate causa un 10% más de daño.' },
  kael: { nombre: 'Venganza sangrienta', efecto: 'venganza', ambito: 'continuo', valor: .15, texto: 'Tras una baja, su reemplazo inflige un 15% más de daño durante dos turnos. No se acumula.' },
  onix: { nombre: 'Corona de obsidiana', efecto: 'apertura', ambito: 'combate', valor: .2, texto: 'El primer ataque que acierte tu equipo en cada combate hace un 20% más de daño.' },
  hanae: { nombre: 'El último farol', efecto: 'ultima', ambito: 'continuo', valor: .25, texto: 'Si solo te queda una criatura en pie, hace un 25% más de daño.' },
  morvan: { nombre: 'Toxina espectral', efecto: 'residual', ambito: 'combate', valor: .50, estados: ['quema', 'veneno', 'veneno_grave'], texto: 'El primer tic de veneno o quemadura causado por tu equipo hace un 50% más de daño (una vez por combate).' }
};
export const rasgoDe = id => Object.hasOwn(RASGOS, id) ? RASGOS[id] : null;
// El rasgo que vale en una partida: algunos cambian en Hardcore, donde nada revive
export function rasgoEn(r) { const q = rasgoDe(r?.entrenador); return q?.duro && r.hardcore ? { ...q, ...q.duro } : q; }
const clave = (r, q) => q.ambito === 'partida' ? 0 : q.ambito === 'planta' ? r.planta : r.combateRasgo;
export function disponible(r, efecto) {
  const q = rasgoEn(r);
  return q?.ambito !== "continuo" && q?.efecto === efecto && clave(r, q) !== undefined && r.rasgos?.[efecto] !== clave(r, q) ? q : null;
}
export function consume(r, efecto) {
  const q = disponible(r, efecto); if (!q) return null;
  (r.rasgos ||= {})[efecto] = clave(r, q); return q;
}
export function nuevoCombate(r) { if (r) r.combateRasgo = (r.combateRasgo || 0) + 1; }
// Para que se vea en el combate que el rasgo ha hecho algo. fuerte: no es solo un tanto por ciento que suma siempre
const luce = (g, fuerte = true) => g.battle?.luceRasgo?.(fuerte);
export function activa(g, efecto, condicion = () => true, anuncia = true) {
  const q = disponible(g.run, efecto); if (!q || !condicion(q)) return null;
  consume(g.run, efecto); luce(g);
  if (anuncia && g.ui && g.hero) g.ui.float(g.hero.position.clone().setY(2.4), q.nombre, '#ffe08a');
  return q;
}
export function anotaCurativo(g, o) {
  if ((o.vida || o.vidaPct || o.revive) && !o.equipa) g.anota('curativos');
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
    finAtaque(atq, acierto) {
      if (propia(atq) && rasgoDe(g.run?.entrenador)?.efecto === 'ritmo' && g.battle)
        g.battle.ritmo = acierto ? ((g.battle.ritmo || 0) + 1) % 3 : 0;
    },
    dano(atq, def, n, { critico, eficaz, evento } = {}) {
      if (propia(def) && !propia(atq) && n > 0) {
        const escudo = activa(g, 'fortaleza') || (critico && activa(g, 'hilo'));
        if (escudo) return Math.max(1, Math.round(n * (1 - escudo.valor)));
      }
      if (!propia(atq) || propia(def) || n <= 0) return n;
      const b = g.battle, r = rasgoDe(g.run?.entrenador);
      if ((r?.efecto === 'ritmo' && evento && b?.ritmo === 2) ||
          (r?.efecto === 'venganza' && b && b.venganza?.get(atq) >= b.round)) {
        luce(g, r.efecto === 'ritmo'); return Math.round(n * (1 + r.valor));
      }
      if (eficaz && (evento?.puntoDebil || activa(g, 'debil'))) {
        if (evento) evento.puntoDebil = true;
        return Math.round(n * (1 + r.valor));
      }
      if (r?.efecto === 'ultima') { if (g.team.filter(c => c.vida > 0).length !== 1) return n; luce(g, false); return Math.round(n * (1 + r.valor)); }
      if (evento?.apertura) return Math.round(n * (1 + r.valor)); if (r?.efecto === 'apertura') { const q = activa(g, 'apertura'); if (!q) return n; if (evento) evento.apertura = true; return Math.round(n * (1 + q.valor)); }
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
