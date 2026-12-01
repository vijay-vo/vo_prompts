// Campaign sending and tracking against the mock Google: node campaign.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { makeApp } from './server.mjs';
import { makeGoogle } from './google.mjs';
import { loadConfig, parseCsv, niceName, render, campaignMime, sendOne, stats, tokenFor, unsubscribed } from './campaign.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'camp-'));
const env = { GOOGLE_MOCK: '1', API_KEY: 'k', CAMPAIGN_DATA_DIR: dir };
const google = makeGoogle(env);
const srv = http.createServer(makeApp(env, google)); await new Promise(r => srv.listen(0, r));
env.PUBLIC_URL = `http://127.0.0.1:${srv.address().port}`;
const base = env.PUBLIC_URL;

const cfg = loadConfig('../campaign/black_friday_2026.json');
assert.throws(() => render({ ...cfg, values: { videoUrl: '' }, subject: 'Hi {{videoUrl}}' }, { email: 'a@b.com', firstName: 'Jane' }, { base, token: 'x'.repeat(16) }), /videoUrl/, 'an empty value stops the send');

// list: only email and first name, names tidied
const rows = parseCsv('First Name,Last Name,Email,Title\n"JANE",Doe,Jane@Acme.com,VP\nmary-ann,X,mary@x.com,CEO\n,Y,noname@x.com,\n');
assert.deepEqual(rows, [{ email: 'jane@acme.com', firstName: 'Jane' }, { email: 'mary@x.com', firstName: 'Mary-Ann' }, { email: 'noname@x.com', firstName: '' }]);
assert.equal(niceName('McDonald'), 'McDonald');
assert.deepEqual(parseCsv('First Name,Recipient Email, Sent Status\nAnn,ann@x.io,\n'), [{ email: 'ann@x.io', firstName: 'Ann' }], 'the leads sheet columns');

// render: name filled, notes stripped, links tracked, pixel, no name -> "Hi there"
const m = render(cfg, rows[0], { base, token: 'T'.repeat(16) });
assert.equal(m.subject, "Jane, we're giving away 500,000 free AI calling minutes");
assert.ok(m.html.includes('Hi Jane,') && m.text.includes('Hi Jane,'));
assert.ok(!m.html.includes('Placeholders') && m.html.includes('<!--[if !mso]><!-->'), 'our notes removed, Outlook comment kept');
assert.ok(m.links.includes('https://calendar.app.google/QPAsAjq8fW6FPv9o6') && !m.html.includes('Watch the video'));
assert.ok(!m.html.includes('href="https://calendar.app.google') && m.html.includes(`${base}/t/c/black_friday_2026/${'T'.repeat(16)}/`));
assert.ok(!m.text.includes('https://calendar.app.google'), 'text links tracked too');
assert.ok(m.html.includes(`/t/o/black_friday_2026/${'T'.repeat(16)}.gif`));
assert.ok(!/\{\{/.test(m.html + m.text + m.subject));
const nn = render(cfg, rows[2], { base, token: 'N'.repeat(16) });
assert.equal(nn.subject, "We're giving away 500,000 free AI calling minutes"); assert.ok(nn.html.includes('Hi there,'));

// MIME: no agent header, one-click unsubscribe, text + html + inline logo
const mime = campaignMime(m, cfg.images);
assert.ok(!/X-VoiceOwl-Agent/i.test(mime), 'campaign mails never carry the Ruchika AI header');
assert.match(mime, /\r\nList-Unsubscribe: <http[^>]+\/u\/black_friday_2026\/T{16}>\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n/);
assert.match(mime, /multipart\/related[\s\S]*text\/plain[\s\S]*text\/html[\s\S]*Content-ID: <voiceowl-logo>/);

// send, then open, click, unsubscribe, booking
await sendOne({ env, google, cfg, row: rows[0] });
await sendOne({ env, google, cfg, row: rows[1] });
await sendOne({ env, google, cfg, row: { email: 'me@voiceowl.ai', firstName: 'Me' }, test: true });
assert.equal(google.raw.length, 3);
const tJane = tokenFor(env, cfg.name, 'jane@acme.com'), tMary = tokenFor(env, cfg.name, 'mary@x.com');
const open = await fetch(`${base}/t/o/black_friday_2026/${tJane}.gif`);
assert.equal(open.status, 200); assert.equal(open.headers.get('content-type'), 'image/gif');
// a click right away counts as a scanner; make Jane's send look older so her click is a person's
const sentFile = path.join(dir, 'black_friday_2026', 'sent.jsonl');
fs.writeFileSync(sentFile, fs.readFileSync(sentFile, 'utf8').replace(/"at":"[^"]+","email":"jane@acme.com"/, '"at":"2026-12-01T00:00:00.000Z","email":"jane@acme.com"'));
const links = JSON.parse(fs.readFileSync(path.join(dir, 'black_friday_2026', 'links.json'), 'utf8'));
const book = links.indexOf('https://calendar.app.google/QPAsAjq8fW6FPv9o6');
const click = await fetch(`${base}/t/c/black_friday_2026/${tJane}/${book}`, { redirect: 'manual' });
assert.equal(click.status, 302); assert.equal(click.headers.get('location'), 'https://calendar.app.google/QPAsAjq8fW6FPv9o6');
const bad = await fetch(`${base}/t/c/..%2F..%2Fetc/${tJane}/0`, { redirect: 'manual' });
assert.equal(bad.headers.get('location'), 'https://voiceowl.ai', 'a bad campaign name goes to the home page and is not logged');
assert.equal((await fetch(`${base}/u/black_friday_2026/${tMary}`)).status, 200);
assert.ok(!unsubscribed(env).has('mary@x.com'), 'opening the page alone does not unsubscribe');
await fetch(`${base}/u/black_friday_2026/${tMary}`, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
assert.ok(unsubscribed(env).has('mary@x.com'));
google.calEvents.push({ status: 'confirmed', created: new Date().toISOString(), start: { dateTime: '2026-12-03T10:00:00+05:30' }, attendees: [{ email: 'ruchika@voiceowl.ai' }, { email: 'Jane@acme.com' }] });

const s = await stats({ env, google, cfg });
assert.deepEqual([s.sent, s.opened, s.clicked, s.booked, s.unsubscribed], [2, 1, 1, 1, 1], 'tests are not counted');
assert.equal((await fetch(`${base}/getAvailableSlots`, { method: 'POST' })).status, 401, 'API routes still need the key');

srv.close(); fs.rmSync(dir, { recursive: true });
console.log('campaign tests passed');
