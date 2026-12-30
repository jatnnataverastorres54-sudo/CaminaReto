// Iconos de los botones de arriba.
import { Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { color } from './ui';

const linea = (tinta, ancho = 2.4) => ({ stroke: tinta, strokeWidth: ancho, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' });

const DIBUJOS = {
  menu: (t) => <Path d="M4 7H20M4 12H20M4 17H14" {...linea(t)} />,
  crear: (t) => <Path d="M12 5V19M5 12H19" {...linea(t, 2.8)} />,
  atras: (t) => <Path d="M15 5L8 12L15 19" {...linea(t, 2.6)} />,
  unirse: (t) => (
    <>
      <Circle cx="9" cy="8" r="3.5" {...linea(t, 2.2)} />
      <Path d="M3 19c0-3.5 2.7-5.5 6-5.5s6 2 6 5.5M18 7v6M15 10h6" {...linea(t, 2.2)} />
    </>
  ),
};

export default function BotonIcono({ icono, etiqueta, onPress, fondo = '#FFFFFF', tinta = color.texto }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} style={[estilos.boton, { backgroundColor: fondo }]}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        {DIBUJOS[icono](tinta)}
      </Svg>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
