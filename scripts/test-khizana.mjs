/**
 * اختبارات خِزانة المحلية — تشغّل محرّك التطبيق الحقيقي (app.ts) داخل بيئة Node
 * مع بدائل DOM/localStorage، وتتحقق من الحسابات المالية وقرار المزامنة ورسائل الأخطاء.
 *
 * التشغيل: bun run test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, '.tmp-khizana-test');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

/* ---------- بدائل المتصفح ---------- */
const store = new Map();
const realTimeout = globalThis.setTimeout;
const realInterval = globalThis.setInterval;
const unrefTimeout = (fn, ms) => { const t = realTimeout(fn, ms); t.unref?.(); return t; };
const unrefInterval = (fn, ms) => { const t = realInterval(fn, ms); t.unref?.(); return t; };

function makeEl() {
  const node = {
    textContent: '', innerHTML: '', value: '', className: '', hidden: false,
    style: {}, dataset: {}, offsetWidth: 0, scrollTop: 0,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    setAttribute() {}, removeAttribute() {}, getAttribute: () => null,
    appendChild() {}, insertBefore() {}, remove() {}, focus() {}, blur() {},
    insertAdjacentHTML() {}, closest: () => null, scrollIntoView() {},
    getBoundingClientRect: () => ({ width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 }),
    querySelector: () => makeEl(), querySelectorAll: () => [],
    elements: {}, reset() {}, click() {},
  };
  return node;
}

const documentStub = {
  body: makeEl(), head: makeEl(), documentElement: makeEl(),
  visibilityState: 'visible',
  querySelector: () => makeEl(), querySelectorAll: () => [],
  createElement: () => makeEl(), getElementById: () => makeEl(),
  addEventListener() {}, removeEventListener() {},
};
const mediaList = { matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };

globalThis.window = globalThis;
globalThis.document = documentStub;
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: k => { store.delete(k); },
  clear: () => store.clear(),
  key: i => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};
const defineGlobal = (key, value) => Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
defineGlobal('location', { search: '', hash: '', protocol: 'http:', href: 'http://localhost/', origin: 'http://localhost' });
defineGlobal('navigator', { onLine: true, userAgent: 'node-test', platform: 'node', maxTouchPoints: 0 });
defineGlobal('history', { replaceState() {}, pushState() {} });
globalThis.matchMedia = () => mediaList;
globalThis.performance = globalThis.performance ?? { now: () => 0 };
globalThis.requestAnimationFrame = cb => unrefTimeout(() => cb(0), 0);
globalThis.cancelAnimationFrame = id => realTimeout.clearTimeout?.(id);
globalThis.confirm = () => false;
globalThis.alert = () => {};
globalThis.setTimeout = unrefTimeout;
globalThis.setInterval = unrefInterval;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.btoa = s => Buffer.from(s, 'binary').toString('base64');
globalThis.atob = s => Buffer.from(s, 'base64').toString('binary');

const define = {
  'import.meta.env.PROD': 'false',
  'import.meta.env.DEV': 'true',
  'import.meta.env.VITE_SUPABASE_URL': '""',
  'import.meta.env.VITE_SUPABASE_ANON_KEY': '""',
};

async function bundle(entry, outName, { external = [] } = {}) {
  const outfile = path.join(outDir, outName);
  await build({
    entryPoints: [path.join(root, entry)],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
    define,
    external,
  });
  return pathToFileURL(outfile).href;
}

const appUrl = await bundle('src/app/app.ts', 'app.mjs', { external: ['@supabase/supabase-js'] });
const mergeUrl = await bundle('src/sync/merge.ts', 'merge.mjs');
const authUrl = await bundle('src/auth/session.ts', 'session.mjs', { external: ['@supabase/supabase-js'] });

const app = await import(appUrl);
const { decideSync } = await import(mergeUrl);
const { mapAuthError } = await import(authUrl);

const api = app.khizanaTestApi;

function fresh({ digits = 'en', wallets = [] } = {}) {
  const state = api.blank();
  state.settings.digits = digits;
  state.wallets = wallets;
  app.setState(state);
  return state;
}
const wallet = (id, opening, currency = 'IQD') => ({ id, name: id, type: 'cash', currency, opening, color: '#000' });

/* ---------- الحسابات المالية ---------- */
test('الحالة الافتراضية: سعر الصرف والفئات الافتراضية', () => {
  fresh();
  assert.equal(api.blank().settings.rate, 1450);
  assert.equal(api.blank().cats.length, 19);
});

test('مصروف: ينقص رصيد المحفظة والإجمالي', () => {
  const w = wallet('w1', 1000);
  fresh({ wallets: [w] });
  api.addTx({ type: 'expense', amount: 250, walletId: 'w1', date: '2026-12-01' });
  assert.equal(api.bal(w), 750);
  assert.equal(api.totalBalance(), 750);
});

test('دخل: يزيد الرصيد', () => {
  const w = wallet('w1', 1000);
  fresh({ wallets: [w] });
  api.addTx({ type: 'expense', amount: 250, walletId: 'w1', date: '2026-12-01' });
  api.addTx({ type: 'income', amount: 500, walletId: 'w1', date: '2026-12-02' });
  assert.equal(api.bal(w), 1250);
});

test('تحويل بين محفظتين: يخصم من المصدر ويضيف للهدف', () => {
  const a = wallet('w1', 1000);
  const b = wallet('w2', 200);
  fresh({ wallets: [a, b] });
  api.addTx({ type: 'transfer', amount: 300, toAmount: 300, walletId: 'w1', toWalletId: 'w2', date: '2026-12-03' });
  assert.equal(api.bal(a), 700);
  assert.equal(api.bal(b), 500);
  assert.equal(api.totalBalance(), 1200);
});

test('عملة أجنبية: الرصيد الإجمالي يُحوَّل بسعر الصرف', () => {
  const iqd = wallet('w1', 1000);
  const usd = wallet('w2', 10, 'USD');
  fresh({ wallets: [iqd, usd] });
  assert.equal(api.totalBalance(), 1000 + 10 * 1450);
});

test('التحويل من وإلى الدولار يعيد القيمة نفسها', () => {
  fresh();
  assert.equal(api.toIQD(2, 'USD'), 2900);
  assert.equal(api.fromIQD(2900, 'USD'), 2);
});

test('إجمالي الشهر يستثني حركات الأشهر الأخرى', () => {
  const w = wallet('w1', 0);
  fresh({ wallets: [w] });
  api.addTx({ type: 'expense', amount: 100, walletId: 'w1', date: '2026-12-01' });
  api.addTx({ type: 'expense', amount: 200, walletId: 'w1', date: '2026-12-05' });
  api.addTx({ type: 'expense', amount: 50, walletId: 'w1', date: '2026-11-30' });
  api.addTx({ type: 'income', amount: 900, walletId: 'w1', date: '2026-12-06' });
  const t = api.totals('2026-12-01', '2026-12-31');
  assert.equal(t.expense, 300);
  assert.equal(t.income, 900);
});

test('حذف حركة يعيد الرصيد كما كان', () => {
  const w = wallet('w1', 1000);
  fresh({ wallets: [w] });
  const tx = api.addTx({ type: 'expense', amount: 250, walletId: 'w1', date: '2026-12-01' });
  assert.equal(api.bal(w), 750);
  api.removeTx(tx.id);
  assert.equal(api.bal(w), 1000);
});

test('الأرقام السالبة والإدخال غير الصالح', () => {
  fresh();
  assert.equal(api.toNum('abc'), 0);
  assert.equal(api.toNum('١٢٣'), 123);
  assert.equal(api.normNum('١٬٢٣٤٫٥'), '1234.5');
});

test('عرض المال: الإشارة السالبة والأرقام العربية', () => {
  fresh();
  assert.equal(api.money(-1500), '−1,500');
  fresh({ digits: 'ar' });
  assert.equal(api.fmtN(1234, 0), '١٬٢٣٤');
  assert.equal(api.money(1500), '١٬٥٠٠');
});

/* ---------- قرار المزامنة ---------- */
test('المزامنة: أول مرة وجهاز فارغ ← تبنّي السحابة', () => {
  assert.equal(decideSync({ neverSynced: true, dirty: false, localEmpty: true, remoteEmpty: false, remoteTime: 10, localTime: 0 }), 'remote');
});
test('المزامنة: أول مرة والجهاز فيه بيانات والسحابة فارغة ← رفع المحلي', () => {
  assert.equal(decideSync({ neverSynced: true, dirty: false, localEmpty: false, remoteEmpty: true, remoteTime: 0, localTime: 0 }), 'local');
});
test('المزامنة: أول مرة والطرفان فيهما بيانات ← سؤال المستخدم', () => {
  assert.equal(decideSync({ neverSynced: true, dirty: false, localEmpty: false, remoteEmpty: false, remoteTime: 10, localTime: 0 }), 'ask');
});
test('المزامنة: تعديلات محلية غير مرفوعة تتفوق على الأحدث سحابياً', () => {
  assert.equal(decideSync({ neverSynced: false, dirty: true, localEmpty: false, remoteEmpty: false, remoteTime: 99, localTime: 1 }), 'local');
});
test('المزامنة: السحابة أحدث ← تنزيل', () => {
  assert.equal(decideSync({ neverSynced: false, dirty: false, localEmpty: false, remoteEmpty: false, remoteTime: 20, localTime: 10 }), 'remote');
});
test('المزامنة: المحلي أحدث أو مساوٍ ← رفع', () => {
  assert.equal(decideSync({ neverSynced: false, dirty: false, localEmpty: false, remoteEmpty: false, remoteTime: 10, localTime: 20 }), 'local');
  assert.equal(decideSync({ neverSynced: false, dirty: false, localEmpty: false, remoteEmpty: false, remoteTime: 10, localTime: 10 }), 'local');
});

/* ---------- رسائل المصادقة ---------- */
test('رسائل المصادقة العربية', () => {
  assert.equal(mapAuthError('Invalid login credentials'), 'البريد أو كلمة المرور غير صحيحة.');
  assert.match(mapAuthError('Email not confirmed'), /لم يُؤكَّد بريدك/);
  assert.match(mapAuthError('User already registered'), /مسجّل مسبقاً/);
  assert.match(mapAuthError('Failed to fetch'), /تعذّر الوصول إلى الخادم/);
});

fs.rmSync(outDir, { recursive: true, force: true });
