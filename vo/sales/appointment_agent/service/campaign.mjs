// Email campaign: send one HTML template to a CSV list through the Gmail API, then find out from the calendar who on
// the list booked a call. Without "track" in campaign.json no server is needed: the links go straight to their pages.
// With "track": {"base": "https://<campaign site>", "openPixel": true} the links go through the campaign site
// (../campaign/site, a Cloudflare Worker) so opens, clicks, video plays and unsubscribes are counted, by an opaque
// code per recipient (the sheet's Code column); no address ever leaves the laptop.
// Campaign mails are built here, not by mimeMessage, and carry no X-VoiceOwl-Agent header, so Ruchika AI never
// answers replies to them.
//
// Run in the service folder:
//   node campaign.mjs preview <config>                          fill the first row into preview.html, send nothing
//   node campaign.mjs test    <config> --to "Vijay:you@x.com, Amit:colleague@x.com"   test mails (not counted)
//   node campaign.mjs send    <config> [--max 400] [--delay 45] [--yes]   a random gap of delay +-33% between mails
//   node campaign.mjs booked  <config>                          who on the list booked, from the calendar
//   node campaign.mjs stats   <config>                          tracked campaigns: who opened, clicked, watched, unsubscribed
// <config> is a campaign folder's campaign.json; its "list" is the sheet (CSV) in that folder.
// The sheet needs First Name and Email columns. The script fills two more: Sent Status ("Yes" once the mail went out)
// and Booked Status ("Yes" for people who booked, blank for the rest). Tracked campaigns also get Code (made once,
// kept), and stats fills Opened, Clicked, Watched and Unsubscribed. Other columns are left as they are, and the
// template can use any of them by its header, e.g. {{Company}}.
// Send times are also kept in campaign_data/ (git-ignored: it holds addresses).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const NAME_RE = /^[a-z0-9_-]{1,64}$/;

// ---------- files ----------
export const dataDir = (env) => env.CAMPAIGN_DATA_DIR || path.join(HERE, 'campaign_data');
const sentFile = (env, cfg) => path.join(dataDir(env), cfg.name, 'sent.jsonl');
const readJsonl = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { return []; } };
const appendJsonl = (f, obj) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.appendFileSync(f, JSON.stringify(obj) + '\n'); };

export function loadConfig(file) {
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8')), dir = path.dirname(path.resolve(file));
  if (!NAME_RE.test(cfg.name || '')) throw new Error('config "name" must be lowercase letters, digits, _ or -');
  if (cfg.track) {
    // base: the public site (links, pixel, unsubscribe). The counts are read from the database, not from a web address.
    const site = (v, key) => {
      const u = String(v || '').replace(/\/+$/, '');
      if (!/^https:\/\/[a-z0-9.-]+$/i.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(u))
        throw new Error(`"track": {"${key}": "https://<site>"}: ${key} must be the site's https address, no path`);
      return u;
    };
    const base = site(cfg.track.base, 'base');
    cfg.track = { ...cfg.track, base };
  }
  return { ...cfg, list: cfg.list ? path.resolve(dir, cfg.list) : '', html: fs.readFileSync(path.resolve(dir, cfg.html), 'utf8'), text: fs.readFileSync(path.resolve(dir, cfg.text), 'utf8'),
    images: Object.entries(cfg.inlineImages || {}).map(([cid, f]) => ({ cid, file: path.basename(f), data: fs.readFileSync(path.resolve(dir, f)) })) };
}

// ---------- the sheet ----------
const norm = (h) => String(h).trim().toLowerCase().replace(/[\s_-]+/g, '');
const EMAIL_COLS = ['email', 'emailaddress', 'workemail', 'recipientemail', 'mailid'], FIRST_COLS = ['firstname', 'fname', 'first'];
const SENT_COL = 'Sent Status', BOOKED_COL = 'Booked Status', CODE_COL = 'Code', UNSUB_COL = 'Unsubscribed';
const STAT_COLS = { opened: 'Opened', clicked: 'Clicked', watched: 'Watched', unsubscribed: UNSUB_COL };
const isYes = (v) => /^(yes|sent|booked)$/i.test(String(v ?? '').trim());
export function readSheet(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...body] = rows.filter(r => r.some(c => c.trim()));
  const col = (names) => head.findIndex(h => names.includes(norm(h)));
  return { head, body, col, nl: /\r\n/.test(text) ? '\r\n' : '\n' };
}
export function parseCsv(text) {
  const { head, body, col } = readSheet(text);
  const e = col(EMAIL_COLS), f = col(FIRST_COLS), sent = col([norm(SENT_COL)]), code = col([norm(CODE_COL)]), unsub = col([norm(UNSUB_COL)]);
  if (e < 0) throw new Error('the sheet needs an Email column');
  if (f < 0) throw new Error('the sheet needs a First Name column');
  // Every column of the row, by its header, so the template can use any of them, e.g. {{Company}}.
  const cols = (r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || '').trim()]).filter(([h]) => h));
  return body.map(r => ({ email: (r[e] || '').trim().toLowerCase(), firstName: niceName(r[f]), sent: sent >= 0 && isYes(r[sent]), cols: cols(r),
    ...(code >= 0 ? { code: (r[code] || '').trim() } : {}), ...(unsub >= 0 && isYes(r[unsub]) ? { unsubscribed: true } : {}) }));
}
// Write values into the sheet by email: updates is a Map email -> { 'Sent Status': 'Yes', ... }. Missing columns are
// added at the end; everything else stays as it was. Written to a temp file first, so a crash never leaves half a sheet.
export function markSheet(file, updates) {
  const { head, body, col, nl } = readSheet(fs.readFileSync(file, 'utf8'));
  const e = col(EMAIL_COLS);
  if (e < 0) throw new Error('the sheet needs an Email column');
  const idx = {};
  for (const name of new Set([...updates.values()].flatMap(Object.keys))) {
    let i = col([norm(name)]); if (i < 0) { head.push(name); i = head.length - 1; } idx[name] = i;
  }
  for (const r of body) {
    while (r.length < head.length) r.push('');
    const u = updates.get((r[e] || '').trim().toLowerCase());
    if (u) for (const [k, v] of Object.entries(u)) r[idx[k]] = v;
  }
  const cell = (v) => /[",\r\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  fs.writeFileSync(file + '.tmp', [head, ...body].map(r => r.map(cell).join(',')).join(nl) + nl);
  fs.renameSync(file + '.tmp', file);
}
// Tracked campaigns: every row with an email gets an opaque random code in the Code column, made once and kept, so a
// second run (or a resend after a stop) uses the same code. Returns the rows with their codes.
const CODE_RE = /^[A-Za-z0-9_-]{8,32}$/;
export const newCode = () => crypto.randomBytes(9).toString('base64url');
export function ensureCodes(file, rows) {
  const used = new Set(rows.map(r => r.code).filter(Boolean)), byEmail = new Map(), updates = new Map();
  for (const r of rows) if (r.email && CODE_RE.test(r.code || '') && !byEmail.has(r.email)) byEmail.set(r.email, r.code);
  for (const r of rows) {
    if (!r.email || CODE_RE.test(r.code || '')) continue;
    if (!byEmail.has(r.email)) { // a repeated address shares its first row's code
      let c; do c = newCode(); while (used.has(c));
      used.add(c); byEmail.set(r.email, c); updates.set(r.email, { [CODE_COL]: c });
    }
    r.code = byEmail.get(r.email);
  }
  if (updates.size) markSheet(file, updates);
  return rows;
}

// "JANE" and "jane" become "Jane"; "McDonald" and "Mary-Ann" stay as they are.
export function niceName(s) {
  s = String(s ?? '').trim().replace(/\s+/g, ' ');
  if (/^(not available|null|none|n\/a|-)$/i.test(s)) return '';
  if (s === s.toUpperCase() || s === s.toLowerCase()) s = s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return s;
}

// ---------- one mail ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\r?\n/g, '<br>\n'); // a cell with line breaks, e.g. a whole {{Body}}, keeps them in every mail app
// Template comments are notes for us, not for the prospect; Outlook conditional comments stay.
const stripNotes = (html) => html.replace(/<!--(?!\[if|<!\[endif|>)[\s\S]*?-->\s*/g, '');
const fill = (t, vals, enc = (s) => s) => t.replace(/\{\{([^}]+)\}\}/g, (m, k) => {
  const v = vals[k.trim()];
  if (v === undefined || v === '') throw new Error(`no value for {{${k.trim()}}}: fill that column in the sheet, or set it in the config "values"`);
  return enc(v);
});

// Tracked links: a link to one of these pages goes through the campaign site as /c/<code>/<id>, which counts the click
// and sends the person on. The site has the same list and goes nowhere else. The video button in the template is
// href="{{Video Link}}": tracked, it is the site's landing page for that person; untracked, set it in "values".
const TRACKED_LINKS = { 'https://calendar.app.google/QPAsAjq8fW6FPv9o6': 'book', 'https://voiceowl.ai': 'site', 'https://www.linkedin.com/company/voiceowlai': 'linkedin' };

export function render(cfg, { email, firstName, cols = {}, code }) {
  // Any sheet column works by its header, e.g. {{Company}}; a blank cell stops the send before the first mail.
  // The first name works as {{First Name}} or {{fname}}.
  const track = cfg.track;
  if (track && !CODE_RE.test(code || '')) throw new Error(`no tracking code for ${email}: the send gives every row one first`);
  const at = (id) => `${track.base}/c/${code}/${id}?k=${cfg.name}`;
  const vals = { ...(cfg.values || {}), ...cols, 'First Name': firstName, fname: firstName, ...(track ? { 'Video Link': at('video') } : {}) };
  let { html, text, subject } = cfg;
  html = stripNotes(html);
  if (!firstName) { // no name: "Hi there," and the subject without the name
    const hi = /Hi \{\{\s*(First Name|fname)\s*\}\},/g;
    html = html.replace(hi, 'Hi there,'); text = text.replace(hi, 'Hi there,');
    subject = subject.replace(/^\{\{\s*(First Name|fname)\s*\}\},?\s*/, ''); subject = subject.charAt(0).toUpperCase() + subject.slice(1);
  }
  const m = { to: email, subject: fill(subject, vals), html: fill(html, vals, esc), text: fill(text, vals) };
  if (!track) return m;
  for (const [url, id] of Object.entries(TRACKED_LINKS)) {
    m.html = m.html.split(`href="${url}"`).join(`href="${at(id)}"`);
    m.text = m.text.replace(new RegExp(url.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '(?=[\\s)\\]>]|$)', 'g'), at(id));
  }
  if (track.openPixel !== false)
    m.html = m.html.replace('</body>', `<img src="${track.base}/o/${code}.gif?k=${cfg.name}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">\n</body>`);
  m.unsubscribeUrl = `${track.base}/u/${code}?k=${cfg.name}`;
  return m;
}

const b64lines = (buf) => Buffer.from(buf).toString('base64').replace(/.{76}/g, '$&\r\n');
const oneLine = (v) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
// multipart/related: the text and HTML versions, plus the inline images the HTML shows by cid.
// List-Unsubscribe: mail apps show an Unsubscribe button. Untracked it is a mailto to the sending mailbox; tracked it is
// the site's one-click unsubscribe (RFC 8058), with the mailto as the fallback.
export function campaignMime({ to, subject, text, html, unsubscribeUrl }, images = [], sender = '') {
  const id = crypto.randomBytes(9).toString('hex'), rel = `rel_${id}`, alt = `alt_${id}`;
  const crlf = (s) => s.replace(/\r?\n/g, '\r\n');
  return [
    `To: ${oneLine(to)}`, `Subject: =?UTF-8?B?${Buffer.from(oneLine(subject)).toString('base64')}?=`,
    ...(unsubscribeUrl ? [`List-Unsubscribe: <${unsubscribeUrl}>${EMAIL_RE.test(sender) ? `, <mailto:${sender}?subject=unsubscribe>` : ''}`, 'List-Unsubscribe-Post: List-Unsubscribe=One-Click']
      : EMAIL_RE.test(sender) ? [`List-Unsubscribe: <mailto:${sender}?subject=unsubscribe>`] : []),
    'MIME-Version: 1.0', `Content-Type: multipart/related; boundary="${rel}"`, '',
    `--${rel}`, `Content-Type: multipart/alternative; boundary="${alt}"`, '',
    `--${alt}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64lines(crlf(text)),
    `--${alt}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64lines(crlf(html)),
    `--${alt}--`,
    ...images.flatMap(im => [`--${rel}`, `Content-Type: image/png; name="${im.file}"`, 'Content-Transfer-Encoding: base64',
      `Content-ID: <${im.cid}>`, `Content-Disposition: inline; filename="${im.file}"`, '', b64lines(im.data)]),
    `--${rel}--`, '',
  ].join('\r\n');
}

export async function sendOne({ env, google, cfg, row, sender, test = false }) {
  const m = render(cfg, row);
  const { messageId, threadId } = await google.sendRaw(campaignMime(m, cfg.images, sender));
  appendJsonl(sentFile(env, cfg), { at: new Date().toISOString(), email: row.email, firstName: row.firstName, messageId, threadId, test, ...(row.code ? { code: row.code } : {}) });
  return { messageId, subject: m.subject };
}

// Who on the list booked: a calendar event starting after the first mail went out, created after their own mail, with
// them as an attendee.
// The booking page cannot carry a campaign tag, so this matches by email: someone who books with another address is missed.
export async function booked({ env, google, cfg }) {
  const sent = readJsonl(sentFile(env, cfg)).filter(s => !s.test);
  if (!sent.length) return { sent: 0, people: [] };
  const byEmail = new Map(sent.map(s => [s.email, { ...s, booked: '' }]));
  const since = new Date(Math.min(...sent.map(s => Date.parse(s.at)))).toISOString();
  for (const ev of await google.listEvents(since)) {
    if (ev.status === 'cancelled') continue;
    for (const a of ev.attendees || []) {
      const p = byEmail.get(String(a.email || '').toLowerCase());
      if (p && Date.parse(ev.created || 0) >= Date.parse(p.at)) p.booked = ev.start?.dateTime || ev.start?.date || 'yes';
    }
  }
  return { sent: byEmail.size, people: [...byEmail.values()] };
}

// Tracked campaigns: the site's counts per code, joined back to the sheet's people on this laptop. Codes not on the
// sheet (test mails) are left out.
export function joinStats(rows, data, campaign) {
  const byCode = new Map((data.codes || []).filter(c => c.campaign === campaign).map(c => [c.code, c]));
  return rows.filter(r => r.code).map(r => {
    const s = byCode.get(r.code) || {};
    return { firstName: r.firstName, email: r.email, code: r.code, opened: !!s.opens, clicked: !!s.clicks, video: !!(s.video_clicks || s.visits),
      booked_click: !!s.book_clicks, watched: s.watched_pct ? `${s.watched_pct}%` : (s.plays ? 'started' : ''), unsubscribed: !!s.unsubscribed, last_seen: s.last_seen || '' };
  });
}
// The counts are read straight from the campaign database (Cloudflare D1) with this laptop's `wrangler login`: there is
// no stats web address, so only someone signed in to the Cloudflare account can see them (also in the dashboard:
// Storage & Databases > D1 > voiceowl-campaign). Mail scanner and prefetch hits (bot = 1) are not counted.
export const SITE_DIR = path.join(HERE, '../campaign/site');
export function statsSql(campaign) {
  if (!/^[a-z0-9_-]{1,64}$/.test(campaign)) throw new Error(`campaign name "${campaign}": only a-z, 0-9, - and _`);
  return `SELECT campaign, code,
    SUM(type = 'open' AND bot = 0) AS opens, SUM(type = 'visit' AND bot = 0) AS visits,
    SUM(type = 'click' AND bot = 0) AS clicks, SUM(type = 'click' AND bot = 0 AND detail = 'video') AS video_clicks,
    SUM(type = 'click' AND bot = 0 AND detail LIKE 'book%') AS book_clicks, SUM(type = 'play' AND bot = 0) AS plays,
    MAX(CASE WHEN type = 'progress' AND bot = 0 THEN CAST(detail AS INTEGER) ELSE 0 END) AS watched_pct,
    MAX(type = 'unsubscribe') AS unsubscribed, SUM(bot) AS bot_hits,
    MIN(CASE WHEN bot = 0 THEN ts END) AS first_seen, MAX(CASE WHEN bot = 0 THEN ts END) AS last_seen
    FROM events WHERE campaign = '${campaign}' GROUP BY campaign, code`;
}
// run(args) runs wrangler and returns its stdout. Wrangler needs Node 22+, so it runs under npx node@22.
const runWrangler = (args) => execFileSync('npx', ['-y', 'node@22', path.join(SITE_DIR, 'node_modules/wrangler/bin/wrangler.js'), ...args],
  { cwd: SITE_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
export async function readStats(cfg, run = runWrangler) {
  let out;
  try { out = run(['d1', 'execute', 'voiceowl-campaign', '--remote', '--json', '--command', statsSql(cfg.name)]); }
  catch (e) { throw new Error(`could not read the campaign database: ${String(e.stderr || e.message).trim().split('\n').slice(-3).join(' ')}. Signed in? cd campaign/site && npx wrangler login`); }
  const res = JSON.parse(out);
  if (!Array.isArray(res) || !res[0]?.success) throw new Error('the campaign database did not answer');
  return { codes: res[0].results };
}

// ---------- commands ----------
function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); o[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; }
    else o._.push(argv[i]);
  }
  return o;
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

async function main() {
  const { loadEnv } = await import('./server.mjs');
  const { makeGoogle } = await import('./google.mjs');
  const a = args(process.argv.slice(2)), [cmd, cfgFile] = a._, base = loadEnv();
  // The campaign has its own Google sign-in (the sender's mailbox and calendar), separate from the voice agent's.
  const env = { ...base, GOOGLE_REFRESH_TOKEN: base.CAMPAIGN_GOOGLE_REFRESH_TOKEN || base.GOOGLE_REFRESH_TOKEN, CALENDAR_ID: 'primary' };
  if (!['preview', 'test', 'send', 'booked', 'stats'].includes(cmd) || !cfgFile) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(8, 20).join('\n')); process.exit(1); }
  const cfg = loadConfig(cfgFile), google = makeGoogle(env);

  if (cmd === 'preview') {
    const list = a.list || cfg.list;
    const rows = list ? parseCsv(fs.readFileSync(list, 'utf8')) : [{ email: 'preview@example.com', firstName: a.first || 'Vijay' }];
    const m = render(cfg, { ...rows[0], code: rows[0].code || 'preview-only' });
    let html = m.html; for (const im of cfg.images) html = html.split(`cid:${im.cid}`).join(`data:image/png;base64,${im.data.toString('base64')}`);
    const out = path.join(dataDir(env), cfg.name, 'preview.html');
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); fs.writeFileSync(out.replace(/html$/, 'txt'), m.text);
    console.log(`Subject: ${m.subject}\nTo: ${m.to}\nPreview: ${out} (open it in a browser) and preview.txt`);
    return;
  }
  if (cmd === 'stats') {
    if (!cfg.track) throw new Error('this campaign is not tracked: no "track" in its campaign.json');
    const data = await readStats(cfg);
    const people = joinStats(cfg.list ? parseCsv(fs.readFileSync(cfg.list, 'utf8')) : [], data, cfg.name);
    const n = (k) => people.filter(p => p[k]).length;
    console.log(`${cfg.name}: ${people.length} people with a code. Opened ${n('opened')}, clicked ${n('clicked')}, opened the video page ${n('video')}, watched ${n('watched')}, clicked Book ${n('booked_click')}, unsubscribed ${n('unsubscribed')}.`);
    console.log('Opens are a rough guide: Apple Mail loads images for everyone, and some apps block them. Mail scanner hits are not counted.');
    for (const p of people.filter(p => p.clicked || p.watched || p.unsubscribed)) console.log(`  ${p.firstName || '-'}  ${p.email}  ${[p.clicked && 'clicked', p.watched && `watched ${p.watched}`, p.booked_click && 'clicked Book', p.unsubscribed && 'UNSUBSCRIBED'].filter(Boolean).join(', ')}`);
    const out = path.join(dataDir(env), cfg.name, 'stats.csv'), cols = Object.keys(people[0] || { email: '' });
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, [cols.join(','), ...people.map(p => cols.map(c => csvCell(p[c])).join(','))].join('\n') + '\n');
    console.log(`Everyone, one row each: ${out}`);
    if (cfg.list && people.length) {
      const yes = (v) => (v ? 'Yes' : '');
      markSheet(cfg.list, new Map(people.map(p => [p.email, { [STAT_COLS.opened]: yes(p.opened), [STAT_COLS.clicked]: yes(p.clicked), [STAT_COLS.watched]: p.watched, [STAT_COLS.unsubscribed]: yes(p.unsubscribed) }])));
      console.log(`Opened, Clicked, Watched and Unsubscribed updated in ${path.basename(cfg.list)}`);
    }
    return;
  }
  if (cmd === 'booked') {
    const r = await booked({ env, google, cfg }), who = r.people.filter(p => p.booked);
    console.log(`${cfg.name}: sent ${r.sent}, booked ${who.length}`);
    for (const p of who) console.log(`  ${p.firstName || '-'}  ${p.email}  meeting ${p.booked}`);
    const out = path.join(dataDir(env), cfg.name, 'booked.csv');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, ['First Name,Email,Sent At,Booked Meeting', ...r.people.map(p => [p.firstName, p.email, p.at, p.booked].map(csvCell).join(','))].join('\n') + '\n');
    console.log(`Everyone on the list, with the booked meeting where there is one: ${out}`);
    if (cfg.list) {
      markSheet(cfg.list, new Map(r.people.map(p => [p.email, { [BOOKED_COL]: p.booked ? 'Yes' : '' }])));
      console.log(`${BOOKED_COL} updated in ${path.basename(cfg.list)}`);
    }
    return;
  }
  const sender = await google.profileEmail();
  if (cmd === 'test') {
    // --to "Vijay:vijay@x.com, Amit:amit@y.com" (name optional; without one, --first or "Hi there")
    const list = String(a.to || '').split(',').map(x => x.trim()).filter(Boolean).map(x => {
      const [n, e] = x.includes(':') ? x.split(':') : [a.first || '', x];
      return { email: e.trim().toLowerCase(), firstName: niceName(n), ...(cfg.track ? { code: newCode() } : {}) };
    });
    if (!list.length || list.some(r => !EMAIL_RE.test(r.email))) throw new Error('--to "Name:you@example.com, Name:colleague@example.com"');
    console.log(`Test mails from ${sender} (not counted, the sheet is not touched):`);
    let i = 0;
    for (const row of list) {
      try { const r = await sendOne({ env, google, cfg, sender, row, test: true }); console.log(`[${clock()}] ${++i}/${list.length} SENT to ${row.firstName || '(no name)'} <${row.email}>  "${r.subject}"`); }
      catch (e) { console.error(`[${clock()}] ${i + 1}/${list.length} FAILED for <${row.email}>: ${e.message}`); process.exitCode = 1; return; }
      if (i < list.length) await sleep(5000);
    }
    return;
  }
  // send
  const list = a.list || cfg.list;
  if (!list) throw new Error('no list: set "list" in the campaign json');
  let rows = parseCsv(fs.readFileSync(list, 'utf8'));
  if (cfg.track) rows = ensureCodes(list, rows); // tracked: every row has its code before the first mail
  const done = new Set(readJsonl(sentFile(env, cfg)).filter(s => !s.test).map(s => s.email));
  const seen = new Set(), skip = { bad: 0, dup: 0, sent: 0, unsub: 0 }, todo = [];
  for (const r of rows) {
    if (!EMAIL_RE.test(r.email)) skip.bad++; else if (seen.has(r.email)) skip.dup++;
    else if (done.has(r.email) || r.sent) skip.sent++; else if (r.unsubscribed) skip.unsub++; else todo.push(r);
    seen.add(r.email);
  }
  for (const r of todo) render(cfg, r); // every mail fills before the first one goes
  const max = Number(a.max || 400), delay = Number(a.delay || 45), batch = todo.slice(0, max);
  const lo = Math.round(delay * 0.67), hi = Math.round(delay * 1.33), finish = new Date(Date.now() + batch.length * delay * 1000);
  console.log(`From ${sender}. ${path.basename(list)}: ${rows.length} rows: ${batch.length} to send now (of ${todo.length} left); skipped ${skip.sent} already sent, ${skip.dup} repeated, ${skip.bad} without a valid email${skip.unsub ? `, ${skip.unsub} unsubscribed` : ''}.${cfg.track ? ` Tracked through ${cfg.track.base}.` : ''}`);
  console.log(`A random gap of ${lo}-${hi}s between mails: about ${Math.ceil(batch.length * delay / 60)} minutes, done around ${clock(finish)}. Ctrl+C stops; running it again carries on, nobody gets it twice.`);
  const wrong = cfg.from && sender.toLowerCase() !== cfg.from.toLowerCase()
    ? `signed in as ${sender}, but campaign.json says "from": "${cfg.from}". Put ${cfg.from}'s token in .env as CAMPAIGN_GOOGLE_REFRESH_TOKEN (node auth.mjs campaign, signed in as ${cfg.from}). Nothing sent.` : '';
  if (wrong) console.log(`WARNING: ${wrong}`);
  if (!a.yes) { console.log('Nothing sent. Add --yes to send.'); return; }
  if (wrong) throw new Error(wrong);
  const t0 = Date.now(); let i = 0;
  for (const row of batch) {
    const who = `${row.firstName || '(no name)'} <${row.email}>`;
    try {
      const r = await sendOne({ env, google, cfg, sender, row });
      markSheet(list, new Map([[row.email, { [SENT_COL]: 'Yes' }]]));
      i++;
      const gap = i < batch.length ? Math.round(lo + Math.random() * (hi - lo)) : 0;
      console.log(`[${clock()}] ${i}/${batch.length} SENT to ${who}  id ${r.messageId}${gap ? `  next in ${gap}s` : ''}`);
      if (gap) await sleep(gap * 1000);
    } catch (e) {
      console.error(`[${clock()}] ${i + 1}/${batch.length} FAILED for ${who}: ${e.message}`);
      console.error(`Stopped. ${i} sent, ${batch.length - i} not sent. Fix the error, then run the same command again: it carries on from here.`);
      process.exitCode = 1; return;
    }
  }
  console.log(`[${clock()}] DONE: ${i} sent in ${Math.round((Date.now() - t0) / 60000)} minutes, 0 failed. Sent Status is Yes for each in ${path.basename(list)}.`);
  console.log(`Later, any time: node campaign.mjs booked ${cfgFile}${cfg.track ? ` and node campaign.mjs stats ${cfgFile}` : ''}`);
}
const clock = (d = new Date()) => d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false });
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e.message); process.exit(1); });
