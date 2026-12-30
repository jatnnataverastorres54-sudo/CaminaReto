// Notificaciones locales: las programa el propio teléfono, sin servidor.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { avisosDelReto, teAcabanDePasar, vanDelante } from './calculos';
import { leerPullas, leerSemana, nombreDe } from './datos';
import { FRASES } from './frases';

const CANAL = 'reto';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function prepararAvisos(grupos) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Reto', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const permiso = await Notifications.requestPermissionsAsync();
  if (!permiso.granted) return;

  // Se reprograman cada vez que cambian los grupos. Con el mismo identificador no se duplican,
  // y si dos grupos terminan el mismo día sale un solo aviso.
  const textos = {
    ultimo: ['Último día del reto', 'Hoy se define quién invita. ¡A caminar!'],
    resultado: ['Ya hay resultado', 'Abre Pasly para ver quién invita.'],
  };
  const pendientes = {};
  for (const grupo of grupos) {
    const { semana } = await leerSemana(grupo.id);
    for (const aviso of avisosDelReto(semana.inicio, semana.dias ?? 7, new Date())) {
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
    await avisarFrases(grupo, semana.id, usuarioId).catch(() => {});
    if (!nuevos.length) continue;

    const nombres = nuevos.map((id) => nombreDe(grupo, id, usuarioId)).join(' y ');
    await Notifications.scheduleNotificationAsync({
      content: { title: `¡${nombres} te ${nuevos.length > 1 ? 'pasaron' : 'pasó'}!`, body: `En ${grupo.nombre}. Muévete.` },
      trigger: Platform.OS === 'android' ? { channelId: CANAL } : null,
    });
  }
}

// Avisa de las frases que te han mandado y aún no habías visto.
async function avisarFrases(grupo, semanaId, usuarioId) {
  const mias = (await leerPullas(semanaId)).filter((p) => p.para_id === usuarioId);
  const clave = `frases:${usuarioId}:${semanaId}`;
  const vistas = JSON.parse((await AsyncStorage.getItem(clave)) ?? '[]');
  const marca = (p) => `${p.de_id}:${p.fecha}:${p.frase}`;
  const nuevas = mias.filter((p) => !vistas.includes(marca(p)));
  if (!nuevas.length) return;
  await AsyncStorage.setItem(clave, JSON.stringify(mias.map(marca)));
  for (const p of nuevas) {
    await Notifications.scheduleNotificationAsync({
      content: { title: `${nombreDe(grupo, p.de_id, usuarioId)} en ${grupo.nombre}`, body: FRASES[p.frase] },
      trigger: Platform.OS === 'android' ? { channelId: CANAL } : null,
    });
  }
}
