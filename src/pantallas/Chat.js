// Una conversación, de grupo o con una persona. Se refresca sola mientras está abierta.
import { useCallback, useEffect, useState } from 'react';
import { AppState, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { horaDeMensaje } from '../calculos';
import { leerMensajes, mandarMensaje, marcarLeido } from '../chats';
import { nombreDe } from '../datos';
import { mensajeDeError } from '../errores';
import { t } from '../idioma';
import BotonIcono from '../iconos';
import { Aviso, Suave, color, letra } from '../ui';

export default function Chat({ chat, grupo, usuarioId, volver }) {
  const [mensajes, setMensajes] = useState(null); // el más nuevo primero
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const { grupoId, personaId } = chat;

  const cargar = useCallback(async () => {
    try {
      const lista = await leerMensajes({ grupoId, personaId }, usuarioId);
      setMensajes(lista);
      setError(null);
      if (lista.length) await marcarLeido(usuarioId, { grupoId, personaId }, lista[0].id);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [grupoId, personaId, usuarioId]);

  useEffect(() => {
    cargar();
    const reloj = setInterval(() => {
      if (AppState.currentState === 'active') cargar();
    }, 4000);
    return () => clearInterval(reloj);
  }, [cargar]);

  async function enviar() {
    const limpio = texto.trim();
    if (!limpio || enviando) return;
    setEnviando(true);
    try {
      await mandarMensaje(chat, limpio);
      setTexto('');
      await cargar();
    } catch (e) {
      setError(mensajeDeError(e));
    }
    setEnviando(false);
  }

  return (
    <KeyboardAvoidingView style={estilos.pantalla} behavior="padding">
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta={t('Volver')} onPress={volver} />
        <Text style={estilos.titulo} numberOfLines={1}>{chat.titulo}</Text>
      </View>
      <Aviso>{error}</Aviso>
      {mensajes?.length === 0 && <Suave style={{ textAlign: 'center' }}>{t('Escribe el primer mensaje.')}</Suave>}
      <FlatList
        inverted
        data={mensajes ?? []}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={estilos.lista}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const mio = item.de_id === usuarioId;
          return (
            <View style={[estilos.globo, mio ? estilos.mio : estilos.otro]}>
              {!mio && grupo && <Text style={estilos.quien}>{nombreDe(grupo, item.de_id, usuarioId)}</Text>}
              <Text selectable style={[estilos.texto, mio && { color: '#FFFFFF' }]}>{item.texto}</Text>
              <Text style={[estilos.hora, mio && { color: '#D7EBDF' }]}>{horaDeMensaje(item.creado_en, new Date())}</Text>
            </View>
          );
        }}
      />
      <View style={estilos.abajo}>
        <TextInput
          accessibilityLabel={t('Mensaje')}
          placeholder={t('Mensaje')}
          placeholderTextColor="#7C8B82"
          value={texto}
          onChangeText={setTexto}
          maxLength={500}
          multiline
          style={estilos.campo}
        />
        <Pressable accessibilityRole="button" onPress={enviar} disabled={enviando} style={[estilos.enviar, enviando && { opacity: 0.5 }]}>
          <Text style={estilos.textoEnviar}>{t('Enviar')}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: color.fondo, paddingTop: 52, gap: 8 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  titulo: { flex: 1, fontFamily: letra.negra, fontSize: 22, color: color.texto },
  lista: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  globo: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  mio: { alignSelf: 'flex-end', backgroundColor: color.verde },
  otro: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF' },
  quien: { fontFamily: letra.negra, fontSize: 13, color: color.coralOscuro },
  texto: { fontFamily: letra.fuerte, fontSize: 16, color: color.texto },
  hora: { fontFamily: letra.fuerte, fontSize: 11, color: color.suave, alignSelf: 'flex-end' },
  abajo: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, paddingBottom: 24, backgroundColor: '#FFFFFF' },
  campo: { flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 2, borderColor: color.borde, borderRadius: 16, paddingHorizontal: 14, fontSize: 16, fontFamily: letra.fuerte, color: color.texto },
  enviar: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 16, backgroundColor: color.verde },
  textoEnviar: { fontFamily: letra.negra, fontSize: 15, color: '#FFFFFF' },
});
