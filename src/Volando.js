// La burbuja que sale al mandar una burla: aparece, sube hasta la carrera y se deshace.
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { t } from './idioma';
import { color, letra } from './ui';

export default function Volando({ texto, alLlegar }) {
  const [paso] = useState(() => new Animated.Value(0));
  const { height } = useWindowDimensions();

  useEffect(() => {
    const vuelo = Animated.sequence([
      Animated.spring(paso, { toValue: 1, friction: 5, useNativeDriver: true }),
      Animated.delay(450),
      Animated.timing(paso, { toValue: 2, duration: 550, useNativeDriver: true }),
    ]);
    vuelo.start(({ finished }) => finished && alLlegar());
    return () => vuelo.stop();
  }, [paso, alLlegar]);

  const estilo = {
    opacity: paso.interpolate({ inputRange: [0, 0.3, 1.8, 2], outputRange: [0, 1, 1, 0] }),
    transform: [
      { translateY: paso.interpolate({ inputRange: [0, 1, 2], outputRange: [height * 0.3, 0, -height * 0.24] }) },
      { scale: paso.interpolate({ inputRange: [0, 1, 2], outputRange: [0.4, 1, 0.45] }) },
    ],
  };

  return (
    <Animated.View pointerEvents="none" style={[estilos.capa, estilo]}>
      <Animated.View style={estilos.burbuja}>
        <Text style={estilos.titulo}>{t('¡Enviada! 🚀')}</Text>
        <Text style={estilos.texto}>{texto}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  capa: { position: 'absolute', left: 24, right: 24, top: '42%', alignItems: 'center' },
  burbuja: { backgroundColor: color.coralOscuro, borderRadius: 26, paddingHorizontal: 22, paddingVertical: 16, gap: 4, elevation: 8 },
  titulo: { fontFamily: letra.negra, fontSize: 14, color: '#FFD45C', textAlign: 'center' },
  texto: { fontFamily: letra.negra, fontSize: 20, color: '#FFFFFF', textAlign: 'center' },
});
