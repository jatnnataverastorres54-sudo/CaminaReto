import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// Estos dos datos son públicos. Lo que protege la información son los permisos (RLS)
// de supabase/esquema.sql. La clave "secret" nunca va aquí.
const URL = 'https://mwnzdawdxjxordqqfoou.supabase.co';
const CLAVE = 'sb_publishable_9qzIHRUmZIiF1QIvrcBOQg_YTC83SrM';

export const supabase = createClient(URL, CLAVE, {
  auth: {
    storage: AsyncStorage, // para no tener que entrar cada vez
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// La sesión solo se renueva mientras la app está abierta.
AppState.addEventListener('change', (estado) => {
  if (estado === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
