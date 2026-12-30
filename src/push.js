// Android: registra este teléfono para recibir avisos con la app cerrada.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { idioma, t } from './idioma';
import { supabase } from './supabase';

let registrado = null;

export async function registrarTelefono() {
  if (Platform.OS !== 'android') return;
  // Canal aparte y de importancia alta: suena y aparece arriba de la pantalla.
  await Notifications.setNotificationChannelAsync('avisos', {
    name: t('Avisos'),
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 300, 150, 300],
  });
  if (!(await Notifications.requestPermissionsAsync()).granted) return;
  const { data: token } = await Notifications.getDevicePushTokenAsync();
  const { error } = await supabase.rpc('guardar_telefono', { p_token: token, p_idioma: idioma() });
  if (!error) registrado = token;
}

// Antes de cerrar sesión, para que no le lleguen avisos a la cuenta que salió.
export async function olvidarTelefono() {
  if (!registrado) return;
  await supabase.rpc('borrar_telefono', { p_token: registrado });
  registrado = null;
}
