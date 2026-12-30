import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FRASES } from '../src/frases.js';
import { ponerIdioma, t } from '../src/idioma.js';
import { INGLES } from '../src/ingles.js';
import { PREGUNTAS } from '../src/preguntas.js';
import { etiqueta, rangoSemana } from '../src/calculos.js';

test('cada texto que pasa por t() tiene su inglés', () => {
  const archivos = ['App.js', ...readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => 'src/' + f)];
  const faltan = new Set();
  for (const archivo of archivos) {
    for (const llamada of readFileSync(archivo, 'utf8').matchAll(/\bt\(([^()]*(?:\([^()]*\)[^()]*)*)/g)) {
      // Todos los textos del primer argumento, incluidos los de "condición ? 'a' : 'b'".
      const primero = llamada[1].split(/,\s*\{/)[0];
      for (const [, , texto] of primero.matchAll(/(?<![=!]== )(['"])((?:(?!\1).)*)\1/g)) if (!(texto in INGLES)) faltan.add(texto);
    }
  }
  for (const texto of [...FRASES, ...PREGUNTAS.flat()]) if (!(texto in INGLES)) faltan.add(texto);
  for (const f of readdirSync('supabase').filter((f) => f.endsWith('.sql')))
    for (const [, texto] of readFileSync('supabase/' + f, 'utf8').matchAll(/raise exception '([^']*)'/g)) if (!(texto in INGLES)) faltan.add(texto);
  assert.deepEqual([...faltan], []);
});

test('cambia de idioma y rellena los huecos', () => {
  ponerIdioma('en');
  assert.equal(t('Quedan {n} días', { n: 3 }), '3 days left');
  assert.equal(rangoSemana('2026-12-28'), 'Dec 28 to Jan 3');
  assert.equal(etiqueta([{ usuario_id: 'a', pasos: 5, puesto: 2 }, { usuario_id: 'b', pasos: 9, puesto: 1 }], [], 'a').texto, "You're #2");
  ponerIdioma('es');
  assert.equal(t('Quedan {n} días', { n: 3 }), 'Quedan 3 días');
});
