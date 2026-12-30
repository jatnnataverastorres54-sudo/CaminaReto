import { t } from '../idioma';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { avatarDe, OPCIONES } from '../avatar';
import Corredor, { useZancada } from '../Corredor';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Opciones, Pantalla, Suave, color, letra } from '../ui';

const FILAS = [
  ['piel', 'Piel'],
  ['peinado', 'Peinado'],
  ['pelo', 'Color de pelo'],
  ['ojos', 'Ojos'],
  ['cuerpo', 'Contextura'],
  ['color', 'Camiseta'],
];

function Vista({ avatar }) {
  const fase = useZancada();
  return (
    <View style={estilos.vista}>
      <Corredor avatar={avatar} fase={fase} ancho={140} />
    </View>
  );
}

export default function Avatar({ usuarioId, guardado, alGuardar, encabezado }) {
  const [avatar, setAvatar] = useState(() => avatarDe(guardado, usuarioId));
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function guardar() {
    setOcupado(true);
    const { error } = await supabase.from('perfiles').update({ avatar }).eq('id', usuarioId);
    setAviso(error ? mensajeDeError(error) : null);
    if (!error) await alGuardar();
    setOcupado(false);
  }

  const elegir = (campo, valor) => setAvatar((a) => ({ ...a, [campo]: valor }));

  return (
    <Pantalla>
      {encabezado}
      <Vista avatar={avatar} />
      {FILAS.map(([campo, titulo]) => (
        <View key={campo} style={{ gap: 8 }}>
          <Text style={estilos.titulo}>{t(titulo)}</Text>
          {campo === 'peinado' || campo === 'cuerpo' ? (
            <Opciones opciones={OPCIONES[campo].map(([valor, texto]) => [valor, t(texto)])} valor={avatar[campo]} alElegir={(v) => elegir(campo, v)} />
          ) : (
            <View style={estilos.circulos}>
              {OPCIONES[campo].map((valor, i) => (
                <Pressable
                  key={valor}
                  accessibilityRole="button"
                  accessibilityLabel={t('{titulo}, opción {n}', { titulo: t(titulo), n: i + 1 })}
                  accessibilityState={{ selected: avatar[campo] === valor }}
                  onPress={() => elegir(campo, valor)}
                  style={[estilos.circulo, avatar[campo] === valor && { borderColor: color.verde }]}
                >
                  <View style={[estilos.relleno, { backgroundColor: valor }]} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ))}
      <Aviso>{aviso}</Aviso>
      <Boton texto={t('Guardar avatar')} onPress={guardar} ocupado={ocupado} />
      <Suave style={{ fontSize: 13, textAlign: 'center' }}>{t('Tu grupo te verá así en la carrera.')}</Suave>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  vista: { backgroundColor: '#BFE3F5', borderRadius: 24, alignItems: 'center', paddingVertical: 10 },
  titulo: { fontFamily: letra.negra, fontSize: 14, color: color.texto },
  circulos: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  circulo: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: 'transparent', padding: 3 },
  relleno: { flex: 1, borderRadius: 20, borderWidth: 1, borderColor: color.borde },
});
