// Tabla de tipos: multiplica por cada tipo del que recibe. Los tipos y sus relaciones vienen del paquete.
export const crearTipos = D => ({
  mult: (tipo, tipos) => tipo ? tipos.reduce((m, t) => m * (D.tipos[tipo].contra[t] ?? 1), 1) : 1,
  // Tipo real de un movimiento: los que no traen tipo usan el básico de quien los lanza
  tipoDe: (c, a) => a.tipo === 'propio' ? c.tipoGolpe : a.tipo
});
