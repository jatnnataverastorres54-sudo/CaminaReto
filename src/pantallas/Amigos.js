// Buscar personas por nombre, responder solicitudes y ver tus amigos.
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View, Pressable } from 'react-native';
import Cara from '../Cara';
import { buscarPersonas, leerAmigos, pedirAmistad, quitarAmigo, responderAmistad } from '../chats';
import { mensajeDeError } from '../errores';
import { t } from '../idioma';
import { Aviso, Campo, Pantalla, Suave, Tarjeta, color, letra } from '../ui';

function Accion({ texto, onPress, suave }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[estilos.accion, suave && estilos.accionSuave]}>
      <Text style={[estilos.textoAccion, suave && { color: color.coralOscuro }]}>{texto}</Text>
    </Pressable>
  );
}

function Persona({ persona, children }) {
  return (
    <View style={estilos.fila}>
      <Cara avatar={persona.avatar} id={persona.id} />
      <Text style={estilos.nombre} numberOfLines={1}>{persona.nombre}</Text>
      {children}
    </View>
  );
}

export default function Amigos({ encabezado, revisar, alEscribir }) {
  const [amigos, setAmigos] = useState(null);
  const [texto, setTexto] = useState('');
  const [hallados, setHallados] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setAmigos(await leerAmigos());
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar, revisar]);

  // Se busca un momento después de dejar de escribir.
  useEffect(() => {
    if (texto.trim().length < 2) return setHallados(null);
    let vigente = true;
    const espera = setTimeout(() => {
      buscarPersonas(texto)
        .then((lista) => vigente && setHallados(lista))
        .catch((e) => vigente && setError(mensajeDeError(e)));
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [texto, amigos]);

  async function hacer(accion) {
    try {
      await accion();
      await cargar();
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }

  const confirmar = (persona) =>
    Alert.alert(t('Quitar amigo'), t('¿Quitar a {nombre} de tus amigos?', { nombre: persona.nombre }), [
      { text: t('Cancelar'), style: 'cancel' },
      { text: t('Quitar'), style: 'destructive', onPress: () => hacer(() => quitarAmigo(persona.id)) },
    ]);

  const recibidas = amigos?.filter((a) => a.estado === 'recibida') ?? [];
  const enviadas = amigos?.filter((a) => a.estado === 'enviada') ?? [];
  const mios = amigos?.filter((a) => a.estado === 'amigo') ?? [];

  return (
    <Pantalla>
      {encabezado}
      <Aviso>{error}</Aviso>
      <Campo etiqueta={t('Buscar por nombre')} value={texto} onChangeText={setTexto} autoCapitalize="none" autoCorrect={false} placeholder={t('Escribe al menos 2 letras')} />

      {hallados && (
        <Tarjeta>
          {hallados.length === 0 && <Suave>{t('No hay nadie con ese nombre.')}</Suave>}
          {hallados.map((p) => (
            <Persona key={p.id} persona={p}>
              {p.estado === 'nada' && <Accion texto={t('Agregar')} onPress={() => hacer(() => pedirAmistad(p.id))} />}
              {p.estado === 'recibida' && <Accion texto={t('Aceptar')} onPress={() => hacer(() => responderAmistad(p.id, true))} />}
              {p.estado === 'enviada' && <Suave style={estilos.estado}>{t('Enviada')}</Suave>}
              {p.estado === 'amigo' && <Suave style={estilos.estado}>{t('Amigos ✓')}</Suave>}
            </Persona>
          ))}
        </Tarjeta>
      )}

      {recibidas.length > 0 && (
        <Tarjeta>
          <Text style={estilos.titulo}>{t('Quieren ser tus amigos')}</Text>
          {recibidas.map((p) => (
            <Persona key={p.id} persona={p}>
              <Accion texto={t('Aceptar')} onPress={() => hacer(() => responderAmistad(p.id, true))} />
              <Accion suave texto="✕" onPress={() => hacer(() => responderAmistad(p.id, false))} />
            </Persona>
          ))}
        </Tarjeta>
      )}

      <Tarjeta>
        <Text style={estilos.titulo}>{t('Mis amigos')}</Text>
        {amigos && mios.length === 0 && <Suave>{t('Todavía no tienes amigos agregados. Búscalos por su nombre.')}</Suave>}
        {mios.map((p) => (
          <Persona key={p.id} persona={p}>
            <Accion texto={t('Escribir')} onPress={() => alEscribir({ personaId: p.id, titulo: p.nombre })} />
            <Accion suave texto="✕" onPress={() => confirmar(p)} />
          </Persona>
        ))}
      </Tarjeta>

      {enviadas.length > 0 && (
        <Tarjeta>
          <Text style={estilos.titulo}>{t('Solicitudes enviadas')}</Text>
          {enviadas.map((p) => (
            <Persona key={p.id} persona={p}>
              <Accion suave texto={t('Cancelar')} onPress={() => hacer(() => quitarAmigo(p.id))} />
            </Persona>
          ))}
        </Tarjeta>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nombre: { flex: 1, fontFamily: letra.extra, fontSize: 16, color: color.texto },
  estado: { fontSize: 14 },
  accion: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, borderRadius: 13, backgroundColor: color.verde },
  accionSuave: { backgroundColor: color.coral },
  textoAccion: { fontFamily: letra.negra, fontSize: 14, color: '#FFFFFF' },
});
