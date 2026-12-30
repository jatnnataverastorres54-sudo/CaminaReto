// Los retos 2 contra 2 del grupo, dentro de la pestaña Reto.
import { t } from './idioma';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { nombreDe } from './datos';
import { mensajeDeError } from './errores';
import { equipo, leerDuelos, responderDuelo, teToca } from './retos';
import { Aviso, Boton, Suave, Tarjeta, color, letra } from './ui';

// `posiciones` cambia cada vez que se releen en vivo: los retos se releen con ellas.
export default function Duelos({ grupo, usuarioId, posiciones, alRetar }) {
  const [duelos, setDuelos] = useState([]);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setDuelos(await leerDuelos(grupo.id));
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [grupo.id]);

  useEffect(() => {
    cargar();
  }, [cargar, posiciones]);

  async function responder(id, acepta) {
    try {
      await responderDuelo(id, acepta);
      await cargar();
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }

  return (
    <>
      <Aviso>{error}</Aviso>
      {duelos.map((d) => (
        <Duelo key={d.id} duelo={d} grupo={grupo} usuarioId={usuarioId} responder={responder} />
      ))}
      {grupo.miembros.length >= 4 ? (
        <Boton tipo="borde" texto={t('Retar 2 vs 2 ⚔️')} onPress={alRetar} />
      ) : (
        <Suave style={{ fontSize: 14 }}>{t('Con 4 personas en el grupo se pueden retar 2 contra 2.')}</Suave>
      )}
    </>
  );
}

function Duelo({ duelo, grupo, usuarioId, responder }) {
  const { estado, jugadores, pasos, apuesta, quedan } = duelo;
  const a = equipo(grupo, jugadores.slice(0, 2), usuarioId);
  const b = equipo(grupo, jugadores.slice(2), usuarioId);
  const totalA = pasos ? pasos[0] + pasos[1] : 0;
  const totalB = pasos ? pasos[2] + pasos[3] : 0;
  const conMarcador = pasos && (estado === 'en_marcha' || estado === 'contando' || estado === 'terminado');

  const lado = (nombres, total, primero, va) => (
    <View style={[estilos.lado, va && { backgroundColor: color.dorado }]}>
      <Text style={estilos.equipo}>
        {va ? '👑 ' : ''}
        {nombres}
      </Text>
      <Text style={estilos.total}>{total}</Text>
      <Text style={estilos.detalle}>
        {[primero, primero + 1].map((i) => `${nombreDe(grupo, jugadores[i], usuarioId)} ${pasos[i]}`).join(' + ')}
      </Text>
    </View>
  );

  let nota;
  if (estado === 'rechazado') nota = `🐔 ${t('{nombre} dijo que no.', { nombre: nombreDe(grupo, duelo.rechazado_por, usuarioId) })}`;
  else if (estado === 'pendiente') {
    const faltan = jugadores.filter((id) => !duelo.aceptaron.includes(id));
    nota = t('Falta que acepte: {nombres}', { nombres: faltan.map((id) => nombreDe(grupo, id, usuarioId)).join(', ') });
  } else if (estado === 'manana') nota = t('Empieza mañana');
  else if (estado === 'en_marcha') nota = quedan === 1 ? t('Último día') : t('Quedan {n} días', { n: quedan });
  else if (estado === 'contando') nota = t('Terminó. El marcador se cierra a las 12:00.');
  else if (totalA === totalB) nota = t('Empate: nadie paga');
  else nota = t('Ganaron {ganan}. Paga: {pagan}.', { ganan: totalA > totalB ? a : b, pagan: totalA > totalB ? b : a });

  return (
    <Tarjeta>
      <Text style={estilos.titulo}>⚔️ 2 vs 2 · {apuesta}</Text>
      {conMarcador ? (
        <>
          {lado(a, totalA, 0, totalA > totalB)}
          {lado(b, totalB, 2, totalB > totalA)}
        </>
      ) : (
        <Text style={estilos.equipo}>
          {a} <Text style={{ color: color.coralOscuro }}>{t('contra')}</Text> {b}
        </Text>
      )}
      <Text style={estilos.nota}>{nota}</Text>
      {teToca(duelo, usuarioId) && (
        <>
          <Boton texto={t('Acepto 💪')} onPress={() => responder(duelo.id, true)} />
          <Boton tipo="enlace" texto={t('Me da miedo 🐔')} onPress={() => responder(duelo.id, false)} />
        </>
      )}
      {estado === 'pendiente' && jugadores[0] === usuarioId && (
        <Boton tipo="enlace" texto={t('Cancelar reto')} onPress={() => responder(duelo.id, false)} />
      )}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  lado: { borderRadius: 16, padding: 14, gap: 2, backgroundColor: color.fondo },
  equipo: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  total: { fontFamily: letra.negra, fontSize: 30, color: color.texto },
  detalle: { fontFamily: letra.fuerte, fontSize: 13, color: color.suave },
  nota: { fontFamily: letra.extra, fontSize: 14, color: color.suave },
});
