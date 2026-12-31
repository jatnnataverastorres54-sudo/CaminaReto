// Pantalla principal: solo tus grupos.
import { t } from '../idioma';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { circulos, etiqueta } from '../calculos';
import { leerHistorial, leerSemana } from '../datos';
import { mensajeDeError } from '../errores';
import BotonIcono from '../iconos';
import { supabase } from '../supabase';
import { Aviso, Boton, Campo, Pantalla, Suave, color, letra } from '../ui';

const esAndroid = Platform.OS === 'android';

const TONOS = {
  verde: { backgroundColor: color.verdeClaro, color: '#145234' },
  dorado: { backgroundColor: color.dorado, color: color.doradoOscuro },
  coral: { backgroundColor: color.coral, color: color.coralOscuro },
};
const FONDOS = [color.verde, color.azul, color.suave];

export const compartirCodigo = (grupo) =>
  Share.share({ message: t('Únete a mi grupo "{grupo}" en Pasly con el código {codigo}', { grupo: grupo.nombre, codigo: grupo.codigo }) });

// El panel de abajo para crear un grupo o unirse a uno. `tipo`: 'crear' o 'unirse'.
function Hoja({ tipo, cerrar, alTerminar }) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const crear = tipo === 'crear';

  async function enviar() {
    if (crear && !texto.trim()) return setError(t('Ponle un nombre al grupo.'));
    if (!crear && texto.trim().length !== 6) return setError(t('El código tiene 6 caracteres.'));
    setOcupado(true);
    const { error } = crear
      ? await supabase.rpc('crear_grupo', { p_nombre: texto.trim() })
      : await supabase.rpc('unirse_grupo', { p_codigo: texto });
    setOcupado(false);
    if (error) return setError(mensajeDeError(error));
    await alTerminar();
    cerrar();
  }

  return (
    <Modal transparent animationType="slide" onRequestClose={cerrar} statusBarTranslucent>
      <KeyboardAvoidingView style={estilos.velo} behavior="padding">
        <Pressable accessibilityLabel={t('Cerrar')} style={{ flex: 1 }} onPress={cerrar} />
        <View style={estilos.hoja}>
          <Text style={estilos.subtitulo}>{t(crear ? 'Crear grupo' : 'Unirme a un grupo')}</Text>
          <Aviso>{error}</Aviso>
          <Campo
            etiqueta={t(crear ? 'Nombre del grupo' : 'Código de invitación')}
            value={texto}
            onChangeText={(t) => setTexto(crear ? t : t.toUpperCase())}
            maxLength={crear ? 40 : 6}
            autoCapitalize={crear ? 'sentences' : 'characters'}
            autoCorrect={false}
            autoFocus
            placeholder={crear ? t('Los Caminantes') : 'ABC123'}
          />
          <Boton texto={t(crear ? 'Crear' : 'Unirme')} onPress={enviar} ocupado={ocupado} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function Inicio({ usuarioId, grupos, error, recargar, abrirMenu, abrirGrupo, nueva, alInstalar }) {
  const [hoja, setHoja] = useState(null);
  const [etiquetas, setEtiquetas] = useState({});
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    let vigente = true;
    Promise.all(
      (grupos ?? []).map(async (g) => {
        const [{ posiciones }, historial] = await Promise.all([leerSemana(g.id), leerHistorial(g.id)]);
        return [g.id, etiqueta(posiciones, historial, usuarioId)];
      })
    )
      .then((lista) => vigente && setEtiquetas(Object.fromEntries(lista)))
      .catch((e) => vigente && setAviso(mensajeDeError(e)));
    return () => {
      vigente = false;
    };
  }, [grupos, usuarioId]);

  async function salirDe(grupo) {
    const { error } = await supabase.from('miembros').delete().eq('grupo_id', grupo.id).eq('usuario_id', usuarioId);
    if (error) return setAviso(mensajeDeError(error));
    await recargar();
  }

  const confirmar = (grupo) =>
    Alert.alert(t('Salir del grupo'), t('¿Seguro que quieres salir de {grupo}?', { grupo: grupo.nombre }), [
      { text: t('Cancelar'), style: 'cancel' },
      { text: t('Salir'), style: 'destructive', onPress: () => salirDe(grupo) },
    ]);

  return (
    <Pantalla>
      <View style={estilos.arriba}>
        <BotonIcono icono="menu" etiqueta={t('Abrir menú')} onPress={abrirMenu} />
        <View style={{ flex: 1 }} />
        <BotonIcono icono="unirse" etiqueta={t('Unirme con código')} onPress={() => setHoja('unirse')} fondo={color.verdeClaro} tinta={color.verde} />
        <BotonIcono icono="crear" etiqueta={t('Crear grupo')} onPress={() => setHoja('crear')} fondo={color.verde} tinta="#FFFFFF" />
      </View>
      <Text style={estilos.titulo}>{t('Mis grupos')}</Text>
      <Aviso>{error ?? aviso}</Aviso>
      {nueva && (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>{t('✨ Hay una versión nueva: {v}', { v: nueva.version })}</Text>
          <Suave>
            {t(esAndroid
              ? 'Descárgala y ábrela para instalarla encima. No pierdes nada.'
              : 'En iPhone se instala desde la computadora con Sideloadly, encima de la que tienes.')}
          </Suave>
          <Boton texto={t(esAndroid ? 'Descargar actualización' : 'Ver descarga')} onPress={alInstalar} />
        </View>
      )}

      {!grupos && !error && <ActivityIndicator color={color.verde} />}
      {grupos?.length === 0 && (
        <Suave>{t('Todavía no tienes grupos. Crea uno con el botón + o únete con un código. Para competir necesitas al menos un rival.')}</Suave>
      )}

      {grupos?.map((grupo) => (
        <View key={grupo.id} style={estilos.tarjeta}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Abrir {grupo}', { grupo: grupo.nombre })} onPress={() => abrirGrupo(grupo.id)} style={{ gap: 12 }}>
            <View style={estilos.cabecera}>
              <Text style={estilos.subtitulo} numberOfLines={1}>{grupo.nombre}</Text>
              {etiquetas[grupo.id] && <Text style={[estilos.chip, TONOS[etiquetas[grupo.id].tono]]}>{etiquetas[grupo.id].texto}</Text>}
            </View>
            <View style={estilos.caras}>
              {circulos(grupo.miembros, usuarioId).map((texto, i) => (
                <View key={i} style={[estilos.cara, { backgroundColor: FONDOS[i] }]}>
                  <Text style={estilos.letraCara}>{texto}</Text>
                </View>
              ))}
            </View>
          </Pressable>
          <View style={estilos.acciones}>
            <Pressable accessibilityRole="button" onPress={() => compartirCodigo(grupo)} style={[estilos.accion, { flex: 1, backgroundColor: color.verdeClaro }]}>
              <Text style={[estilos.textoAccion, { color: '#145234' }]}>{t('Compartir código')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => confirmar(grupo)} style={[estilos.accion, { backgroundColor: color.coral }]}>
              <Text style={[estilos.textoAccion, { color: color.coralOscuro }]}>{t('Salir del grupo')}</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {hoja && <Hoja tipo={hoja} cerrar={() => setHoja(null)} alTerminar={recargar} />}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  arriba: { flexDirection: 'row', gap: 10, marginTop: -12 },
  titulo: { fontFamily: letra.negra, fontSize: 30, color: color.texto },
  subtitulo: { flexShrink: 1, fontFamily: letra.negra, fontSize: 19, color: color.texto },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 16, gap: 12 },
  cabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  chip: { fontFamily: letra.negra, fontSize: 13, borderRadius: 14, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 4 },
  caras: { flexDirection: 'row', paddingLeft: 10 },
  cara: { width: 38, height: 38, borderRadius: 19, marginLeft: -10, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  letraCara: { fontFamily: letra.negra, fontSize: 12, color: '#FFFFFF' },
  acciones: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: '#EEF1EC', paddingTop: 12 },
  accion: { minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  textoAccion: { fontFamily: letra.negra, fontSize: 14 },
  velo: { flex: 1, backgroundColor: 'rgba(14,30,22,0.45)' },
  hoja: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 34, gap: 14 },
});
