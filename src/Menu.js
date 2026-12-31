// Menú lateral.
import { idioma, t } from './idioma';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { VERSION } from './actualizacion';
import { avatarDe } from './avatar';
import Corredor from './Corredor';
import { Opciones, color, letra } from './ui';

function Opcion({ texto, onPress, salida }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[estilos.opcion, salida && estilos.salida]}>
      <Text style={[estilos.texto, salida && { color: color.coralOscuro, textAlign: 'center' }]}>{texto}</Text>
    </Pressable>
  );
}

export default function Menu({ visible, cerrar, nombre, correo, avatar, usuarioId, alAvatar, alNombre, alBuscarVersion, alClave, alPregunta, alActualizar, alSalir, alIdioma }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cerrar} statusBarTranslucent>
      <View style={estilos.fondo}>
        <View style={estilos.panel}>
          <View style={estilos.perfil}>
            <View style={estilos.cara}>
              {/* Se muestra el muñeco ampliado y recortado a la cabeza. */}
              <View style={estilos.encuadre}>
                <Corredor avatar={avatarDe(avatar, usuarioId)} fase={0.1} ancho={150} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nombre} numberOfLines={1}>{nombre}</Text>
              <Text style={estilos.correo} numberOfLines={1}>{correo}</Text>
            </View>
          </View>
          <Opcion texto={t('Mi avatar')} onPress={alAvatar} />
          <Opcion texto={t('Nombre de usuario')} onPress={alNombre} />
          <Opcion texto={t('Cambiar contraseña')} onPress={alClave} />
          <Opcion texto={t('Pregunta de seguridad')} onPress={alPregunta} />
          <Opcion texto={t('Actualizar')} onPress={alActualizar} />
          <Opcion texto={t('Buscar actualización')} onPress={alBuscarVersion} />
          <Text style={estilos.correo}>{t('Versión {v}', { v: VERSION })}</Text>
          <Text style={estilos.correo}>{t('Idioma')}</Text>
          <Opciones opciones={[['es', 'Español'], ['en', 'English']]} valor={idioma()} alElegir={alIdioma} />
          <View style={{ flex: 1 }} />
          <Opcion texto={t('Cerrar sesión')} onPress={alSalir} salida />
        </View>
        <Pressable accessibilityLabel={t('Cerrar menú')} style={{ flex: 1 }} onPress={cerrar} />
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(14,30,22,0.45)' },
  panel: { width: 290, backgroundColor: '#FFFFFF', borderTopRightRadius: 28, borderBottomRightRadius: 28, paddingTop: 58, paddingHorizontal: 18, paddingBottom: 34, gap: 6 },
  perfil: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#EEF1EC' },
  cara: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#BFE3F5', overflow: 'hidden' },
  encuadre: { position: 'absolute', left: -58, top: -15 },
  nombre: { fontFamily: letra.negra, fontSize: 19, color: color.texto },
  correo: { fontFamily: letra.fuerte, fontSize: 13, color: color.suave },
  opcion: { height: 52, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 14 },
  salida: { backgroundColor: color.coral },
  texto: { fontFamily: letra.extra, fontSize: 17, color: color.texto },
});
