import { t } from '../idioma';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { mensajeDeError } from '../errores';
import { PREGUNTAS } from '../preguntas';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Opciones, Pantalla, Suave, Titulo } from '../ui';
import Recuperar from './Recuperar';

export default function Entrar() {
  const [nueva, setNueva] = useState(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [olvido, setOlvido] = useState(false);
  const [pregunta, setPregunta] = useState(PREGUNTAS[0][0]);
  const [respuesta, setRespuesta] = useState('');

  async function enviar() {
    const email = correo.trim().toLowerCase();
    if (nueva && !nombre.trim()) return setError(t('Escribe tu nombre de usuario.'));
    if (nueva && respuesta.trim().length < 2) return setError(t('Responde la pregunta de seguridad.'));
    if (!email || clave.length < 8) return setError(t('Escribe tu correo y una contraseña de 8 caracteres o más.'));

    setOcupado(true);
    setError(null);
    if (nueva) {
      // Si falta fase9.sql esta consulta falla y se sigue: el servidor le agrega un número.
      const libre = await supabase.rpc('nombre_libre', { p_nombre: nombre.trim() });
      if (libre.data === false) {
        setOcupado(false);
        return setError(t('Ese nombre ya está en uso. Elige otro.'));
      }
    }
    const { data, error } = nueva
      ? await supabase.auth.signUp({ email, password: clave, options: { data: { nombre: nombre.trim() } } })
      : await supabase.auth.signInWithPassword({ email, password: clave });
    // Si todo va bien, App.js se entera de la sesión y cambia de pantalla.
    if (nueva && data.session) {
      const guardada = await supabase.rpc('guardar_pregunta', { p_pregunta: pregunta, p_respuesta: respuesta });
      if (guardada.error) Alert.alert(t('No se guardó tu pregunta'), t('Ponla luego desde el menú.'));
    }
    if (error) setError(mensajeDeError(error));
    else if (!data.session) setError(t('La cuenta se creó, pero falta confirmarla. Avisa a quien administra la app.'));
    setOcupado(false);
  }

  if (olvido) return <Recuperar volver={() => setOlvido(false)} />;

  return (
    <Pantalla>
      <View style={{ alignItems: 'center' }}>
        <Svg width={180} height={160} viewBox="0 0 180 160">
          <Circle cx="90" cy="80" r="76" fill="#E3F3E8" />
          <Circle cx="136" cy="36" r="18" fill="#FFD45C" />
          <Path d="M36 126 C62 108 66 90 90 88 S120 70 130 52" fill="none" stroke="#1F7A4D" strokeWidth="8" strokeLinecap="round" strokeDasharray="2 18" />
          <Ellipse cx="66" cy="70" rx="13" ry="21" rotation="-18" origin="66, 70" fill="#1F7A4D" />
          <Ellipse cx="108" cy="116" rx="13" ry="21" rotation="18" origin="108, 116" fill="#D4572A" />
        </Svg>
      </View>
      <View>
        <Titulo style={{ textAlign: 'center', fontSize: 36 }}>Pasly</Titulo>
        <Suave style={{ textAlign: 'center' }}>{t('Camina, compite y que el último invite.')}</Suave>
      </View>

      {nueva && <Campo etiqueta={t('Nombre de usuario')} value={nombre} onChangeText={setNombre} maxLength={30} placeholder={t('Como te conocen')} />}
      <Campo etiqueta={t('Correo')} value={correo} onChangeText={setCorreo} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} placeholder={t('tucorreo@ejemplo.com')} />
      <Campo etiqueta={t('Contraseña')} value={clave} onChangeText={setClave} secureTextEntry autoCapitalize="none" placeholder={t('Mínimo 8 caracteres')} />
      {nueva && (
        <>
          <Suave>{t('Pregunta de seguridad, por si olvidas la contraseña:')}</Suave>
          <Opciones opciones={PREGUNTAS.map(([valor, corto]) => [valor, t(corto)])} valor={pregunta} alElegir={setPregunta} />
          <Suave>{t(pregunta)}</Suave>
          <Campo etiqueta={t('Respuesta')} value={respuesta} onChangeText={setRespuesta} autoCapitalize="none" autoCorrect={false} />
        </>
      )}
      <Aviso>{error}</Aviso>

      <Boton texto={t(nueva ? 'Crear cuenta' : 'Entrar')} onPress={enviar} ocupado={ocupado} />
      <Boton
        tipo="enlace"
        texto={t(nueva ? 'Ya tengo cuenta' : '¿Primera vez? Crea tu cuenta')}
        onPress={() => {
          setNueva(!nueva);
          setError(null);
        }}
      />
      {!nueva && <Boton tipo="enlace" texto={t('¿Olvidaste tu contraseña?')} onPress={() => setOlvido(true)} />}
    </Pantalla>
  );
}
