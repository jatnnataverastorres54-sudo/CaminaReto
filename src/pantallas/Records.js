// Récords del grupo, rachas y tus medallas. Se calculan con lo que ya está guardado.
import { StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { fechaTexto, medallas, mejorReto, META_DIARIA, rachaDeDias, rangoSemana, resumen, sumarDias } from '../calculos';
import { leerDiasDelGrupo, nombreDe } from '../datos';
import { mensajeDeError } from '../errores';
import { Aviso, Suave, Tarjeta, color, letra } from '../ui';

export default function Records({ usuarioId, grupo, semanas }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const hoy = fechaTexto(new Date());

  useEffect(() => {
    leerDiasDelGrupo(grupo.miembros.map((m) => m.usuario_id), sumarDias(hoy, -90))
      .then(setDatos)
      .catch((e) => setError(mensajeDeError(e)));
  }, [grupo, hoy]);

  if (!datos) return <Aviso>{error}</Aviso>;

  const nombre = (id) => nombreDe(grupo, id, usuarioId);
  const reto = mejorReto(semanas);
  const { recientes, mejorDia } = datos;

  return (
    <>
      <Tarjeta>
        <Text style={estilos.titulo}>Récords del grupo</Text>
        <Text style={estilos.texto}>
          Mejor día: {mejorDia ? `${nombre(mejorDia.usuario_id)}, ${mejorDia.pasos} pasos` : 'todavía no hay'}
        </Text>
        <Text style={estilos.texto}>
          Mejor reto: {reto ? `${nombre(reto.usuario_id)}, ${reto.pasos} pasos (${rangoSemana(reto.inicio, reto.dias)})` : 'todavía no ha cerrado ninguno'}
        </Text>
      </Tarjeta>

      <Tarjeta>
        <Text style={estilos.titulo}>Rachas</Text>
        {grupo.miembros.map((m) => {
          const r = resumen(semanas, m.usuario_id);
          return (
            <View key={m.usuario_id}>
              <Text style={estilos.quien}>{nombre(m.usuario_id)}</Text>
              <Suave style={{ fontSize: 14 }}>
                🔥 {rachaDeDias(recientes, m.usuario_id, hoy)} días · ganó {r.ganados} · pagó {r.pagados}
                {r.racha > 1 ? ` · ${r.racha} victorias seguidas` : ''}
              </Suave>
            </View>
          );
        })}
        <Suave style={{ fontSize: 13 }}>La racha de días cuenta los que llegaste a {META_DIARIA} pasos.</Suave>
      </Tarjeta>

      <Tarjeta>
        <Text style={estilos.titulo}>Tus medallas</Text>
        {medallas(semanas, [...recientes, ...(mejorDia ? [mejorDia] : [])], usuarioId).map((m) => (
          <Text key={m.nombre} style={[estilos.texto, !m.lograda && { opacity: 0.35 }]}>
            {m.icono} {m.nombre}
          </Text>
        ))}
      </Tarjeta>
    </>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.negra, fontSize: 18, color: color.texto },
  texto: { fontFamily: letra.fuerte, fontSize: 16, color: color.texto },
  quien: { fontFamily: letra.extra, fontSize: 16, color: color.texto },
});
