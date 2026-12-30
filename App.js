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
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Broma from './src/pantallas/Broma';
import Entrar from './src/pantallas/Entrar';
import Grupos from './src/pantallas/Grupos';
import Pasos from './src/pantallas/Pasos';
import { useSincronizacion } from './src/sincronizar';
import { supabase } from './src/supabase';
import { color, letra } from './src/ui';

const SECCIONES = [
  { id: 'grupo', texto: 'Grupo' },
  { id: 'pasos', texto: 'Mis pasos' },
];

// La app ya dentro: sincroniza los pasos y cambia entre pestañas.
function Principal({ usuarioId }) {
  const [seccion, setSeccion] = useState('grupo');
  const pasos = useSincronizacion(usuarioId);

  return (
    <>
      {seccion === 'grupo' ? <Grupos usuarioId={usuarioId} guardado={pasos.guardado} /> : <Pasos {...pasos} />}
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
  pestana: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 24, borderRadius: 999 },
  activa: { backgroundColor: color.verdeClaro },
  textoPestana: { fontFamily: letra.negra, fontSize: 15, color: color.suave },
});
