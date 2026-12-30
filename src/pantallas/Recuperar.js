// Recuperar la contraseña: llega un código al correo y con él se pone una nueva.
import { useState } from 'react';
import { Alert } from 'react-native';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla, Suave, Titulo } from '../ui';

export default function Recuperar({ correoInicial, volver }) {
  const [correo, setCorreo] = useState(correoInicial);
  const [enviado, setEnviado] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const email = correo.trim().toLowerCase();

  async function pedirCodigo() {
    if (!email) return setError('Escribe tu correo.');
    setOcupado(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setOcupado(false);
    if (error) return setError(mensajeDeError(error));
    setEnviado(true);
  }

  async function cambiar() {
    if (!codigo.trim()) return setError('Escribe el código que llegó al correo.');
    if (clave.length < 8) return setError('La contraseña nueva necesita 8 caracteres o más.');
    setOcupado(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ email, token: codigo.trim(), type: 'recovery' });
    if (error) {
      setOcupado(false);
      return setError(mensajeDeError(error));
    }
    // Con el código ya se abre la sesión y esta pantalla se cierra: si algo falla, se avisa aparte.
    const cambio = await supabase.auth.updateUser({ password: clave });
    if (cambio.error) Alert.alert('La contraseña no cambió', mensajeDeError(cambio.error));
  }

  return (
    <Pantalla>
      <Titulo>Recuperar contraseña</Titulo>
      <Suave>
        {enviado
          ? `Si ${email} tiene cuenta, le llegará un código. Mira también en spam.`
          : 'Te mandamos un código a tu correo.'}
      </Suave>
      <Campo etiqueta="Correo" value={correo} onChangeText={setCorreo} editable={!enviado} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      {enviado && (
        <>
          <Campo etiqueta="Código" value={codigo} onChangeText={setCodigo} keyboardType="number-pad" maxLength={10} />
          <Campo etiqueta="Contraseña nueva" value={clave} onChangeText={setClave} secureTextEntry autoCapitalize="none" placeholder="Mínimo 8 caracteres" />
        </>
      )}
      <Aviso>{error}</Aviso>
      <Boton texto={enviado ? 'Cambiar contraseña' : 'Enviarme el código'} onPress={enviado ? cambiar : pedirCodigo} ocupado={ocupado} />
      {enviado && <Boton tipo="enlace" texto="Enviar otro código" onPress={pedirCodigo} />}
      <Boton tipo="enlace" texto="Volver" onPress={volver} />
    </Pantalla>
  );
}
