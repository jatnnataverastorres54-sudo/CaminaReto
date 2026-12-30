// Cambiar la contraseña con la sesión abierta.
import { t } from '../idioma';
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
    if (nueva.length < 8) return setError(t('La contraseña nueva necesita 8 caracteres o más.'));
    if (nueva !== repetida) return setError(t('Las dos contraseñas nuevas no son iguales.'));
    setOcupado(true);
    setError(null);
    // Primero se comprueba la actual, por si alguien agarra tu teléfono desbloqueado.
    const prueba = await supabase.auth.signInWithPassword({ email: correo, password: actual });
    const { error } = prueba.error ? prueba : await supabase.auth.updateUser({ password: nueva });
    setOcupado(false);
    if (error) return setError(prueba.error ? t('La contraseña actual no es esa.') : mensajeDeError(error));
    Alert.alert(t('Listo'), t('Tu contraseña cambió.'));
    alTerminar();
  }

  const secreto = { secureTextEntry: true, autoCapitalize: 'none' };

  return (
    <Pantalla>
      {encabezado}
      <Campo etiqueta={t('Contraseña actual')} value={actual} onChangeText={setActual} {...secreto} />
      <Campo etiqueta={t('Contraseña nueva')} value={nueva} onChangeText={setNueva} placeholder={t('Mínimo 8 caracteres')} {...secreto} />
      <Campo etiqueta={t('Repite la nueva')} value={repetida} onChangeText={setRepetida} {...secreto} />
      <Aviso>{error}</Aviso>
      <Boton texto={t('Cambiar contraseña')} onPress={guardar} ocupado={ocupado} />
    </Pantalla>
  );
}
