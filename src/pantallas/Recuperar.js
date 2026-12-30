// Recuperar la cuenta: nombre de usuario, pregunta de seguridad y contraseña nueva.
import { t } from '../idioma';
import { useEffect, useState } from 'react';
import { BackHandler, Alert } from 'react-native';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla, Suave, Titulo } from '../ui';

export default function Recuperar({ volver }) {
  const [usuario, setUsuario] = useState('');
  const [preguntas, setPreguntas] = useState(null); // null = aún no se ha buscado
  const [respuesta, setRespuesta] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      volver();
      return true;
    });
    return () => atras.remove();
  }, [volver]);

  async function buscar() {
    if (!usuario.trim()) return setError(t('Escribe tu nombre de usuario.'));
    setOcupado(true);
    setError(null);
    const { data, error } = await supabase.rpc('preguntas_de', { p_usuario: usuario });
    setOcupado(false);
    if (error) return setError(mensajeDeError(error));
    if (!data.length) return setError(t('No hay una cuenta con ese nombre y pregunta de seguridad.'));
    setPreguntas(data);
  }

  async function cambiar() {
    if (!respuesta.trim()) return setError(t('Escribe la respuesta.'));
    if (clave.length < 8) return setError(t('La contraseña necesita 8 caracteres o más.'));
    setOcupado(true);
    setError(null);
    const { data: correo, error } = await supabase.rpc('recuperar_clave', { p_usuario: usuario, p_respuesta: respuesta, p_nueva: clave });
    if (error || !correo) {
      setOcupado(false);
      return setError(error ? mensajeDeError(error) : t('La respuesta no es esa. Tras 5 fallos hay que esperar una hora.'));
    }
    // Con la contraseña puesta se entra directo; App.js cambia de pantalla solo.
    const entrada = await supabase.auth.signInWithPassword({ email: correo, password: clave });
    if (entrada.error) {
      setOcupado(false);
      return setError(mensajeDeError(entrada.error));
    }
    Alert.alert(t('Listo'), t('Tu cuenta es {correo} y ya tiene la contraseña que escribiste.', { correo }));
  }

  return (
    <Pantalla>
      <Titulo>{t('Recuperar cuenta')}</Titulo>
      <Campo etiqueta={t('Nombre de usuario')} value={usuario} onChangeText={setUsuario} editable={!preguntas} autoCorrect={false} maxLength={30} />
      {preguntas && (
        <>
          {preguntas.length > 1 ? <Suave>{t('Responde la tuya: {preguntas}', { preguntas: preguntas.map((p) => t(p)).join(' / ') })}</Suave> : <Suave>{t(preguntas[0])}</Suave>}
          <Campo etiqueta={t('Respuesta')} value={respuesta} onChangeText={setRespuesta} autoCapitalize="none" autoCorrect={false} />
          <Campo etiqueta={t('Contraseña')} value={clave} onChangeText={setClave} secureTextEntry autoCapitalize="none" placeholder={t('Nueva, o la misma de antes')} />
        </>
      )}
      <Aviso>{error}</Aviso>
      <Boton texto={t(preguntas ? 'Guardar y entrar' : 'Continuar')} onPress={preguntas ? cambiar : buscar} ocupado={ocupado} />
      <Boton tipo="enlace" texto={t('Volver')} onPress={volver} />
    </Pantalla>
  );
}
