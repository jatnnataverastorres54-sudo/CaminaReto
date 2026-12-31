// Las burlas del grupo y los botones para mandarlas.
import { t } from './idioma';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { leerPullas, nombreDe } from './datos';
import { mensajeDeError } from './errores';
import { FRASES } from './frases';
import { supabase } from './supabase';
import { Aviso, Boton, Campo, Suave, Tarjeta, color, letra } from './ui';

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

  async function mandar(para, frase, texto = null) {
    const { error } = await supabase.rpc('mandar_pulla', { p_semana: semanaId, p_para: para, p_frase: frase, p_texto: texto });
    if (error) return setError(mensajeDeError(error));
    await cargar();
    return true;
  }

  return { pullas, error, mandar };
}

export default function Pullas({ pullas, error, mandar, posiciones, grupo, usuarioId, alEnviar }) {
  const peor = Math.max(0, ...posiciones.map((p) => p.puesto));
  const otros = posiciones.filter((p) => p.usuario_id !== usuarioId);
  const [elegido, setElegido] = useState(null);
  // Si no eliges a nadie, va para quien esté más atrás.
  const para = otros.find((p) => p.usuario_id === elegido) ?? otros.find((p) => p.puesto === peor) ?? otros[otros.length - 1];
  const nombre = (id) => nombreDe(grupo, id, usuarioId);
  const [propia, setPropia] = useState('');

  // Se anima solo si de verdad se guardó.
  async function enviar(frase, texto) {
    if (!(await mandar(para.usuario_id, frase, texto))) return false;
    Vibration.vibrate(70);
    alEnviar(texto ?? t(FRASES[frase]));
    return true;
  }

  async function mandarPropia() {
    if (propia.trim() && (await enviar(0, propia.trim()))) setPropia('');
  }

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
              {p.texto ?? t(FRASES[p.frase])}
            </Text>
          ))}
        </Tarjeta>
      )}
      {para && (
        <Tarjeta>
          <Text style={estilos.titulo}>{t('Dile algo a {nombre}', { nombre: nombre(para.usuario_id) })}</Text>
          {otros.length > 1 && (
            <View style={estilos.personas}>
              {otros.map((p) => {
                const activo = p.usuario_id === para.usuario_id;
                return (
                  <Pressable key={p.usuario_id} accessibilityRole="button" accessibilityState={{ selected: activo }} onPress={() => setElegido(p.usuario_id)} style={[estilos.persona, activo && estilos.elegida]}>
                    <Text style={[estilos.texto, activo && estilos.textoElegido]}>{nombre(p.usuario_id)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {FRASES.map((frase, i) => (
            <Pressable key={frase} accessibilityRole="button" onPress={() => enviar(i)} style={({ pressed }) => [estilos.opcion, pressed && estilos.tocada]}>
              <Text style={estilos.texto}>{t(frase)}</Text>
            </Pressable>
          ))}
          <Campo etiqueta={t('O escribe la tuya')} value={propia} onChangeText={setPropia} maxLength={80} />
          <Boton texto={t('Enviar burla')} onPress={mandarPropia} />
          <Suave style={{ fontSize: 13 }}>{t('Una al día: si tocas otra, la cambia.')}</Suave>
        </Tarjeta>
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  personas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  persona: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: color.fondo },
  elegida: { backgroundColor: color.coralOscuro },
  textoElegido: { color: '#FFFFFF' },
  titulo: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  texto: { fontFamily: letra.fuerte, fontSize: 15, color: color.texto },
  quien: { fontFamily: letra.negra },
  tocada: { backgroundColor: color.coral, transform: [{ scale: 0.96 }] },
  opcion: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, backgroundColor: color.fondo },
});
