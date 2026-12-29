// iPhone: sensor de movimiento (CoreMotion). Solo guarda los últimos 7 días.
import { Pedometer } from 'expo-sensors';
import { diasDeLaSemana } from './calculos';

export const FUENTE = 'Sensor de movimiento del iPhone';

export async function leerSemana({ pedirPermiso }) {
  if (!(await Pedometer.isAvailableAsync())) {
    throw new Error('Este iPhone no puede contar pasos.');
  }

  let permiso = await Pedometer.getPermissionsAsync();
  if (!permiso.granted && pedirPermiso) {
    permiso = await Pedometer.requestPermissionsAsync();
  }
  if (!permiso.granted) {
    throw new Error('Falta el permiso. Actívalo en Ajustes > CaminaReto > Movimiento y actividad física.');
  }

  const dias = diasDeLaSemana(new Date());
  return Promise.all(
    dias.map(async ({ inicio, fin }) => {
      const { steps } = await Pedometer.getStepCountAsync(inicio, fin);
      return { inicio, pasos: steps, manuales: 0 };
    })
  );
}
