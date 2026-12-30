// Lo que le dicen a quien va de último y los botones para decírselo.
import { t } from './idioma';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { leerPullas, nombreDe } from './datos';
import { mensajeDeError } from './errores';
import { FRASES } from './frases';
import { supabase } from './supabase';
import { Aviso, Suave, Tarjeta, color, letra } from './ui';

// `posiciones` cambia cada vez que se releen en vivo: las frases se releen con ellas.
export function usePullas(semanaId, posiciones) {
  const [pullas, setPullas] = useState([]);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    if (!semanaId) return;
    try {
      setPullas(await leerPullas(semanaId));
      setError(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [semanaId]);

  useEffect(() => {
    cargar();
  }, [cargar, posiciones]);

  async function mandar(para, frase) {
    const { error } = await supabase.rpc('mandar_pulla', { p_semana: semanaId, p_para: para, p_frase: frase });
    if (error) return setError(mensajeDeError(error));
    await cargar();
  }

  return { pullas, error, mandar };
}

export default function Pullas({ pullas, error, mandar, posiciones, grupo, usuarioId }) {
  const peor = Math.max(0, ...posiciones.map((p) => p.puesto));
  const ultimos = peor > 1 ? posiciones.filter((p) => p.puesto === peor) : [];
  const yoVoyDeUltimo = ultimos.some((p) => p.usuario_id === usuarioId);
  const nombre = (id) => nombreDe(grupo, id, usuarioId);

  return (
    <>
      <Aviso>{error}</Aviso>
      {pullas.length > 0 && (
        <Tarjeta>
          <Text style={estilos.titulo}>{t('Lo que se dice')}</Text>
          {pullas.slice(0, 5).map((p) => (
            <Text key={`${p.de_id}-${p.fecha}`} style={estilos.texto}>
              <Text style={estilos.quien}>
                {nombre(p.de_id)} → {nombre(p.para_id)}:{' '}
              </Text>
              {t(FRASES[p.frase])}
            </Text>
          ))}
        </Tarjeta>
      )}
      {!yoVoyDeUltimo && ultimos.length > 0 && (
        <Tarjeta>
          <Text style={estilos.titulo}>{t('Dile algo a {nombre}', { nombre: nombre(ultimos[0].usuario_id) })}</Text>
          {FRASES.map((frase, i) => (
            <Pressable key={frase} accessibilityRole="button" onPress={() => mandar(ultimos[0].usuario_id, i)} style={estilos.opcion}>
              <Text style={estilos.texto}>{t(frase)}</Text>
            </Pressable>
          ))}
          <Suave style={{ fontSize: 13 }}>{t('Una al día: si tocas otra, la cambia.')}</Suave>
        </Tarjeta>
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  texto: { fontFamily: letra.fuerte, fontSize: 15, color: color.texto },
  quien: { fontFamily: letra.negra },
  opcion: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, backgroundColor: color.fondo },
});
