// Ningún archivo usa una función de otro módulo sin importarla. El navegador no avisa hasta que se llega a esa línea, y las pruebas sin pantalla no pasan por ahí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url)), CARPETAS = ['audio', 'combate', 'contenido', 'criaturas', 'entrenadores', 'escenario', 'interfaz', 'motor', 'nucleo', 'refugio', 'render', 'roguelike'];
const archivos = d => readdirSync(raiz + d).flatMap(n => statSync(`${raiz}${d}/${n}`).isDirectory() ? archivos(`${d}/${n}`) : /\.js$/.test(n) ? [`${d}/${n}`] : []), existe = d => { try { return statSync(raiz + d).isDirectory(); } catch { return false; } };
// Fuera comentarios y textos, que nombran de todo. Lo que va dentro de ${} se queda
const limpio = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
test('todo lo que se llama de otro módulo está importado', () => {
  const F = CARPETAS.filter(existe).flatMap(archivos).filter(f => !f.endsWith('umbral-audio.js')), T = Object.fromEntries(F.map(f => [f, limpio(readFileSync(raiz + f, 'utf8'))])), X = new Map();
  for (const f of F) for (const m of T[f].matchAll(/export (?:async )?(?:const|let|function|class)\s+([\w$]+)/g)) if (m[1].length > 3) X.set(m[1], f);
  const mal = []; for (const f of F) {
    const t = T[f], usa = new Set([...t.matchAll(/(?<![.\w$'"-])([A-Za-z_$][\w$]*)\(/g)].map(m => m[1])); for (const n of usa) {
      if (!X.has(n) || X.get(n) === f) continue; const q = n.replace(/\$/g, '\\$'); // lo que el archivo declara, importa o recibe con ese nombre
      if (new RegExp(`function\\s*[\\w$]*\\([^)]*\\b${q}\\b|import[^;]*?[\\s{,]${q}[\\s},][^;]*?from|(?:const|let|var|function|class)\\s+${q}\\b|(?:const|let)[^;]*?[,{]\\s*${q}\\s*[=,}]|[(,{]\\s*${q}\\s*(?:=[^>]|[,)}])[^;]*?=>|(?:^|[\\s,{])(?:async\\s+)?${q}\\s*\\([^()]*(?:\\([^()]*\\)[^()]*)*\\)\\s*\\{`, 'm').test(t)) continue; mal.push(`${f}: ${n} (de ${X.get(n)})`);
    }
  } assert.deepEqual(mal, []);
});
