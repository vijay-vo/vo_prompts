// Campaign sending and the booked check against the mock Google: node campaign.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { makeGoogle } from './google.mjs';
import { loadConfig, parseCsv, markSheet, niceName, render, campaignMime, sendOne, booked } from './campaign.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'camp-'));
const env = { GOOGLE_MOCK: '1', CAMPAIGN_DATA_DIR: dir };
const google = makeGoogle(env);
const cfg = loadConfig('../campaign/bharat_leads/sheet1_2026-12-01/campaign.json');
assert.ok(cfg.list.endsWith('bharat_leads/sheet1_2026-12-01/Database Companies Sales Mail - Sheet1.csv'), 'the list comes from the config');

// list: only email and first name, names tidied
const rows = parseCsv('First Name,Last Name,Email,Title\n"JANE",Doe,Jane@Acme.com,VP\nmary-ann,X,mary@x.com,CEO\n,Y,noname@x.com,\n');
assert.deepEqual(rows.map(({ email, firstName }) => ({ email, firstName })), [{ email: 'jane@acme.com', firstName: 'Jane' }, { email: 'mary@x.com', firstName: 'Mary-Ann' }, { email: 'noname@x.com', firstName: '' }]);
assert.equal(niceName('McDonald'), 'McDonald');
assert.deepEqual(parseCsv('First Name,Email,Sent Status,Booked Status\r\nAnn,ann@x.io,,\r\nBo,bo@x.io,Yes,\r\n'),
  [{ email: 'ann@x.io', firstName: 'Ann', sent: false, cols: { 'First Name': 'Ann', Email: 'ann@x.io', 'Sent Status': '', 'Booked Status': '' } },
   { email: 'bo@x.io', firstName: 'Bo', sent: true, cols: { 'First Name': 'Bo', Email: 'bo@x.io', 'Sent Status': 'Yes', 'Booked Status': '' } }], 'the leads sheet; Sent Status Yes is skipped');
// any sheet column fills the template by its header; a blank one stops the send
const [acme, blank] = parseCsv('First Name,Email,Company\nAnn,ann@x.io,Acme\nBo,bo@x.io,\n');
assert.equal(render({ subject: 'Hi', html: '<p>{{Company}}</p>', text: 'Hi {{First Name}}, {{Company}}' }, acme).text, 'Hi Ann, Acme');
assert.throws(() => render({ subject: 'Hi', html: '{{Company}}', text: '' }, blank), /no value for \{\{Company\}\}/);

// the sheet: Sent Status and Booked Status written by email, other columns and line endings kept, columns added if missing
const sheet = path.join(os.tmpdir(), `sheet-${process.pid}.csv`);
fs.writeFileSync(sheet, 'First Name,Email,Note\r\nAnn,Ann@x.io,"a, b"\r\nBo,bo@x.io,\r\n');
markSheet(sheet, new Map([['ann@x.io', { 'Sent Status': 'Yes' }]]));
markSheet(sheet, new Map([['ann@x.io', { 'Booked Status': 'Yes' }], ['bo@x.io', { 'Booked Status': '' }]]));
assert.equal(fs.readFileSync(sheet, 'utf8'), 'First Name,Email,Note,Sent Status,Booked Status\r\nAnn,Ann@x.io,"a, b",Yes,Yes\r\nBo,bo@x.io,,,\r\n');
fs.rmSync(sheet);
assert.throws(() => render({ ...cfg, values: { x: '' }, subject: 'Hi {{x}}' }, rows[0]), /\{\{x\}\}/, 'an empty value stops the send');

// render: name filled, our notes stripped, links straight to their pages
const m = render(cfg, rows[0]);
assert.equal(m.subject, "Jane, we're giving away 500,000 free AI calling minutes");
assert.ok(m.html.includes('Hi Jane,') && m.text.includes('Hi Jane,'));
assert.ok(!m.html.includes('Placeholders') && m.html.includes('<!--[if !mso]><!-->'), 'our notes removed, Outlook comment kept');
assert.ok(m.html.includes('href="https://calendar.app.google/QPAsAjq8fW6FPv9o6"') && m.text.includes('https://calendar.app.google/QPAsAjq8fW6FPv9o6'), 'booking link goes straight to the calendar');
assert.ok(!/\{\{/.test(m.html + m.text + m.subject));
const nn = render(cfg, rows[2]);
assert.equal(nn.subject, "We're giving away 500,000 free AI calling minutes"); assert.ok(nn.html.includes('Hi there,'));

// MIME: no agent header, mailto unsubscribe, text + html + inline logo
const mime = campaignMime(m, cfg.images, 'ruchika@voiceowl.ai');
assert.ok(!/X-VoiceOwl-Agent/i.test(mime), 'campaign mails never carry the Ruchika AI header');
assert.match(mime, /\r\nList-Unsubscribe: <mailto:ruchika@voiceowl\.ai\?subject=unsubscribe>\r\n/);
assert.match(mime, /multipart\/related[\s\S]*text\/plain[\s\S]*text\/html[\s\S]*Content-ID: <voiceowl-logo>/);

// send two, one test; Jane books after her mail, Mary had a meeting made before hers
await sendOne({ env, google, cfg, row: rows[0], sender: 'r@voiceowl.ai' });
await sendOne({ env, google, cfg, row: rows[1], sender: 'r@voiceowl.ai' });
await sendOne({ env, google, cfg, row: { email: 'me@voiceowl.ai', firstName: 'Me' }, sender: 'r@voiceowl.ai', test: true });
assert.equal(google.raw.length, 3);
const later = new Date(Date.now() + 60000).toISOString(), earlier = '2026-01-01T00:00:00Z';
google.calEvents.push(
  { status: 'confirmed', created: later, start: { dateTime: '2026-12-03T10:00:00+05:30' }, attendees: [{ email: 'ruchika@voiceowl.ai' }, { email: 'Jane@acme.com' }] },
  { status: 'confirmed', created: earlier, start: { dateTime: '2026-12-04T10:00:00+05:30' }, attendees: [{ email: 'mary@x.com' }] },
  { status: 'confirmed', created: later, start: { dateTime: '2026-12-04T11:00:00+05:30' }, attendees: [{ email: 'me@voiceowl.ai' }] },
);
const r = await booked({ env, google, cfg });
assert.equal(r.sent, 2, 'test mails are not counted');
assert.deepEqual(r.people.filter(p => p.booked).map(p => p.email), ['jane@acme.com'], 'only bookings made after the mail, by people on the list');

fs.rmSync(dir, { recursive: true });
console.log('campaign tests passed');
