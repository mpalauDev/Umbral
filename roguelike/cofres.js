// La mejora de cofre: además de lo que ya lleva dentro, cada cofre deja elegir una entre tres. No se mezclan con las reliquias corrientes y cada una sale una vez por partida.
// ef: qué da. salud, fuerza, exp, cura y revive se quedan en run.bonus hasta el final (en tanto por uno); lo demás se recibe al momento
export const premios = [
  ['coraza', 'Coraza de ónice', '+12 % de vida máxima', 'escudo', { salud: .12 }],
  ['filo', 'Filo solar', '+10 % de ataque físico y especial', 'fuego', { fuerza: .10 }],
  ['pacto', 'Pacto de acero', '+6 % de vida y de ambos ataques', 'combate', { salud: .06, fuerza: .06 }],
  ['maestro', 'Diario del maestro', '+25 % de experiencia en combate', 'luz', { exp: .25 }],
  ['brote', 'Brote vital', 'Recupera un 8 % extra de vida tras cada combate', 'planta', { cura: .08 }],
  ['rescate', 'Último aliento', 'Quien cae revive con un 25 % más de vida tras el combate', 'hoguera', { revive: .25 }],
  ['bolsa', 'Bolsa de ceniza', 'Recibe 30 de ceniza ahora', 'ceniza', { ceniza: 30 }],
  ['luces', 'Bolas gemelas', 'Recibe 2 bolas de captura', 'bola', { bolas: 2 }],
  ['frutos', 'Cosecha de brasa', '2 frutos para subir de nivel desde la mochila', 'fuego', { frutos: 2 }],
  ['suerte', 'Dado de cristal', 'Puedes volver a sortear una elección de reliquia', 'reliquia', { reroll: true }]
].map(([id, nombre, texto, icono, ef]) => ({ id: 'tesoro_' + id, nombre, texto, icono, ef }));
const DURAN = ['salud', 'fuerza', 'exp', 'cura', 'revive'];
// g: la partida (Game). Las que aún pueden salir
export function quedanPremios(g) { const R = g.run, cabe = n => g.menu.def('fruto') && (g.menu.bolsa.fruto || 0) + n <= (g.menu.obj.max || 9); return premios.filter(p => !R.rel.includes(p.id) && (!p.ef.frutos || cabe(p.ef.frutos)) && (!p.ef.reroll || !R.reroll)); }
export async function premioCofre(g) {
  const R = g.run, L = g.rnd.shuffle(quedanPremios(g)).slice(0, 3); if (!L.length) return;
  const id = await g.ui.relics(L, 'Mejora del cofre: elige una', false), { ef } = L.find(p => p.id === id); R.rel.push(id);
  for (const k of DURAN) if (ef[k]) (R.bonus ||= {})[k] = (R.bonus[k] || 0) + ef[k];
  if (ef.bolas) g.daBolas(ef.bolas, g.hero?.position); if (ef.ceniza) g.gana(ef.ceniza, g.hero?.position); if (ef.reroll) R.reroll = true; if (ef.frutos) g.menu.dar('fruto', ef.frutos);
  if (ef.salud || ef.fuerza) for (const c of g.team) g.setLevel(c, c.nivel); g.ui.hud();
}
