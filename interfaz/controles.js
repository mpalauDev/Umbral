// Cada página se abre como los demás diálogos para admitir teclado, táctil y mando.
const paginas = [
  ['Exploración', [
    ['Moverse', 'WASD / flechas', 'Stick izq. / cruceta', 'Stick izq. / cruceta'],
    ['Golpear o interactuar', 'E / J', 'A', '✕'],
    ['Saltar o esquivar', 'Espacio / L', 'B', '○'],
    ['Caminar despacio', 'Mayús', 'LT', 'L2'],
    ['Mochila', 'I', 'X', '□'],
    ['Equipo', 'C', 'Y', '△'],
    ['Leer tu build', 'Z', 'En el menú', 'En el menú'],
    ['Mapa', 'M', 'View', 'Share / Create'],
    ['Menú', 'Tab', 'Start', 'Options']
  ], 'Para activar el mando, pulsa un botón con la ventana del juego en primer plano.'],
  ['Combate', [
    ['Elegir acción', '1–8', 'Cruceta + A', 'Cruceta + ✕'],
    ['Cambiar objetivo', '← / →', 'LB / RB', 'L1 / R1'],
    ['Confirmar objetivo', 'Enter / Espacio', 'A', '✕'],
    ['Volver', 'Esc', 'B', '○'],
    ['Ver ficha', 'V', 'Y', '△'],
    ['Cambiar poder', 'X', 'X', '□'],
    ['Leer tus mejoras', 'Z', 'View', 'Share / Create']
  ], 'En los menús, usa la cruceta para moverte y A o ✕ para confirmar. Vuelve con B o ○.']
];

export async function controles(ui) {
  let i = 0;
  for (;;) {
    const [titulo, filas, ayuda] = paginas[i];
    const tabla = filas.map(([accion, ...botones]) =>
      `<tr><th scope="row">${accion}</th>${botones.map(b => `<td>${b}</td>`).join('')}</tr>`).join('');
    const v = await ui.modal(`<h2>Controles · ${titulo}</h2>
      <table aria-label="${titulo}"><thead><tr><th>Acción</th><th>Teclado</th><th>Xbox</th><th>PlayStation</th></tr></thead>
      <tbody>${tabla}</tbody></table><p>${ayuda}</p>
      <button class="go" data-v="otra" data-k="1" data-enter>Ver ${paginas[1-i][0].toLowerCase()}</button>
      <button class="lnk" data-v="volver" data-k="Escape">Volver a ajustes</button>`, 0, 'controles');
    if (v !== 'otra') return;
    i = 1 - i;
  }
}
