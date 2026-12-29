// Funciones sin nada del teléfono, para poder probarlas solas.

export const METODO_MANUAL = 3; // valor de Health Connect para "agregado a mano"

// Lunes a las 00:00 de la semana de `fecha`.
export function inicioDeSemana(fecha) {
  const desdeLunes = (fecha.getDay() + 6) % 7; // lunes = 0, domingo = 6
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - desdeLunes);
}

// Un tramo por día, desde el lunes hasta `ahora`.
export function diasDeLaSemana(ahora) {
  const lunes = inicioDeSemana(ahora);
  const dias = [];
  for (let i = 0; i < 7; i++) {
    const inicio = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i);
    if (inicio > ahora) break;
    const manana = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i + 1);
    dias.push({ inicio, fin: manana < ahora ? manana : ahora });
  }
  return dias;
}

// Suma los registros de Health Connect por día, sin los manuales.
// Si varias apps cuentan los mismos pasos (por ejemplo, el teléfono y el reloj),
// se toma la que tenga más ese día en vez de sumarlas, para no contarlos dos veces.
export function sumarPorDia(registros, dias) {
  return dias.map(({ inicio, fin }) => {
    const porApp = {};
    let manuales = 0;
    for (const registro of registros) {
      const momento = new Date(registro.startTime);
      if (momento < inicio || momento >= fin) continue;
      if (registro.metadata?.recordingMethod === METODO_MANUAL) {
        manuales += registro.count;
        continue;
      }
      const app = registro.metadata?.dataOrigin ?? 'desconocido';
      porApp[app] = (porApp[app] ?? 0) + registro.count;
    }
    return { inicio, pasos: Math.max(0, ...Object.values(porApp)), manuales };
  });
}
