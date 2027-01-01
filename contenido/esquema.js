// Modelo de datos de un paquete de contenido. Es la única definición: la usan el validador, el cargador, el CSV y el editor.
// Cada tabla vive en un archivo del paquete, tiene "id" único y se une a las demás por claves foráneas (fk).
// opcional: el paquete puede no traer la tabla. Columna: t tipo (id, texto, num, ent, bool, json), ob obligatoria, fk tabla a la que apunta, en valores posibles, min / max, def valor por defecto.
const id = { t: 'id', ob: 1 }, fk = (tabla, ob) => ({ t: 'id', fk: tabla, ob }), txt = { t: 'texto' }, json = { t: 'json' }, ent = { t: 'ent', min: 0 }, num = { t: 'num' }, pct = { ...num, max: 100, min: 0 };
export const VERSION_ESQUEMA = 1;
const STATS5 = ['attack', 'defense', 'sp_attack', 'sp_defense', 'speed'];
// Dónde puede aparecer un objeto (items.weights). found: solo las bolas, en cofres, alijos y premios
export const LUGARES = { treasure: 'tesoro', trainer: 'entrenador', pots: 'vasijas', shop: 'tienda', found: 'hallazgo' };
// Rareza de un objeto para equipar, de la que más sale a la que menos. Con qué probabilidad, en roguelike/objetos.json
export const RAREZAS = ['comun', 'poco_comun', 'raro', 'epico', 'legendario'];
// Precio en caramelos de un desbloqueo. Las filas de antes pedían además un nivel de especie (species_level): se cobra multiplicado
export const caramelos = f => (f.points ?? 1) * (f.species_level || 1);
// Cómo aparece una criatura por el mapa (creatures.appears) y su nombre en el juego (criatura.sale)
export const SALE = { wild: 'salvaje', rival: 'rival', never: 'nunca' };
export const TABLAS = {
  creatures: { entidad: 'Creature', archivo: 'creatures', col: { id, number: { ...ent, ob: 1 }, status: { t: 'texto', en: ['ready', 'draft'], def: 'ready' }, name: txt, description: txt, rarity: { ...txt, def: 'comun' }, basic_type_id: fk('types'), floats: { t: 'bool' }, flees_at_round: ent, traits: json, capture_rate: pct, capture_rate_low: pct, last_light_rate: pct, weight: { ...num, min: 0 }, variant_of: fk('creatures'), appears: { ...txt, en: Object.keys(SALE), def: 'wild' } } },
  creature_stats: { entidad: 'CreatureStats', archivo: 'creatures', col: { id, creature_id: fk('creatures', 1), form_id: fk('creature_forms'), hp: { ...num, min: 1, ob: 1 }, attack: { ...num, min: 1, ob: 1 }, defense: { ...num, min: 1, ob: 1 }, sp_attack: { ...num, min: 1, ob: 1 }, sp_defense: { ...num, min: 1, ob: 1 }, speed: { ...num, min: 1, ob: 1 } }, unica: ['creature_id', 'form_id'] },
  creature_types: { entidad: 'CreatureTypes', archivo: 'creatures', col: { id, creature_id: fk('creatures', 1), form_id: fk('creature_forms'), type_id: fk('types', 1), slot: { ...ent, def: 1 } }, unica: ['creature_id', 'form_id', 'type_id'] },
  creature_forms: { entidad: 'CreatureForm', archivo: 'creatures', opcional: 1, col: { id, creature_id: fk('creatures', 1), name: { ...txt, ob: 1 }, description: txt } },
  creature_encounters: { entidad: 'CreatureEncounter', archivo: 'creatures', opcional: 1, col: { id, creature_id: fk('creatures', 1), zone_id: { ...txt, ob: 1 }, weight: { ...num, min: 0, ob: 1 } }, unica: ['creature_id', 'zone_id'] },
  types: { entidad: 'Type', archivo: 'types', col: { id, name: { ...txt, ob: 1 }, color: txt, icon: json } },
  type_effectiveness: { entidad: 'TypeEffectiveness', archivo: 'types', col: { id, attacking_type_id: fk('types', 1), defending_type_id: fk('types', 1), multiplier: { ...num, min: 0, ob: 1 } }, unica: ['attacking_type_id', 'defending_type_id'] },
  moves: { entidad: 'Move', archivo: 'moves', col: { id, name: { ...txt, ob: 1 }, description: txt, type_id: fk('types'), category: { ...txt, ob: 1, en: ['physical', 'special', 'status'] }, power: { ...num, min: 0 }, accuracy: { ...num, min: 1, max: 100 }, pp: { ...ent, min: 1 }, priority: { t: 'ent', def: 0 }, target: { ...txt, ob: 1, en: ['opponent', 'all_opponents', 'random_opponent', 'self', 'all_allies'] }, charge_cost: { ...json, def: 0 }, ai: json } },
  move_effects: { entidad: 'MoveEffect', archivo: 'moves', col: { id, move_id: fk('moves', 1), order: { ...ent, ob: 1 }, effect: { ...txt, ob: 1 }, phase: { ...txt, en: ['use', 'hit', 'after'], def: 'use' }, target: { ...txt, en: ['self', 'target', 'all_allies', 'other_ally'] }, chance: { ...num, min: 0, max: 1 }, conditions: json, params: json } },
  status_conditions: { entidad: 'StatusCondition', archivo: 'moves', col: { id, name: { ...txt, ob: 1 }, scope: { ...txt, en: ['creature', 'field'], def: 'creature' }, duration: { ...json, ob: 1 }, reapply: { ...txt, en: ['renew', 'ignore'], def: 'renew' }, tick: json, modifiers: json, skip_chance: { ...num, min: 0, max: 1 }, redirects: { t: 'bool' }, helps_capture: { t: 'bool' }, beneficial: { t: 'bool' }, group: txt, immune_types: json, cure_chance: { ...num, min: 0, max: 1 }, cured_by_hit: { t: 'bool' }, cured_by_types: json, blocks_category: { ...txt, en: ['physical', 'special', 'status'] }, no_switch: { t: 'bool' }, guards: json, self_hit: json, boosts: json, display: json } },
  abilities: { entidad: 'Ability', archivo: 'abilities', col: { id, name: { ...txt, ob: 1 }, description: txt, effects: { ...json, ob: 1 } } },
  creature_abilities: { entidad: 'CreatureAbility', archivo: 'abilities', col: { id, creature_id: fk('creatures', 1), form_id: fk('creature_forms'), ability_id: fk('abilities', 1), slot: { ...txt, en: ['natural', 'unlock'], def: 'natural' }, species_level: ent, points: ent }, unica: ['creature_id', 'form_id', 'ability_id', 'slot'] },
  learnsets: { entidad: 'Learnset', archivo: 'learnsets', col: { id, creature_id: fk('creatures', 1), form_id: fk('creature_forms'), move_id: fk('moves', 1), acquisition_method: { ...txt, ob: 1 }, acquisition_level: ent, content_version: txt, additional_conditions: json }, unica: ['creature_id', 'form_id', 'move_id', 'acquisition_method', 'content_version'] },
  evolutions: { entidad: 'Evolution', archivo: 'evolutions', col: { id, from_creature_id: fk('creatures', 1), to_creature_id: fk('creatures', 1), order: { ...ent, def: 1 } }, unica: ['from_creature_id', 'to_creature_id'] },
  evolution_conditions: { entidad: 'EvolutionCondition', archivo: 'evolutions', col: { id, evolution_id: fk('evolutions', 1), kind: { ...txt, ob: 1 }, value: { ...json, ob: 1 } } },
  natures: { entidad: 'Nature', archivo: 'natures', opcional: 1, col: { id, name: { ...txt, ob: 1 }, raises: { ...txt, en: STATS5 }, lowers: { ...txt, en: STATS5 } } },
  items: { entidad: 'Item', archivo: 'items', opcional: 1, col: { id, name: { ...txt, ob: 1 }, description: txt, price: { ...ent, def: 0 }, icon: txt, where: { ...txt, en: ['battle', 'outside'] }, whole_team: { t: 'bool' }, heal: { ...num, min: 0 }, heal_fraction: { ...num, min: 0, max: 1 }, revive: { ...num, min: 0, max: 1 }, cures: json, charge: ent, cheers: { t: 'bool' }, levels: ent, changes_nature: { t: 'bool' }, evolves: { t: 'bool' }, teaches: { t: 'bool' }, reveals_map: { t: 'bool' }, held: json, rarity: { ...txt, en: RAREZAS }, needs: json, weights: json, capture_power: { ...num, min: 0 }, capture_always: { t: 'bool' }, from_floor: { ...ent, def: 1 }, colors: json } },
  assets: { entidad: 'Asset', archivo: 'assets', col: { id, role: { ...txt, ob: 1 }, path: txt, creature_id: fk('creatures'), form_id: fk('creature_forms'), move_id: fk('moves'), variant: txt, frames: json, fallback_asset_id: fk('assets'), meta: json } }
};
export const ARCHIVOS = ['creatures', 'moves', 'types', 'abilities', 'learnsets', 'evolutions', 'assets', 'natures', 'items'];
// Estos dos pueden faltar en un paquete: entonces se usan los del juego
export const OPCIONALES = ['natures', 'items'];
export const tablasDe = archivo => Object.keys(TABLAS).filter(t => TABLAS[t].archivo === archivo);
export const vacias = () => Object.fromEntries(Object.keys(TABLAS).map(t => [t, []]));

// Texto de un archivo del paquete: una fila por línea, sin las columnas vacías, para que se lea y se compare bien
const J = JSON.stringify, fila = (t, r) => '{ ' + Object.keys(TABLAS[t].col).filter(k => r[k] !== undefined && r[k] !== null && r[k] !== '' && !(k in TABLAS[t].col && TABLAS[t].col[k].def === r[k])).map(k => `${J(k)}: ${J(r[k])}`).join(', ') + ' }';
export const escribeArchivo = (archivo, tablas) => `{\n  "schema_version": ${VERSION_ESQUEMA},\n` + tablasDe(archivo).map(t => `  ${J(t)}: ` + (tablas[t]?.length ? `[\n${tablas[t].map(r => '    ' + fila(t, r)).join(',\n')}\n  ]` : '[]')).join(',\n') + '\n}\n';
