// Mira en GitHub si hay una versión más nueva publicada.
import { Platform } from 'react-native';
import app from '../app.json';
import { esMasNueva } from './calculos';

export const VERSION = app.expo.version;
const ULTIMA = 'https://api.github.com/repos/jatnnataverastorres54-sudo/CaminaReto/releases/latest';

// Devuelve { version, enlace } si hay algo que instalar, o null.
export async function buscarActualizacion() {
  const respuesta = await fetch(ULTIMA, { headers: { Accept: 'application/vnd.github+json' } });
  if (respuesta.status === 404) return null; // todavía no hay ninguna publicada
  if (!respuesta.ok) throw new Error('network');
  const { tag_name: etiqueta, assets } = await respuesta.json();
  const archivo = assets.find((a) => a.name.endsWith(Platform.OS === 'android' ? '.apk' : '.ipa'));
  if (!archivo || !esMasNueva(etiqueta, VERSION)) return null;
  return { version: etiqueta.replace(/^v/, ''), enlace: archivo.browser_download_url };
}
