// Escoger pareja y rivales para un reto 2 contra 2.
import { t } from '../idioma';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text } from 'react-native';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Opciones, Pantalla, Suave, Titulo, color, letra } from '../ui';

const DURACIONES = [[1, '1 día'], [3, '3 días'], [7, '1 semana']];

export default function Retar({ grupo, usuarioId, alTerminar }) {
  const [pareja, setPareja] = useState(null);
  const [rivales, setRivales] = useState([]);
  const [dias, setDias] = useState(3);
  const [apuesta, setApuesta] = useState(() => t('Los helados 🍦'));
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const listo = pareja && rivales.length === 2 && apuesta.trim();

  useEffect(() => {
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      alTerminar();
      return true;
    });
    return () => atras.remove();
  }, [alTerminar]);

  // Primero la pareja y luego los dos rivales; tocar otra vez quita.
  function tocar(id) {
    if (pareja === id) return setPareja(null);
    if (rivales.includes(id)) return setRivales(rivales.filter((r) => r !== id));
    if (!pareja) return setPareja(id);
    if (rivales.length < 2) setRivales([...rivales, id]);
  }

  async function enviar() {
    if (!listo) return setError(t('Escoge tu pareja, dos rivales y qué se apuesta.'));
    setOcupado(true);
    const { error } = await supabase.rpc('crear_duelo', {
      p_grupo: grupo.id,
      p_pareja: pareja,
      p_rival1: rivales[0],
      p_rival2: rivales[1],
      p_dias: dias,
      p_apuesta: apuesta.trim(),
    });
    setOcupado(false);
    if (error) return setError(mensajeDeError(error));
    alTerminar();
  }

  return (
    <Pantalla>
      <Titulo>{t('Retar 2 vs 2')}</Titulo>
      <Suave>{t(!pareja ? '1. Toca a tu pareja' : rivales.length < 2 ? '2. Toca a los dos rivales' : '¡Listo! Envía el reto')}</Suave>
      {grupo.miembros
        .filter((m) => m.usuario_id !== usuarioId)
        .map((m) => {
          const mia = pareja === m.usuario_id;
          const rival = rivales.includes(m.usuario_id);
          return (
            <Pressable
              key={m.usuario_id}
              accessibilityRole="button"
              accessibilityState={{ selected: mia || rival }}
              onPress={() => tocar(m.usuario_id)}
              style={[estilos.persona, mia && estilos.pareja, rival && estilos.rival]}
            >
              <Text style={estilos.nombre}>{m.perfiles?.nombre}</Text>
              <Text style={[estilos.marca, rival && { color: color.coralOscuro }]}>{mia ? t('Mi pareja') : rival ? t('Rival') : ''}</Text>
            </Pressable>
          );
        })}
      <Text style={estilos.etiqueta}>{t('¿Cuánto dura? (empieza al día siguiente de que acepten)')}</Text>
      <Opciones opciones={DURACIONES.map(([d, texto]) => [d, t(texto)])} valor={dias} alElegir={setDias} />
      <Campo etiqueta={t('¿Qué se apuesta?')} value={apuesta} onChangeText={setApuesta} maxLength={60} />
      <Aviso>{error}</Aviso>
      <Boton texto={t('Enviar reto ⚔️')} ocupado={ocupado} onPress={enviar} />
      <Boton tipo="enlace" texto={t('Volver')} onPress={alTerminar} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  persona: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderRadius: 16, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
  pareja: { borderColor: color.verde, backgroundColor: color.verdeClaro },
  rival: { borderColor: color.coralOscuro, backgroundColor: color.coral },
  nombre: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  marca: { fontFamily: letra.negra, fontSize: 13, color: color.verde },
  etiqueta: { fontFamily: letra.extra, fontSize: 14, color: color.texto },
});
