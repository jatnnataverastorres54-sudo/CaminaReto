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

// Fecha del teléfono como la guarda la base de datos: AAAA-MM-DD.
export function fechaTexto(fecha) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

// La semana actual y, el lunes antes de las 12:00, también la anterior (aún se puede sincronizar).
export function diasASincronizar(ahora) {
  const actual = diasDeLaSemana(ahora);
  if (ahora.getDay() !== 1 || ahora.getHours() >= 12) return actual;
  const domingoPasado = new Date(inicioDeSemana(ahora).getTime() - 1);
  return [...diasDeLaSemana(domingoPasado), ...actual];
}

// Solo se guarda un día si tiene más pasos que lo ya guardado. Así un dato a medias
// (el iPhone borra lo de hace más de 7 días) no pisa uno completo, y no se guardan ceros.
export function porGuardar(dias, guardados, usuarioId) {
  const anterior = new Map(guardados.map((g) => [g.fecha, g.pasos]));
  return dias
    .map((d) => ({ usuario_id: usuarioId, fecha: fechaTexto(d.inicio), pasos: Math.min(d.pasos, 100000) }))
    .filter((fila) => fila.pasos > (anterior.get(fila.fecha) ?? 0));
}
