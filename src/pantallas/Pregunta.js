// Poner o cambiar la pregunta de seguridad con la sesión abierta.
import { t } from '../idioma';
import { useState } from 'react';
import { Alert } from 'react-native';
import { mensajeDeError } from '../errores';
import { PREGUNTAS } from '../preguntas';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Opciones, Pantalla, Suave } from '../ui';

export default function Pregunta({ encabezado, alTerminar }) {
  const [pregunta, setPregunta] = useState(PREGUNTAS[0][0]);
  const [respuesta, setRespuesta] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function guardar() {
    if (respuesta.trim().length < 2) return setError(t('Escribe una respuesta.'));
    setOcupado(true);
    setError(null);
    const { error } = await supabase.rpc('guardar_pregunta', { p_pregunta: pregunta, p_respuesta: respuesta });
    setOcupado(false);
    if (error) return setError(mensajeDeError(error));
    Alert.alert(t('Listo'), t('Tu pregunta de seguridad quedó guardada.'));
    alTerminar();
  }

  return (
    <Pantalla>
      {encabezado}
      <Suave>{t('Sirve para recuperar tu cuenta si olvidas la contraseña.')}</Suave>
      <Opciones opciones={PREGUNTAS.map(([valor, corto]) => [valor, t(corto)])} valor={pregunta} alElegir={setPregunta} />
      <Suave>{t(pregunta)}</Suave>
      <Campo etiqueta={t('Respuesta')} value={respuesta} onChangeText={setRespuesta} autoCapitalize="none" autoCorrect={false} />
      <Aviso>{error}</Aviso>
      <Boton texto={t('Guardar')} onPress={guardar} ocupado={ocupado} />
    </Pantalla>
  );
}
