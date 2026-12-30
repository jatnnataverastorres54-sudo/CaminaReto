// La semana en curso: carrera o tabla, y el anuncio del resultado anterior.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { diasQueQuedan } from '../calculos';
import Carrera from '../Carrera';
import { leerHistorial, leerSemana, nombreDe } from '../datos';
import { mensajeDeError } from '../errores';
import Pullas from '../Pullas';
import { Aviso, Boton, Opciones, Pantalla, Suave, Tarjeta, Titulo, color, letra } from '../ui';
import Resultado from './Resultado';

export const MODOS = {
  ganador: 'lo escoge quien gane',
  ruleta: 'lo decide la ruleta',
  votacion: 'se decide por votación',
  perdedor: 'lo elige quien pierda',
};

export default function Reto({ usuarioId, grupo, selector, guardado }) {
  const [datos, setDatos] = useState(null);
  const [vista, setVista] = useState('carrera');
  const [anuncio, setAnuncio] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const actual = await leerSemana(grupo.id);
      setDatos({ grupoId: grupo.id, ...actual });
      setError(null);
      // El último cierre se anuncia una sola vez, si fue hace menos de 7 días.
      const [ultima] = await leerHistorial(grupo.id);
      const reciente = ultima && Date.now() - new Date(ultima.cerrada_en) < 7 * 86400000;
      if (reciente && !(await AsyncStorage.getItem(`resultado:${ultima.id}`))) setAnuncio(ultima);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [grupo.id]);

  useEffect(() => {
    cargar();
  }, [cargar, guardado]);

  // En vivo: cada 10 segundos se vuelven a leer las posiciones.
  useEffect(() => {
    let vigente = true;
    const reloj = setInterval(async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const actual = await leerSemana(grupo.id);
        if (vigente) setDatos({ grupoId: grupo.id, ...actual });
      } catch {
        // Sin conexión: se queda lo último que se vio.
      }
    }, 10000);
    return () => {
      vigente = false;
      clearInterval(reloj);
    };
  }, [grupo.id]);

  if (anuncio) {
    return (
      <Resultado
        semana={anuncio}
        grupo={grupo}
        usuarioId={usuarioId}
        alSeguir={() => {
          AsyncStorage.setItem(`resultado:${anuncio.id}`, 'si').catch(() => {});
          setAnuncio(null);
        }}
      />
    );
  }

  const actual = datos?.grupoId === grupo.id ? datos : null;
  const corredores =
    actual?.posiciones.map((p) => ({
      id: p.usuario_id,
      nombre: nombreDe(grupo, p.usuario_id, usuarioId),
      pasos: p.pasos,
      puesto: p.puesto,
      avatar: grupo.miembros.find((m) => m.usuario_id === p.usuario_id)?.perfiles?.avatar,
    })) ?? [];
  const esperando = actual ? grupo.miembros.filter((m) => !actual.posiciones.some((p) => p.usuario_id === m.usuario_id)) : [];
  const quedan = actual ? diasQueQuedan(actual.semana.inicio, actual.semana.dias ?? 7, new Date()) : null;
  const ultimo = corredores.length ? corredores[corredores.length - 1].puesto : 0;

  return (
    <Pantalla>
      {selector}
      <View style={estilos.encabezado}>
        <Titulo>La carrera</Titulo>
        {actual && <Text style={estilos.quedan}>{quedan === 0 ? 'Último día' : `Quedan ${quedan} días`}</Text>}
      </View>
      <Aviso>{error}</Aviso>

      <Opciones opciones={[['carrera', 'Carrera'], ['tabla', 'Tabla']]} valor={vista} alElegir={setVista} />

      {vista === 'carrera' && corredores.length > 0 && (
        <>
          <Carrera key={grupo.id} corredores={corredores} />
          <Text style={estilos.vivo}>● En vivo</Text>
          <Suave style={{ textAlign: 'center', fontSize: 14 }}>Desliza con el dedo para ver a los demás</Suave>
        </>
      )}

      {vista === 'tabla' &&
        corredores.map((c) => {
          const primero = c.puesto === 1 && c.pasos > 0;
          const paga = corredores.length > 1 && c.puesto === ultimo && !primero && c.puesto > 1;
          return (
            <View
              key={c.id}
              style={[estilos.fila, primero && { backgroundColor: color.dorado }, paga && { backgroundColor: color.coral }, c.id === usuarioId && estilos.mia]}
            >
              <Text style={estilos.puesto}>{c.puesto}</Text>
              <View style={{ flex: 1 }}>
                <Text style={estilos.nombre}>{c.nombre}</Text>
                {primero && <Text style={estilos.nota}>Va ganando</Text>}
                {paga && <Text style={[estilos.nota, { color: color.coralOscuro }]}>Por ahora paga</Text>}
              </View>
              <Text style={estilos.nombre}>{c.pasos}</Text>
            </View>
          );
        })}

      {esperando.length > 0 && (
        <Suave style={{ fontSize: 14 }}>
          Compiten desde el próximo reto: {esperando.map((m) => m.perfiles?.nombre).join(', ')}
        </Suave>
      )}

      {actual && (
        <Pullas key={actual.semana.id} semanaId={actual.semana.id} posiciones={actual.posiciones} grupo={grupo} usuarioId={usuarioId} />
      )}

      {actual && (
        <Tarjeta>
          <Text style={estilos.nombre}>Premio: {MODOS[actual.semana.modo]}</Text>
          {corredores.length < 2 && <Suave style={{ fontSize: 14 }}>Hace falta al menos un rival para que alguien pague.</Suave>}
        </Tarjeta>
      )}
      <Boton tipo="enlace" texto="Actualizar" onPress={cargar} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quedan: { fontFamily: letra.extra, fontSize: 13, color: color.doradoOscuro, backgroundColor: color.dorado, borderRadius: 14, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, borderWidth: 2, borderColor: 'transparent' },
  mia: { borderColor: color.verde },
  puesto: { fontFamily: letra.negra, fontSize: 17, width: 26, color: color.suave },
  nombre: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  vivo: { fontFamily: letra.negra, fontSize: 14, color: color.coralOscuro, textAlign: 'center' },
  nota: { fontFamily: letra.fuerte, fontSize: 13, color: color.doradoOscuro },
});
