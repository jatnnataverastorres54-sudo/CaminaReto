// Opciones del avatar y la forma de correr. Sin nada del teléfono, para poder probarlo.

export const OPCIONES = {
  piel: ['#F6D3B0', '#E8B98A', '#C68642', '#A9714B', '#7A4A2B', '#4E2E1E'],
  peinado: [['corto', 'Corto'], ['largo', 'Cola'], ['rizado', 'Rizado'], ['rapado', 'Rapado']],
  pelo: ['#14100E', '#2B1B12', '#7A4A24', '#D9A441', '#A8431F', '#9A9A9A'],
  ojos: ['#2A1A10', '#5A3A22', '#4F7A3A', '#3B6FA8', '#9A6A24'],
  cuerpo: [['delgado', 'Delgado'], ['medio', 'Medio'], ['grueso', 'Grueso']],
  color: ['#1F7A4D', '#2F5D9E', '#A63A17', '#6B3FA0', '#7A5200', '#1C2B24'],
};

// Quien no ha elegido recibe siempre el mismo color de camiseta, según su identificador.
export function avatarDe(guardado, id = '') {
  const suma = [...id].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  return {
    piel: '#C68642',
    peinado: 'corto',
    pelo: '#2B1B12',
    ojos: '#5A3A22',
    cuerpo: 'medio',
    color: OPCIONES.color[suma % OPCIONES.color.length],
    ...guardado,
  };
}

// Valor entre puntos repartidos por igual a lo largo de una zancada (fase de 0 a 1).
function entre(puntos, fase) {
  const posicion = (((fase % 1) + 1) % 1) * (puntos.length - 1);
  const i = Math.floor(posicion);
  return puntos[i] + (puntos[Math.min(i + 1, puntos.length - 1)] - puntos[i]) * (posicion - i);
}

export function angulos(fase) {
  return {
    muslo: entre([-42, -6, 32, -14, -42], fase),
    rodilla: entre([18, 24, 48, 108, 18], fase),
    hombro: entre([42, -48, 42], fase),
  };
}
