# Pasly

App para competir con amigos a ver quién camina más. Expo (React Native) y Supabase.

- **Instalar y jugar:** [GUIA.md](GUIA.md)
- **Base de datos:** [supabase/README.md](supabase/README.md)

## Compilar

Cada cambio en `main` compila el APK y el IPA en la pestaña **Actions**. Al final de la ejecución, en **Artifacts**, están `Pasly-apk` y `Pasly-ipa`.

El APK se firma con una clave propia guardada en dos secretos del repositorio
(**Settings > Secrets and variables > Actions**): `ANDROID_KEYSTORE_BASE64` y `ANDROID_KEYSTORE_PASSWORD`.
La clave no va en el repositorio. Si se pierde, todos tendrían que desinstalar la app para actualizarla.

## Probar

`npm test`
