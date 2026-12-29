// OJO, DESTRIPA: aquí están los secretos escondidos del juego. Si quieres descubrirlos jugando, no sigas leyendo.
// Reglas y textos, sin DOM ni gráficos. Lo que se ve y cuándo salta cada uno, en interfaz/rarezas.js.
// Lo descubierto vive en meta.rarezas: { id: fecha }. "pista" es lo que enseña la estela del Refugio mientras no lo tienes; "fecha", que solo sale ciertos días y no cuenta para completar la lista.
export const RAREZAS = [
  { id: 'clave', nombre: 'La clave de siempre', pista: 'Los mandos de antes se sabían un truco. Tus dedos aún lo recuerdan.' },
  { id: 'palabra', nombre: 'La palabra hueca', pista: 'Una palabra mágica de cinco letras, la más vieja de las cuevas. Se escribe, no se dice.' },
  { id: 'nombres', nombre: 'Viejos conocidos', pista: 'Hay nombres que aquí abajo ya conocen. Los de los mitos, sobre todo.' },
  { id: 'motes', nombre: 'Nombre y figura', pista: 'Un mote puede dejar a una criatura del revés. Literalmente.' },
  { id: 'mimos', nombre: 'Sí, se puede acariciar', pista: 'Quien camina contigo también agradece un gesto. O varios.' },
  { id: 'siesta', nombre: 'La siesta', pista: 'Si tú no tienes prisa, ellas tampoco.' },
  { id: 'mareo', nombre: 'Peonza', pista: 'Dar vueltas no lleva a ninguna parte. Insiste.' },
  { id: 'vasijas', nombre: 'Enemigo de la cerámica', pista: 'El gremio de alfareros lleva la cuenta.' },
  { id: 'ocupada', nombre: 'Vasija ocupada', pista: 'Alguna vasija no está vacía. Llama antes.' },
  { id: 'tendero', nombre: 'Se mira, no se toca', pista: 'En la tienda no gustan los golpes de vara.' },
  { id: 'respuesta', nombre: 'La respuesta', pista: 'Lleva encima la cantidad exacta de ceniza. Ya sabes cuál.' },
  { id: 'espejo', nombre: 'El otro lado', pista: 'Mírate en el espejo hasta que se canse de ti.' },
  { id: 'ojos', nombre: 'Alguien espera', pista: 'El título también se aburre cuando no tocas nada.' },
  { id: 'visita', nombre: 'La visita', pista: 'A veces, en una sala ya tranquila, hay una sombra de más.' },
  { id: 'fiesta', nombre: 'La sala que no existe', pista: 'Tras algunos muros huecos no hay tesoro. Hay ambiente.' },
  { id: 'bajadas', nombre: 'Cliente habitual', pista: 'Baja muchas veces. El Refugio te lo reconocerá.' },
  { id: 'consola', nombre: 'Detrás del decorado', pista: 'Hay una nota para quien mira por detrás del juego.' },
  { id: 'camara', nombre: 'La cámara del código cero', pista: 'Camino de las ocho medallas hay muros que suenan a hueco. Quédate quieto y escucha.' },
  { id: 'clima', nombre: 'La armonía del clima', pista: 'Tres grietas respiran: una, frío; otra, chispas; otra, fuego. Cuéntalas en orden.' },
  { id: 'nieve', nombre: 'Nieva bajo tierra', pista: 'Ven a verlo en Navidad.', fecha: 1 },
  { id: 'inocentes', nombre: '¡Inocente!', pista: 'Hay un día al año en que no hay que fiarse de nadie.', fecha: 1 },
  { id: 'difuntos', nombre: 'Noche de difuntos', pista: 'Cuando se encienden las calabazas.', fecha: 1 },
  { id: 'martes', nombre: 'Ni te cases ni te embarques', pista: 'Baja en un día de mala suerte.', fecha: 1 },
  { id: 'madrugada', nombre: 'Las tres de la mañana', pista: 'Deberías estar durmiendo.', fecha: 1 }
];
export const rareza = id => RAREZAS.find(r => r.id === id);
// Apunta una. Devuelve true solo la primera vez
export function descubre(meta, id, ahora = Date.now()) { if (!rareza(id) || meta.rarezas?.[id]) return false; (meta.rarezas ||= {})[id] = ahora; return true; }
export const completas = meta => RAREZAS.every(r => r.fecha || meta.rarezas?.[r.id]);

const llano = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
// Nombres de personaje que ya conocen aquí abajo. "vista" enseña qué hay en las salas de la primera planta
const NOMBRES = {
  umbral: { texto: 'Ese nombre ya tiene dueño. Y te está mirando.' }, noveno: { texto: 'Qué curioso. El del laboratorio también se llama así.' }, nadie: { texto: 'Nadie ha bajado. Nadie volverá.' },
  teseo: { texto: 'Alguien te ha dejado un hilo atado a la entrada.', vista: 1 }, ariadna: { texto: 'Esta vez el hilo te lo quedas tú.', vista: 1 }, dedalo: { texto: '¿No te acuerdas? Esto lo construiste tú.', vista: 1 },
  orfeo: { texto: 'Baja tranquilo, pero no mires atrás.' }, euridice: { texto: 'Viene a por ti. Que no mire atrás.' }, icaro: { texto: 'Ojo con acercarte mucho a la luz.' }, caronte: { texto: 'Hoy el viaje lo pagas tú.' },
  minotauro: { texto: 'Bienvenido a casa.' }, cerbero: { texto: '¿Quién es la mejor criatura? Las tres cabezas lo son.' }, pandora: { texto: 'Por favor, no abras todos los cofres.' }, zagreo: { texto: 'Tu padre dice que hoy tampoco sales.' },
  isaac: { texto: 'Otra vez en el sótano. Que no se entere tu madre.' }, picaro: { texto: 'De ti viene el nombre de todo esto.' }
};
export const saludo = nombre => { const k = llano(nombre); return Object.hasOwn(NOMBRES, k) ? NOMBRES[k] : null; };
// Motes de criatura que cambian cómo se la ve. Solo es dibujo: sus cifras no cambian
const MOTES = { 'patas arriba': 'reves', 'del reves': 'reves', 'boca abajo': 'reves', murcielago: 'reves', arcoiris: 'color', 'arco iris': 'color', gigante: 'grande', titan: 'grande', pulga: 'mini', miniatura: 'mini', sombra: 'negra' };
export const figura = mote => { const k = mote ? llano(mote) : ''; return Object.hasOwn(MOTES, k) ? MOTES[k] : null; };

// Secuencias de teclas. pulsa(tecla) devuelve el id de la que se acaba de completar, o null
const SECUENCIAS = { clave: ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], palabra: [...'xyzzy'] };
export function oyente() { let L = []; return k => { L = [...L, k].slice(-10); for (const [id, S] of Object.entries(SECUENCIAS)) if (S.every((t, i) => L[L.length - S.length + i] === t)) { L = []; return id; } return null; }; }

// Lo que tiene de especial un momento: lista de ids
export function delDia(f = new Date()) {
  const d = f.getDate(), m = f.getMonth() + 1, L = [];
  if (m === 12 && d >= 24 || m === 1 && d <= 6) L.push('nieve'); if (m === 12 && d === 28) L.push('inocentes'); if (m === 10 && d === 31 || m === 11 && d <= 2) L.push('difuntos');
  if (d === 13 && (f.getDay() === 2 || f.getDay() === 5)) L.push('martes'); if (f.getHours() === 3) L.push('madrugada'); return L;
}
// Partidas jugadas que el Refugio celebra. visto: la última celebrada. Devuelve la más alta que toque, o null
const BAJADAS = [[10, 'Diez bajadas. Ya te sabes los escalones.'], [25, 'Veinticinco bajadas. Hemos puesto una silla con tu nombre.'], [50, 'Cincuenta bajadas. La silla ya cojea.'], [100, 'Cien bajadas. Ahora es la ciudad la que te visita a ti.'], [250, 'Doscientas cincuenta. ¿Todo bien en casa?']];
export const bajadas = (n, visto = 0) => { const q = BAJADAS.filter(([k]) => n >= k).pop(); return q && q[0] > visto ? { n: q[0], texto: q[1] } : null; };
export const VASIJAS = 100, RESPUESTA = 42;
export const AZAR = { ocupada: 1 / 45, visita: .05, visitaMartes: .3, fiesta: .16 };
export const FRASES = {
  ocupada: ['¡Ocupado!', '¡Eh! Que aquí vive alguien', '¿Nadie llama a la puerta?', 'Otra vez sin casa'], aburrida: ['¿Nos vamos?', '…', '¿Se ha quedado la partida colgada?', 'Yo vigilo. Tú tranqui', '¿Falta mucho?'], tendero: ['Eh, se mira, no se toca.', '¿También golpeas así en tu casa?', 'Lo que rompas, lo pagas.', 'Que te estoy viendo.', 'Toma, y deja la pared en paz.']
};
