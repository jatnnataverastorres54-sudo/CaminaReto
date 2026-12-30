// Colores y piezas que comparten las pantallas.
import { t } from './idioma';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export const color = {
  fondo: '#F6F7F2',
  texto: '#1C2B24',
  suave: '#52635A',
  verde: '#1F7A4D',
  verdeClaro: '#E3F3E8',
  dorado: '#FFF1C9',
  doradoOscuro: '#7A5200',
  coral: '#FFE6DC',
  coralOscuro: '#A63A17',
  azul: '#2F5D9E',
  borde: '#D5DDD6',
};

export const letra = {
  media: 'Nunito_500Medium',
  fuerte: 'Nunito_700Bold',
  extra: 'Nunito_800ExtraBold',
  negra: 'Nunito_900Black',
};

// Botones en fila para elegir una opción. `opciones`: [[valor, texto], ...]
export function Opciones({ opciones, valor, alElegir }) {
  return (
    <View style={estilos.opciones}>
      {opciones.map(([id, texto]) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityState={{ selected: id === valor }}
          onPress={() => alElegir(id)}
          style={[estilos.opcion, id === valor && estilos.opcionElegida]}
        >
          <Text style={estilos.textoOpcion}>{texto}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Pantalla({ children, referencia }) {
  return (
    <KeyboardAvoidingView style={estilos.pantalla} behavior="padding">
      <ScrollView ref={referencia} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const Titulo = ({ children, style }) => <Text style={[estilos.titulo, style]}>{children}</Text>;
export const Suave = ({ children, style }) => <Text style={[estilos.suave, style]}>{children}</Text>;
export const Aviso = ({ children }) => (children ? <Text style={estilos.aviso}>{children}</Text> : null);
export const Tarjeta = ({ children }) => <View style={estilos.tarjeta}>{children}</View>;

export function Campo({ etiqueta, style, ...props }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        accessibilityLabel={etiqueta}
        placeholderTextColor="#7C8B82"
        style={[estilos.campo, style]}
        {...props}
      />
    </View>
  );
}

export function Boton({ texto, onPress, ocupado, tipo = 'principal' }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={ocupado}
      style={[estilos.boton, estilos[tipo], ocupado && { opacity: 0.6 }]}
    >
      <Text style={[estilos.textoBoton, tipo !== 'principal' && { color: color.verde }]}>
        {ocupado ? t('Un momento…') : texto}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: { flexGrow: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, borderRadius: 14, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
  opcionElegida: { borderColor: color.verde, backgroundColor: color.verdeClaro },
  textoOpcion: { fontFamily: letra.negra, fontSize: 14, color: color.texto },
  pantalla: { flex: 1, backgroundColor: color.fondo },
  contenido: { flexGrow: 1, padding: 24, paddingTop: 64, paddingBottom: 32, gap: 16 },
  titulo: { fontFamily: letra.negra, fontSize: 30, color: color.texto },
  suave: { fontFamily: letra.fuerte, fontSize: 16, color: color.suave },
  aviso: {
    fontFamily: letra.fuerte,
    fontSize: 15,
    color: color.coralOscuro,
    backgroundColor: color.coral,
    borderRadius: 14,
    padding: 14,
  },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, gap: 12 },
  etiqueta: { fontFamily: letra.extra, fontSize: 14, color: color.texto },
  campo: {
    height: 52,
    borderWidth: 2,
    borderColor: color.borde,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: letra.fuerte,
    color: color.texto,
  },
  boton: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  principal: { backgroundColor: color.verde },
  borde: { borderWidth: 2, borderColor: color.verde },
  enlace: { minHeight: 44 },
  textoBoton: { fontFamily: letra.negra, fontSize: 17, color: '#FFFFFF' },
});
