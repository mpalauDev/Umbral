// Carga los JSON de todas las partes y arma D, el objeto de datos que lee el resto del juego (game.D).
// Para cambiar un número o un texto se toca el JSON de su parte, no este archivo.
const J = async f => (await fetch(f)).json();

export async function cargarDatos() {
  const [bestiario, ataques, tipos, ajustes, partida, equipos, fichas, mejoras] = await Promise.all(['criaturas/bestiario', 'combate/ataques', 'combate/tipos', 'combate/ajustes', 'roguelike/partida', 'entrenadores/equipos', 'entrenadores/fichas', 'roguelike/mejoras'].map(f => J(f + '.json')));
  // En el código cada bicho se nombra por su clave ('brasilla'); num es su ID del bestiario
  const criaturas = Object.fromEntries(bestiario.map(({ id, clave, ...c }) => [clave, { ...c, num: id }]));
  return { D: { ...ajustes, ...partida, tipos, ataques, criaturas, entrenadores: equipos }, fichas, mejoras };
}
