// Android: Health Connect.
import { t } from './idioma';
import {
  SdkAvailabilityStatus,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  readRecords,
  requestPermission,
} from 'react-native-health-connect';
import { sumarPorDia } from './calculos';

export const FUENTE = 'Health Connect';

const tienePasos = (permisos) =>
  permisos.some((p) => p.recordType === 'Steps' && p.accessType === 'read');

export async function leerDias({ dias, pedirPermiso }) {
  if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE) {
    throw new Error(t('Instala o actualiza Health Connect desde Play Store y vuelve a intentarlo.'));
  }
  await initialize();

  let permisos = await getGrantedPermissions();
  if (!tienePasos(permisos) && pedirPermiso) {
    permisos = await requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
  }
  if (!tienePasos(permisos)) {
    throw new Error(t('Falta el permiso. Actívalo en Ajustes > Health Connect > Permisos de apps > Pasly.'));
  }

  const registros = [];
  let pageToken;
  do {
    const pagina = await readRecords('Steps', {
      timeRangeFilter: {
        operator: 'between',
        startTime: dias[0].inicio.toISOString(),
        endTime: dias[dias.length - 1].fin.toISOString(),
      },
      pageToken,
    });
    registros.push(...pagina.records);
    pageToken = pagina.pageToken;
  } while (pageToken);

  return sumarPorDia(registros, dias);
}
