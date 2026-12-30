// Decide qué pantalla se ve: entrar, la broma (solo la primera vez) o la app.
import {
  Nunito_500Medium,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { avisarSiTePasaron, prepararAvisos } from './src/avisos';
import { leerGrupos, leerMiAvatar } from './src/datos';
import { mensajeDeError } from './src/errores';
import Avatar from './src/pantallas/Avatar';
import Broma from './src/pantallas/Broma';
import Entrar from './src/pantallas/Entrar';
import Grupos from './src/pantallas/Grupos';
import Historial from './src/pantallas/Historial';
import Pasos from './src/pantallas/Pasos';
import Premio from './src/pantallas/Premio';
import Reto from './src/pantallas/Reto';
import { useSincronizacion } from './src/sincronizar';
import { supabase } from './src/supabase';
import { Aviso, Boton, Opciones, Pantalla, Suave, color, letra } from './src/ui';

const SECCIONES = [
  { id: 'reto', texto: 'Reto' },
  { id: 'premio', texto: 'Premio' },
  { id: 'historial', texto: 'Historial' },
  { id: 'grupo', texto: 'Grupo' },
  { id: 'yo', texto: 'Yo' },
];

// La app ya dentro: sincroniza los pasos y cambia entre pestañas.
function Principal({ usuarioId }) {
  const [seccion, setSeccion] = useState('reto');
  const [grupos, setGrupos] = useState(null);
  const [elegido, setElegido] = useState(null);
  const [enYo, setEnYo] = useState('avatar');
  const [miAvatar, setMiAvatar] = useState(undefined);
  const [error, setError] = useState(null);
  const pasos = useSincronizacion(usuarioId);

  const cargarGrupos = useCallback(async () => {
    try {
      setMiAvatar(await leerMiAvatar(usuarioId));
      setGrupos(await leerGrupos());
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [usuarioId]);

  // Se vuelve a leer al cambiar de pestaña, por si entraste o saliste de un grupo.
  useEffect(() => {
    cargarGrupos();
  }, [cargarGrupos, seccion]);

  useEffect(() => {
    prepararAvisos().catch(() => {});
  }, []);

  // Con cada sincronización se revisa si alguien te pasó.
  useEffect(() => {
    if (grupos?.length) avisarSiTePasaron(grupos, usuarioId).catch(() => {});
  }, [pasos.guardado, grupos, usuarioId]);

  const grupo = grupos?.find((g) => g.id === elegido) ?? grupos?.[0];
  const selector =
    grupos?.length > 1 ? <Opciones opciones={grupos.map((g) => [g.id, g.nombre])} valor={grupo.id} alElegir={setElegido} /> : null;

  const conGrupo = (Vista, extra) => {
    if (grupo) return <Vista key={grupo.id} usuarioId={usuarioId} grupo={grupo} selector={selector} {...extra} />;
    return (
      <Pantalla>
        <Aviso>{error}</Aviso>
        {grupos && <Suave>Primero crea un grupo o únete a uno.</Suave>}
        <Boton texto="Ir a Grupo" onPress={() => setSeccion('grupo')} />
      </Pantalla>
    );
  };

  const elegirEnYo = <Opciones opciones={[['avatar', 'Mi avatar'], ['pasos', 'Mis pasos']]} valor={enYo} alElegir={setEnYo} />;

  let contenido;
  if (seccion === 'reto') contenido = conGrupo(Reto, { guardado: pasos.guardado });
  else if (seccion === 'premio') contenido = conGrupo(Premio);
  else if (seccion === 'historial') contenido = conGrupo(Historial);
  else if (seccion === 'grupo') contenido = <Grupos usuarioId={usuarioId} guardado={pasos.guardado} />;
  else if (enYo === 'pasos') contenido = <Pasos {...pasos} encabezado={elegirEnYo} />;
  else if (miAvatar === undefined) contenido = error ? <Pantalla>{elegirEnYo}<Aviso>{error}</Aviso></Pantalla> : <ActivityIndicator color={color.verde} style={{ flex: 1 }} />;
  else contenido = <Avatar usuarioId={usuarioId} guardado={miAvatar} alGuardar={cargarGrupos} encabezado={elegirEnYo} />;

  return (
    <>
      {contenido}
      <View style={estilos.barra}>
        {SECCIONES.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: s.id === seccion }}
            onPress={() => setSeccion(s.id)}
            style={[estilos.pestana, s.id === seccion && estilos.activa]}
          >
            <Text style={[estilos.textoPestana, s.id === seccion && { color: '#145234' }]}>{s.texto}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

export default function App() {
  const [letrasListas, errorDeLetras] = useFonts({ Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const [sesion, setSesion] = useState(undefined); // undefined = todavía no se sabe
  const [bromaVista, setBromaVista] = useState(undefined);
  const usuario = sesion?.user;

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

  const terminarBroma = () => {
    setBromaVista(true);
    AsyncStorage.setItem(`broma:${usuario.id}`, 'si').catch(() => {});
  };

  let contenido;
  if ((!letrasListas && !errorDeLetras) || sesion === undefined || (sesion && bromaVista === undefined)) {
    contenido = <ActivityIndicator size="large" color={color.verde} style={{ flex: 1 }} />;
  } else if (!sesion) {
    contenido = <Entrar />;
  } else if (!bromaVista) {
    contenido = <Broma nombre={usuario.user_metadata?.nombre ?? 'mi pana'} alTerminar={terminarBroma} />;
  } else {
    // key: al cambiar de cuenta empieza de cero.
    contenido = <Principal key={usuario.id} usuarioId={usuario.id} />;
  }

  return (
    <View style={estilos.fondo}>
      <StatusBar style="dark" />
      {contenido}
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: color.fondo },
  barra: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#FFFFFF', paddingTop: 10, paddingBottom: 28 },
  pestana: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 999 },
  activa: { backgroundColor: color.verdeClaro },
  textoPestana: { fontFamily: letra.negra, fontSize: 15, color: color.suave },
});
