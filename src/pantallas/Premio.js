// Cómo se decide el premio, las ideas de la semana y la votación.
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { sumarDias } from '../calculos';
import { leerDuracion, leerModo, leerPremio, leerSemana } from '../datos';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Opciones, Pantalla, Suave, Tarjeta, color, letra } from '../ui';
import { MODOS } from './Reto';

export default function Premio({ usuarioId, grupo, selector }) {
  const [datos, setDatos] = useState(null);
  const [idea, setIdea] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const { semana } = await leerSemana(grupo.id);
      const [premio, proximo, duracion] = await Promise.all([
        leerPremio(semana.id),
        leerModo(grupo.id, sumarDias(semana.inicio, semana.dias ?? 7)),
        leerDuracion(grupo.id),
      ]);
      setDatos({ grupoId: grupo.id, semana, ...premio, proximo: proximo ?? semana.modo, duracion });
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [grupo.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function hacer(accion, limpiar) {
    setOcupado(true);
    const { error } = await accion();
    if (error) setError(mensajeDeError(error));
    else {
      limpiar?.();
      await cargar();
    }
    setOcupado(false);
  }

  const actual = datos?.grupoId === grupo.id ? datos : null;
  const vota = actual?.semana.modo === 'votacion';

  const proponer = () => {
    if (!idea.trim()) return setError('Escribe una idea, por ejemplo: un helado.');
    hacer(() => supabase.from('opciones_premio').insert({ semana_id: actual.semana.id, texto: idea.trim() }), () => setIdea(''));
  };
  const votar = (opcionId) =>
    hacer(() => supabase.from('votos').upsert({ semana_id: actual.semana.id, opcion_id: opcionId }, { onConflict: 'semana_id,usuario_id' }));

  return (
    <Pantalla>
      {selector}
      <Aviso>{error}</Aviso>

      {actual && (
        <>
          <Tarjeta>
            <Text style={estilos.subtitulo}>En este reto {MODOS[actual.semana.modo]}</Text>
            {actual.opciones.length === 0 && <Suave style={{ fontSize: 14 }}>Todavía no hay ideas.</Suave>}
            {actual.opciones.map((o) => {
              const votos = actual.votos.filter((v) => v.opcion_id === o.id).length;
              const mia = actual.votos.some((v) => v.opcion_id === o.id && v.usuario_id === usuarioId);
              return (
                <Pressable
                  key={o.id}
                  disabled={!vota || ocupado}
                  onPress={() => votar(o.id)}
                  accessibilityState={{ selected: mia }}
                  style={[estilos.idea, mia && estilos.votada]}
                >
                  <Text style={estilos.texto}>{o.texto}</Text>
                  {vota && <Text style={estilos.texto}>{votos} {votos === 1 ? 'voto' : 'votos'}</Text>}
                </Pressable>
              );
            })}
            {vota && actual.opciones.length > 0 && <Suave style={{ fontSize: 14 }}>Toca una idea para votar.</Suave>}
            <Campo etiqueta="Proponer una idea" value={idea} onChangeText={setIdea} maxLength={60} placeholder="Un helado" />
            <Boton texto="Agregar" onPress={proponer} ocupado={ocupado} />
          </Tarjeta>

          <View style={{ gap: 10 }}>
            <Text style={estilos.subtitulo}>Para el próximo reto</Text>
            <Opciones
              opciones={[['ganador', 'Escoge quien gana'], ['ruleta', 'Ruleta'], ['votacion', 'Votación'], ['perdedor', 'Elige quien pierde']]}
              valor={actual.proximo}
              alElegir={(modo) => hacer(() => supabase.rpc('elegir_modo', { p_grupo: grupo.id, p_modo: modo }))}
            />
            <Suave style={{ fontSize: 14 }}>Cómo se decide el premio.</Suave>
            <Opciones
              opciones={[[7, '1 semana'], [14, '2 semanas'], [28, '4 semanas']]}
              valor={actual.duracion}
              alElegir={(dias) => hacer(() => supabase.rpc('elegir_duracion', { p_grupo: grupo.id, p_dias: dias }))}
            />
            <Suave style={{ fontSize: 14 }}>Cuánto dura. Cualquiera del grupo puede cambiarlo antes de que empiece.</Suave>
          </View>
        </>
      )}
      <Boton tipo="enlace" texto="Actualizar" onPress={cargar} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subtitulo: { fontFamily: letra.negra, fontSize: 18, color: color.texto },
  idea: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, minHeight: 48, alignItems: 'center', paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderColor: color.borde },
  votada: { borderColor: color.verde, backgroundColor: color.verdeClaro },
  texto: { fontFamily: letra.extra, fontSize: 16, color: color.texto, flexShrink: 1 },
});
