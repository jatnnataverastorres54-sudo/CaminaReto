// La primera vez: explica para qué se pide cada permiso antes de que salga la ventana del teléfono.
import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { diasASincronizar } from '../calculos';
import { t } from '../idioma';
import { leerDias } from '../pasos';
import { Boton, Pantalla, Suave, Titulo, color, letra } from '../ui';

const PASOS = [
  {
    icono: '👟',
    titulo: 'Tus pasos',
    detalle: 'Pasly los lee solo para la competencia. No se pueden agregar a mano.',
    nota: Platform.OS === 'android'
      ? 'En Android se leen de Health Connect. Si usas Samsung Health o Google Fit, activa en ellas que compartan los pasos.'
      : 'En iPhone se leen del sensor de movimiento. Toca "Permitir" en la ventana que sale.',
    pedir: () => leerDias({ dias: diasASincronizar(new Date()), pedirPermiso: true }),
  },
  {
    icono: '🔔',
    titulo: 'Notificaciones',
    detalle: 'Para avisarte de burlas, retos, mensajes y cuando alguien te pase.',
    nota: null,
    pedir: async () => {
      // Android solo muestra la pregunta si ya existe un canal.
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('avisos', { name: t('Avisos'), importance: Notifications.AndroidImportance.HIGH });
      }
      await Notifications.requestPermissionsAsync();
    },
  },
];

export default function Permisos({ alTerminar }) {
  const [paso, setPaso] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const actual = PASOS[paso];

  async function continuar() {
    setOcupado(true);
    // Si dice que no, se sigue igual: la app lo vuelve a explicar donde haga falta.
    await actual.pedir().catch(() => {});
    setOcupado(false);
    if (paso + 1 < PASOS.length) setPaso(paso + 1);
    else alTerminar();
  }

  return (
    <Pantalla>
      <View style={estilos.centro}>
        <Text style={estilos.icono}>{actual.icono}</Text>
        <Titulo style={{ textAlign: 'center' }}>{t(actual.titulo)}</Titulo>
        <Text style={estilos.detalle}>{t(actual.detalle)}</Text>
        {actual.nota && <Suave style={{ textAlign: 'center' }}>{t(actual.nota)}</Suave>}
      </View>
      <Suave style={{ textAlign: 'center' }}>{t('Paso {n} de {total}', { n: paso + 1, total: PASOS.length })}</Suave>
      <Boton texto={t('Continuar')} onPress={continuar} ocupado={ocupado} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  icono: { fontSize: 72 },
  detalle: { fontFamily: letra.extra, fontSize: 18, color: color.texto, textAlign: 'center' },
});
