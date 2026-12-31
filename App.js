// Decide qué pantalla se ve: entrar, la broma (solo la primera vez) o la app.
import { idioma, ponerIdioma, t } from './src/idioma';
import {
  Nunito_500Medium,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import BotonIcono from './src/iconos';
import Burla from './src/Burla';
import Menu from './src/Menu';
import Retado from './src/Retado';
import { buscarActualizacion } from './src/actualizacion';
import { avisarSiTePasaron, prepararAvisos } from './src/avisos';
import { leerAmigos, resumenChats } from './src/chats';
import { leerGrupos, leerMiAvatar, leerMiNombre } from './src/datos';
import { mensajeDeError } from './src/errores';
import { olvidarTelefono, registrarTelefono } from './src/push';
import Avatar from './src/pantallas/Avatar';
import Amigos from './src/pantallas/Amigos';
import Broma from './src/pantallas/Broma';
import Chat from './src/pantallas/Chat';
import Chats from './src/pantallas/Chats';
import Nombre from './src/pantallas/Nombre';
import Permisos from './src/pantallas/Permisos';
import Clave from './src/pantallas/Clave';
import Entrar from './src/pantallas/Entrar';
import Gente from './src/pantallas/Gente';
import Historial from './src/pantallas/Historial';
import Inicio from './src/pantallas/Inicio';
import Pasos from './src/pantallas/Pasos';
import Pregunta from './src/pantallas/Pregunta';
import Premio from './src/pantallas/Premio';
import Reto from './src/pantallas/Reto';
import { useSincronizacion } from './src/sincronizar';
import { supabase } from './src/supabase';
import { Aviso, Opciones, Pantalla, color, letra } from './src/ui';

const PESTANAS_GRUPO = [['reto', 'Reto'], ['premio', 'Premio'], ['historial', 'Historial'], ['gente', 'Gente']];
const PANTALLAS_GRUPO = { reto: Reto, premio: Premio, historial: Historial, gente: Gente };
const SECCIONES = [['grupos', 'Grupos'], ['chats', 'Chats'], ['pasos', 'Mis pasos']];

// La app ya dentro. Abajo: Grupos, Chats y Mis pasos. Al abrir un grupo se ven sus pestañas.
function Principal({ usuario, alIdioma }) {
  const usuarioId = usuario.id;
  const [nombre, setNombre] = useState(usuario.user_metadata?.nombre ?? '');
  const [seccion, setSeccion] = useState('grupos');
  const [abierto, setAbierto] = useState(null); // id del grupo que se está viendo
  const [pestana, setPestana] = useState('reto');
  const [menu, setMenu] = useState(false);
  const [ajuste, setAjuste] = useState(null); // 'avatar', 'nombre', 'clave' o 'pregunta' (del menú) y 'amigos'
  const [chat, setChat] = useState(null); // la conversación abierta
  const [chats, setChats] = useState({ ultimos: {}, sinLeer: [] });
  const [solicitudes, setSolicitudes] = useState(0);
  const [nueva, setNueva] = useState(null); // versión publicada más nueva que esta
  const [grupos, setGrupos] = useState(null);
  const [miAvatar, setMiAvatar] = useState(undefined);
  const [error, setError] = useState(null);
  const pasos = useSincronizacion(usuarioId);
  const [hayBurla, setHayBurla] = useState(false);
  const [toques, setToques] = useState(0);

  // Al volver a la app, o cuando llega o se toca un aviso, se buscan burlas y retos nuevos
  // sin esperar a que se suban los pasos.
  useEffect(() => {
    const revisarYa = () => setToques((n) => n + 1);
    const escuchas = [
      AppState.addEventListener('change', (estado) => estado === 'active' && revisarYa()),
      Notifications.addNotificationReceivedListener(revisarYa),
      Notifications.addNotificationResponseReceivedListener(revisarYa),
    ];
    return () => escuchas.forEach((e) => e.remove());
  }, []);
  const revisar = `${pasos.guardado?.getTime()}-${toques}`;

  const cargarGrupos = useCallback(async () => {
    try {
      setMiAvatar(await leerMiAvatar(usuarioId));
      setNombre(await leerMiNombre(usuarioId));
      setGrupos(await leerGrupos());
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [usuarioId]);

  useEffect(() => {
    cargarGrupos();
  }, [cargarGrupos]);

  // Los avisos se programan según cuándo termina el reto de cada grupo.
  useEffect(() => {
    if (grupos) prepararAvisos(grupos).catch(() => {});
  }, [grupos]);

  // Android: con la app cerrada los avisos llegan por Firebase.
  useEffect(() => {
    registrarTelefono().catch(() => {});
  }, []);

  // En iPhone, con cada sincronización se revisa si alguien te pasó.
  useEffect(() => {
    if (Platform.OS === 'ios' && grupos?.length) avisarSiTePasaron(grupos, usuarioId).catch(() => {});
  }, [pasos.guardado, grupos, usuarioId]);

  // Mensajes sin leer y solicitudes: al moverse por la app, al llegar un aviso y cada 20 segundos.
  useEffect(() => {
    const mirar = () => {
      resumenChats(usuarioId).then(setChats).catch(() => {});
      leerAmigos()
        .then((lista) => setSolicitudes(lista.filter((a) => a.estado === 'recibida').length))
        .catch(() => {});
    };
    mirar();
    const reloj = setInterval(() => AppState.currentState === 'active' && mirar(), 20000);
    return () => clearInterval(reloj);
  }, [usuarioId, toques, seccion, chat, ajuste]);

  useEffect(() => {
    buscarActualizacion().then(setNueva).catch(() => {});
  }, []);

  const instalar = (version) => Linking.openURL(version.enlace).catch((e) => setError(mensajeDeError(e)));

  async function buscarVersion() {
    setMenu(false);
    try {
      const hallada = await buscarActualizacion();
      setNueva(hallada);
      if (!hallada) return Alert.alert('Pasly', t('Ya tienes la versión más nueva.'));
      Alert.alert('Pasly', t('✨ Hay una versión nueva: {v}', { v: hallada.version }), [
        { text: t('Cancelar'), style: 'cancel' },
        { text: t('Descargar actualización'), onPress: () => instalar(hallada) },
      ]);
    } catch (e) {
      Alert.alert('Pasly', mensajeDeError(e));
    }
  }

  // En una conversación y en Amigos, "atrás" vuelve a la pantalla anterior.
  useEffect(() => {
    if (!chat) return;
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      setChat(null);
      return true;
    });
    return () => atras.remove();
  }, [chat]);

  const volver = useCallback(() => {
    setAbierto(null);
    setAjuste(null);
    cargarGrupos();
  }, [cargarGrupos]);

  const grupo = grupos?.find((g) => g.id === abierto);

  // El botón "atrás" de Android vuelve a Mis grupos en vez de cerrar la app.
  useEffect(() => {
    if (chat || (!grupo && !ajuste)) return;
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      volver();
      return true;
    });
    return () => atras.remove();
  }, [chat, grupo, ajuste, volver]);

  const cabecera = (titulo, debajo, accion) => (
    <View style={{ gap: 12 }}>
      <View style={estilos.cabecera}>
        <BotonIcono icono="atras" etiqueta={t('Volver a mis grupos')} onPress={volver} />
        <Text style={estilos.titulo} numberOfLines={1}>{titulo}</Text>
        {accion}
      </View>
      {debajo}
    </View>
  );

  let contenido;
  if (chat) {
    contenido = (
      <Chat
        key={chat.grupoId ?? chat.personaId}
        chat={chat}
        grupo={grupos?.find((g) => g.id === chat.grupoId)}
        usuarioId={usuarioId}
        volver={() => setChat(null)}
      />
    );
  } else if (ajuste === 'amigos') {
    contenido = <Amigos encabezado={cabecera(t('Amigos'))} revisar={toques} alEscribir={setChat} />;
  } else if (ajuste === 'nombre') {
    contenido = <Nombre usuarioId={usuarioId} actual={nombre} encabezado={cabecera(t('Nombre de usuario'))} alTerminar={volver} />;
  } else if (ajuste === 'clave') {
    contenido = <Clave correo={usuario.email} encabezado={cabecera(t('Contraseña'))} alTerminar={volver} />;
  } else if (ajuste === 'pregunta') {
    contenido = <Pregunta encabezado={cabecera(t('Pregunta'))} alTerminar={volver} />;
  } else if (ajuste === 'avatar') {
    contenido =
      miAvatar === undefined ? (
        <Pantalla>
          {cabecera(t('Mi avatar'))}
          <Aviso>{error}</Aviso>
        </Pantalla>
      ) : (
        <Avatar
          usuarioId={usuarioId}
          guardado={miAvatar}
          alGuardar={async () => volver()}
          encabezado={cabecera(t('Mi avatar'))}
        />
      );
  } else if (grupo) {
    const Vista = PANTALLAS_GRUPO[pestana];
    contenido = (
      <Vista
        key={grupo.id}
        usuarioId={usuarioId}
        grupo={grupo}
        guardado={pasos.guardado}
        selector={cabecera(
          grupo.nombre,
          <Opciones opciones={PESTANAS_GRUPO.map(([id, texto]) => [id, t(texto)])} valor={pestana} alElegir={setPestana} />,
          <Pressable accessibilityRole="button" onPress={() => setChat({ grupoId: grupo.id, titulo: grupo.nombre })} style={estilos.botonChat}>
            <Text style={estilos.textoChat}>💬 {t('Chat')}{chats.sinLeer.includes(grupo.id) ? ' •' : ''}</Text>
          </Pressable>
        )}
      />
    );
  } else if (seccion === 'chats') {
    contenido = (
      <Chats
        grupos={grupos}
        chats={chats}
        solicitudes={solicitudes}
        revisar={toques}
        abrirChat={setChat}
        abrirAmigos={() => setAjuste('amigos')}
      />
    );
  } else if (seccion === 'pasos') {
    contenido = <Pasos {...pasos} />;
  } else {
    contenido = (
      <Inicio
        usuarioId={usuarioId}
        grupos={grupos}
        error={error}
        recargar={cargarGrupos}
        abrirMenu={() => setMenu(true)}
        nueva={nueva}
        alInstalar={() => instalar(nueva)}
        abrirGrupo={(id) => {
          setPestana('reto');
          setAbierto(id);
        }}
      />
    );
  }

  return (
    <>
      {contenido}
      {!grupo && !ajuste && !chat && (
        <View style={estilos.barra}>
          {SECCIONES.map(([id, texto]) => (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: id === seccion }}
              onPress={() => {
                setSeccion(id);
                if (id === 'grupos') cargarGrupos();
              }}
              style={[estilos.pestana, id === seccion && estilos.activa]}
            >
              <Text style={[estilos.textoPestana, id === seccion && { color: '#145234' }]}>
                {t(texto)}
                {id === 'chats' && (chats.sinLeer.length > 0 || solicitudes > 0) && <Text style={estilos.punto}> ●</Text>}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Burla
        grupos={grupos}
        usuarioId={usuarioId}
        revisar={revisar}
        alMostrar={setHayBurla}
        alResponder={(id) => {
          setAjuste(null);
          setChat(null);
          setPestana('reto');
          setAbierto(id);
        }}
      />
      {!hayBurla && (
        <Retado
          grupos={grupos}
          usuarioId={usuarioId}
          revisar={revisar}
          alContestar={(id) => {
            setAjuste(null);
            setChat(null);
            setPestana('reto');
            setAbierto(id);
          }}
        />
      )}
      <Menu
        alIdioma={alIdioma}
        visible={menu}
        cerrar={() => setMenu(false)}
        nombre={nombre}
        correo={usuario.email}
        avatar={miAvatar}
        usuarioId={usuarioId}
        alAvatar={() => {
          setMenu(false);
          setAjuste('avatar');
        }}
        alNombre={() => {
          setMenu(false);
          setAjuste('nombre');
        }}
        alBuscarVersion={buscarVersion}
        alClave={() => {
          setMenu(false);
          setAjuste('clave');
        }}
        alPregunta={() => {
          setMenu(false);
          setAjuste('pregunta');
        }}
        alActualizar={() => {
          setMenu(false);
          pasos.sincronizar(true);
          cargarGrupos();
        }}
        alSalir={async () => {
          await olvidarTelefono().catch(() => {});
          supabase.auth.signOut();
        }}
      />
    </>
  );
}

export default function App() {
  const [letrasListas, errorDeLetras] = useFonts({ Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const [sesion, setSesion] = useState(undefined); // undefined = todavía no se sabe
  const [bromaVista, setBromaVista] = useState(undefined);
  const [permisosVistos, setPermisosVistos] = useState(undefined);
  const usuario = sesion?.user;
  const [lengua, setLengua] = useState(undefined); // 'es' o 'en'

  useEffect(() => {
    AsyncStorage.getItem('idioma')
      .catch(() => null)
      .then((guardado) => {
        ponerIdioma(guardado);
        setLengua(idioma());
      });
  }, []);

  const cambiarIdioma = (nuevo) => {
    ponerIdioma(nuevo);
    setLengua(idioma());
    AsyncStorage.setItem('idioma', nuevo).catch(() => {});
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva));
    return () => data.subscription.unsubscribe();
  }, []);

  // La broma se recuerda por cuenta en este teléfono.
  useEffect(() => {
    setBromaVista(undefined);
    if (!usuario?.id) return;
    AsyncStorage.getItem(`broma:${usuario.id}`)
      .then((valor) => setBromaVista(valor === 'si'))
      .catch(() => setBromaVista(true));
  }, [usuario?.id]);

  // Los permisos también se explican una sola vez.
  useEffect(() => {
    setPermisosVistos(undefined);
    if (!usuario?.id) return;
    AsyncStorage.getItem(`permisos:${usuario.id}`)
      .then((valor) => setPermisosVistos(valor === 'si'))
      .catch(() => setPermisosVistos(true));
  }, [usuario?.id]);

  const terminarPermisos = () => {
    setPermisosVistos(true);
    AsyncStorage.setItem(`permisos:${usuario.id}`, 'si').catch(() => {});
  };

  const terminarBroma = () => {
    setBromaVista(true);
    AsyncStorage.setItem(`broma:${usuario.id}`, 'si').catch(() => {});
  };

  let contenido;
  if (!lengua || (!letrasListas && !errorDeLetras) || sesion === undefined || (sesion && (bromaVista === undefined || permisosVistos === undefined))) {
    contenido = <ActivityIndicator size="large" color={color.verde} style={{ flex: 1 }} />;
  } else if (!sesion) {
    contenido = <Entrar />;
  } else if (!bromaVista) {
    contenido = <Broma nombre={usuario.user_metadata?.nombre ?? t('mi pana')} alTerminar={terminarBroma} />;
  } else if (!permisosVistos) {
    contenido = <Permisos alTerminar={terminarPermisos} />;
  } else {
    // key: al cambiar de cuenta empieza de cero.
    contenido = <Principal key={usuario.id} usuario={usuario} alIdioma={cambiarIdioma} />;
  }

  return (
    // key: al cambiar de idioma se vuelve a dibujar todo.
    <View key={lengua} style={estilos.fondo}>
      <StatusBar style="dark" />
      {contenido}
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: color.fondo },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: -12 },
  titulo: { flex: 1, fontFamily: letra.negra, fontSize: 24, color: color.texto },
  barra: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#FFFFFF', paddingTop: 10, paddingBottom: 28 },
  punto: { color: color.coralOscuro, fontSize: 12 },
  botonChat: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, backgroundColor: color.verdeClaro },
  textoChat: { fontFamily: letra.negra, fontSize: 15, color: '#145234' },
  pestana: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, borderRadius: 999 },
  activa: { backgroundColor: color.verdeClaro },
  textoPestana: { fontFamily: letra.negra, fontSize: 15, color: color.suave },
});
