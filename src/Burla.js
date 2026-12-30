// La primera vez que ves una burla sale a pantalla completa. Después queda en la carrera.
import { t } from './idioma';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { avatarDe } from './avatar';
import { marcaDePulla, pullaSinVer, ventajaDelSiguiente } from './calculos';
import Corredor, { useZancada } from './Corredor';
import { leerPullas, leerSemana, nombreDe } from './datos';
import { FRASES } from './frases';
import { color, letra } from './ui';

function Muneco({ avatar }) {
  const fase = useZancada();
  return <Corredor avatar={avatar} fase={fase} ancho={180} />;
}

// El globo de la frase tiembla cada poco para que no pase desapercibido.
function Globo({ texto }) {
  const [giro] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const paso = (toValue) => Animated.timing(giro, { toValue, duration: 80, useNativeDriver: true });
    const temblor = Animated.loop(Animated.sequence([Animated.delay(1100), paso(-1), paso(1), paso(-1), paso(1), paso(0)]));
    temblor.start();
    return () => temblor.stop();
  }, [giro]);
  const rotate = giro.interpolate({ inputRange: [-1, 1], outputRange: ['-2.5deg', '2.5deg'] });
  return (
    <Animated.View style={[estilos.globo, { transform: [{ rotate }] }]}>
      <Text style={estilos.frase}>{texto}</Text>
    </Animated.View>
  );
}

// `revisar` cambia cada vez que se suben pasos: ahí se miran burlas nuevas.
export default function Burla({ grupos, usuarioId, revisar, alResponder, alMostrar }) {
  const [burla, setBurla] = useState(null);
  const ocupado = useRef(false);
  const clave = `frases:${usuarioId}`;

  useEffect(() => {
    if (burla || ocupado.current || !grupos?.length) return;
    ocupado.current = true;
    (async () => {
      const vistas = JSON.parse((await AsyncStorage.getItem(clave)) ?? '[]');
      for (const grupo of grupos) {
        const { semana, posiciones } = await leerSemana(grupo.id);
        const pulla = pullaSinVer(await leerPullas(semana.id), usuarioId, vistas);
        if (pulla) {
          setBurla({ grupo, pulla, ventaja: ventajaDelSiguiente(posiciones, usuarioId) });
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
  }, [burla, grupos, usuarioId, revisar, clave]);

  // Avisa si está en pantalla, para que no se le encime otro aviso.
  useEffect(() => {
    alMostrar(burla !== null);
  }, [burla, alMostrar]);

  if (!burla) return null;
  const { grupo, pulla, ventaja } = burla;
  const quien = nombreDe(grupo, pulla.de_id, usuarioId);
  const avatar = grupo.miembros.find((m) => m.usuario_id === pulla.de_id)?.perfiles?.avatar;

  async function cerrar(responder) {
    // Primero se anota como vista, para que no vuelva a salir.
    const vistas = JSON.parse((await AsyncStorage.getItem(clave).catch(() => null)) ?? '[]');
    await AsyncStorage.setItem(clave, JSON.stringify([...vistas, marcaDePulla(pulla)].slice(-100))).catch(() => {});
    setBurla(null);
    if (responder) alResponder(grupo.id);
  }

  return (
    <Modal animationType="fade" statusBarTranslucent onRequestClose={() => cerrar(false)}>
      <View style={estilos.fondo}>
        <Text style={estilos.aviso}>{t('¡TE HAN MANDADO UNA BURLA!')}</Text>
        <Text style={estilos.quien}>{t('{nombre} te dice:', { nombre: quien })}</Text>
        <Globo texto={pulla.texto ?? t(FRASES[pulla.frase])} />
        <View style={estilos.centro}>
          <Muneco avatar={avatarDe(avatar, pulla.de_id)} />
        </View>
        <Text style={estilos.detalle}>
          {grupo.nombre}
          {ventaja ? ` · ${t('vas de último por {n} pasos', { n: ventaja })}` : ''}
        </Text>
        <Pressable accessibilityRole="button" onPress={() => cerrar(true)} style={estilos.boton}>
          <Text style={estilos.textoBoton}>{t('Ya verás 😤')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => cerrar(false)} style={estilos.cerrar}>
          <Text style={estilos.textoCerrar}>{t('Cerrar')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: color.coralOscuro, alignItems: 'center', paddingHorizontal: 24, paddingTop: 64, paddingBottom: 34, gap: 14 },
  aviso: { fontFamily: letra.negra, fontSize: 15, letterSpacing: 2, color: '#FFD45C', textAlign: 'center' },
  quien: { fontFamily: letra.negra, fontSize: 28, color: '#FFFFFF', textAlign: 'center' },
  globo: { alignSelf: 'stretch', backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24 },
  frase: { fontFamily: letra.negra, fontSize: 26, color: color.texto, textAlign: 'center' },
  centro: { flex: 1, justifyContent: 'center' },
  detalle: { fontFamily: letra.extra, fontSize: 14, color: color.coral, textAlign: 'center' },
  boton: { alignSelf: 'stretch', height: 56, borderRadius: 18, backgroundColor: '#FFD45C', alignItems: 'center', justifyContent: 'center' },
  textoBoton: { fontFamily: letra.negra, fontSize: 19, color: color.texto },
  cerrar: { alignSelf: 'stretch', minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  textoCerrar: { fontFamily: letra.negra, fontSize: 16, color: '#FFFFFF' },
});
