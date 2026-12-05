import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';

let client: SupabaseClient | null = null;

/** عميل واحد للتطبيق كله، يستعيد الجلسة تلقائياً من التخزين المحلي. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storageKey: 'khizana_auth_v1',
      },
      global: { headers: { 'x-client-info': 'khizana-web/2.0' } },
    });
  }
  return client;
}
