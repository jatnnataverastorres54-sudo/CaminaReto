// Notificaciones locales: las programa el propio teléfono, sin servidor.
import { t } from './idioma';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { avisosDelReto, teAcabanDePasar, vanDelante } from './calculos';
import { leerSemana, nombreDe } from './datos';

const CANAL = 'reto';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function prepararAvisos(grupos) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: t('Reto'), importance: Notifications.AndroidImportance.DEFAULT });
  }
  const permiso = await Notifications.requestPermissionsAsync();
  if (!permiso.granted) return;

  // Se reprograman cada vez que cambian los grupos. Con el mismo identificador no se duplican,
  // y si dos grupos terminan el mismo día sale un solo aviso.
  const textos = {
    ultimo: [t('Último día del reto'), t('Hoy se define quién invita. ¡A caminar!')],
    resultado: [t('Ya hay resultado'), t('Abre Pasly para ver quién invita.')],
  };
  const pendientes = {};
  for (const grupo of grupos) {
    const { semana } = await leerSemana(grupo.id);
    for (const aviso of avisosDelReto(semana.inicio, semana.dias ?? 7, new Date())) {
      if (Platform.OS === 'android' && aviso.tipo === 'resultado') continue;
      pendientes[`${aviso.tipo}-${aviso.fecha.getTime()}`] = aviso;
    }
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [identifier, { tipo, fecha }] of Object.entries(pendientes)) {
    const [title, body] = textos[tipo];
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fecha, channelId: CANAL },
    });
  }
}

// Compara con la última vez que miraste y avisa si alguien te pasó.
export async function avisarSiTePasaron(grupos, usuarioId) {
  for (const grupo of grupos) {
    const { semana, posiciones } = await leerSemana(grupo.id);
    const clave = `delante:${usuarioId}:${semana.id}`;
    const guardado = await AsyncStorage.getItem(clave);
    const delante = vanDelante(posiciones, usuarioId);
    const nuevos = teAcabanDePasar(guardado ? JSON.parse(guardado) : null, delante);
    await AsyncStorage.setItem(clave, JSON.stringify(delante));
    if (!nuevos.length) continue;

    const nombres = nuevos.map((id) => nombreDe(grupo, id, usuarioId)).join(t(' y '));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t(nuevos.length > 1 ? '¡{nombres} te pasaron!' : '¡{nombres} te pasó!', { nombres }),
        body: t('En {grupo}. Muévete.', { grupo: grupo.nombre }),
      },
      trigger: Platform.OS === 'android' ? { channelId: CANAL } : null,
    });
  }
}
