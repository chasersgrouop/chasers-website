/**
 * Chase Delhi HM 2027 – website registrations
 * Lives in the Google Sheet owned by groupchasers@gmail.com (Extensions > Apps Script).
 *
 * What it does:
 *  - gives the website the clubs in the "Clubs" tab and the fees in the "Fees" tab
 *  - takes one runner, or a group of up to 15 paid for in one go (one row per runner, same Booking No)
 *  - when someone fills in chasersgroup.com/register/chase-delhi/ and goes to payment, saves them in the "Not Paid Yet" tab
 *  - when they send payment proof, moves them to the "Registrations" tab
 *  - saves payment screenshots in the same Drive folder the Google Form used
 *  - once the payment proof is in, emails the person who booked, and each group runner whose own email was given
 *
 * After pasting: run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone).
 * After changing this code: Deploy > Manage deployments > Edit > New version (keeps the same address).
 */

const RACE = 'Chase Delhi Half Marathon';
const RACE_DAY = '2027-03-14';
const PREFIX = 'CDHM-';
const SITE = 'https://chasersgroup.com';
const REPLY_TO = 'groupchasers@gmail.com';
const WHATSAPP = 'https://wa.me/message/7CLF2CGXNVAXG1';
const FOLDER_ID = '1EE9vhZrPbDMqaIEYo2PGHwszZvPgp9yKOZ6mrLdlL0pVprFLbsKu2NTEs0QHVGKD_w2WBLUy'; // "Share Payment screenshot (File responses)"

const HEAD = ['Timestamp', 'Reg No', 'Status', 'Club', 'Full Name', 'Contact Number', 'Email', 'DOB', 'Category', 'Fee',
  'Gender', 'T-Shirt Size', 'Booking No', 'Booking Total', 'Booked By', 'Booked By Mobile', 'Booked By Email',
  'UPI Transaction No', 'Payment Screenshot', 'Paid At', 'Instagram', 'Declaration', 'Email Sent', 'Notes', 'Token'];
const C = {}; HEAD.forEach((h, i) => C[h] = i + 1);
const WAIT = 'Payment pending', CHECK = 'Check payment';
const MAIN = 'Registrations', LEADS = 'Not Paid Yet'; // LEADS has the same columns plus the two the team types in:
const FOLLOW = HEAD.length + 1; // "Followed up" and, next to it, "Follow-up notes"
const TODO = 'Pending', TODO_RUNNER = 'Runner email pending'; // values in the Email Sent column
const KEEP = 15; // daily emails kept back for people who book; runner emails wait for the next day
const MAX_GROUP = 15; // most runners in one booking
const SIZES = ['34-XS', '36-S', '38-M', '40-L', '42-XL', '44-XXL', '46-XXXL'];
const GENDERS = ['Male', 'Female', 'Other'];

/* ---------- one-time setup ---------- */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone('Asia/Kolkata');
  const folder = DriveApp.getFolderById(FOLDER_ID).getName(); // asks for Drive permission now
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendPendingEmails').timeBased().everyHours(1).create();
  if (!tab_(MAIN) || !tab_(LEADS)) throw new Error('A tab is missing. The sheet needs "' + MAIN + '" and "' + LEADS + '".');
  const c = config_();
  Logger.log('Ready. Clubs: ' + c.clubs.join(', ') + '. Fees: ' + c.fees.map(f => f.code + ' ' + f.fee).join(', ') +
    '. Screenshots go to: ' + folder + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

/* ---------- web entry points ---------- */
function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.action === 'config') return out_(config_());
    return out_({ ok: true, service: RACE + ' registrations' });
  } catch (x) { console.error(x); return out_({ ok: false, error: 'Something went wrong. Please try again.' }); }
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Bad request.' }); }
  try {
    if (b.action === 'start') return out_(start_(b));
    if (b.action === 'pay') return out_(pay_(b));
    return out_({ ok: false, error: 'Unknown action.' });
  } catch (x) { console.error(x); return out_({ ok: false, error: 'Something went wrong. Please try again.' }); }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- helpers ---------- */
const EMAIL_RE = /^[a-z0-9][a-z0-9._%+\-]*@[a-z0-9][a-z0-9.\-]*\.[a-z]{2,}$/;
const txt_ = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 100);
const safe_ = v => /^[=+\-@]/.test(v) ? "'" + v : v; // stop sheet formulas
const esc_ = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tab_ = n => SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n);

function findRow_(sh, col, value) {
  if (!value || sh.getLastRow() < 2) return 0;
  const i = sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues().findIndex(r => String(r[0]) === String(value));
  return i < 0 ? 0 : i + 2;
}

/** Rows (in sheet order) that belong to one booking. */
function rowsOf_(sh, token) {
  if (!/^[a-f0-9]{32}$/.test(token) || sh.getLastRow() < 2) return [];
  return sh.getRange(2, C['Token'], sh.getLastRow() - 1, 1).getValues().map((r, i) => r[0] === token ? i + 2 : 0).filter(Boolean);
}
const read_ = (sh, row) => sh.getRange(row, 1, 1, HEAD.length).getValues()[0];

/** Clubs tab: A name, B hide. Fees tab: A distance, B description, C regular fee, D fee now, E minimum age, F hide. */
function config_() {
  const clubs = tab_('Clubs').getRange('A2:B').getValues()
    .filter(r => txt_(r[0]) && r[1] !== true).map(r => txt_(r[0], 60));
  const fees = tab_('Fees').getRange('A2:F20').getValues()
    .filter(r => txt_(r[0]) && r[5] !== true && +r[3] > 0)
    .map(r => ({ code: txt_(r[0], 10), label: txt_(r[1], 40), was: +r[2] || 0, fee: +r[3], age: +r[4] || 0 }));
  const today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  return { ok: true, open: today < RACE_DAY && fees.length > 0, max: MAX_GROUP, clubs: clubs.filter((g, i) => clubs.indexOf(g) === i), fees: fees };
}

function age_(dob) {
  const b = dob.split('-').map(Number), r = RACE_DAY.split('-').map(Number);
  return r[0] - b[0] - ((r[1] * 100 + r[2]) < (b[1] * 100 + b[2]) ? 1 : 0);
}

/* ---------- step 1: details ---------- */
function start_(b) {
  const no = (error, refresh) => ({ ok: false, error: error, refresh: !!refresh });
  const token = String(b.token || ''), club = txt_(b.club, 60), insta = txt_(b.insta, 60), k = b.contact || {};
  const by = { name: txt_(k.name, 80), phone: txt_(k.phone, 10), email: txt_(k.email, 120).toLowerCase() };
  const phoneOk = v => /^[6-9]\d{9}$/.test(v);
  const list = Array.isArray(b.runners) ? b.runners : [];
  const cfg = config_();
  if (!cfg.open) return no('Registration on this page is closed. Message us on WhatsApp.', true);
  if (!/^[a-f0-9]{32}$/.test(token)) return no('Please reload the page and try again.');
  if (cfg.clubs.indexOf(club) < 0) return no('That club is no longer on the list. Pick your club again.', true);
  if (by.name.length < 3 || !phoneOk(by.phone) || !EMAIL_RE.test(by.email)) return no('Please check your name, mobile number and email.');
  if (list.length < 1 || list.length > MAX_GROUP) return no('One booking can have 1 to ' + MAX_GROUP + ' runners.');
  if (b.agree !== true) return no('Please accept the declaration.');

  const runners = [];
  for (let i = 0; i < list.length; i++) {
    const q = list[i] || {}, who = list.length > 1 ? 'Runner ' + (i + 1) + ': ' : '';
    const f = { name: txt_(q.name, 80), cat: txt_(q.cat, 10), dob: txt_(q.dob, 10), gender: txt_(q.gender, 10), size: txt_(q.size, 10),
      phone: txt_(q.phone, 10) || by.phone, email: txt_(q.email, 120).toLowerCase() || by.email };
    const fee = cfg.fees.filter(x => x.code === f.cat)[0];
    if (!fee) return no(who + 'that distance is closed. Pick another one.', true);
    if (f.name.length < 3 || !phoneOk(f.phone) || !EMAIL_RE.test(f.email)) return no(who + 'please check the name, mobile number and email.');
    if (!/^(19|20)\d\d-\d\d-\d\d$/.test(f.dob) || age_(f.dob) < fee.age) return no(who + 'the ' + fee.code + ' is for runners aged ' + fee.age + ' and above on race day.');
    if (GENDERS.indexOf(f.gender) < 0 || SIZES.indexOf(f.size) < 0) return no(who + 'please pick a gender and T-shirt size.');
    f.fee = fee.fee; runners.push(f);
  }
  const total = runners.reduce((s, f) => s + f.fee, 0);
  if (b.seen != null && +b.seen !== total) return no('Our fees have changed. Your total is now ₹' + total + '. Check it and press the button again.', true);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const main = tab_(MAIN), sh = tab_(LEADS);
    const done = rowsOf_(main, token).map(r => read_(main, r)); // already sent payment proof
    if (done.length) return { ok: true, id: done[0][C['Booking No'] - 1], amount: done[0][C['Booking Total'] - 1], paid: true,
      regs: done.map(r => ({ id: r[C['Reg No'] - 1], name: r[C['Full Name'] - 1], cat: r[C['Category'] - 1] })) };

    const rows = rowsOf_(sh, token), old = rows.map(r => read_(sh, r)); // same person went back to change details
    const p = PropertiesService.getScriptProperties();
    const next = key => { const n = (+p.getProperty(key) || 0) + 1; p.setProperty(key, String(n)); return n; };
    const ids = runners.map((f, i) => old[i] ? old[i][C['Reg No'] - 1] : PREFIX + String(next('last')).padStart(4, '0'));
    // one runner pays with their own number; a group gets one booking number, CDHM-G001
    const kept = old.map(r => r[C['Booking No'] - 1]).filter(x => x.indexOf(PREFIX + 'G') === 0)[0];
    const booking = runners.length === 1 ? ids[0] : kept || PREFIX + 'G' + String(next('group')).padStart(3, '0');
    room_(sh, runners.length);
    let end = lastRow_(sh);
    const out = runners.map((f, i) => {
      const v = [new Date(), ids[i], WAIT, safe_(club), safe_(f.name), f.phone, f.email,
        Utilities.parseDate(f.dob + ' 12:00', 'Asia/Kolkata', 'yyyy-MM-dd HH:mm'), f.cat, f.fee, f.gender, f.size,
        booking, total, safe_(by.name), by.phone, by.email, '', '', '', safe_(insta), runners.length > 1 ? 'Accepted by ' + by.name : 'Accepted', '', '', token];
      sh.getRange(rows[i] || ++end, 1, 1, HEAD.length).setValues([v]);
      return { id: ids[i], name: f.name, cat: f.cat };
    });
    drop_(sh, rows.slice(runners.length)); // runners taken out before paying
    return { ok: true, id: booking, amount: total, regs: out };
  } finally { lock.releaseLock(); }
}

/** Deletes rows from the bottom up, so the row numbers above stay right. */
function drop_(sh, rows) { rows.slice().sort((a, b) => b - a).forEach(r => sh.deleteRow(r)); }

/** Makes sure n more rows fit under the last registration. */
function room_(sh, n) { const short = lastRow_(sh) + n - sh.getMaxRows(); if (short > 0) sh.insertRowsAfter(sh.getMaxRows(), short + 50); }

/** Last row that holds a registration (dropdowns and formats below it don't count). */
function lastRow_(sh) {
  const v = sh.getRange(1, C['Reg No'], Math.max(1, sh.getLastRow()), 1).getValues();
  let i = v.length; while (i > 1 && !v[i - 1][0]) i--; return i;
}

/* ---------- step 2: payment proof ---------- */
function pay_(b) {
  const utr = String(b.utr || ''), token = String(b.token || '');
  if (!/^\d{12}$/.test(utr)) return { ok: false, error: 'The UPI transaction number has exactly 12 digits.' };
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.image || ''));
  if (!m || m[2].length > 8e6) return { ok: false, error: 'Please add your payment screenshot as a JPG or PNG.' };
  const sh = tab_(MAIN), leads = tab_(LEADS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (rowsOf_(sh, token).length) return { ok: true }; // pressed Submit twice
    const rows = rowsOf_(leads, token);
    if (!rows.length) return { ok: false, error: 'We can\'t find your registration. Message us on WhatsApp and we\'ll sort it out.' };
    const list = rows.map(r => read_(leads, r)), one = list[0];
    const twin = findRow_(sh, C['UPI Transaction No'], utr);
    const twinNo = twin ? 'Same transaction number as ' + sh.getRange(twin, C['Booking No']).getValue() : '';
    const name = (one[C['Booking No'] - 1] + ' ' + one[C['Booked By'] - 1]).replace(/[^\w .\-]/g, '') + '.' + m[1].split('/')[1].replace('jpeg', 'jpg');
    const url = DriveApp.getFolderById(FOLDER_ID).createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name)).getUrl();
    const now = new Date();
    const moved = list.map((r, i) => {
      const v = r.map(x => typeof x === 'string' ? safe_(x) : x), said = txt_(leads.getRange(rows[i], FOLLOW + 1).getValue(), 200);
      const set = (k, x) => { v[C[k] - 1] = x; };
      set('Status', CHECK); set('UPI Transaction No', utr); set('Payment Screenshot', url); set('Paid At', now); set('Email Sent', TODO);
      set('Notes', safe_([twinNo, said && 'Follow-up: ' + said].filter(Boolean).join('. ')));
      return v;
    });
    room_(sh, moved.length);
    sh.getRange(lastRow_(sh) + 1, 1, moved.length, HEAD.length).setValues(moved);
    SpreadsheetApp.flush();
    drop_(leads, rows); // only after they are safely in Registrations
  } finally { lock.releaseLock(); }
  sendEmail_(sh, token);
  return { ok: true };
}

/* ---------- email ---------- */
const WHEN = [['Race day', 'Sun 14 Mar 2027, Dwarka, Delhi'], ['Bib collection', 'Sat 13 Mar 2027, 9 AM to 6 PM, Dwarka']];
const CELL = 'padding:9px 0;font-size:15px;border-bottom:1px solid #E3E7F2;';
const line_ = (a, b) => `<tr><td style="${CELL}color:#5C6788">${a}</td><td style="${CELL}text-align:right;font-weight:700;color:#0A1640">${b}</td></tr>`;
const clean_ = (row, k) => esc_(String(row[C[k] - 1]).replace(/^'/, ''));

/** The look shared by both emails. */
function frame_(title, text, lines, extra) {
  return `<div style="background:#EEF1F8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif"><table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td><img src="${SITE}/assets/poster-chase-delhi.jpg" width="560" alt="${RACE}, Sun 14 March 2027" style="width:100%;height:auto;display:block"></td></tr>
<tr><td style="padding:28px 26px">
<p style="margin:0;font-size:26px;font-weight:900;line-height:1.15;color:#0A1640">${title}</p>
<p style="margin:12px 0 20px;font-size:16px;line-height:1.55;color:#3A4566">${text}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lines}</table>${extra || ''}
<p style="margin:26px 0 0"><a href="${SITE}/poster/cdhm27/" style="display:inline-block;background:#FF8A00;color:#0A1640;text-decoration:none;font-weight:800;font-size:15px;padding:15px 26px;border-radius:999px">Make your race poster</a></p>
<p style="margin:22px 0 0;font-size:14px;line-height:1.55;color:#5C6788">Something wrong in these details? <a href="${WHATSAPP}" style="color:#0A1640;font-weight:700">Message us on WhatsApp</a> or reply to this email.</p>
</td></tr>
<tr><td style="background:#0A1640;padding:20px 26px;text-align:center"><img src="${SITE}/assets/cg-lockup.png" width="120" alt="Chasers, #ChasersGroup" style="display:inline-block;height:auto"></td></tr>
</table></div>`;
}

/** For one runner in a group: only their own details, no payment. */
function buildRunnerEmail_(r) {
  const g = k => clean_(r, k);
  return {
    subject: `${r[C['Reg No'] - 1]}: you're registered for ${RACE}`,
    html: frame_(`You're on the list, ${g('Full Name')}.`,
      `${g('Booked By')} registered you as part of a group booking. We're matching the payment now. Keep your registration number for bib collection.`,
      line_('Registration number', g('Reg No')) + line_('Distance', g('Category')) + line_('T-shirt', g('T-Shirt Size')) + line_('Club', g('Club')) + WHEN.map(w => line_(w[0], w[1])).join(''))
  };
}

/** For the person who booked. */
function buildEmail_(list) { // every row of one booking
  const r = list[0], many = list.length > 1;
  const h = clean_, g = k => h(r, k), cell = CELL, line = line_;
  const mine = many ? line('Group booking number', g('Booking No')) + line('Runners', list.length)
    : line('Registration number', g('Reg No')) + line('Distance', g('Category')) + line('T-shirt', g('T-Shirt Size'));
  const team = !many ? '' : `<p style="margin:26px 0 6px;font-size:18px;font-weight:800;color:#0A1640">Your runners</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">` +
    list.map(x => `<tr><td style="${cell}font-weight:700;color:#0A1640;white-space:nowrap;padding-right:12px">${h(x, 'Reg No')}</td><td style="${cell}color:#3A4566">${h(x, 'Full Name')}</td><td style="${cell}text-align:right;color:#0A1640;white-space:nowrap">${h(x, 'Category')} · ${h(x, 'T-Shirt Size')}</td></tr>`).join('') +
    `</table><p style="margin:12px 0 0;font-size:14px;line-height:1.55;color:#5C6788">Each runner needs their own registration number for bib collection. Runners whose own email you added get it by email too. Please share this list with everyone else.</p>`;
  return {
    subject: `${r[C['Booking No'] - 1]}: your ${RACE} ${many ? 'group booking' : 'registration'}`,
    html: frame_(`We've got your ${many ? 'group booking' : 'registration'}, ${g('Booked By')}.`,
      `Our team is matching your payment now. If something doesn't add up, we'll call or WhatsApp you.${many ? '' : ' Keep your registration number for bib collection.'}`,
      mine + line('Club', g('Club')) + line('Amount', '₹' + g('Booking Total')) + line('UPI transaction', g('UPI Transaction No')) + WHEN.map(w => line(w[0], w[1])).join(''), team)
  };
}

function mail_(to, m) { MailApp.sendEmail({ to: to, subject: m.subject, htmlBody: m.html, name: 'Chasers Group', replyTo: REPLY_TO }); }

/** Emails the person who booked, then the group's runners. Whatever the daily limit stops stays marked for the hourly job. */
function sendEmail_(sh, token) { sendBooker_(sh, token); sendRunners_(sh, token); }

function sendBooker_(sh, token) {
  const rows = rowsOf_(sh, token).filter(r => sh.getRange(r, C['Email Sent']).getValue() === TODO);
  if (!rows.length || MailApp.getRemainingDailyQuota() < 1) return;
  const list = rows.map(r => read_(sh, r)), by = list[0][C['Booked By Email'] - 1];
  let ok = 'Yes';
  try { mail_(by, buildEmail_(list)); } catch (x) { ok = 'Failed: ' + String(x.message || x).slice(0, 80); }
  rows.forEach((r, i) => sh.getRange(r, C['Email Sent']).setValue(list[i][C['Email'] - 1] === by ? ok : TODO_RUNNER));
}

function sendRunners_(sh, token) {
  rowsOf_(sh, token).forEach(r => {
    const cell = sh.getRange(r, C['Email Sent']);
    if (cell.getValue() !== TODO_RUNNER || MailApp.getRemainingDailyQuota() <= KEEP) return;
    const v = read_(sh, r);
    try { mail_(v[C['Email'] - 1], buildRunnerEmail_(v)); cell.setValue('Yes'); } catch (x) { cell.setValue('Failed: ' + String(x.message || x).slice(0, 80)); }
  });
}

/** Runs every hour: sends what waited for the daily email limit, people who booked first. */
function sendPendingEmails() {
  const sh = tab_(MAIN), last = lastRow_(sh);
  if (last < 2) return;
  const tokens = sh.getRange(2, C['Token'], last - 1, 1).getValues(), state = sh.getRange(2, C['Email Sent'], last - 1, 1).getValues();
  const of = k => tokens.map((t, i) => state[i][0] === k ? t[0] : '').filter((t, i, a) => t && a.indexOf(t) === i);
  const first = of(TODO), later = of(TODO_RUNNER);
  first.forEach(t => sendBooker_(sh, t));
  first.concat(later).forEach(t => sendRunners_(sh, t));
}
