/** إعدادات البيئة العامة — لا تحتوي أي سر: anon key عامة بطبيعتها ومحمية بـ RLS. */
export interface AppEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export const env: AppEnv = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '',
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '',
};

export const isSupabaseConfigured = (): boolean => {
  if (env.supabaseAnonKey.length < 8) return false;
  if (/^https:\/\/.+\.supabase\.co$/.test(env.supabaseUrl)) return true;
  // خادم Supabase محلي للاختبار فقط، ولا يُقبل في بناء الإنتاج.
  return import.meta.env.DEV && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.supabaseUrl);
};
