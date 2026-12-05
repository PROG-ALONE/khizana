# GitHub وVercel — خِزانة

## حالة المستودع (بدون أي دفع)

- Remote: `origin` → `https://github.com/PROG-ALONE/khizana.git`
- Remote إضافي: `phase6` → `https://github.com/PROG-ALONE/khizana-sarh.git`
- الفرع الحالي: `dev/phase6` (يوجد أيضاً `main` و`dev/phase4` محلياً)
- **لم يُنفَّذ commit ولا push ولا نشر** في هذه الجولة. كل التغييرات في working tree.

لمسات هذه الجولة: `index.html` (أصبح مدخل Vite)، إضافة `src/` و`package.json` و`vite.config.ts` و`tsconfig.json` و`vercel.json` و`supabase/` و`scripts/`، ونقل أيقونات/`manifest.json`/`sw.js` إلى `public/`.

## بنية Vite + TypeScript

```
index.html            ← هيكل التطبيق + <script type="module" src="/src/main.ts">
src/styles/app.css    ← أنماط خِزانة الأصلية (منقولة حرفياً)
src/app/app.ts        ← محرّك الحسابات والواجهة الأصلي (منقول حرفياً، @ts-nocheck)
src/lib/{env,supabase}.ts
src/auth/{session,ui}.ts
src/sync/cloud.ts
src/main.ts
public/               ← manifest.json, sw.js, icon-*.png
supabase/migrations/  ← مخطط قاعدة البيانات + RLS
scripts/mock-supabase.mjs
```

أوامر العمل:

```bash
bun install
bun run dev        # http://127.0.0.1:8767
bun run typecheck  # tsc --noEmit
bun run build      # tsc + vite build → dist/
bun run preview    # معاينة dist
```

## Vercel

يوجد إعداد مشروع محلي في `.vercel/project.json` باسم `khizana` (وهو مستثنى من git عبر `.gitignore`).

`vercel.json` يضبط:

- `framework: vite`, `buildCommand: bun run build`, `outputDirectory: dist`, `installCommand: bun install`
- إعادة كتابة المسارات إلى `/index.html` (SPA) مع استثناء الأصول
- رؤوس أمان: `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`
- كاش طويل لـ`/assets/*` و`no-cache` لـ`/sw.js`

الخطوات المطلوبة منك (تحتاج صلاحية الحساب):

1. ربط المستودع بمشروع Vercel الصحيح (أو استخدام المشروع القائم).
2. إضافة `VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` في Environment Variables لكل من Preview وProduction.
3. التأكد من أن أمر التثبيت `bun install` مفعّل (أو تغييره إلى `npm install` إن كان المشروع على npm).
4. تجربة **Preview Deployment** أولاً، ثم Production بعد موافقتك.

## ملاحظات النشر

- الـService Worker (`public/sw.js`) يستخدم الشبكة أولاً للصفحة، ويكاش الأصول ذات البصمة. رقم النسخة `khizana-v2.0.0`.
- لا توجد أسرار في المستودع: `.env` و`.env.*` مستثناة و`.env.example` فقط مرفوع.
- الصور/الوسائط القديمة (`media/`, `instagram/`, `linkedin/`, `tiktok/`, `youtube/`) ما زالت في الجذر كما كانت؛ لم تُنقل ولم تُحذف.
