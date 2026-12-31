// La lista de conversaciones: tus grupos y tus amigos.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Cara from '../Cara';
import { leerAmigos } from '../chats';
import { mensajeDeError } from '../errores';
import { t } from '../idioma';
import { Aviso, Boton, Pantalla, Suave, color, letra } from '../ui';

function Fila({ cara, nombre, ultimo, nuevo, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={estilos.fila}>
      {cara}
      <View style={{ flex: 1 }}>
        <Text style={estilos.nombre} numberOfLines={1}>{nombre}</Text>
        <Suave style={[estilos.ultimo, nuevo && estilos.ultimoNuevo]}>{ultimo}</Suave>
      </View>
      {nuevo && <View accessibilityLabel={t('Sin leer')} style={estilos.punto} />}
    </Pressable>
  );
}

export default function Chats({ grupos, chats, solicitudes, revisar, abrirChat, abrirAmigos }) {
  const [amigos, setAmigos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    leerAmigos()
      .then((lista) => {
        setAmigos(lista.filter((a) => a.estado === 'amigo'));
        setError(null);
      })
      .catch((e) => setError(mensajeDeError(e)));
  }, [revisar]);

  // Primero las conversaciones con el mensaje más reciente.
  const conversaciones = [
    ...(grupos ?? []).map((g) => ({ grupoId: g.id, titulo: g.nombre })),
    ...(amigos ?? []).map((a) => ({ personaId: a.id, titulo: a.nombre, avatar: a.avatar })),
  ]
    .map((c) => ({ ...c, clave: c.grupoId ?? c.personaId }))
    .sort((a, b) => (chats.ultimos[b.clave]?.id ?? 0) - (chats.ultimos[a.clave]?.id ?? 0));

  const vista = (clave) => {
    const ultimo = chats.ultimos[clave];
    if (!ultimo) return t('Sin mensajes todavía');
    return ultimo.texto.length > 36 ? `${ultimo.texto.slice(0, 36)}…` : ultimo.texto;
  };

  return (
    <Pantalla>
      <Text style={estilos.titulo}>{t('Chats')}</Text>
      <Aviso>{error}</Aviso>
      <Boton
        texto={solicitudes ? t('👥 Amigos · {n} por responder', { n: solicitudes }) : t('👥 Buscar y ver amigos')}
        onPress={abrirAmigos}
      />
      {conversaciones.length === 0 && <Suave>{t('Aquí salen tus grupos y tus amigos para escribirles.')}</Suave>}
      {conversaciones.map((c) => (
        <Fila
          key={c.clave}
          cara={
            c.grupoId ? (
              <View style={estilos.grupo}>
                <Text style={{ fontSize: 22 }}>👟</Text>
              </View>
            ) : (
              <Cara avatar={c.avatar} id={c.personaId} />
            )
          }
          nombre={c.titulo}
          ultimo={vista(c.clave)}
          nuevo={chats.sinLeer.includes(c.clave)}
          onPress={() => abrirChat(c)}
        />
      ))}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.negra, fontSize: 30, color: color.texto },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12 },
  grupo: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.verdeClaro, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  ultimo: { fontSize: 14 },
  ultimoNuevo: { color: color.texto, fontFamily: letra.negra },
  punto: { width: 14, height: 14, borderRadius: 7, backgroundColor: color.coralOscuro },
});
