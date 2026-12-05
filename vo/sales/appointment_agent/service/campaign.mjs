// Email campaign, fully local: send one HTML template to a CSV list through the Gmail API, then find out from the
// calendar who on the list booked a call. No server is needed: the links in the mail go straight to their pages.
// Campaign mails are built here, not by mimeMessage, and carry no X-VoiceOwl-Agent header, so Ruchika AI never
// answers replies to them.
//
// Run in the service folder:
//   node campaign.mjs preview <config>                          fill the first row into preview.html, send nothing
//   node campaign.mjs test    <config> --to "Vijay:you@x.com, Amit:colleague@x.com"   test mails (not counted)
//   node campaign.mjs send    <config> [--max 400] [--delay 45] [--yes]   a random gap of delay +-33% between mails
//   node campaign.mjs booked  <config>                          who on the list booked, from the calendar
// <config> is a campaign folder's campaign.json; its "list" is the sheet (CSV) in that folder.
// The sheet needs First Name and Email columns. The script fills two more: Sent Status ("Yes" once the mail went out)
// and Booked Status ("Yes" for people who booked, blank for the rest). Other columns are left as they are, and the
// template can use any of them by its header, e.g. {{Company}}.
// Send times are also kept in campaign_data/ (git-ignored: it holds addresses).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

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
  return { ...cfg, list: cfg.list ? path.resolve(dir, cfg.list) : '', html: fs.readFileSync(path.resolve(dir, cfg.html), 'utf8'), text: fs.readFileSync(path.resolve(dir, cfg.text), 'utf8'),
    images: Object.entries(cfg.inlineImages || {}).map(([cid, f]) => ({ cid, file: path.basename(f), data: fs.readFileSync(path.resolve(dir, f)) })) };
}

// ---------- the sheet ----------
const norm = (h) => String(h).trim().toLowerCase().replace(/[\s_-]+/g, '');
const EMAIL_COLS = ['email', 'emailaddress', 'workemail', 'recipientemail', 'mailid'], FIRST_COLS = ['firstname', 'fname', 'first'];
const SENT_COL = 'Sent Status', BOOKED_COL = 'Booked Status';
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
  const e = col(EMAIL_COLS), f = col(FIRST_COLS), sent = col([norm(SENT_COL)]);
  if (e < 0) throw new Error('the sheet needs an Email column');
  if (f < 0) throw new Error('the sheet needs a First Name column');
  // Every column of the row, by its header, so the template can use any of them, e.g. {{Company}}.
  const cols = (r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || '').trim()]).filter(([h]) => h));
  return body.map(r => ({ email: (r[e] || '').trim().toLowerCase(), firstName: niceName(r[f]), sent: sent >= 0 && isYes(r[sent]), cols: cols(r) }));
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
// "JANE" and "jane" become "Jane"; "McDonald" and "Mary-Ann" stay as they are.
export function niceName(s) {
  s = String(s ?? '').trim().replace(/\s+/g, ' ');
  if (/^(not available|null|none|n\/a|-)$/i.test(s)) return '';
  if (s === s.toUpperCase() || s === s.toLowerCase()) s = s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  return s;
}

// ---------- one mail ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Template comments are notes for us, not for the prospect; Outlook conditional comments stay.
const stripNotes = (html) => html.replace(/<!--(?!\[if|<!\[endif|>)[\s\S]*?-->\s*/g, '');
const fill = (t, vals, enc = (s) => s) => t.replace(/\{\{([^}]+)\}\}/g, (m, k) => {
  const v = vals[k.trim()];
  if (v === undefined || v === '') throw new Error(`no value for {{${k.trim()}}}: fill that column in the sheet, or set it in the config "values"`);
  return enc(v);
});

export function render(cfg, { email, firstName, cols = {} }) {
  // Any sheet column works by its header, e.g. {{Company}}; a blank cell stops the send before the first mail.
  // The first name works as {{First Name}} or {{fname}}.
  const vals = { ...(cfg.values || {}), ...cols, 'First Name': firstName, fname: firstName };
  let { html, text, subject } = cfg;
  html = stripNotes(html);
  if (!firstName) { // no name: "Hi there," and the subject without the name
    const hi = /Hi \{\{\s*(First Name|fname)\s*\}\},/g;
    html = html.replace(hi, 'Hi there,'); text = text.replace(hi, 'Hi there,');
    subject = subject.replace(/^\{\{\s*(First Name|fname)\s*\}\},?\s*/, ''); subject = subject.charAt(0).toUpperCase() + subject.slice(1);
  }
  return { to: email, subject: fill(subject, vals), html: fill(html, vals, esc), text: fill(text, vals) };
}

const b64lines = (buf) => Buffer.from(buf).toString('base64').replace(/.{76}/g, '$&\r\n');
const oneLine = (v) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim();
// multipart/related: the text and HTML versions, plus the inline images the HTML shows by cid.
// List-Unsubscribe as a mailto to the sending mailbox: mail apps show an Unsubscribe button that emails us.
export function campaignMime({ to, subject, text, html }, images = [], sender = '') {
  const id = crypto.randomBytes(9).toString('hex'), rel = `rel_${id}`, alt = `alt_${id}`;
  const crlf = (s) => s.replace(/\r?\n/g, '\r\n');
  return [
    `To: ${oneLine(to)}`, `Subject: =?UTF-8?B?${Buffer.from(oneLine(subject)).toString('base64')}?=`,
    ...(EMAIL_RE.test(sender) ? [`List-Unsubscribe: <mailto:${sender}?subject=unsubscribe>`] : []),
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
  appendJsonl(sentFile(env, cfg), { at: new Date().toISOString(), email: row.email, firstName: row.firstName, messageId, threadId, test });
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
  if (!['preview', 'test', 'send', 'booked'].includes(cmd) || !cfgFile) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(6, 15).join('\n')); process.exit(1); }
  const cfg = loadConfig(cfgFile), google = makeGoogle(env);

  if (cmd === 'preview') {
    const list = a.list || cfg.list;
    const rows = list ? parseCsv(fs.readFileSync(list, 'utf8')) : [{ email: 'preview@example.com', firstName: a.first || 'Vijay' }];
    const m = render(cfg, rows[0]);
    let html = m.html; for (const im of cfg.images) html = html.split(`cid:${im.cid}`).join(`data:image/png;base64,${im.data.toString('base64')}`);
    const out = path.join(dataDir(env), cfg.name, 'preview.html');
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); fs.writeFileSync(out.replace(/html$/, 'txt'), m.text);
    console.log(`Subject: ${m.subject}\nTo: ${m.to}\nPreview: ${out} (open it in a browser) and preview.txt`);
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
      return { email: e.trim().toLowerCase(), firstName: niceName(n) };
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
  const rows = parseCsv(fs.readFileSync(list, 'utf8'));
  const done = new Set(readJsonl(sentFile(env, cfg)).filter(s => !s.test).map(s => s.email));
  const seen = new Set(), skip = { bad: 0, dup: 0, sent: 0 }, todo = [];
  for (const r of rows) {
    if (!EMAIL_RE.test(r.email)) skip.bad++; else if (seen.has(r.email)) skip.dup++;
    else if (done.has(r.email) || r.sent) skip.sent++; else todo.push(r);
    seen.add(r.email);
  }
  for (const r of todo) render(cfg, r); // every mail fills before the first one goes
  const max = Number(a.max || 400), delay = Number(a.delay || 45), batch = todo.slice(0, max);
  const lo = Math.round(delay * 0.67), hi = Math.round(delay * 1.33), finish = new Date(Date.now() + batch.length * delay * 1000);
  console.log(`From ${sender}. ${path.basename(list)}: ${rows.length} rows: ${batch.length} to send now (of ${todo.length} left); skipped ${skip.sent} already sent, ${skip.dup} repeated, ${skip.bad} without a valid email.`);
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
  console.log(`Later, any time: node campaign.mjs booked ${cfgFile}`);
}
const clock = (d = new Date()) => d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false });
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e.message); process.exit(1); });
