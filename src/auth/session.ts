import type { Session, User } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';

export interface ProfileInfo {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string;
}

function client() {
  const sb = getSupabase();
  if (!sb) throw new Error('لم يُضبط Supabase بعد.');
  return sb;
}

const redirectTo = (): string => `${window.location.origin}/`;

/** ترجمة أخطاء المصادقة الشائعة إلى رسائل عربية مفهومة. */
export function mapAuthError(raw: string | undefined): string {
  const message = (raw ?? '').toLowerCase();
  if (!message) return 'تعذّر إكمال العملية. تحقق من الاتصال وأعد المحاولة.';
  if (message.includes('invalid login credentials')) return 'البريد أو كلمة المرور غير صحيحة.';
  if (message.includes('email not confirmed')) return 'لم يُؤكَّد بريدك بعد. افتح رابط التأكيد في بريدك ثم أعد المحاولة.';
  if (message.includes('user already registered')) return 'هذا البريد مسجّل مسبقاً. جرّب تسجيل الدخول.';
  if (message.includes('password should be at least')) return 'كلمة المرور قصيرة: 6 أحرف على الأقل.';
  if (message.includes('unable to validate email')) return 'صيغة البريد الإلكتروني غير صحيحة.';
  if (message.includes('email rate limit') || message.includes('over_email_send_rate_limit')) return 'أُرسلت رسائل كثيرة خلال وقت قصير. انتظر دقيقة ثم أعد المحاولة.';
  if (message.includes('for security purposes')) return 'محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.';
  if (message.includes('provider is not enabled')) return 'تسجيل الدخول عبر Google غير مفعّل في إعدادات Supabase.';
  if (message.includes('redirect_uri_mismatch') || message.includes('redirect url')) return 'عنوان العودة غير مسجّل في Supabase. أضف عنوان التطبيق إلى Redirect URLs.';
  if (message.includes('failed to fetch') || message.includes('network')) return 'تعذّر الوصول إلى الخادم. تحقق من الاتصال بالإنترنت.';
  if (message.includes('session missing') || message.includes('auth session missing')) return 'انتهت الجلسة. سجّل الدخول من جديد.';
  return 'تعذّرت العملية: ' + (raw ?? '');
}

export async function signUpWithEmail(email: string, password: string): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectTo(), data: { locale: 'ar' } },
  });
  if (error) throw new Error(mapAuthError(error.message));
  return { needsConfirmation: !data.session };
}

export async function signInWithEmail(email: string, password: string): Promise<Session> {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw new Error(mapAuthError(error.message));
  if (!data.session) throw new Error('لم تُنشأ جلسة. أعد المحاولة.');
  return data.session;
}

export async function signInWithGoogle(): Promise<void> {
  const { error } = await client().auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectTo(),
      queryParams: { access_type: 'offline', prompt: 'select_account' },
    },
  });
  if (error) throw new Error(mapAuthError(error.message));
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
  if (error) throw new Error(mapAuthError(error.message));
}

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await client().auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo() } });
  if (error) throw new Error(mapAuthError(error.message));
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await client().auth.updateUser({ password });
  if (error) throw new Error(mapAuthError(error.message));
}

export async function signOut(): Promise<void> {
  const { error } = await client().auth.signOut();
  if (error) throw new Error(mapAuthError(error.message));
}

export async function getSession(): Promise<Session | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.auth.getSession();
  if (error) return null;
  return data.session ?? null;
}

export function onAuthChange(callback: (event: string, session: Session | null) => void): () => void {
  const sb = getSupabase();
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((event, session) => callback(event, session));
  return () => data.subscription.unsubscribe();
}

/** يضمن وجود صف الملف الشخصي (يُنشأ أيضاً عبر trigger في قاعدة البيانات). */
export async function ensureProfile(user: User): Promise<ProfileInfo> {
  const sb = client();
  const fallbackName = String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? '').trim();
  const email = user.email ?? '';
  let displayName = fallbackName || email.split('@')[0] || 'مستخدم خِزانة';
  let avatarUrl = String(user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? '');

  const { data: existing } = await sb
    .from('profiles')
    .select('display_name, avatar_url, email')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) {
    displayName = (existing.display_name as string | null) || displayName;
    avatarUrl = (existing.avatar_url as string | null) || avatarUrl;
  } else {
    const { error } = await sb.from('profiles').upsert(
      { id: user.id, email, display_name: displayName, avatar_url: avatarUrl },
      { onConflict: 'id' },
    );
    if (error && error.code !== '23505') {
      // لا نُفشل الدخول بسبب تعذّر إنشاء الملف؛ الـ trigger يغطي الحالة عادةً.
      console.warn('تعذّر إنشاء الملف الشخصي:', error.message);
    }
  }

  return { id: user.id, email, displayName, avatarUrl };
}
