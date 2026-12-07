// VoiceOwl campaign stats (private Cloudflare Worker): counts per campaign and per recipient code, read from the
// same D1 database the public Worker (../../src/index.js) writes to. People are codes; only the laptop's sheet
// joins them to names.
//
//   GET /stats?k=<campaign>    JSON; an HTML table with &format=html. Anything else: 404.
//
// Two locks, both needed:
// 1. Cloudflare Access on this Worker's whole workers.dev address (dashboard), allowing only the owner's email.
//    Set ACCESS_TEAM (the Zero Trust team name, as in <team>.cloudflareaccess.com) and ACCESS_AUD (the Access
//    application's Audience tag) and this Worker also checks Access's signed token itself, so a request that did not
//    pass Access (e.g. Access switched off by mistake) is refused. Without them, only Access's own gate applies.
// 2. STATS_TOKEN (wrangler secret), as Authorization: Bearer or ?t=, compared in constant time.

import { CAMPAIGN_RE, NO_STORE, esc } from '../../src/shared.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/stats' || request.method !== 'GET') return new Response('Not found', { status: 404 });
    if (env.ACCESS_TEAM && env.ACCESS_AUD && !(await accessOk(request, env)))
      return new Response('Forbidden', { status: 403, headers: NO_STORE });
    if (!(await tokenOk(request, url, env)))
      return new Response('Unauthorized', { status: 401, headers: { 'www-authenticate': 'Bearer', ...NO_STORE } });
    const k = url.searchParams.get('k') || '';
    const data = await stats(env, CAMPAIGN_RE.test(k) ? k : '');
    if (url.searchParams.get('format') === 'html') return statsHtml(data);
    return Response.json(data, { headers: NO_STORE });
  },
};

// ---------- lock 2: the stats password ----------
async function tokenOk(request, url, env) {
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('t') || '';
  if (!env.STATS_TOKEN || !given) return false;
  // Compare hashes, so both sides are the same length and the compare takes the same time whatever the input.
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([given, env.STATS_TOKEN].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  return crypto.subtle.timingSafeEqual(a, b);
}

// ---------- lock 1 (extra check): Cloudflare Access's signed token ----------
// Access adds Cf-Access-Jwt-Assertion (RS256) to every request it lets through. Check its signature against the team's
// public keys, its audience and its expiry.
let keysCache = { at: 0, keys: [] };
async function accessKeys(team) {
  if (Date.now() - keysCache.at < 3600_000 && keysCache.keys.length) return keysCache.keys;
  const res = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  if (!res.ok) return [];
  const { keys = [] } = await res.json();
  keysCache = { at: Date.now(), keys };
  return keys;
}
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
async function accessOk(request, env) {
  const jwt = request.headers.get('cf-access-jwt-assertion') || '';
  const parts = jwt.split('.');
  if (parts.length !== 3) return false;
  let header, claims;
  try { header = JSON.parse(new TextDecoder().decode(b64url(parts[0]))); claims = JSON.parse(new TextDecoder().decode(b64url(parts[1]))); } catch { return false; }
  if (header.alg !== 'RS256') return false;
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(env.ACCESS_AUD) || !(claims.exp * 1000 > Date.now())) return false;
  if (claims.iss !== `https://${env.ACCESS_TEAM}.cloudflareaccess.com`) return false;
  const jwk = (await accessKeys(env.ACCESS_TEAM)).find(k => k.kid === header.kid);
  if (!jwk) return false;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
}

// ---------- the counts ----------
async function stats(env, campaign) {
  const where = campaign ? 'WHERE campaign = ?' : '';
  const q = (sql) => env.DB.prepare(sql).bind(...(campaign ? [campaign] : [])).all().then(r => r.results);
  const perCode = await q(`SELECT campaign, code,
      SUM(type = 'open' AND bot = 0) AS opens,
      SUM(type = 'visit' AND bot = 0) AS visits,
      SUM(type = 'click' AND bot = 0) AS clicks,
      SUM(type = 'click' AND bot = 0 AND detail = 'video') AS video_clicks,
      SUM(type = 'click' AND bot = 0 AND detail LIKE 'book%') AS book_clicks,
      SUM(type = 'play' AND bot = 0) AS plays,
      MAX(CASE WHEN type = 'progress' AND bot = 0 THEN CAST(detail AS INTEGER) ELSE 0 END) AS watched_pct,
      MAX(type = 'unsubscribe') AS unsubscribed,
      SUM(bot) AS bot_hits,
      MIN(CASE WHEN bot = 0 THEN ts END) AS first_seen,
      MAX(CASE WHEN bot = 0 THEN ts END) AS last_seen,
      MAX(CASE WHEN bot = 0 THEN country END) AS country
    FROM events ${where} GROUP BY campaign, code ORDER BY campaign, last_seen DESC`);
  const campaigns = {};
  for (const r of perCode) {
    const c = campaigns[r.campaign] ||= { campaign: r.campaign, people: 0, opened: 0, visited: 0, clicked: 0, clicked_video: 0, clicked_book: 0, played: 0, watched_half: 0, watched_all: 0, unsubscribed: 0, bot_hits: 0 };
    c.people++;
    if (r.opens) c.opened++;
    if (r.visits) c.visited++;
    if (r.clicks) c.clicked++;
    if (r.video_clicks) c.clicked_video++;
    if (r.book_clicks) c.clicked_book++;
    if (r.plays) c.played++;
    if (r.watched_pct >= 50) c.watched_half++;
    if (r.watched_pct >= 100) c.watched_all++;
    if (r.unsubscribed) c.unsubscribed++;
    c.bot_hits += r.bot_hits;
  }
  return { generated: new Date().toISOString(), campaigns: Object.values(campaigns), codes: perCode };
}

function statsHtml({ generated, campaigns, codes }) {
  const table = (rows) => {
    if (!rows.length) return '<p>No events yet.</p>';
    const cols = Object.keys(rows[0]);
    return `<table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${cols.map(c => `<td>${esc(r[c] ?? '')}</td>`).join('')}</tr>`).join('')}</table>`;
  };
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Campaign stats</title><style>
    body{font-family:Arial,sans-serif;color:#1f2430;margin:24px} h1,h2{color:#0e1552} table{border-collapse:collapse;font-size:13px;margin-bottom:24px}
    th,td{border:1px solid #e6e8ec;padding:5px 8px;text-align:left} th{background:#f3f6fd}</style></head><body>
    <h1>Campaign stats</h1><p>${esc(generated)}. People are codes; the laptop's sheet joins them to names. Bot hits are not counted.</p>
    <h2>Per campaign</h2>${table(campaigns)}<h2>Per recipient code</h2>${table(codes)}</body></html>`,
  { headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE } });
}
