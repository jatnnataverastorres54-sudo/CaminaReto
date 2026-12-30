// "¡Te retan!": sale a pantalla completa la primera vez que te llega un reto 2 contra 2.
import { t } from './idioma';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { equipo, leerDuelos, responderDuelo, teToca } from './retos';
import { mensajeDeError } from './errores';
import { color, letra } from './ui';

export default function Retado({ grupos, usuarioId, revisar, alContestar }) {
  const [reto, setReto] = useState(null);
  const [error, setError] = useState(null);
  const ocupado = useRef(false);
  const clave = `duelos:${usuarioId}`;

  useEffect(() => {
    if (reto || ocupado.current || !grupos?.length) return;
    ocupado.current = true;
    (async () => {
      const vistos = JSON.parse((await AsyncStorage.getItem(clave)) ?? '[]');
      for (const grupo of grupos) {
        const duelo = (await leerDuelos(grupo.id)).find((d) => teToca(d, usuarioId) && !vistos.includes(d.id));
        if (duelo) {
          setReto({ grupo, duelo });
          Vibration.vibrate([0, 300, 150, 300]);
          return;
        }
      }
    })()
      // Sin conexión o sin la tabla todavía: se vuelve a intentar en la próxima subida.
      .catch(() => {})
      .finally(() => {
        ocupado.current = false;
      });
  }, [reto, grupos, usuarioId, revisar, clave]);

  if (!reto) return null;
  const { grupo, duelo } = reto;

  async function cerrar() {
    const vistos = JSON.parse((await AsyncStorage.getItem(clave).catch(() => null)) ?? '[]');
    await AsyncStorage.setItem(clave, JSON.stringify([...vistos, duelo.id].slice(-50))).catch(() => {});
    setReto(null);
    setError(null);
  }

  async function responder(acepta) {
    try {
      await responderDuelo(duelo.id, acepta);
    } catch (e) {
      return setError(mensajeDeError(e));
    }
    await cerrar();
    alContestar(grupo.id);
  }

  return (
    <Modal animationType="fade" statusBarTranslucent onRequestClose={cerrar}>
      <View style={estilos.fondo}>
        <Text style={estilos.aviso}>{grupo.nombre.toUpperCase()}</Text>
        <Text style={estilos.titulo}>{t('⚔️ ¡Te retan!')}</Text>
        <View style={estilos.tarjeta}>
          <Text style={estilos.equipo}>{equipo(grupo, duelo.jugadores.slice(0, 2), usuarioId)}</Text>
          <Text style={estilos.contra}>{t('contra')}</Text>
          <Text style={estilos.equipo}>{equipo(grupo, duelo.jugadores.slice(2), usuarioId)}</Text>
          <Text style={estilos.detalle}>
            {t(duelo.dias === 1 ? '1 día' : duelo.dias === 3 ? '3 días' : '1 semana')} · {t('se apuesta: {apuesta}', { apuesta: duelo.apuesta })}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        {error && <Text style={estilos.error}>{error}</Text>}
        <Pressable accessibilityRole="button" onPress={() => responder(true)} style={estilos.boton}>
          <Text style={estilos.textoBoton}>{t('Acepto 💪')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => responder(false)} style={estilos.enlace}>
          <Text style={estilos.textoEnlace}>{t('Me da miedo 🐔')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={cerrar} style={estilos.enlace}>
          <Text style={[estilos.textoEnlace, { fontSize: 14 }]}>{t('Luego lo veo')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: color.azul, paddingHorizontal: 24, paddingTop: 64, paddingBottom: 34, gap: 14 },
  aviso: { fontFamily: letra.negra, fontSize: 15, letterSpacing: 2, color: '#FFD45C', textAlign: 'center' },
  titulo: { fontFamily: letra.negra, fontSize: 34, color: '#FFFFFF', textAlign: 'center' },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, gap: 10 },
  equipo: { fontFamily: letra.negra, fontSize: 22, color: color.texto, textAlign: 'center' },
  contra: { fontFamily: letra.negra, fontSize: 15, color: color.coralOscuro, textAlign: 'center' },
  detalle: { fontFamily: letra.extra, fontSize: 15, color: color.suave, textAlign: 'center' },
  error: { fontFamily: letra.extra, fontSize: 14, color: '#FFFFFF', textAlign: 'center' },
  boton: { height: 56, borderRadius: 18, backgroundColor: '#FFD45C', alignItems: 'center', justifyContent: 'center' },
  textoBoton: { fontFamily: letra.negra, fontSize: 19, color: color.texto },
  enlace: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  textoEnlace: { fontFamily: letra.negra, fontSize: 17, color: '#FFFFFF' },
});
