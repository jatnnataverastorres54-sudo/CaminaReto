// La cabeza del muñeco de alguien, en un círculo.
import { StyleSheet, View } from 'react-native';
import { avatarDe } from './avatar';
import Corredor from './Corredor';

export default function Cara({ avatar, id }) {
  return (
    <View style={estilos.cara}>
      {/* Se muestra el muñeco ampliado y recortado a la cabeza. */}
      <View style={estilos.encuadre}>
        <Corredor avatar={avatarDe(avatar, id)} fase={0.1} ancho={120} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cara: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#BFE3F5', overflow: 'hidden' },
  encuadre: { position: 'absolute', left: -46, top: -12 },
});
