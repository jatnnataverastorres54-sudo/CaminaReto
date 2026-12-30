import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla, Suave, Titulo } from '../ui';
import Recuperar from './Recuperar';

export default function Entrar() {
  const [nueva, setNueva] = useState(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [olvido, setOlvido] = useState(false);

  async function enviar() {
    const email = correo.trim().toLowerCase();
    if (nueva && !nombre.trim()) return setError('Escribe tu nombre.');
    if (!email || clave.length < 8) return setError('Escribe tu correo y una contraseña de 8 caracteres o más.');

    setOcupado(true);
    setError(null);
    const { data, error } = nueva
      ? await supabase.auth.signUp({ email, password: clave, options: { data: { nombre: nombre.trim() } } })
      : await supabase.auth.signInWithPassword({ email, password: clave });
    // Si todo va bien, App.js se entera de la sesión y cambia de pantalla.
    if (error) setError(mensajeDeError(error));
    else if (!data.session) setError('La cuenta se creó, pero falta confirmarla. Avisa a quien administra la app.');
    setOcupado(false);
  }

  if (olvido) return <Recuperar correoInicial={correo} volver={() => setOlvido(false)} />;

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
        <Suave style={{ textAlign: 'center' }}>Camina, compite y que el último invite.</Suave>
      </View>

      {nueva && <Campo etiqueta="Tu nombre" value={nombre} onChangeText={setNombre} maxLength={30} placeholder="Como te conocen" />}
      <Campo etiqueta="Correo" value={correo} onChangeText={setCorreo} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} placeholder="tucorreo@ejemplo.com" />
      <Campo etiqueta="Contraseña" value={clave} onChangeText={setClave} secureTextEntry autoCapitalize="none" placeholder="Mínimo 8 caracteres" />
      <Aviso>{error}</Aviso>

      <Boton texto={nueva ? 'Crear cuenta' : 'Entrar'} onPress={enviar} ocupado={ocupado} />
      <Boton
        tipo="enlace"
        texto={nueva ? 'Ya tengo cuenta' : '¿Primera vez? Crea tu cuenta'}
        onPress={() => {
          setNueva(!nueva);
          setError(null);
        }}
      />
      {!nueva && <Boton tipo="enlace" texto="¿Olvidaste tu contraseña?" onPress={() => setOlvido(true)} />}
    </Pantalla>
  );
}
