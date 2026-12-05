import './styles/auth.css';
import { APP } from './app/app';
import { AuthPanel } from './auth/ui';
import { ensureProfile, getSession, onAuthChange, signOut } from './auth/session';
import { isSupabaseConfigured } from './lib/env';
import { cloudUserId, setCloudStatusReporter, startCloud, stopCloud, syncNow } from './sync/cloud';

const configured = isSupabaseConfigured();

const panel = new AuthPanel(
  {
    async onSignedIn(session) {
      try { localStorage.setItem('khizana_welcome_seen', '1'); } catch {}
      const profile = await ensureProfile(session.user);
      panel.setSignedIn(profile);
      await startCloud(session.user.id);
      syncBadge(profile.displayName);
      panel.open('account');
    },
    async onRequestSignOut() {
      await signOut();
      stopCloud();
      panel.setSignedIn(null);
      syncBadge(null);
    },
    async onRequestSync() {
      await syncNow('manual');
    },
  },
  configured,
);

setCloudStatusReporter((status, text, time) => {
  panel.setSyncStatus(text, status === 'offline' ? 'err' : status, time ?? '');
  const pill = document.getElementById('kh-cloud-pill');
  if (pill) {
    pill.dataset.state = status;
    pill.title = text;
  }
});

/* زر الحساب في الترويسة */
const headerButtons = document.querySelector('.hbtns');
const accountButton = document.createElement('button');
accountButton.type = 'button';
accountButton.className = 'kh-admin-account';
accountButton.id = 'kh-account-btn';
accountButton.setAttribute('aria-label', 'الحساب والمزامنة');
accountButton.dataset.state = 'guest';
accountButton.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.6-3.8 3.6-6 7.5-6s6.9 2.2 7.5 6"/></svg>';
accountButton.addEventListener('click', () => {
  panel.open(cloudUserId() ? 'account' : 'login');
});
headerButtons?.insertBefore(accountButton, headerButtons.firstChild);

function syncBadge(name: string | null): void {
  accountButton.dataset.state = name ? 'in' : 'guest';
  accountButton.title = name ? `متصل كـ ${name}` : 'الحساب والمزامنة';
}

/* استعادة الجلسة عند الإقلاع */
async function boot(): Promise<void> {
  if (!configured) return;
  // معالجة أخطاء OAuth (إلغاء/فشل) المُعادة في عنوان URL.
  const initialUrl = new URL(window.location.href);
  const oauthError = initialUrl.searchParams.get('error_description') || initialUrl.searchParams.get('error');
  if (oauthError) {
    panel.open('login');
    panel.status('تعذّر الدخول عبر Google: ' + decodeURIComponent(oauthError.replace(/\+/g, ' ')), 'err');
    initialUrl.searchParams.delete('error');
    initialUrl.searchParams.delete('error_description');
    initialUrl.searchParams.delete('error_code');
    window.history.replaceState({}, '', initialUrl.toString());
  }
  // تنظيف عنوان URL بعد عودة OAuth/PKCE (العميل يبدّل code بجلسة تلقائياً).
  const url = new URL(window.location.href);
  const hadCode = url.searchParams.has('code') || url.hash.includes('access_token');
  if (hadCode) {
    // انتظر لحظة حتى يكتمل تبادل الرمز (detectSessionInUrl).
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  if (cloudUserId()) return; // سبقت onAuthStateChange الإقلاع
  const session = await getSession();
  if (session) {
    try { localStorage.setItem('khizana_welcome_seen', '1'); } catch {}
    const profile = await ensureProfile(session.user);
    panel.setSignedIn(profile);
    syncBadge(profile.displayName);
    await startCloud(session.user.id);
    // تنظيف العنوان بعد نجاح الدخول.
    if (hadCode) {
      url.searchParams.delete('code');
      url.searchParams.delete('state');
      url.hash = '';
      window.history.replaceState({}, '', url.toString());
    }
  } else if (hadCode) {
    // فشل التبادل أو إلغاء العملية: أظهر رسالة مفهومة وأعد العنوان.
    panel.open('login');
    panel.status('تعذّر إكمال الدخول. أعد المحاولة أو استخدم بريداً وكلمة مرور.', 'err');
    url.searchParams.delete('code');
    url.searchParams.delete('state');
    url.hash = '';
    window.history.replaceState({}, '', url.toString());
  }

  // شاشة الدخول عند أول فتح (مع الحفاظ على خيار المتابعة دون حساب).
  if (configured && !cloudUserId()) {
    let seen = '';
    try { seen = localStorage.getItem('khizana_welcome_seen') || ''; } catch {}
    if (!seen) panel.open('login');
  }
}

onAuthChange((event, session) => {
  if (event === 'SIGNED_IN' && session && !cloudUserId()) {
    void ensureProfile(session.user).then(profile => {
      panel.setSignedIn(profile);
      syncBadge(profile.displayName);
      return startCloud(session.user.id);
    }).then(() => {
      // تنظيف عنوان URL بعد نجاح OAuth.
      const u = new URL(window.location.href);
      if (u.searchParams.has('code') || u.hash.includes('access_token')) {
        u.searchParams.delete('code');
        u.searchParams.delete('state');
        u.hash = '';
        window.history.replaceState({}, '', u.toString());
      }
    });
  }
  if (event === 'SIGNED_OUT') {
    stopCloud();
    panel.setSignedIn(null);
    syncBadge(null);
  }
  if (event === 'PASSWORD_RECOVERY') {
    panel.open('recovery');
  }
  if (event === 'TOKEN_REFRESHED' && session) {
    // الجلسة استُعيدت تلقائياً؛ لا إجراء مطلوب.
  }
});

void boot();

/* جسر اختبار محدود للمتصفح (لا يكشف أسراراً) */
declare global {
  interface Window {
    __KHIZANA_AUTH__?: {
      app: string;
      configured: boolean;
      signedIn: boolean;
      open: (mode?: string) => void;
    };
  }
}

window.__KHIZANA_AUTH__ = {
  app: APP,
  configured,
  get signedIn() { return cloudUserId() !== null; },
  open: (mode?: string) => panel.open((mode as never) ?? 'login'),
};
