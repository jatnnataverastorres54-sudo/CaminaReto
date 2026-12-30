// Español o inglés. Los textos se escriben en español y aquí se buscan en inglés.
// Sin nada del teléfono, para poder probarlo.
import { INGLES } from './ingles.js';

let actual = 'es';

export const idioma = () => actual;

export function ponerIdioma(nuevo) {
  actual = nuevo === 'en' ? 'en' : 'es';
}

// t('Quedan {n} días', { n: 3 })
export function t(texto, valores) {
  const base = actual === 'en' ? (INGLES[texto] ?? texto) : texto;
  return valores ? base.replace(/\{(\w+)\}/g, (hueco, clave) => valores[clave] ?? hueco) : base;
}
