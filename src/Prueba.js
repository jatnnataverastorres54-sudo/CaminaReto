// La foto que prueba que se cumplió el castigo.
import { t } from './idioma';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { mensajeDeError } from './errores';
import { supabase } from './supabase';
import { Aviso, Boton } from './ui';

const OPCIONES = { mediaTypes: ['images'], allowsEditing: true, quality: 0.3, base64: true };
const aBytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

// `puedeSubir`: solo quien ganó o quien paga.
export default function Prueba({ semana, grupoId, puedeSubir, alSubir }) {
  const [url, setUrl] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const ruta = `${grupoId}/${semana.id}.jpg`;

  // La carpeta es privada: se pide un enlace que dura una hora.
  useEffect(() => {
    if (!semana.foto_en) return;
    let vigente = true;
    supabase.storage
      .from('pruebas')
      .createSignedUrl(ruta, 3600)
      .then(({ data, error }) => {
        if (!vigente) return;
        if (error) return setError(mensajeDeError(error));
        // La fecha al final evita que se vea la foto anterior si se cambia.
        setUrl(`${data.signedUrl}&v=${Date.parse(semana.foto_en)}`);
      });
    return () => {
      vigente = false;
    };
  }, [ruta, semana.foto_en]);

  async function subir(desdeCamara) {
    setError(null);
    try {
      if (desdeCamara && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        return setError(t('Sin permiso de cámara. Puedes elegir una foto de la galería.'));
      }
      const elegida = desdeCamara ? await ImagePicker.launchCameraAsync(OPCIONES) : await ImagePicker.launchImageLibraryAsync(OPCIONES);
      if (elegida.canceled) return;
      setOcupado(true);
      const subida = await supabase.storage
        .from('pruebas')
        .upload(ruta, aBytes(elegida.assets[0].base64), { contentType: 'image/jpeg', upsert: true });
      if (subida.error) throw subida.error;
      const { error } = await supabase.rpc('guardar_foto', { p_semana: semana.id });
      if (error) throw error;
      await alSubir();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      {url && <Image source={{ uri: url }} style={estilos.foto} accessibilityLabel={t('Foto del castigo cumplido')} />}
      <Aviso>{error}</Aviso>
      {puedeSubir && (
        <>
          <Boton tipo="borde" texto={t(semana.foto_en ? 'Cambiar con la cámara 📸' : 'Foto de la prueba 📸')} ocupado={ocupado} onPress={() => subir(true)} />
          <Boton tipo="enlace" texto={t('Elegir de la galería')} onPress={() => !ocupado && subir(false)} />
        </>
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  foto: { width: '100%', aspectRatio: 1, borderRadius: 16, backgroundColor: '#E8ECE6' },
});
