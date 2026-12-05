/* خادم Supabase وهمي للاختبار المحلي فقط: GoTrue مصغّر + PostgREST مصغّر.
   لا يُستخدم في الإنتاج ولا يحاكي أمان Supabase الحقيقي (RLS هنا يدوي). */

const PORT = Number(process.env.MOCK_PORT || 8770);
const ANON = 'mock-anon-key-for-local-tests';

const users = new Map(); // email -> {id,email,password,name}
const tokens = new Map(); // token -> userId
const refresh = new Map(); // refreshToken -> userId
const profiles = new Map(); // userId -> row
const states = new Map(); // userId -> {data, updated_at, client_id}
let seq = 0;

const uid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', ...extra },
  });
const empty = (status = 204) =>
  new Response(null, { status, headers: { 'access-control-allow-origin': '*' } });

function pubUser(u) {
  return {
    id: u.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: u.email,
    email_confirmed_at: new Date().toISOString(),
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: { full_name: u.name || '' },
    identities: [],
  };
}

function session(user) {
  const access = `tok_${user.id}_${Date.now()}`;
  const ref = `ref_${user.id}_${Date.now()}`;
  tokens.set(access, user.id);
  refresh.set(ref, user.id);
  return {
    access_token: access,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: ref,
    user: pubUser(user),
  };
}

function bearer(req) {
  const header = req.headers.get('authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');
  const userId = tokens.get(token);
  if (!userId) return null;
  return [...users.values()].find(u => u.id === userId) || null;
}

Bun.serve({
  port: PORT,
  hostname: '127.0.0.1',
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      });
    }

    if (path === '/health') return json({ ok: true, users: users.size, states: states.size, stateBytes: [...states.values()].map(s => JSON.stringify(s.data).length), updatedAt: [...states.values()].map(s => s.updated_at) });

    // ---------- GoTrue ----------
    if (path === '/auth/v1/settings') {
      return json({ external: { email: true, google: true }, disable_signup: false, mailer_autoconfirm: true });
    }
    if (path === '/auth/v1/signup' && req.method === 'POST') {
      const body = await req.json();
      if (!body.email || !body.password) return json({ msg: 'missing email or password' }, 400);
      if (users.has(body.email)) return json({ msg: 'User already registered' }, 400);
      const user = {
        id: uid(),
        email: body.email,
        password: body.password,
        name: body.data?.full_name || '',
      };
      users.set(user.email, user);
      profiles.set(user.id, {
        id: user.id,
        email: user.email,
        display_name: user.name || user.email.split('@')[0],
        avatar_url: null,
      });
      return json(session(user), 200);
    }
    if (path === '/auth/v1/token' && req.method === 'POST') {
      const grant = url.searchParams.get('grant_type');
      const body = await req.json().catch(() => ({}));
      if (grant === 'password') {
        const user = users.get(body.email);
        if (!user || user.password !== body.password) {
          return json({ error: 'invalid_grant', error_description: 'Invalid login credentials' }, 400);
        }
        return json(session(user));
      }
      if (grant === 'refresh_token') {
        const userId = refresh.get(body.refresh_token);
        const user = [...users.values()].find(u => u.id === userId);
        if (!user) return json({ error: 'invalid_grant', error_description: 'Invalid Refresh Token' }, 400);
        return json(session(user));
      }
      return json({ error: 'unsupported_grant_type' }, 400);
    }
    if (path === '/auth/v1/user' && req.method === 'GET') {
      const user = bearer(req);
      if (!user) return json({ msg: 'invalid claim: missing sub claim' }, 401);
      return json(pubUser(user));
    }
    if (path === '/auth/v1/logout') {
      const header = req.headers.get('authorization') || '';
      tokens.delete(header.replace(/^Bearer\s+/i, ''));
      return empty(204);
    }
    if (path === '/auth/v1/recover' && req.method === 'POST') {
      return json({});
    }
    if (path === '/auth/v1/resend' && req.method === 'POST') {
      return json({});
    }
    if (path === '/auth/v1/verify' || path === '/auth/v1/otp') return json({});

    // ---------- PostgREST ----------
    if (path.startsWith('/rest/v1/')) {
      const table = path.slice('/rest/v1/'.length);
      const user = bearer(req);

      if (table === 'profiles') {
        if (req.method === 'GET') {
          if (!user) return json([], 200);
          const id = (url.searchParams.get('id') || '').replace(/^eq\./, '');
          if (id && id !== user.id) return json([], 200); // عزل صفوف
          const row = profiles.get(user.id);
          return json(row ? [row] : []);
        }
        if (req.method === 'POST') {
          if (!user) return json({ message: 'permission denied' }, 401);
          const rows = await req.json();
          for (const row of Array.isArray(rows) ? rows : [rows]) {
            if (row.id !== user.id) return json({ message: 'new row violates row-level security policy' }, 403);
            profiles.set(user.id, { ...(profiles.get(user.id) || {}), ...row });
          }
          return empty(201);
        }
      }

      if (table === 'khizana_states') {
        if (!user) return json({ message: 'JWT missing' }, 401);
        if (req.method === 'GET') {
          const filter = (url.searchParams.get('user_id') || '').replace(/^eq\./, '');
          if (filter && filter !== user.id) return json([], 200);
          const row = states.get(user.id);
          return json(row ? [row] : []);
        }
        if (req.method === 'POST') {
          const rows = await req.json();
          for (const row of Array.isArray(rows) ? rows : [rows]) {
            if (row.user_id !== user.id) return json({ message: 'new row violates row-level security policy' }, 403);
            states.set(user.id, { ...row, updated_at: row.updated_at || new Date().toISOString() });
          }
          return empty(201);
        }
        if (req.method === 'DELETE') {
          states.delete(user.id);
          return empty(204);
        }
      }

      return json({ message: `unknown table ${table}` }, 404);
    }

    return json({ message: 'not found ' + path }, 404);
  },
});

console.log(`mock supabase on http://127.0.0.1:${PORT} (anon=${ANON})`);
