/**
 * Chasers Challenge 2027 – Google Sheet backend
 * Lives in the Google Sheet owned by groupchasers@gmail.com (Extensions > Apps Script).
 *
 * What it does:
 *  - saves every sign-up from chasersgroup.com/challenges.html as a row in the "Sign-ups" tab
 *  - emails each runner a confirmation with a private link to their board
 *  - saves the days they tick (Daily 3K) or the km they enter (50K Weeks)
 *  - lets a runner ask for their board link again by email
 *  - your team types "Yes" or "No" in the Approved column at the end
 *
 * After pasting: run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone).
 */

const SITE = 'https://chasersgroup.com';
const BOARD_URL = SITE + '/my-challenge.html';
const START = '2027-01-01';
const TAB = 'Sign-ups';
const REPLY_TO = 'groupchasers@gmail.com';
const CHASE_DELHI = 'https://registrations.indiarunning.com/chasedelhihalfmarathon2027-20236';

const HEAD = ['Joined at', 'Name', 'Email', 'WhatsApp', 'Date of birth', 'Gender', 'T-shirt', 'Address',
  'Challenge', 'Strava', 'Runs our events', 'Days logged', 'Total km', 'Last update', 'Email sent',
  'Approved', 'Notes', 'Token', 'Data'];
const C = {}; HEAD.forEach((h, i) => C[h] = i + 1); // column numbers by name

const CHALLENGES = {
  'Daily 3K · 30 days': { type: 'daily', n: 30 },
  'Daily 3K · 80 days': { type: 'daily', n: 80 },
  '50K Weeks': { type: 'weekly', n: 73 }
};

/* ---------- one-time setup ---------- */
function setup() {
  const sh = sheet_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendPendingEmails').timeBased().everyHours(1).create();
  MailApp.getRemainingDailyQuota(); // asks for email permission now
  Logger.log('Ready. Sheet tab: ' + sh.getName() + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(TAB);
  if (!sh) sh = ss.insertSheet(TAB);
  if (sh.getRange(1, 1).getValue() !== HEAD[0]) {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.hideColumns(C['Data']);
  }
  return sh;
}

/* ---------- web entry points ---------- */
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Bad request.' }); }
  try {
    if (b.action === 'signup') return out_(signup_(b));
    if (b.action === 'save') return out_(save_(b));
    return out_({ ok: false, error: 'Unknown action.' });
  } catch (x) {
    return out_({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'board') return out_(board_(p.t));
    if (p.action === 'resend') return out_(resend_(p.email));
    return out_({ ok: true, service: 'Chasers Challenge 2027' });
  } catch (x) {
    return out_({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- helpers ---------- */
const EMAIL_RE = /^[a-z0-9][a-z0-9._%+\-]*@[a-z0-9][a-z0-9.\-]*\.[a-z]{2,}$/;
const txt_ = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 300);
const safe_ = v => /^[=+\-@]/.test(v) ? "'" + v : v; // stop sheet formulas
const esc_ = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function todayIdx_() {
  const d = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  return Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(START + 'T00:00:00Z')) / 864e5);
}

function findRow_(sh, col, value) {
  if (!value || sh.getLastRow() < 2) return 0;
  const hit = sh.getRange(2, col, sh.getLastRow() - 1, 1).createTextFinder(String(value))
    .matchEntireCell(true).matchCase(false).findNext();
  return hit ? hit.getRow() : 0;
}

function rowObj_(sh, row) {
  const v = sh.getRange(row, 1, 1, HEAD.length).getValues()[0];
  const o = {}; HEAD.forEach((h, i) => o[h] = v[i]);
  return o;
}

/* ---------- sign-up ---------- */
function signup_(b) {
  const f = {
    name: txt_(b.name, 120), email: txt_(b.email, 160).toLowerCase(), phone: txt_(b.phone, 30),
    dob: txt_(b.dob, 20), gender: txt_(b.gender, 30), size: txt_(b.size, 10), address: txt_(b.address, 400),
    challenge: txt_(b.challenge, 40), strava: txt_(b.strava, 300), events: txt_(b.events, 10)
  };
  if (!f.name || !EMAIL_RE.test(f.email)) return { ok: false, error: 'Please add your name and a valid email.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dob)) f.dob = '';
  if (!CHALLENGES[f.challenge]) return { ok: false, error: 'Please pick a challenge.' };
  if (!/strava/i.test(f.strava)) return { ok: false, error: 'Please add your Strava profile link.' };

  const sh = sheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let row, token;
  try {
    const existing = findRow_(sh, C['Email'], f.email);
    if (existing) {
      lock.releaseLock();
      sendEmail_(sh, existing, 'again');
      return { ok: true, existing: true };
    }
    token = Utilities.getUuid().replace(/-/g, '');
    sh.appendRow([new Date(), safe_(f.name), f.email, safe_(f.phone), f.dob, safe_(f.gender), safe_(f.size), safe_(f.address),
      f.challenge, safe_(f.strava), safe_(f.events), 0, 0, '', 'Sending', '', '', token, '{}']);
    row = sh.getLastRow();
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
  sendEmail_(sh, row, 'welcome');
  return { ok: true, token: token };
}

/* ---------- emails ---------- */
function sendEmail_(sh, row, kind) {
  const r = rowObj_(sh, row);
  if (MailApp.getRemainingDailyQuota() < 1) { sh.getRange(row, C['Email sent']).setValue('Pending'); return false; }
  const first = esc_(String(r['Name']).replace(/^'/, '').split(' ')[0] || 'Chaser');
  const link = BOARD_URL + '?t=' + r['Token'];
  const ch = r['Challenge'];
  const weekly = CHALLENGES[ch] && CHALLENGES[ch].type === 'weekly';
  const rules = weekly
    ? 'Kick-off 1–3 January: run all three days, 20 km in total. Then 50 km a week with at least 5 run days, every week up to Sunday 14 March, Chase Delhi race day.'
    : 'Run at least 3 km in one go, every single day, from Friday 1 January.';
  const btn = `<p style="margin:24px 0"><a href="${link}" style="background:#E30613;color:#fff;text-decoration:none;font-weight:800;padding:14px 26px;border-radius:999px;display:inline-block">Open my board</a></p>`;
  let subject, body;
  if (kind === 'welcome') {
    subject = `You're in: Chasers Challenge 2027 (${ch})`;
    body = `<p>Hi ${first},</p>
<p><b>You're in for ${esc_(ch)}.</b> Your challenge starts on Friday 1 January 2027, wherever you run.</p>
<p>${rules}</p>
<p><b>How it works</b><br>1. Record every run on Strava and keep your activities visible to everyone.<br>2. Tick each day on your board (50K Weeks: enter your km) by 11:59 PM the next day.<br>3. When the challenge ends, the Chasers team checks your Strava and approves finishers.</p>
${btn}
<p>Keep this email: the button is your private link to your board.</p>
<p>Want a race to aim for? <a href="${CHASE_DELHI}">Chase Delhi Half Marathon</a> is on Sunday 14 March.</p>
<p>Keep chasing,<br>Team Chasers</p>`;
  } else {
    subject = 'Your Chasers Challenge board link';
    body = `<p>Hi ${first},</p><p>You're signed up for <b>${esc_(ch)}</b>. Here's your private board link again.</p>${btn}<p>Keep chasing,<br>Team Chasers</p>`;
  }
  try {
    MailApp.sendEmail({ to: r['Email'], subject: subject, htmlBody: body, name: 'Chasers Group', replyTo: REPLY_TO });
    if (kind === 'welcome') sh.getRange(row, C['Email sent']).setValue('Yes');
    return true;
  } catch (x) {
    sh.getRange(row, C['Email sent']).setValue('Failed: ' + String(x.message || x).slice(0, 80));
    return false;
  }
}

/** Runs every hour: sends confirmation emails that waited for the daily email limit to reset. */
function sendPendingEmails() {
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return;
  const vals = sh.getRange(2, C['Email sent'], last - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) {
    const s = String(vals[i][0]);
    if (s === 'Pending' || s === 'Sending' || s.indexOf('Failed') === 0) {
      if (MailApp.getRemainingDailyQuota() < 1) return;
      sendEmail_(sh, i + 2, 'welcome');
    }
  }
}

function resend_(email) {
  email = txt_(email, 160).toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Please enter a valid email.' };
  const sh = sheet_();
  const row = findRow_(sh, C['Email'], email);
  if (row) sendEmail_(sh, row, 'again');
  return { ok: true }; // same answer either way, so nobody can test which emails are signed up
}

/* ---------- board ---------- */
function board_(t) {
  if (!/^[a-f0-9]{32}$/.test(String(t || ''))) return { ok: false, error: 'This board link is not valid.' };
  const sh = sheet_();
  const row = findRow_(sh, C['Token'], t);
  if (!row) return { ok: false, error: 'This board link is not valid.' };
  const r = rowObj_(sh, row);
  let data = {};
  try { data = JSON.parse(r['Data'] || '{}'); } catch (x) {}
  return {
    ok: true, name: String(r['Name']).replace(/^'/, ''), challenge: r['Challenge'],
    strava: String(r['Strava']).replace(/^'/, ''), approved: String(r['Approved'] || ''),
    data: data, today: todayIdx_()
  };
}

function save_(b) {
  const t = String(b.t || '');
  if (!/^[a-f0-9]{32}$/.test(t)) return { ok: false, error: 'This board link is not valid.' };
  const sh = sheet_();
  const row = findRow_(sh, C['Token'], t);
  if (!row) return { ok: false, error: 'This board link is not valid.' };
  const ch = CHALLENGES[sh.getRange(row, C['Challenge']).getValue()];
  const i = parseInt(b.i, 10), today = todayIdx_();
  if (!ch || isNaN(i) || i < 0 || i >= ch.n || i > today || i < today - 1)
    return { ok: false, error: 'Only today and yesterday can be changed.', today: today };
  let v = ch.type === 'daily' ? (b.v ? 1 : 0) : Math.round(Math.min(60, Math.max(0, parseFloat(b.v) || 0)) * 10) / 10;

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cell = sh.getRange(row, C['Data']);
    let data = {};
    try { data = JSON.parse(cell.getValue() || '{}'); } catch (x) {}
    if (v) data[i] = v; else delete data[i];
    cell.setValue(JSON.stringify(data));
    const vals = Object.keys(data).map(k => data[k]);
    const days = ch.type === 'daily' ? vals.length : vals.filter(x => x >= 2).length;
    const km = ch.type === 'daily' ? '' : Math.round(vals.reduce((a, x) => a + x, 0) * 10) / 10;
    sh.getRange(row, C['Days logged'], 1, 3).setValues([[days, km, new Date()]]);
    return { ok: true, data: data, today: today };
  } finally {
    lock.releaseLock();
  }
}
