// Récords del grupo, rachas y tus medallas. Se calculan con lo que ya está guardado.
import { t } from '../idioma';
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
        <Text style={estilos.titulo}>{t('Récords del grupo')}</Text>
        <Text style={estilos.texto}>
          {mejorDia ? t('Mejor día: {nombre}, {pasos} pasos', { nombre: nombre(mejorDia.usuario_id), pasos: mejorDia.pasos }) : t('Mejor día: todavía no hay')}
        </Text>
        <Text style={estilos.texto}>
          {reto ? t('Mejor reto: {nombre}, {pasos} pasos ({fechas})', { nombre: nombre(reto.usuario_id), pasos: reto.pasos, fechas: rangoSemana(reto.inicio, reto.dias) }) : t('Mejor reto: todavía no ha cerrado ninguno')}
        </Text>
      </Tarjeta>

      <Tarjeta>
        <Text style={estilos.titulo}>{t('Rachas')}</Text>
        {grupo.miembros.map((m) => {
          const r = resumen(semanas, m.usuario_id);
          return (
            <View key={m.usuario_id}>
              <Text style={estilos.quien}>{nombre(m.usuario_id)}</Text>
              <Suave style={{ fontSize: 14 }}>
                🔥 {t('{dias} días · ganó {ganados} · pagó {pagados}', { dias: rachaDeDias(recientes, m.usuario_id, hoy), ganados: r.ganados, pagados: r.pagados })}
                {r.racha > 1 ? ` · ${t('{n} victorias seguidas', { n: r.racha })}` : ''}
              </Suave>
            </View>
          );
        })}
        <Suave style={{ fontSize: 13 }}>{t('La racha de días cuenta los que llegaste a {meta} pasos.', { meta: META_DIARIA })}</Suave>
      </Tarjeta>

      <Tarjeta>
        <Text style={estilos.titulo}>{t('Tus medallas')}</Text>
        {medallas(semanas, [...recientes, ...(mejorDia ? [mejorDia] : [])], usuarioId).map((m) => (
          <Text key={m.nombre} style={[estilos.texto, !m.lograda && { opacity: 0.35 }]}>
            {m.icono} {t(m.nombre)}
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
