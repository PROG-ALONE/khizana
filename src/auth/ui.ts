import type { Session } from '@supabase/supabase-js';
import type { ProfileInfo } from './session';
import {
  mapAuthError,
  resendConfirmation,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  updatePassword,
} from './session';

export type AuthMode = 'login' | 'signup' | 'reset' | 'recovery' | 'check-email' | 'account';
export type SyncState = 'idle' | 'busy' | 'ok' | 'err';

export interface AuthHandlers {
  onSignedIn: (session: Session) => void | Promise<void>;
  onRequestSignOut: () => Promise<void>;
  onRequestSync: () => Promise<void>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const TEMPLATE = `
<div class="kh-auth" id="kh-auth" hidden>
  <div class="kh-auth-card" role="dialog" aria-modal="true" aria-labelledby="kh-auth-title">
    <button class="kh-auth-x" type="button" data-auth-close aria-label="إغلاق">✕</button>
    <div class="kh-auth-brand">
      <span class="kh-auth-logo" aria-hidden="true">خ</span>
      <div>
        <b id="kh-auth-title">خِزانة</b>
        <small>حسابك وأموالك معك على كل أجهزتك</small>
      </div>
    </div>

    <div class="kh-auth-tabs" id="kh-auth-tabs" role="tablist" aria-label="طريقة الدخول">
      <button type="button" role="tab" data-auth-tab="login">تسجيل الدخول</button>
      <button type="button" role="tab" data-auth-tab="signup">حساب جديد</button>
    </div>

    <form class="kh-auth-form" id="kh-form-auth" novalidate>
      <label class="kh-auth-field">البريد الإلكتروني
        <input type="email" name="email" dir="ltr" autocomplete="email" inputmode="email" required placeholder="name@example.com">
      </label>
      <label class="kh-auth-field">كلمة المرور
        <input type="password" name="password" dir="ltr" autocomplete="current-password" minlength="6" required placeholder="6 أحرف على الأقل">
      </label>
      <button class="kh-btn-main" type="submit" data-auth-submit>دخول</button>
    </form>

    <form class="kh-auth-form" id="kh-form-reset" hidden novalidate>
      <p class="kh-auth-note">أدخل بريدك وسنرسل رابطاً لإعادة تعيين كلمة المرور.</p>
      <label class="kh-auth-field">البريد الإلكتروني
        <input type="email" name="email" dir="ltr" autocomplete="email" inputmode="email" required placeholder="name@example.com">
      </label>
      <button class="kh-btn-main" type="submit">إرسال رابط الاستعادة</button>
    </form>

    <form class="kh-auth-form" id="kh-form-recovery" hidden novalidate>
      <p class="kh-auth-note">اختر كلمة مرور جديدة لحسابك.</p>
      <label class="kh-auth-field">كلمة المرور الجديدة
        <input type="password" name="password" dir="ltr" autocomplete="new-password" minlength="6" required placeholder="6 أحرف على الأقل">
      </label>
      <button class="kh-btn-main" type="submit">حفظ كلمة المرور</button>
    </form>

    <div class="kh-auth-form" id="kh-check-email" hidden>
      <p class="kh-auth-note">أرسلنا رابط تأكيد إلى بريدك. افتح الرابط ثم عد إلى هنا لتسجيل الدخول.</p>
      <button class="kh-btn-ghost" type="button" data-auth-resend>إعادة إرسال رابط التأكيد</button>
    </div>

    <div id="kh-auth-google-wrap">
      <div class="kh-auth-divider">أو</div>
      <button class="kh-btn-ghost kh-google" type="button" data-auth-google aria-label="المتابعة باستخدام Google">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2a7 7 0 0 1-6.6-4.8H1.3v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.4 14.5a7.2 7.2 0 0 1 0-5l-4.1-3.2a12 12 0 0 0 0 11.4l4.1-3.2Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.3 6.3l4.1 3.2A7 7 0 0 1 12 4.8Z"/></svg>
        المتابعة باستخدام Google
      </button>
    </div>

    <div class="kh-auth-links" id="kh-auth-links">
      <button type="button" data-auth-forgot>نسيت كلمة المرور؟</button>
      <button type="button" data-auth-guest>المتابعة دون حساب</button>
    </div>

    <div class="kh-auth-account" id="kh-account" hidden>
      <div class="kh-auth-me">
        <span class="kh-auth-avatar" id="kh-avatar" aria-hidden="true"></span>
        <div>
          <b id="kh-account-name">—</b>
          <small id="kh-account-email">—</small>
        </div>
      </div>
      <div class="kh-auth-sync" id="kh-sync-row" data-state="idle">
        <span><span class="dot"></span><span id="kh-sync-text">غير متزامن</span></span>
        <span id="kh-sync-time"></span>
      </div>
      <div class="kh-auth-btn-row">
        <button class="kh-btn-main" type="button" data-auth-sync>مزامنة الآن</button>
        <button class="kh-btn-ghost" type="button" data-auth-reset-send>إرسال رابط تغيير كلمة المرور</button>
        <button class="kh-btn-ghost" type="button" data-auth-logout>تسجيل الخروج</button>
      </div>
    </div>

    <p class="kh-auth-status" id="kh-auth-status" role="status" aria-live="polite"></p>
    <p class="kh-auth-note" id="kh-auth-config" hidden>
      لم يُضبط Supabase بعد، لذا الحساب والمزامنة السحابية معطّلان. يعمل التطبيق محلياً كالمعتاد.
      أضف <b>VITE_SUPABASE_URL</b> و <b>VITE_SUPABASE_ANON_KEY</b> في متغيرات البيئة.
    </p>
  </div>
</div>`;

export class AuthPanel {
  readonly element: HTMLDivElement;
  private mode: AuthMode = 'login';
  private busy = false;
  private profile: ProfileInfo | null = null;
  private lastEmail = '';
  private readonly handlers: AuthHandlers;
  private readonly submitLabels = new Map<HTMLButtonElement, string>();

  constructor(handlers: AuthHandlers, configured: boolean) {
    this.handlers = handlers;

    const host = document.createElement('div');
    host.innerHTML = TEMPLATE.trim();
    this.element = host.firstElementChild as HTMLDivElement;
    document.body.appendChild(this.element);

    this.element.querySelector<HTMLElement>('#kh-auth-config')!.hidden = configured;
    if (!configured) {
      this.element.querySelectorAll<HTMLButtonElement>('[data-auth-google], #kh-form-auth [data-auth-submit], #kh-form-reset button[type="submit"], [data-auth-resend]')
        .forEach(button => { button.disabled = true; });
      this.status('الحساب السحابي غير مُفعّل حتى إعداد Supabase. كل الوظائف المحلية تعمل.', 'err');
    }

    this.element.addEventListener('click', event => this.onClick(event));
    this.element.querySelector<HTMLFormElement>('#kh-form-auth')!.addEventListener('submit', event => void this.onSubmitAuth(event));
    this.element.querySelector<HTMLFormElement>('#kh-form-reset')!.addEventListener('submit', event => void this.onSubmitReset(event));
    this.element.querySelector<HTMLFormElement>('#kh-form-recovery')!.addEventListener('submit', event => void this.onSubmitRecovery(event));

    this.element.querySelectorAll<HTMLButtonElement>('.kh-btn-main, .kh-btn-ghost')
      .forEach(button => this.submitLabels.set(button, button.textContent ?? ''));

    this.showMode('login');
  }

  get isOpen(): boolean { return !this.element.hidden; }

  open(mode: AuthMode = 'login'): void {
    this.element.hidden = false;
    document.body.style.overflow = 'hidden';
    this.showMode(mode);
    if (mode === 'login' || mode === 'signup') {
      this.element.querySelector<HTMLInputElement>('#kh-form-auth input[name="email"]')?.focus();
    }
  }

  close(): void {
    this.element.hidden = true;
    document.body.style.overflow = '';
    this.status('');
  }

  setSignedIn(profile: ProfileInfo | null): void {
    this.profile = profile;
    const account = this.element.querySelector<HTMLElement>('#kh-account')!;
    account.hidden = !profile;
    this.element.querySelector<HTMLElement>('#kh-auth-tabs')!.hidden = !!profile;
    this.element.querySelector<HTMLElement>('#kh-auth-google-wrap')!.hidden = !!profile || this.mode === 'recovery' || this.mode === 'reset';
    this.element.querySelector<HTMLElement>('#kh-auth-links')!.hidden = !!profile;
    this.element.querySelector<HTMLElement>('#kh-form-auth')!.hidden = true;
    this.element.querySelector<HTMLElement>('#kh-form-reset')!.hidden = true;
    this.element.querySelector<HTMLElement>('#kh-form-recovery')!.hidden = true;
    this.element.querySelector<HTMLElement>('#kh-check-email')!.hidden = true;

    if (!profile) {
      this.element.querySelector<HTMLElement>('#kh-auth-title')!.textContent = 'خِزانة';
      if (this.isOpen) this.showMode('login');
      return;
    }

    this.element.querySelector<HTMLElement>('#kh-auth-title')!.textContent = 'حسابك في خِزانة';
    this.element.querySelector<HTMLElement>('#kh-account-name')!.textContent = profile.displayName;
    this.element.querySelector<HTMLElement>('#kh-account-email')!.textContent = profile.email;
    const avatar = this.element.querySelector<HTMLElement>('#kh-avatar')!;
    avatar.textContent = '';
    if (profile.avatarUrl) {
      const img = document.createElement('img');
      img.src = profile.avatarUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      avatar.appendChild(img);
    } else {
      avatar.textContent = profile.displayName.trim().charAt(0) || 'خ';
    }
    this.mode = 'account';
  }

  setSyncStatus(text: string, state: SyncState, time?: string): void {
    const row = this.element.querySelector<HTMLElement>('#kh-sync-row')!;
    row.dataset.state = state;
    this.element.querySelector<HTMLElement>('#kh-sync-text')!.textContent = text;
    this.element.querySelector<HTMLElement>('#kh-sync-time')!.textContent = time ?? '';
  }

  status(text: string, kind: 'ok' | 'err' | 'busy' | 'idle' = 'idle'): void {
    const node = this.element.querySelector<HTMLElement>('#kh-auth-status')!;
    node.textContent = text;
    node.dataset.kind = kind === 'idle' ? '' : kind;
  }

  private showMode(mode: AuthMode): void {
    this.mode = mode;
    const show = (id: string, visible: boolean) => {
      const node = this.element.querySelector<HTMLElement>('#' + id);
      if (node) node.hidden = !visible;
    };
    const tabMode = mode === 'signup' ? 'signup' : 'login';

    show('kh-form-auth', mode === 'login' || mode === 'signup');
    show('kh-form-reset', mode === 'reset');
    show('kh-form-recovery', mode === 'recovery');
    show('kh-check-email', mode === 'check-email');
    if (mode === 'check-email') {
      const note = this.element.querySelector<HTMLElement>('#kh-check-email p');
      if (note && this.lastEmail) note.textContent = `أرسلنا رابط تأكيد إلى ${this.lastEmail}. افتح الرابط ثم عد إلى هنا لتسجيل الدخول.`;
    }
    show('kh-account', mode === 'account' && !!this.profile);
    show('kh-auth-tabs', mode !== 'account' && mode !== 'recovery' && mode !== 'check-email');
    show('kh-auth-google-wrap', mode === 'login' || mode === 'signup');
    show('kh-auth-links', mode !== 'account' && mode !== 'recovery');

    this.element.querySelector<HTMLElement>('#kh-auth-tabs')!.querySelectorAll<HTMLButtonElement>('[data-auth-tab]')
      .forEach(tab => tab.classList.toggle('on', tab.dataset.authTab === tabMode));

    const submit = this.element.querySelector<HTMLButtonElement>('#kh-form-auth [data-auth-submit]')!;
    submit.textContent = tabMode === 'signup' ? 'إنشاء الحساب' : 'دخول';
    this.element.querySelector<HTMLInputElement>('#kh-form-auth input[name="password"]')!.autocomplete =
      tabMode === 'signup' ? 'new-password' : 'current-password';
    this.element.querySelector<HTMLElement>('#kh-auth-title')!.textContent =
      tabMode === 'signup' ? 'حساب جديد في خِزانة' : 'خِزانة';
    this.status('');
  }

  private onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLButtonElement>('button');
    if (!button) return;

    if (button.hasAttribute('data-auth-close') || button.hasAttribute('data-auth-guest')) {
      try { localStorage.setItem('khizana_welcome_seen', '1'); } catch {}
      this.close();
      return;
    }
    const tab = button.dataset.authTab;
    if (tab === 'login' || tab === 'signup') {
      this.showMode(tab);
      return;
    }
    if (button.hasAttribute('data-auth-forgot')) {
      this.showMode('reset');
      return;
    }
    if (button.hasAttribute('data-auth-google')) {
      void this.run(button, 'جارٍ التحويل إلى Google…', async () => { await signInWithGoogle(); });
      return;
    }
    if (button.hasAttribute('data-auth-resend')) {
      const inputEmail = this.element.querySelector<HTMLInputElement>('#kh-form-auth input[name="email"]')?.value.trim() ?? '';
      const email = inputEmail || this.lastEmail;
      if (!EMAIL_RE.test(email)) { this.status('أدخل بريدك الإلكتروني أولاً.', 'err'); return; }
      void this.run(button, 'جارٍ الإرسال…', async () => {
        await resendConfirmation(email);
        this.status('أُعيد إرسال رابط التأكيد. تحقق من بريدك.', 'ok');
      });
      return;
    }
    if (button.hasAttribute('data-auth-sync')) {
      this.setSyncStatus('جارٍ المزامنة…', 'busy');
      void this.handlers.onRequestSync().catch((error: Error) => this.setSyncStatus(mapAuthError(error.message), 'err'));
      return;
    }
    if (button.hasAttribute('data-auth-reset-send')) {
      const email = this.profile?.email ?? '';
      if (!email) return;
      void this.run(button, 'جارٍ الإرسال…', async () => {
        await sendPasswordReset(email);
        this.status('أُرسل رابط تغيير كلمة المرور إلى بريدك.', 'ok');
      });
      return;
    }
    if (button.hasAttribute('data-auth-logout')) {
      void this.run(button, 'جارٍ الخروج…', async () => {
        await this.handlers.onRequestSignOut();
        this.setSignedIn(null);
        this.status('تم تسجيل الخروج. بيانات هذا الجهاز باقية.', 'ok');
      });
      return;
    }
  }

  private async onSubmitAuth(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const email = form.querySelector<HTMLInputElement>('input[name="email"]')!.value.trim();
    const password = form.querySelector<HTMLInputElement>('input[name="password"]')!.value;
    if (!EMAIL_RE.test(email)) { this.status('أدخل بريداً إلكترونياً صحيحاً.', 'err'); return; }
    if (password.length < 6) { this.status('كلمة المرور 6 أحرف على الأقل.', 'err'); return; }

    const submit = form.querySelector<HTMLButtonElement>('[data-auth-submit]')!;
    const signup = submit.textContent?.includes('إنشاء');
    await this.run(submit, signup ? 'جارٍ إنشاء الحساب…' : 'جارٍ تسجيل الدخول…', async () => {
      if (signup) {
        const { needsConfirmation } = await signUpWithEmail(email, password);
        if (needsConfirmation) {
          this.lastEmail = email;
          this.showMode('check-email');
          this.status('أُنشئ الحساب. أكّد بريدك ثم سجّل الدخول.', 'ok');
          const note = this.element.querySelector<HTMLElement>('#kh-check-email');
          if (note) note.dataset.email = email;
          return;
        }
        this.status('أُنشئ الحساب وسُجّل الدخول ✓', 'ok');
      } else {
        const session = await signInWithEmail(email, password);
        this.status('تم تسجيل الدخول ✓', 'ok');
        await this.handlers.onSignedIn(session);
      }
    });
  }

  private async onSubmitReset(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const email = form.querySelector<HTMLInputElement>('input[name="email"]')!.value.trim();
    if (!EMAIL_RE.test(email)) { this.status('أدخل بريداً إلكترونياً صحيحاً.', 'err'); return; }
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    await this.run(button, 'جارٍ الإرسال…', async () => {
      await sendPasswordReset(email);
      this.showMode('login');
      this.status('إن كان البريد مسجّلاً فسيصلك رابط إعادة التعيين.', 'ok');
    });
  }

  private async onSubmitRecovery(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const password = form.querySelector<HTMLInputElement>('input[name="password"]')!.value;
    if (password.length < 6) { this.status('كلمة المرور 6 أحرف على الأقل.', 'err'); return; }
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    await this.run(button, 'جارٍ الحفظ…', async () => {
      await updatePassword(password);
      this.showMode(emailIsKnown(this) ? 'account' : 'login');
      this.status('حُدّثت كلمة المرور ✓ سجّل الدخول بها الآن.', 'ok');
      form.reset();
    });
  }

  private async run(button: HTMLButtonElement, busyLabel: string, task: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const label = this.submitLabels.get(button) ?? button.textContent ?? '';
    button.disabled = true;
    button.textContent = busyLabel;
    this.status(busyLabel, 'busy');
    try {
      await task();
    } catch (error) {
      this.status(mapAuthError((error as Error).message), 'err');
    } finally {
      this.busy = false;
      button.disabled = false;
      button.textContent = label;
    }
  }
}

function emailIsKnown(panel: AuthPanel): boolean {
  const email = panel.element.querySelector<HTMLElement>('#kh-account-email')?.textContent ?? '';
  return email.length > 3;
}
