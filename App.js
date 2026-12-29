import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { FUENTE, leerSemana } from './src/pasos';

const NOMBRES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function App() {
  const [dias, setDias] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(true);
  const ocupado = useRef(false);

  const actualizar = useCallback(async (pedirPermiso) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setCargando(true);
    try {
      setDias(await leerSemana({ pedirPermiso }));
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      ocupado.current = false;
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    actualizar(true);
    // Al volver a la app se vuelve a leer, sin pedir permiso otra vez.
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') actualizar(false);
    });
    return () => suscripcion.remove();
  }, [actualizar]);

  const hoy = dias?.[dias.length - 1];
  const total = dias?.reduce((suma, d) => suma + d.pasos, 0) ?? 0;
  const manuales = dias?.reduce((suma, d) => suma + d.manuales, 0) ?? 0;

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <StatusBar style="dark" />
      <Text style={estilos.titulo}>CaminaReto</Text>
      <Text style={estilos.suave}>Prueba de pasos · {FUENTE}</Text>

      {error && <Text style={estilos.error}>{error}</Text>}

      {dias && (
        <>
          <View style={estilos.tarjeta}>
            <Text style={estilos.suave}>Hoy</Text>
            <Text style={estilos.grande}>{hoy.pasos}</Text>
            <Text style={estilos.suave}>Semana desde el lunes: {total}</Text>
          </View>

          <View style={estilos.tarjeta}>
            {dias.map((d) => (
              <View key={d.inicio.toISOString()} style={estilos.fila}>
                <Text style={estilos.texto}>
                  {NOMBRES[d.inicio.getDay()]} {d.inicio.getDate()}
                </Text>
                <Text style={estilos.texto}>{d.pasos}</Text>
              </View>
            ))}
          </View>

          {manuales > 0 && (
            <Text style={estilos.suave}>No se contaron {manuales} pasos agregados a mano.</Text>
          )}
        </>
      )}

      <Pressable style={estilos.boton} onPress={() => actualizar(true)} disabled={cargando}>
        <Text style={estilos.textoBoton}>{cargando ? 'Leyendo…' : 'Actualizar'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#f4f6f8' },
  contenido: { padding: 24, paddingTop: 72, gap: 16 },
  titulo: { fontSize: 30, fontWeight: '700', color: '#17202a' },
  suave: { fontSize: 15, color: '#5d6d7e' },
  texto: { fontSize: 17, color: '#17202a' },
  grande: { fontSize: 56, fontWeight: '800', color: '#1e8449' },
  tarjeta: { backgroundColor: '#fff', borderRadius: 16, padding: 20, gap: 8 },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  error: { fontSize: 16, color: '#b03a2e' },
  boton: { backgroundColor: '#1e8449', borderRadius: 14, padding: 16, alignItems: 'center' },
  textoBoton: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
