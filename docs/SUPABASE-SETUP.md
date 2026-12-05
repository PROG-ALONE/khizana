# إعداد Supabase لخِزانة

هذا المستند يشرح ما يجب تنفيذه في لوحة Supabase لتفعيل الحسابات والمزامنة. الكود جاهز ومُختبر محلياً، لكن **لم يُطبَّق أي شيء على مشروع Supabase حقيقي** بعد.

## 1) المشروع والمتغيرات

1. أنشئ مشروعاً في Supabase (أو استخدم مشروعاً قائماً) واحفظ:
   - `Project URL` مثل `https://xxxx.supabase.co`
   - `anon public key` (وليس `service_role`)
2. أنشئ ملف `.env.local` في جذر المشروع:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

3. في Vercel أضف نفس المتغيرين لكل البيئات (Preview وProduction). لا تُضِف `service_role` إطلاقاً.

> ملاحظة: `VITE_*` تُحزَّم في الواجهة. هذا آمن مع `anon key` لأن الحماية الفعلية من RLS. أي مفتاح سري يجب أن يبقى في Edge Function أو في خادم.

## 2) تطبيق المخطط (Migration)

الملف: `supabase/migrations/0001_khizana_init.sql`

يُنشئ:

| الكائن | الغرض |
| --- | --- |
| `public.profiles` | اسم/بريد/صورة كل مستخدم، مربوطة بـ `auth.users` |
| `public.khizana_states` | حالة خِزانة الكاملة (JSONB) لكل مستخدم + `updated_at` + `client_id` |
| `trigger on_auth_user_created` | إنشاء ملف شخصي تلقائياً عند التسجيل (بما فيه Google) |
| سياسات RLS | كل مستخدم يقرأ/يكتب صفّه فقط في الجدولين |

التطبيق (اختر طريقة واحدة):

- **SQL Editor**: الصق محتوى الملف كاملاً ثم Run.
- **Supabase CLI**:
  ```bash
  supabase link --project-ref <ref>
  supabase db push
  ```

للتحقق:

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public';
select tablename, policyname, cmd from pg_policies where schemaname = 'public';
```

المتوقع: `rowsecurity = true` للجدولين، وأربع سياسات على `khizana_states` وثلاث على `profiles`.

## 3) المصادقة بالبريد

- Authentication → Providers → **Email**: مُفعّل.
- **Confirm email**: إن أبقيته مفعّلاً (المستحسن)، سيرى المستخدم شاشة «أرسلنا رابط تأكيد» في التطبيق. إن أوقفته، يدخل مباشرة.
- Authentication → URL Configuration:
  - `Site URL`: `https://<نطاق-الإنتاج>`
  - `Redirect URLs`: أضف
    - `https://<نطاق-الإنتاج>/`
    - `https://<نطاق-preview>.vercel.app/`
    - `http://127.0.0.1:8767/` (للتطوير فقط)

التطبيق يستخدم `redirectTo = location.origin + '/'`، لذا يجب أن يكون كل أصل مُسجَّلاً هنا.

## 4) Google OAuth (خطوات دقيقة)

1. **Google Cloud Console** → APIs & Services → Credentials → Create OAuth client ID → نوع **Web application**.
2. Authorized JavaScript origins:
   - `https://<نطاق-الإنتاج>`
   - `https://<نطاق-preview>.vercel.app`
   - `http://127.0.0.1:8767`
3. Authorized redirect URI (مهم: رابط Supabase وليس التطبيق):
   - `https://<project-ref>.supabase.co/auth/v1/callback`
4. انسخ `Client ID` و`Client Secret` والصقهما في:
   Supabase → Authentication → Providers → **Google** → Enable.
   (السر يبقى في Supabase فقط، ولا يُضاف إلى الكود أو GitHub.)
5. أعد تشغيل اختبار الدخول من التطبيق.

المستخدم الجديد عبر Google يُنشأ له صف في `auth.users` ثم `profiles` تلقائياً عبر الـtrigger؛ لا تكرار لأن الـtrigger يعمل مرة واحدة عند الإنشاء والكود يستخدم `upsert on conflict id`.

## 5) ما تم اختباره فعلياً وما لم يُختبر

اختُبرت الدورة كاملة (تسجيل، دخول، استعادة جلسة، خروج، مزامنة، عزل حسابين) مقابل **خادم Supabase وهمي محلي** في `scripts/mock-supabase.mjs` لأن المشروع الحقيقي/المفاتيح غير متوفرة.

غير مُختبر على مشروع حقيقي:

- وصول بريد التأكيد واستعادة كلمة المرور فعلياً.
- Google OAuth والعودة من Google.
- تجديد التوكن بعد انتهاء صلاحيته.
- تطبيق RLS فعلياً على Postgres (السكربت جاهز لكنه لم يُشغَّل).
- سياسات معدل الإرسال وحصص البريد.

## 6) تشغيل الخادم الوهمي (اختبار محلي فقط)

```bash
bun scripts/mock-supabase.mjs            # على 127.0.0.1:8770
VITE_SUPABASE_URL=http://127.0.0.1:8770 VITE_SUPABASE_ANON_KEY=mock-anon-key-for-local-tests bun run dev
```

`src/lib/env.ts` يسمح بعنوان محلي فقط في `import.meta.env.DEV`، وبناء الإنتاج يرفضه.
