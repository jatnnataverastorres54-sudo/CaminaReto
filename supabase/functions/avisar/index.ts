// Envía por Firebase los avisos que la base de datos dejó en la cola.
// Se despliega en Supabase con el nombre "avisar" y sin "Verify JWT": quien la llame
// solo consigue que se envíe lo que ya estaba en la cola.
// Necesita el secreto FIREBASE_SERVICE_ACCOUNT con la clave privada de Firebase (JSON).
import { createClient } from 'npm:@supabase/supabase-js@2';

const base = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const base64url = (datos: ArrayBuffer | string) => {
  const bytes = typeof datos === 'string' ? new TextEncoder().encode(datos) : new Uint8Array(datos);
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};

// Permiso temporal de Google, firmado con la clave privada.
async function permiso(cuenta: { client_email: string; private_key: string }) {
  const ahora = Math.floor(Date.now() / 1000);
  const contenido = [
    base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })),
    base64url(JSON.stringify({
      iss: cuenta.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: ahora,
      exp: ahora + 3600,
    })),
  ].join('.');
  const der = Uint8Array.from(atob(cuenta.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const clave = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', clave, new TextEncoder().encode(contenido));
  const respuesta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${contenido}.${base64url(firma)}` }),
  });
  if (!respuesta.ok) throw new Error(`Google no dio permiso: ${respuesta.status}`);
  return (await respuesta.json()).access_token as string;
}

Deno.serve(async () => {
  const secreto = Deno.env.get('FIREBASE_SERVICE_ACCOUNT');
  if (!secreto) return new Response('Falta el secreto FIREBASE_SERVICE_ACCOUNT', { status: 500 });
  const cuenta = JSON.parse(secreto);

  // Borrar y leer a la vez evita que dos llamadas envíen lo mismo.
  const { data: cola, error } = await base.from('cola_avisos').delete().gt('id', 0).select();
  if (error) return new Response(error.message, { status: 500 });
  if (!cola.length) return new Response('0');

  const { data: telefonos } = await base.from('telefonos').select('token, usuario_id, idioma').in('usuario_id', cola.map((a) => a.usuario_id));
  const acceso = await permiso(cuenta);
  let enviados = 0;

  for (const aviso of cola) {
    for (const telefono of (telefonos ?? []).filter((t) => t.usuario_id === aviso.usuario_id)) {
      const ingles = telefono.idioma === 'en';
      const respuesta = await fetch(`https://fcm.googleapis.com/v1/projects/${cuenta.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${acceso}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: telefono.token,
            notification: { title: ingles ? aviso.titulo_en : aviso.titulo_es, body: ingles ? aviso.cuerpo_en : aviso.cuerpo_es },
            android: { priority: 'HIGH', notification: { channel_id: 'avisos' } },
          },
        }),
      });
      if (respuesta.ok) enviados++;
      // 404: la app se desinstaló de ese teléfono.
      else if (respuesta.status === 404) await base.from('telefonos').delete().eq('token', telefono.token);
      else console.error('FCM', respuesta.status, await respuesta.text());
    }
  }
  return new Response(String(enviados));
});
