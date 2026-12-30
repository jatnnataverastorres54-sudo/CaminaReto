// Notificaciones locales: las programa el propio teléfono, sin servidor.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { proximoDia, teAcabanDePasar, vanDelante } from './calculos';
import { leerSemana, nombreDe } from './datos';

const CANAL = 'reto';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function prepararAvisos() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Reto', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const permiso = await Notifications.requestPermissionsAsync();
  if (!permiso.granted) return;

  // Se reprograman cada vez que se abre la app, para no duplicarlos.
  await Notifications.cancelAllScheduledNotificationsAsync();
  const programar = (title, body, date) =>
    Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CANAL },
    });
  const ahora = new Date();
  await programar('Último día del reto', 'Hoy se define quién invita. ¡A caminar!', proximoDia(ahora, 0, 10));
  await programar('Ya hay resultado', 'Abre CaminaReto para ver quién invita.', proximoDia(ahora, 1, 13));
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

    const nombres = nuevos.map((id) => nombreDe(grupo, id, usuarioId)).join(' y ');
    await Notifications.scheduleNotificationAsync({
      content: { title: `¡${nombres} te ${nuevos.length > 1 ? 'pasaron' : 'pasó'}!`, body: `En ${grupo.nombre}. Muévete.` },
      trigger: Platform.OS === 'android' ? { channelId: CANAL } : null,
    });
  }
}
