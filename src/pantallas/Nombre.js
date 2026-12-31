// Cambiar tu nombre de usuario. No puede repetirse.
import { useState } from 'react';
import { mensajeDeError } from '../errores';
import { t } from '../idioma';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla, Suave } from '../ui';

export default function Nombre({ usuarioId, actual, encabezado, alTerminar }) {
  const [nombre, setNombre] = useState(actual);
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function guardar() {
    const nuevo = nombre.trim();
    if (!nuevo) return setError(t('Escribe tu nombre de usuario.'));
    setOcupado(true);
    const { error } = await supabase.from('perfiles').update({ nombre: nuevo }).eq('id', usuarioId);
    if (error) {
      setOcupado(false);
      return setError(mensajeDeError(error));
    }
    await supabase.auth.updateUser({ data: { nombre: nuevo } });
    alTerminar();
  }

  return (
    <Pantalla>
      {encabezado}
      <Suave>{t('Así te buscan tus amigos. Es también el nombre que usas para recuperar la contraseña.')}</Suave>
      <Campo etiqueta={t('Nombre de usuario')} value={nombre} onChangeText={setNombre} maxLength={30} />
      <Aviso>{error}</Aviso>
      <Boton texto={t('Guardar')} onPress={guardar} ocupado={ocupado} />
    </Pantalla>
  );
}
