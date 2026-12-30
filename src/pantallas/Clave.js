// Cambiar la contraseña con la sesión abierta.
import { useState } from 'react';
import { Alert } from 'react-native';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla } from '../ui';

export default function Clave({ correo, encabezado, alTerminar }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function guardar() {
    if (nueva.length < 8) return setError('La contraseña nueva necesita 8 caracteres o más.');
    if (nueva !== repetida) return setError('Las dos contraseñas nuevas no son iguales.');
    setOcupado(true);
    setError(null);
    // Primero se comprueba la actual, por si alguien agarra tu teléfono desbloqueado.
    const prueba = await supabase.auth.signInWithPassword({ email: correo, password: actual });
    const { error } = prueba.error ? prueba : await supabase.auth.updateUser({ password: nueva });
    setOcupado(false);
    if (error) return setError(prueba.error ? 'La contraseña actual no es esa.' : mensajeDeError(error));
    Alert.alert('Listo', 'Tu contraseña cambió.');
    alTerminar();
  }

  const secreto = { secureTextEntry: true, autoCapitalize: 'none' };

  return (
    <Pantalla>
      {encabezado}
      <Campo etiqueta="Contraseña actual" value={actual} onChangeText={setActual} {...secreto} />
      <Campo etiqueta="Contraseña nueva" value={nueva} onChangeText={setNueva} placeholder="Mínimo 8 caracteres" {...secreto} />
      <Campo etiqueta="Repite la nueva" value={repetida} onChangeText={setRepetida} {...secreto} />
      <Aviso>{error}</Aviso>
      <Boton texto="Cambiar contraseña" onPress={guardar} ocupado={ocupado} />
    </Pantalla>
  );
}
