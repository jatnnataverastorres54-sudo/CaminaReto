# Base de datos

## Crearla en Supabase (plan gratis)

1. Entra en https://supabase.com, crea tu cuenta y un proyecto nuevo. Guarda la contraseña de la base de datos en un lugar seguro.
2. **SQL Editor** > New query: pega todo `esquema.sql` y pulsa **Run**. Se ejecuta una sola vez.
3. En otra consulta, pega `cron.sql` y pulsa **Run**.
4. **Authentication** > proveedor **Email**: desactiva **Confirm email**.

Para la fase 2 harán falta la **Project URL** y la clave **publishable** (o `anon`), que son públicas.
La clave `secret` / `service_role` no se comparte ni se pone en la app.

## Tablas

| Tabla | Qué guarda |
|---|---|
| `perfiles` | Nombre de cada persona |
| `grupos` | Nombre y código de invitación |
| `miembros` | Quién está en cada grupo |
| `pasos_diarios` | Un total por persona y día |
| `semanas` | Modo del premio, ganador, quién paga y si se cumplió |
| `opciones_premio` | Ideas de premio de la semana |
| `votos` | Un voto por persona y semana |
| `resultados` | Tabla final de cada semana cerrada |

## Reglas que aplica la base de datos

- Cada quien solo puede guardar sus propios pasos, y solo ve a la gente de sus grupos.
- La semana va de lunes a domingo, hora de Santo Domingo (se cambia en la función `zona()`).
- Se puede sincronizar hasta el lunes a las 12:00. El cierre ocurre en la hora siguiente.
- Quien no sincroniza queda con 0.
- Empate en pasos: desempata quien ganó más días. Si sigue el empate en el primer o el último puesto, nadie paga.
- El modo del premio se elige para la semana siguiente. La primera semana usa "lo escoge el ganador".
- Quien entra a mitad de semana compite desde la siguiente (salvo en la primera semana del grupo).
- Solo quien ganó puede marcar la invitación como cumplida.

## Limitación

Los pasos los envía el teléfono, así que alguien con conocimientos técnicos podría enviar un número falso.
La app descarta lo agregado a mano, pero la base de datos no puede comprobar de dónde salió un total.
Entre amigos suele bastar.

## Fase 4

Ejecuta `fase4.sql` una sola vez en el SQL Editor, despues de `esquema.sql`.

## Bloque 2

1. Ejecuta `fase5.sql` una sola vez, despues de `fase4.sql`.
2. Ejecuta `fase5-pregunta.sql` una sola vez (recuperar la cuenta con pregunta de seguridad).

## Bloque 3

Ejecuta `fase5-pullas.sql` una sola vez.

## Bloque 4

Ejecuta `fase5-bloque4.sql` una sola vez (retos 2 contra 2 y foto del castigo; crea la carpeta privada `pruebas` en Storage).

## Bloque 5: avisos con la app cerrada (Android)

1. Ejecuta `fase5-avisos.sql` una sola vez.
2. **Edge Functions** > **Deploy a new function** > **Via Editor**: nombre `avisar`, pega `functions/avisar/index.ts` y despliega.
3. En los ajustes de esa función, apaga **Verify JWT**.
4. En Firebase > **Configuración del proyecto** > **Cuentas de servicio** > **Generar nueva clave privada**.
5. En Supabase > **Edge Functions** > **Secrets**: nombre `FIREBASE_SERVICE_ACCOUNT`, valor = todo el contenido de ese archivo.
   Esa clave es secreta: no se sube a GitHub ni se comparte.

## Fase final

Ejecuta `fase6.sql` una sola vez.

## Burlas personalizadas

Ejecuta `fase7.sql` una sola vez.

## Burlas a cualquiera

Ejecuta `fase8.sql` una sola vez.

## Nombres únicos, amigos y mensajes

Ejecuta `fase9.sql` una sola vez.
