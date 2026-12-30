// Semanas cerradas: invitaciones pendientes y cumplidas.
import { t } from '../idioma';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rangoSemana } from '../calculos';
import { leerHistorial, nombreDe } from '../datos';
import { mensajeDeError } from '../errores';
import Prueba from '../Prueba';
import { supabase } from '../supabase';
import Records from './Records';
import { Aviso, Boton, Campo, Opciones, Pantalla, Suave, color, letra } from '../ui';

export default function Historial({ usuarioId, grupo, selector }) {
  const [datos, setDatos] = useState(null);
  const [escrito, setEscrito] = useState('');
  const [vista, setVista] = useState('retos');
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setDatos({ grupoId: grupo.id, semanas: await leerHistorial(grupo.id) });
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [grupo.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function llamar(funcion, datosLlamada) {
    const { error } = await supabase.rpc(funcion, datosLlamada);
    if (error) return setError(mensajeDeError(error));
    setEscrito('');
    await cargar();
  }
  const escoger = (semanaId, premio) => llamar('escoger_premio', { p_semana: semanaId, p_premio: premio });

  const nombre = (id) => nombreDe(grupo, id, usuarioId);
  const semanas = datos?.grupoId === grupo.id ? datos.semanas : null;

  return (
    <Pantalla>
      {selector}
      <Opciones opciones={[['retos', t('Retos')], ['records', t('Récords y medallas')]]} valor={vista} alElegir={setVista} />
      <Aviso>{error}</Aviso>
      {vista === 'records' && semanas && <Records usuarioId={usuarioId} grupo={grupo} semanas={semanas} />}
      {vista === 'retos' && semanas?.length === 0 && <Suave>{t('Todavía no ha terminado ningún reto. Cierran el lunes a las 12:00.')}</Suave>}

      {vista === 'retos' && semanas?.map((s) => {
        const ideas = s.opciones_premio.map((o) => o.texto);
        const meTocaEscoger =
          !s.premio && ((s.modo === 'ganador' && s.ganador_id === usuarioId) || (s.modo === 'perdedor' && s.perdedor_id === usuarioId));
        const pendiente = s.ganador_id && !s.cumplida_en;
        return (
          <View key={s.id} style={[estilos.tarjeta, pendiente && { backgroundColor: color.coral }]}>
            <Text style={estilos.titulo}>
              {s.ganador_id
                ? `${nombre(s.perdedor_id)} → ${nombre(s.ganador_id)}: ${s.premio ?? t('premio por escoger')}`
                : t('Empate: nadie paga')}
            </Text>
            <Text style={estilos.fecha}>
              {rangoSemana(s.inicio, s.dias)}
              {s.cumplida_en ? ` · ${t('cumplida')}` : pendiente ? ` · ${t('pendiente')}` : ''}
            </Text>

            {meTocaEscoger && s.modo === 'ganador' && (
              <>
                {ideas.length > 0 && <Opciones opciones={ideas.map((t) => [t, t])} alElegir={(t) => escoger(s.id, t)} />}
                <Campo etiqueta={t('O escribe lo que quieras')} value={escrito} onChangeText={setEscrito} maxLength={60} />
                <Boton texto={t('Escoger')} onPress={() => escrito.trim() && escoger(s.id, escrito.trim())} />
              </>
            )}
            {meTocaEscoger && s.modo === 'perdedor' && (
              ideas.length > 0 ? (
                <>
                  <Suave style={{ fontSize: 14 }}>{t('Te toca escoger qué invitas:')}</Suave>
                  <Opciones opciones={ideas.map((t) => [t, t])} alElegir={(t) => escoger(s.id, t)} />
                </>
              ) : (
                <Suave style={{ fontSize: 14 }}>{t('Nadie propuso ideas: pónganse de acuerdo entre ustedes.')}</Suave>
              )
            )}

            {s.ganador_id && (
              <Prueba
                semana={s}
                grupoId={grupo.id}
                puedeSubir={s.ganador_id === usuarioId || s.perdedor_id === usuarioId}
                alSubir={cargar}
              />
            )}

            {pendiente && s.ganador_id === usuarioId && (
              <Boton tipo="borde" texto={t('Marcar como cumplida')} onPress={() => llamar('marcar_cumplida', { p_semana: s.id })} />
            )}
          </View>
        );
      })}
      <Boton tipo="enlace" texto={t('Actualizar')} onPress={cargar} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, gap: 10 },
  titulo: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  fecha: { fontFamily: letra.fuerte, fontSize: 14, color: color.suave },
});
