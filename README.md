# CaminaReto

Fase 2: cuentas, broma de bienvenida, grupos con código y la prueba de pasos.
La base de datos está en `supabase/`. La tabla de posiciones y los premios llegan en las fases 3 y 4.

## Cómo probar la fase 2

- [ ] Crea una cuenta: sale la broma una sola vez.
- [ ] Crea un grupo y comparte el código.
- [ ] En otro teléfono, crea otra cuenta, únete con el código y comprueba que salen los dos nombres.
- [ ] Cierra la app y ábrela: no debe pedir la contraseña ni repetir la broma.

## Qué hace cada archivo

| Archivo | Para qué sirve |
|---|---|
| `App.js` | La pantalla |
| `src/pasos.ios.js` | Lee los pasos en iPhone (sensor de movimiento) |
| `src/pasos.android.js` | Lee los pasos en Android (Health Connect) |
| `src/calculos.js` | Semana, suma por día y descarte de pasos manuales |
| `test/calculos.test.js` | Pruebas automáticas de esos cálculos |
| `.github/workflows/compilar.yml` | Compila el APK y el IPA en GitHub |

React Native elige solo `pasos.ios.js` o `pasos.android.js` según el teléfono.

## 1. Compilar en la nube

1. Crea un repositorio **público** y vacío en GitHub, llamado `CaminaReto`.
2. Sube esta carpeta a la rama `main`.
3. Abre la pestaña **Actions** y espera a que terminen los dos trabajos.
4. Entra en la ejecución y, abajo, en **Artifacts**, descarga `CaminaReto-apk` y `CaminaReto-ipa`. Vienen en ZIP: descomprímelos.

Si un trabajo sale en rojo, copia el error y pégalo en el chat.

## 2. Instalar en Android

1. Pasa `app-release.apk` al teléfono (cable, Drive o WhatsApp).
2. Ábrelo y permite instalar apps desde ese origen. Según tu país, Android puede pedir pasos extra por ser un desarrollador sin verificar.
3. Abre CaminaReto y acepta el permiso de pasos.

Si sale 0: en Android 14 o más nuevo, Health Connect puede empezar a contar desde que das el permiso, así que camina un poco y actualiza. Si sigue en 0, hace falta una app que escriba los pasos en Health Connect (Samsung Health, Fitbit u otra) con ese permiso activado.

## 3. Instalar en iPhone (desde Windows, con Sideloadly)

1. Instala Sideloadly desde https://sideloadly.io, con iTunes e iCloud descargados de Apple (no los de Microsoft Store).
2. Conecta el iPhone por cable y pulsa **Confiar** en el teléfono.
3. Arrastra `CaminaReto.ipa` a Sideloadly, escribe tu Apple ID (mejor uno secundario) y pulsa **Start**. La contraseña la escribes tú.
4. En el iPhone: Ajustes > Privacidad y seguridad > **Modo desarrollador**, actívalo y reinicia.
5. Si al abrir dice que el desarrollador no es de confianza: Ajustes > General > VPN y gestión de dispositivos > tu Apple ID > Confiar.
6. Abre CaminaReto y acepta el permiso de movimiento.

La app deja de abrir a los 7 días; se repite el paso 3 para renovarla.

## 4. Qué comprobar

- [ ] La app abre y pide permiso.
- [ ] El número de hoy se parece al de Salud (iPhone) o al de tu app de pasos (Android).
- [ ] Camina 100 pasos contados, vuelve a la app y mira si sube unos 100.
- [ ] Agrega pasos a mano en Salud o en tu app de Android: no deben sumarse.
- [ ] Los días de la semana tienen números razonables.

En iPhone puede haber diferencias con Salud: la app cuenta solo lo que midió el teléfono, no un Apple Watch.

## Pendiente para más adelante

El APK de esta prueba se firma con la clave de pruebas de la plantilla. Antes de repartirlo a tus amigos (fase 5) se crea una clave propia; al cambiarla habrá que desinstalar la versión de prueba.
