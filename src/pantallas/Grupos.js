import { useCallback, useEffect, useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import { fechaTexto, inicioDeSemana } from '../calculos';
import { mensajeDeError } from '../errores';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla, Suave, Tarjeta, Titulo, color, letra } from '../ui';

export default function Grupos({ usuarioId, guardado }) {
  const [grupos, setGrupos] = useState(null);
  const [semana, setSemana] = useState({}); // pasos de esta semana por persona
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase
      .from('grupos')
      .select('id, nombre, codigo, miembros (usuario_id, perfiles (nombre))')
      .order('creado_en');
    if (error) return setError(mensajeDeError(error));
    const pasos = await supabase
      .from('pasos_diarios')
      .select('usuario_id, pasos')
      .gte('fecha', fechaTexto(inicioDeSemana(new Date())));
    if (pasos.error) return setError(mensajeDeError(pasos.error));

    const totales = {};
    for (const fila of pasos.data) totales[fila.usuario_id] = (totales[fila.usuario_id] ?? 0) + fila.pasos;
    setError(null);
    setSemana(totales);
    setGrupos(data);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar, guardado]); // se relee cuando se guardan pasos nuevos

  // Ejecuta una acción en el servidor y vuelve a leer la lista.
  async function hacer(accion, limpiar) {
    setOcupado(true);
    setError(null);
    const { error } = await accion();
    if (error) setError(mensajeDeError(error));
    else {
      limpiar?.();
      await cargar();
    }
    setOcupado(false);
  }

  const unirse = () => {
    if (codigo.trim().length !== 6) return setError('El código tiene 6 caracteres.');
    hacer(() => supabase.rpc('unirse_grupo', { p_codigo: codigo }), () => setCodigo(''));
  };

  const crear = () => {
    if (!nombre.trim()) return setError('Ponle un nombre al grupo.');
    hacer(() => supabase.rpc('crear_grupo', { p_nombre: nombre.trim() }), () => setNombre(''));
  };

  const salir = (grupo) =>
    Alert.alert('Salir del grupo', `¿Seguro que quieres salir de ${grupo.nombre}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () => hacer(() => supabase.from('miembros').delete().eq('grupo_id', grupo.id).eq('usuario_id', usuarioId)),
      },
    ]);

  return (
    <Pantalla>
      <View>
        <Titulo>Tu grupo</Titulo>
        <Suave>Para competir necesitas al menos un rival.</Suave>
      </View>
      <Aviso>{error}</Aviso>

      {grupos?.map((grupo) => (
        <Tarjeta key={grupo.id}>
          <Text style={estilos.subtitulo}>{grupo.nombre}</Text>
          <Text selectable style={estilos.codigo}>{grupo.codigo}</Text>
          <Suave style={{ fontSize: 14 }}>Pasos de esta semana</Suave>
          {grupo.miembros.map((m) => (
            <View key={m.usuario_id} style={estilos.fila}>
              <Text style={estilos.miembro}>
                {m.perfiles?.nombre}
                {m.usuario_id === usuarioId ? ' (tú)' : ''}
              </Text>
              <Text style={estilos.miembro}>{semana[m.usuario_id] ?? 0}</Text>
            </View>
          ))}
          <Boton
            texto="Compartir código"
            onPress={() => Share.share({ message: `Únete a mi grupo "${grupo.nombre}" en CaminaReto con el código ${grupo.codigo}` })}
          />
          <Boton tipo="enlace" texto="Salir del grupo" onPress={() => salir(grupo)} />
        </Tarjeta>
      ))}

      <Tarjeta>
        <Text style={estilos.subtitulo}>Tengo un código</Text>
        <Campo etiqueta="Código de invitación" value={codigo} onChangeText={(t) => setCodigo(t.toUpperCase())} maxLength={6} autoCapitalize="characters" autoCorrect={false} placeholder="ABC123" />
        <Boton texto="Unirme" onPress={unirse} ocupado={ocupado} />
      </Tarjeta>
      <Tarjeta>
        <Text style={estilos.subtitulo}>Crear uno nuevo</Text>
        <Campo etiqueta="Nombre del grupo" value={nombre} onChangeText={setNombre} maxLength={40} placeholder="Los Caminantes" />
        <Boton tipo="borde" texto="Crear y obtener código" onPress={crear} ocupado={ocupado} />
      </Tarjeta>

      <Boton tipo="enlace" texto="Actualizar" onPress={cargar} />
      <Boton tipo="enlace" texto="Cerrar sesión" onPress={() => supabase.auth.signOut()} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subtitulo: { fontFamily: letra.negra, fontSize: 19, color: color.texto },
  codigo: {
    fontFamily: letra.negra,
    fontSize: 28,
    letterSpacing: 6,
    textAlign: 'center',
    color: color.texto,
    backgroundColor: color.verdeClaro,
    borderRadius: 16,
    paddingVertical: 12,
  },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  miembro: { fontFamily: letra.fuerte, fontSize: 16, color: color.texto },
});
