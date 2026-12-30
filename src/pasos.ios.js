// iPhone: sensor de movimiento (CoreMotion). Solo guarda los últimos 7 días.
import { t } from './idioma';
import { Pedometer } from 'expo-sensors';

export const FUENTE = 'Sensor de movimiento del iPhone';

export async function leerDias({ dias, pedirPermiso }) {
  if (!(await Pedometer.isAvailableAsync())) {
    throw new Error(t('Este iPhone no puede contar pasos.'));
  }

  let permiso = await Pedometer.getPermissionsAsync();
  if (!permiso.granted && pedirPermiso) {
    permiso = await Pedometer.requestPermissionsAsync();
  }
  if (!permiso.granted) {
    throw new Error(t('Falta el permiso. Actívalo en Ajustes > Pasly > Movimiento y actividad física.'));
  }

  return Promise.all(
    dias.map(async ({ inicio, fin }) => {
      const { steps } = await Pedometer.getStepCountAsync(inicio, fin);
      return { inicio, pasos: steps, manuales: 0 };
    })
  );
}
