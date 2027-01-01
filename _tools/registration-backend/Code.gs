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
 * Razorpay (added 1 Jan 2027): when it is switched on, runners pay by UPI, card or netbanking and the booking moves to
 * "Registrations" as Confirmed by itself. When it is off, the page uses the UPI QR and screenshot as before.
 *  - Project Settings > Script properties: RZP_KEY_ID, RZP_KEY_SECRET, RZP_ON (yes / no). Never write the secret in this file.
 *  - with test keys (rzp_test_...), only chasersgroup.com/register/chase-delhi/?test=1 uses Razorpay. Everyone else sees UPI.
 *  - testRazorpay() checks the keys. checkOrders() runs every 5 minutes and catches payments the website didn't hear about.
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
const ORDERS = 'Razorpay Orders'; // one line per Razorpay order; made by setup()
const OHEAD = ['Created', 'Order ID', 'Booking No', 'Amount', 'Status', 'Payment ID', 'Method', 'Test', 'Note', 'Token'];
const O = {}; OHEAD.forEach((h, i) => O[h] = i + 1);
const OPEN = 'Waiting', PAID = 'Confirmed';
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
  ScriptApp.newTrigger('checkOrders').timeBased().everyMinutes(5).create();
  if (!tab_(ORDERS)) {
    const o = ss.insertSheet(ORDERS, ss.getNumSheets());
    o.getRange(1, 1, 1, OHEAD.length).setValues([OHEAD]).setFontWeight('bold');
    o.setFrozenRows(1);
  }
  if (!tab_(MAIN) || !tab_(LEADS)) throw new Error('A tab is missing. The sheet needs "' + MAIN + '" and "' + LEADS + '".');
  const c = config_();
  Logger.log('Ready. Clubs: ' + c.clubs.join(', ') + '. Fees: ' + c.fees.map(f => f.code + ' ' + f.fee).join(', ') +
    '. Screenshots go to: ' + folder + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

/* ---------- web entry points ---------- */
function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.action === 'config') return out_(config_(e.parameter.test === '1'));
    return out_({ ok: true, service: RACE + ' registrations' });
  } catch (x) { console.error(x); return out_({ ok: false, error: 'Something went wrong. Please try again.' }); }
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'Bad request.' }); }
  try {
    if (b.action === 'start') return out_(start_(b));
    if (b.action === 'pay') return out_(pay_(b));
    if (b.action === 'order') return out_(order_(b));
    if (b.action === 'paid') return out_(paid_(b));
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
function config_(test) {
  const clubs = tab_('Clubs').getRange('A2:B').getValues()
    .filter(r => txt_(r[0]) && r[1] !== true).map(r => txt_(r[0], 60));
  const fees = tab_('Fees').getRange('A2:F20').getValues()
    .filter(r => txt_(r[0]) && r[5] !== true && +r[3] > 0)
    .map(r => ({ code: txt_(r[0], 10), label: txt_(r[1], 40), was: +r[2] || 0, fee: +r[3], age: +r[4] || 0 }));
  const today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  return { ok: true, open: today < RACE_DAY && fees.length > 0, max: MAX_GROUP, clubs: clubs.filter((g, i) => clubs.indexOf(g) === i), fees: fees, razorpay: !!rzp_(test) };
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

  openOrders_(token).forEach(check_); // they may have paid already and then gone back to change details

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const main = tab_(MAIN), sh = tab_(LEADS);
    const done = rowsOf_(main, token).map(r => read_(main, r)); // already sent payment proof
    if (done.length) return booked_(done);

    const rows = rowsOf_(sh, token), old = rows.map(r => read_(sh, r)); // same person went back to change details
    const p = PropertiesService.getScriptProperties();
    // never reuse a number that is already in the sheet, even if the saved counter is lost or reset
    const top = (col, mark) => [main, sh].reduce((m, t) => t.getLastRow() < 2 ? m : t.getRange(2, C[col], t.getLastRow() - 1, 1).getValues()
      .reduce((x, r) => { const v = String(r[0]), d = v.slice(mark.length); return v.indexOf(mark) === 0 && /^\d+$/.test(d) ? Math.max(x, +d) : x; }, m), 0);
    const next = (key, used) => { const n = Math.max(+p.getProperty(key) || 0, used) + 1; p.setProperty(key, String(n)); return n; };
    const usedNo = top('Reg No', PREFIX), usedGroup = top('Booking No', PREFIX + 'G');
    const ids = runners.map((f, i) => old[i] ? old[i][C['Reg No'] - 1] : PREFIX + String(next('last', usedNo)).padStart(4, '0'));
    // one runner pays with their own number; a group gets one booking number, CDHM-G001
    const kept = old.map(r => r[C['Booking No'] - 1]).filter(x => x.indexOf(PREFIX + 'G') === 0)[0];
    const booking = runners.length === 1 ? ids[0] : kept || PREFIX + 'G' + String(next('group', usedGroup)).padStart(3, '0');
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

/** What the page needs to show a finished booking. */
function booked_(rows) {
  return { ok: true, id: rows[0][C['Booking No'] - 1], amount: rows[0][C['Booking Total'] - 1], paid: true, confirmed: rows[0][C['Status'] - 1] === PAID,
    regs: rows.map(r => ({ id: r[C['Reg No'] - 1], name: r[C['Full Name'] - 1], cat: r[C['Category'] - 1] })) };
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
    move_(sh, leads, rows, list, { 'Status': CHECK, 'UPI Transaction No': utr, 'Payment Screenshot': url }, twinNo);
  } finally { lock.releaseLock(); }
  sendEmail_(sh, token);
  return { ok: true };
}

/** Moves one booking from "Not Paid Yet" to "Registrations". Call it inside a lock. */
function move_(sh, leads, rows, list, values, note) {
  const now = new Date();
  const moved = list.map((r, i) => {
    const v = r.map(x => typeof x === 'string' ? safe_(x) : x), said = txt_(leads.getRange(rows[i], FOLLOW + 1).getValue(), 200);
    const set = (k, x) => { v[C[k] - 1] = x; };
    Object.keys(values).forEach(k => set(k, values[k]));
    set('Paid At', now); set('Email Sent', TODO);
    set('Notes', safe_([note, said && 'Follow-up: ' + said].filter(Boolean).join('. ')));
    return v;
  });
  room_(sh, moved.length);
  sh.getRange(lastRow_(sh) + 1, 1, moved.length, HEAD.length).setValues(moved);
  SpreadsheetApp.flush();
  drop_(leads, rows); // only after they are safely in Registrations
}

/* ---------- Razorpay ---------- */
/** The keys, or null when Razorpay is off for this visitor. Test keys work only on the ?test=1 page. */
function rzp_(test) {
  const p = PropertiesService.getScriptProperties(), id = txt_(p.getProperty('RZP_KEY_ID')), secret = txt_(p.getProperty('RZP_KEY_SECRET'));
  if (!id || !secret || txt_(p.getProperty('RZP_ON')).toLowerCase() !== 'yes') return null;
  const trial = id.indexOf('rzp_test_') === 0;
  return trial && !test ? null : { id: id, secret: secret, test: trial };
}

/** One call to Razorpay. Throws when Razorpay says no; the secret never appears in the message. */
function api_(k, path, body) {
  const o = { method: body ? 'post' : 'get', muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(k.id + ':' + k.secret) } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch('https://api.razorpay.com/v1/' + path, o), code = r.getResponseCode();
  if (code < 200 || code > 299) throw new Error('Razorpay ' + code + ' on ' + path + ': ' + r.getContentText().slice(0, 300));
  return JSON.parse(r.getContentText());
}

/** Orders of one booking still waiting for a payment: [{row, v}]. */
function openOrders_(token) {
  const sh = tab_(ORDERS);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, OHEAD.length).getValues().map((v, i) => ({ row: i + 2, v: v }))
    .filter(o => o.v[O['Status'] - 1] === OPEN && (!token || o.v[O['Token'] - 1] === token));
}

/** Gives the page an order to pay. The amount always comes from the sheet, never from the page. */
function order_(b) {
  const token = String(b.token || ''), k = rzp_(b.test === true);
  const waiting = openOrders_(token);
  waiting.forEach(check_);
  const main = tab_(MAIN), done = rowsOf_(main, token).map(r => read_(main, r));
  if (done.length) return booked_(done);
  if (!k) return { ok: false, off: true, error: 'Online payment is switched off.' };
  const leads = tab_(LEADS), rows = rowsOf_(leads, token);
  if (!rows.length) return { ok: false, error: 'We can\'t find your registration. Go back, check your details and try again.' };
  const one = read_(leads, rows[0]), total = +one[C['Booking Total'] - 1], booking = one[C['Booking No'] - 1];
  const same = waiting.filter(o => +o.v[O['Amount'] - 1] === total && (o.v[O['Test'] - 1] === 'Yes') === k.test)[0];
  const give = id => ({ ok: true, order: id, key: k.id, amount: total * 100 });
  if (same) return give(same.v[O['Order ID'] - 1]);
  if (!config_().open) return { ok: false, error: 'Registration on this page is closed. Message us on WhatsApp.' };
  const made = api_(k, 'orders', { amount: total * 100, currency: 'INR', receipt: booking, notes: { booking: booking, race: RACE, runners: String(rows.length) } });
  tab_(ORDERS).appendRow([new Date(), made.id, booking, total, OPEN, '', '', k.test ? 'Yes' : '', '', token]);
  return give(made.id);
}

/** Same signature check as Razorpay's own libraries: HMAC of "order|payment" with the secret. */
function signed_(k, order, payment, signature) {
  const hex = Utilities.computeHmacSha256Signature(order + '|' + payment, k.secret).map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
  if (hex.length !== signature.length) return false;
  let d = 0; for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ signature.charCodeAt(i);
  return d === 0;
}

/** The page reports a payment. Nothing is believed until the signature and Razorpay itself agree. */
function paid_(b) {
  const token = String(b.token || ''), order = String(b.order || ''), payment = String(b.payment || ''), k = rzp_(b.test === true);
  const main = tab_(MAIN), finish = () => { const d = rowsOf_(main, token).map(r => read_(main, r)); return d.length ? booked_(d) : null; };
  const o = openOrders_(token).filter(x => x.v[O['Order ID'] - 1] === order)[0];
  if (!o || !k) return finish() || { ok: false, error: 'We can\'t match this payment yet. Don\'t pay again. Message us on WhatsApp.' };
  if (!/^pay_\w{6,40}$/.test(payment) || !signed_(k, order, payment, String(b.signature || ''))) return { ok: false, error: 'This payment could not be verified. Don\'t pay again. Message us on WhatsApp.' };
  settle_(o.v[O['Order ID'] - 1], capture_(k, api_(k, 'payments/' + payment)));
  return finish() || { ok: false, wait: true };
}

/** A payment that is approved but not collected yet is collected here. */
function capture_(k, p) { return p.status === 'authorized' ? api_(k, 'payments/' + p.id + '/capture', { amount: p.amount, currency: p.currency }) : p; }

/** Asks Razorpay whether an order has been paid. */
function check_(o) {
  const test = o.v[O['Test'] - 1] === 'Yes', k = rzp_(test);
  if (!k || k.test !== test) return; // made with the other set of keys
  try {
    const id = o.v[O['Order ID'] - 1], list = api_(k, 'orders/' + id + '/payments').items || [];
    const p = list.filter(x => x.status === 'captured')[0] || list.filter(x => x.status === 'authorized')[0];
    if (p) settle_(id, capture_(k, p));
  } catch (x) { console.error(x); }
}

/** Books a payment once: moves the runners to Registrations and sends the email. */
function settle_(order, p) {
  if (p.status !== 'captured' || p.order_id !== order || p.currency !== 'INR') return;
  const sh = tab_(MAIN), leads = tab_(LEADS), os = tab_(ORDERS);
  let token = '', send = false;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const at = findRow_(os, O['Order ID'], order);
    if (!at) return;
    const o = os.getRange(at, 1, 1, OHEAD.length).getValues()[0], rupees = p.amount / 100, test = o[O['Test'] - 1] === 'Yes';
    if (o[O['Status'] - 1] !== OPEN) return; // already booked
    token = o[O['Token'] - 1];
    const close = (status, note) => os.getRange(at, O['Status'], 1, 5).setValues([[status, p.id, p.method || '', test ? 'Yes' : '', note || '']]);
    const have = rowsOf_(sh, token), rows = rowsOf_(leads, token);
    if (have.length) {
      const note = 'PAID TWICE: refund ' + p.id + ' (₹' + rupees + ')', cell = sh.getRange(have[0], C['Notes']);
      cell.setValue(safe_([cell.getValue(), note].filter(Boolean).join('. ')));
      close('Refund needed', note); return;
    }
    if (!rows.length) { close('Refund needed', 'Paid, but the booking is not in the sheet'); return; }
    const list = rows.map(r => read_(leads, r)), total = +list[0][C['Booking Total'] - 1], right = total === rupees;
    const note = test ? 'TEST PAYMENT, no real money: delete this row' : right ? '' : 'Paid ₹' + rupees + ' but the booking is ₹' + total;
    move_(sh, leads, rows, list, { 'Status': right && !test ? PAID : CHECK, 'UPI Transaction No': p.id, 'Payment Screenshot': 'Razorpay, ' + (p.method || 'online') }, note);
    close(right ? 'Paid' : 'Check amount', note);
    send = true;
  } finally { lock.releaseLock(); }
  if (send) sendEmail_(sh, token);
}

/** Every 5 minutes: new orders each time, orders older than 2 hours once an hour, for 4 days. */
function checkOrders() {
  const t0 = Date.now(), hourly = new Date().getMinutes() < 5;
  openOrders_('').forEach(o => {
    const hours = (t0 - new Date(o.v[0]).getTime()) / 36e5;
    if (Date.now() - t0 > 24e4 || (hours > 2 && !hourly)) return;
    check_(o);
    if (hours > 96) { const at = findRow_(tab_(ORDERS), O['Order ID'], o.v[O['Order ID'] - 1]), c = tab_(ORDERS).getRange(at, O['Status']); if (c.getValue() === OPEN) c.setValue('Not paid'); }
  });
}

/** Run this by hand after adding the keys. It only reads; no money moves. */
function testRazorpay() {
  const k = rzp_(true);
  if (!k) { Logger.log('Razorpay is off. Check RZP_KEY_ID, RZP_KEY_SECRET and RZP_ON = yes in Script properties.'); return; }
  api_(k, 'orders?count=1');
  Logger.log('The keys work. Mode: ' + (k.test ? 'TEST, open the form with ?test=1' : 'LIVE, every runner now pays with Razorpay'));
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
<p style="margin:22px 0 0;font-size:14px;line-height:1.55;color:#5C6788">Something wrong in these details? <a href="${WHATSAPP}" style="color:#0A1640;font-weight:700">Message us on WhatsApp</a> or reply to this email. <a href="${SITE}/refund-policy.html" style="color:#0A1640;font-weight:700">Refunds and bib transfers</a></p>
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
      `${g('Booked By')} registered you as part of a group booking. ${r[C['Status'] - 1] === PAID ? 'Your entry is confirmed.' : 'We\'re matching the payment now.'} Keep your registration number for bib collection.`,
      line_('Registration number', g('Reg No')) + line_('Distance', g('Category')) + line_('T-shirt', g('T-Shirt Size')) + line_('Club', g('Club')) + WHEN.map(w => line_(w[0], w[1])).join(''))
  };
}

/** For the person who booked. */
function buildEmail_(list) { // every row of one booking
  const r = list[0], many = list.length > 1, paid = r[C['Status'] - 1] === PAID;
  const h = clean_, g = k => h(r, k), cell = CELL, line = line_;
  const mine = many ? line('Group booking number', g('Booking No')) + line('Runners', list.length)
    : line('Registration number', g('Reg No')) + line('Distance', g('Category')) + line('T-shirt', g('T-Shirt Size'));
  const team = !many ? '' : `<p style="margin:26px 0 6px;font-size:18px;font-weight:800;color:#0A1640">Your runners</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">` +
    list.map(x => `<tr><td style="${cell}font-weight:700;color:#0A1640;white-space:nowrap;padding-right:12px">${h(x, 'Reg No')}</td><td style="${cell}color:#3A4566">${h(x, 'Full Name')}</td><td style="${cell}text-align:right;color:#0A1640;white-space:nowrap">${h(x, 'Category')} · ${h(x, 'T-Shirt Size')}</td></tr>`).join('') +
    `</table><p style="margin:12px 0 0;font-size:14px;line-height:1.55;color:#5C6788">Each runner needs their own registration number for bib collection. Runners whose own email you added get it by email too. Please share this list with everyone else.</p>`;
  return {
    subject: `${r[C['Booking No'] - 1]}: your ${RACE} ${many ? 'group booking' : 'registration'}`,
    html: frame_(paid ? `You're in, ${g('Booked By')}.` : `We've got your ${many ? 'group booking' : 'registration'}, ${g('Booked By')}.`,
      `${paid ? `Your payment is received and your ${many ? 'group booking' : 'entry'} is confirmed.` : 'Our team is matching your payment now. If something doesn\'t add up, we\'ll call or WhatsApp you.'}${many ? '' : ' Keep your registration number for bib collection.'}`,
      mine + line('Club', g('Club')) + line('Amount', '₹' + g('Booking Total')) + line(/^pay_/.test(r[C['UPI Transaction No'] - 1]) ? 'Payment ID' : 'UPI transaction', g('UPI Transaction No')) + WHEN.map(w => line(w[0], w[1])).join(''), team)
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
