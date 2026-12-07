import { getSupabase } from '../lib/supabase';
import { load, normalize, onSave, rerender, save, setState, toast } from '../app/app';
import { decideSync } from './merge';

const META_KEY = 'khizana_cloud_v1';
const TABLE = 'khizana_states';
const PUSH_DEBOUNCE_MS = 1200;
const RETRY_MS = 30_000;

interface CloudMeta {
  userId?: string;
  updatedAt?: string;
  dirty?: boolean;
  clientId: string;
}

export type CloudStatus = 'idle' | 'busy' | 'ok' | 'offline' | 'err';

type StateShape = {
  tx?: unknown[];
  wallets?: unknown[];
  goals?: unknown[];
  jams?: unknown[];
  debts?: unknown[];
  props?: unknown[];
  invs?: unknown[];
  people?: unknown[];
  commits?: unknown[];
  cats?: unknown[];
  settings?: { cloudUpdatedAt?: string };
};

let currentUserId: string | null = null;
let applyingRemote = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setInterval> | null = null;
let hookInstalled = false;
let statusReporter: (status: CloudStatus, text: string, time?: string) => void = () => {};

export function setCloudStatusReporter(reporter: typeof statusReporter): void {
  statusReporter = reporter;
}

function clientId(): string {
  const meta = readMeta();
  if (meta.clientId) return meta.clientId;
  const id = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  writeMeta({ ...meta, clientId: id });
  return id;
}

function readMeta(): CloudMeta {
  try {
    const parsed = JSON.parse(localStorage.getItem(META_KEY) ?? '{}') as Partial<CloudMeta>;
    return { ...parsed, clientId: parsed.clientId ?? '' };
  } catch {
    return { clientId: '' };
  }
}

function writeMeta(meta: CloudMeta): void {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* التخزين ممتلئ أو محظور */ }
}

function metaFor(userId: string): CloudMeta {
  const meta = readMeta();
  return meta.userId === userId ? meta : { clientId: clientId() };
}

function stamp(meta: CloudMeta, patch: Partial<CloudMeta>): void {
  writeMeta({ ...meta, ...patch, clientId: meta.clientId || clientId() });
}

function readState(): StateShape {
  try {
    return (JSON.parse(localStorage.getItem('khizana_v1') ?? 'null') ?? {}) as StateShape;
  } catch {
    return {};
  }
}

function isEmpty(state: StateShape): boolean {
  // المحافظ والفئات الافتراضية لا تُعدّ «بيانات» تستوجب سؤالاً عند أول مزامنة.
  return !['tx', 'goals', 'jams', 'debts', 'props', 'invs', 'people', 'commits'].some(
    key => Array.isArray(state[key as keyof StateShape]) && (state[key as keyof StateShape] as unknown[]).length > 0,
  );
}

function report(status: CloudStatus, text: string, time?: string): void {
  statusReporter(status, text, time);
}

/* لقطة محلية لكل حساب: تمنع انتقال بيانات حساب إلى حساب آخر على الجهاز نفسه */
const snapshotKey = (userId: string): string => `khizana_snapshot_${userId}`;

function backupCurrent(owner: string | null): void {
  if (!owner) return;
  const meta = readMeta();
  try {
    localStorage.setItem(snapshotKey(owner), JSON.stringify({ state: readState(), updatedAt: meta.userId === owner ? meta.updatedAt : undefined }));
  } catch { /* مساحة ممتلئة */ }
}

function switchToAccount(userId: string): string | undefined {
  applyingRemote = true;
  try {
    const cached = localStorage.getItem(snapshotKey(userId));
    if (cached) {
      const parsed = JSON.parse(cached) as { state?: StateShape; updatedAt?: string } | StateShape;
      const snapshot = parsed && typeof parsed === 'object' && 'state' in parsed ? (parsed as { state: StateShape }) : null;
      setState(JSON.parse(JSON.stringify(snapshot ? snapshot.state : parsed)));
      normalize();
      save();
      rerender(true);
      return (parsed as { updatedAt?: string }).updatedAt;
    }
    localStorage.removeItem('khizana_v1');
    load();
    rerender(true);
    return undefined;
  } finally {
    applyingRemote = false;
  }
}

function formatTime(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(new Date(iso));
  } catch {
    return '';
  }
}

async function fetchRemote(userId: string): Promise<{ data: StateShape; updatedAt: string } | null> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase غير مُعد');
  const { data, error } = await sb
    .from(TABLE)
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return { data: data.data as StateShape, updatedAt: String(data.updated_at) };
}

async function pushRemote(userId: string, payload: unknown): Promise<string> {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase غير مُعد');
  const updatedAt = new Date().toISOString();
  const { error } = await sb.from(TABLE).upsert(
    {
      user_id: userId,
      data: payload,
      updated_at: updatedAt,
      client_id: clientId(),
      schema_version: 1,
    },
    { onConflict: 'user_id' },
  );
  if (error) throw new Error(error.message);
  return updatedAt;
}

function adoptRemote(remote: { data: StateShape; updatedAt: string }, userId: string): void {
  applyingRemote = true;
  try {
    setState(JSON.parse(JSON.stringify(remote.data)));
    normalize();
    save();
    rerender(true);
    const meta = metaFor(userId);
    stamp(meta, { userId, updatedAt: remote.updatedAt, dirty: false });
  } finally {
    applyingRemote = false;
  }
}

/** مزامنة كاملة الآن: تدفع المحلي أو تتبنّى السحابي وفق آخر تعديل. */
export async function syncNow(reason: 'manual' | 'auto' = 'manual'): Promise<void> {
  const userId = currentUserId;
  if (!userId) return;
  if (!navigator.onLine) {
    report('offline', 'دون اتصال — ستُزامَن التغييرات لاحقاً');
    stamp(metaFor(userId), { dirty: true });
    return;
  }
  report('busy', 'جارٍ المزامنة…');
  try {
    const remote = await fetchRemote(userId);
    const meta = metaFor(userId);
    const local = readState();

    if (!remote) {
      const updatedAt = await pushRemote(userId, local);
      stamp(meta, { userId, updatedAt, dirty: false });
      report('ok', 'تمت المزامنة', formatTime(updatedAt));
      if (reason === 'manual') toast('تم رفع بيانات هذا الجهاز إلى حسابك ✓');
      return;
    }

    const remoteTime = Date.parse(remote.updatedAt);
    const localTime = Date.parse(meta.updatedAt ?? '0');
    const neverSynced = !meta.updatedAt;

    const decision = decideSync({
      neverSynced,
      dirty: !!meta.dirty,
      localEmpty: isEmpty(local),
      remoteEmpty: isEmpty(remote.data),
      remoteTime,
      localTime,
    });
    let useRemote = decision === 'remote';
    if (decision === 'ask') {
      useRemote = window.confirm(
        'يوجد على هذا الجهاز بيانات، ويوجد أيضاً بيانات محفوظة في حسابك السحابي.\n\n' +
        'موافق: استخدام بيانات السحابة (قد تستبدل بيانات هذا الجهاز).\n' +
        'إلغاء: رفع بيانات هذا الجهاز إلى السحابة.',
      );
    }

    if (useRemote) {
      adoptRemote(remote, userId);
      report('ok', 'حُدّثت بياناتك من السحابة', formatTime(remote.updatedAt));
      if (reason === 'manual') toast('تم تنزيل أحدث نسخة من حسابك ✓');
      return;
    }

    const updatedAt = await pushRemote(userId, local);
    stamp(meta, { userId, updatedAt, dirty: false });
    report('ok', 'تمت المزامنة', formatTime(updatedAt));
    if (reason === 'manual') toast('تمت مزامنة بياناتك ✓');
  } catch (error) {
    const message = (error as Error).message || 'خطأ غير معروف';
    report('err', 'فشلت المزامنة: ' + message);
    if (reason === 'manual') toast('تعذّرت المزامنة: ' + message);
  }
}

function schedulePush(): void {
  const userId = currentUserId;
  if (!userId || applyingRemote) return;
  stamp(metaFor(userId), { userId, dirty: true });
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { void syncNow('auto'); }, PUSH_DEBOUNCE_MS);
}

function installHook(): void {
  if (hookInstalled) return;
  hookInstalled = true;
  onSave(() => schedulePush());
  window.addEventListener('online', () => {
    if (currentUserId) void syncNow('auto');
  });
  window.addEventListener('offline', () => {
    if (currentUserId) report('offline', 'دون اتصال — ستُزامَن التغييرات لاحقاً');
  });
  retryTimer = setInterval(() => {
    if (!currentUserId) return;
    if (readMeta().dirty && navigator.onLine) void syncNow('auto');
  }, RETRY_MS);
}

export async function startCloud(userId: string): Promise<void> {
  const previous = readMeta();
  let restoredAt: string | undefined;
  if (previous.userId && previous.userId !== userId) {
    // الجهاز كان مرتبطاً بحساب آخر: احفظ بياناته ثم اعرض بيانات هذا الحساب وحده.
    backupCurrent(previous.userId);
    restoredAt = switchToAccount(userId);
  }
  stopCloud(false);
  currentUserId = userId;
  installHook();
  const meta = metaFor(userId);
  if (meta.userId !== userId) stamp(meta, { userId, updatedAt: restoredAt, dirty: false });
  await syncNow('auto');
}

export function stopCloud(clearStatus = true): void {
  if (currentUserId) backupCurrent(currentUserId);
  currentUserId = null;
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
  if (retryTimer) { clearInterval(retryTimer); retryTimer = null; }
  if (clearStatus) report('idle', 'غير متزامن');
}

export function cloudUserId(): string | null {
  return currentUserId;
}
