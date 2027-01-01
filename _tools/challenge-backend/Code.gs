/**
 * Chasers Challenge 2027 – Google Sheet backend
 * Lives in the Google Sheet owned by groupchasers@gmail.com (Extensions > Apps Script).
 *
 * What it does:
 *  - saves every sign-up from chasersgroup.com/challenges.html as a row in the "Sign-ups" tab
 *  - emails each runner a confirmation with a private link to their board
 *  - saves the days they tick (Daily 3K) or the km they enter (50K Weeks)
 *  - lets a runner ask for their board link again by email
 *  - lets a runner log in to the Chasers Group app with their email + last 4 digits of their contact number
 *  - lists every runner who has logged in to the app in the "App logins" tab
 *  - counts the phones that open the app link in the "App phones" tab (a random number per phone, plus the name and number if they gave them)
 *  - lists the phones that open My Results in the app in the "Results check" tab, with the runner's name once they tap "This is me"
 *  - your team types "Yes" or "No" in the Approved column at the end
 *
 * After pasting: run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone).
 */

const SITE = 'https://chasersgroup.com';
const BOARD_URL = SITE + '/my-challenge.html';
const START = '2027-01-01';
const TAB = 'Sign-ups';
const APP_TAB = 'App logins';
const REPLY_TO = 'groupchasers@gmail.com';
const MAX_RUNNERS = 200; // total sign-ups allowed across all three challenges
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
    if (b.action === 'name') return out_(phoneSeen_(b.d, b.os, false, b.n, b.c));
    if (b.action === 'results') return out_(resultsSeen_(b));
    if (b.action === 'login') return out_(login_(b));
    return out_({ ok: false, error: 'Unknown action.' });
  } catch (x) {
    return out_({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'board') return out_(board_(p.t, p.app === '1', p.hs === '1'));
    if (p.action === 'seen') return out_(phoneSeen_(p.d, p.os, p.hs === '1'));
    if (p.action === 'resend') return out_(resend_(p.email));
    if (p.action === 'stats') return out_(stats_());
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
    if (sh.getLastRow() - 1 >= MAX_RUNNERS) {
      return { ok: false, full: true, error: 'Sorry, all ' + MAX_RUNNERS + ' spots are taken. Join us on WhatsApp to hear about the next challenge.' };
    }
    token = Utilities.getUuid().replace(/-/g, '');
    sh.appendRow([new Date(), safe_(f.name), f.email, safe_(f.phone), f.dob, safe_(f.gender), safe_(f.size), safe_(f.address),
      f.challenge, safe_(f.strava), safe_(f.events), 0, 0, '', 'Sending', '', '', token, '{}']);
    row = sh.getLastRow();
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
  try { CacheService.getScriptCache().remove('stats'); } catch (x) {}
  sendEmail_(sh, row, 'welcome');
  return { ok: true, token: token, bib: bib_(row - 1), group: WA_GROUP };
}

/* ---------- emails ---------- */
const GREEN_NOIDA = 'https://registrations.indiarunning.com/greennoidahalfmarathon20-52434';
const WHATSAPP = 'https://wa.me/message/7CLF2CGXNVAXG1'; // chat with Team Chasers
const WA_GROUP = 'https://chat.whatsapp.com/Ecq257Iucn9E4dQy4UMCdY'; // challenge group: only sent to registered runners
const bib_ = n => String(n).padStart(3, '0');
const POSTER = SITE + '/poster/challenge27/';
const INSTAGRAM = 'https://www.instagram.com/chasersgroup';
const IMG = SITE + '/assets/email/';

/** Builds the email for one runner. kind: 'welcome' or 'again'. */
/** info: { num: this runner's sign-up number, joined: total sign-ups so far } */
function buildEmail_(r, kind, info) {
  info = info || {};
  const num = +info.num || 0, joined = +info.joined || 0, left = Math.max(0, MAX_RUNNERS - joined);
  // full name as typed, tidied: extra spaces removed; all-lowercase or ALL-CAPS names get capitals
  let nm = String(r['Name']).replace(/^'/, '').trim().replace(/\s+/g, ' ');
  if (nm === nm.toLowerCase() || nm === nm.toUpperCase()) nm = nm.toLowerCase().replace(/(^|[\s\-'.])(\S)/g, (m, p, c) => p + c.toUpperCase());
  const first = esc_(nm || 'Chaser'); // greets by full name
  const ch = String(r['Challenge']);
  const c = CHALLENGES[ch] || { type: 'daily', n: 30 };
  const link = BOARD_URL + '?t=' + r['Token'];
  const left0 = -todayIdx_();
  const posterLink = POSTER + '?c=' + (c.type === 'weekly' ? 'w50' : c.n === 80 ? 'd80' : 'd30') + '&name=' + encodeURIComponent(nm.slice(0, 24)) + (num ? '&bib=' + bib_(num) : '');
  const when = left0 > 1 ? `${left0} days to go.` : left0 === 1 ? 'Starts tomorrow!' : left0 === 0 ? 'Day 1 is today!' : 'Your board is live.';
  const tee = String(r['T-shirt'] || '').replace(/^'/, '');
  const rem = kind === 'reminder';

  const btn = (href, text, bg, fg) => `<a href="${href}" style="display:inline-block;background:${bg};color:${fg};text-decoration:none;font-weight:800;font-size:15px;letter-spacing:.04em;text-transform:uppercase;padding:15px 28px;border-radius:999px">${text}</a>`;
  const stat = (big, small) => `<td width="33%" style="padding:6px;vertical-align:top"><div style="background:#ffffff;border-radius:14px;padding:16px 10px;text-align:center"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:26px;color:#0B0B0C;line-height:1">${big}</div><div style="font-size:12px;color:#5C5C62;margin-top:6px;line-height:1.3">${small}</div></div></td>`;
  const step = (n, t, d) => `<tr><td width="40" style="vertical-align:top;padding:0 0 14px"><div style="width:30px;height:30px;border-radius:50%;background:#E30613;color:#fff;font-weight:900;font-size:15px;line-height:30px;text-align:center">${n}</div></td><td style="vertical-align:top;padding:4px 0 14px;font-size:15px;line-height:1.5;color:#2A2A2E"><b>${t}</b><br>${d}</td></tr>`;

  let stats, plan, gnLine, cdLine;
  if (c.type === 'weekly') {
    stats = stat('20 km', 'kick-off<br>1–3 Jan') + stat('50 km', 'every week<br>5 run days') + stat('520 km', 'to race day<br>14 March');
    plan = 'Kick-off on 1–3 January: run all three days, 20 km in total. Then 50 km a week with at least 5 run days, every week until <b>Sunday 14 March, Chase Delhi race day</b>.';
    gnLine = 'Sun 31 Jan · the last day of your week 4: race km count.';
    cdLine = 'Sun 14 Mar · your finish line: race day closes your final week.';
  } else {
    const n = c.n;
    stats = stat('3 km', 'every day,<br>in one go') + stat(n + ' days', 'no days off') + stat(n === 30 ? '30 Jan' : '21 Mar', 'your<br>finish day');
    plan = `Run at least <b>3 km in one go, every single day</b> for ${n} days, from Friday 1 January to ${n === 30 ? 'Saturday 30 January' : 'Sunday 21 March'}.`;
    gnLine = n === 30 ? 'Sun 31 Jan · the day after you finish. Celebrate with a medal.' : 'Sun 31 Jan · day 31 of your challenge: it counts.';
    cdLine = n === 30 ? 'Sun 14 Mar · keep the habit going to a big race morning.' : 'Sun 14 Mar · day 73 of your challenge: it counts.';
  }

  const race = (img, name, line, meta, href, color) => `<tr><td style="padding:0 0 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0B0C;border-radius:18px;overflow:hidden"><tr><td><a href="${href}"><img src="${img}" width="536" alt="${name} poster" style="display:block;width:100%;height:auto;border:0"></a></td></tr><tr><td style="padding:18px 20px 22px;color:#F5F5F3"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:21px;line-height:1.1;text-transform:uppercase">${name}</div><div style="font-size:14px;color:${color};font-weight:800;margin:6px 0">${line}</div><div style="font-size:14px;color:#C4C4C9;margin-bottom:16px">${meta}</div>${btn(href, 'Register now', color, '#0B0B0C')}</td></tr></table></td></tr>`;

  const shareText = encodeURIComponent("I've joined the Chasers Challenge 2027: a free, virtual running challenge from 1 January, with a finisher medal for everyone who completes it." + (rem && joined ? ' Only ' + left + ' spots are left.' : '') + ' Join me: ' + SITE + '/challenges.html');

  const head = `<tr><td style="background:#0B0B0C;padding:22px 28px"><img src="${IMG}logo.png" width="120" alt="Chasers" style="display:block;border:0"></td></tr>`;
  const foot = `<tr><td style="background:#0B0B0C;padding:26px 28px;color:#A8A8AE;font-size:13px;line-height:1.6">
<b style="color:#F5F5F3;font-size:15px">Questions? We're on WhatsApp.</b><br>
<a href="${WHATSAPP}" style="color:#25D366;font-weight:800">Chat with Team Chasers</a> · or just reply to this email.<br><br>
<a href="${INSTAGRAM}" style="color:#F5F5F3">Instagram @chasersgroup</a> · <a href="${SITE}" style="color:#F5F5F3">chasersgroup.com</a><br>
Chasers Challenge 2027 is free and virtual. You got this email because you signed up at chasersgroup.com.</td></tr>`;
  const wrap = (inner, noHead) => `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@800;900&display=swap" rel="stylesheet"></head><body style="margin:0;padding:0;background:#EDEDEA"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EDEDEA"><tr><td align="center" style="padding:20px 10px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#F5F5F3;border-radius:20px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#0B0B0C">${noHead ? '' : head}${inner}${foot}</table></td></tr></table></body></html>`;

  if (kind === 'again') {
    return {
      subject: 'Your Chasers Challenge board link',
      html: wrap(`<tr><td style="padding:32px 28px"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:28px;line-height:1.05;text-transform:uppercase">Here's your board,<br>${first}.</div><div style="width:120px;height:6px;background:#E30613;border-radius:3px;margin:12px 0 4px"></div><p style="font-size:16px;line-height:1.55;color:#2A2A2E">You're signed up for <b>${esc_(ch)}</b>. Tap the button to open your board, then keep this email: the button is your private link.</p><p style="margin:24px 0">${btn(link, 'Open my board', '#E30613', '#ffffff')}</p><p style="margin:0 0 20px">${btn(WA_GROUP, 'Join the challenge WhatsApp group', '#25D366', '#0B0B0C')}</p><p style="font-size:15px;color:#2A2A2E">${when === 'Your board is live.' ? 'Keep chasing.' : when + ' Keep chasing.'}</p></td></tr>`)
    };
  }

  const inner = `
<tr><td style="padding:0"><img src="${IMG}banner-${c.type === 'weekly' ? 'w50' : c.n === 80 ? 'd80' : 'd30'}.jpg" width="600" alt="Chasers Challenge 2027: you're in. Show up. Keep chasing. ${esc_(ch)}." style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td style="background:#0B0B0C;padding:28px 28px 32px;color:#F5F5F3">
<div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:36px;line-height:1.02;text-transform:uppercase;margin:0">${rem ? `<span style="color:#E30613">${left0 > 1 ? left0 + ' days to go' : left0 === 1 ? '1 day to go' : 'Day 1 is today'}</span>,<br>${first}.` : `You're in,<br>${first}.`}</div>
<div style="width:140px;height:6px;background:#E30613;border-radius:3px;margin:12px 0 16px"></div>
${num ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px"><tr><td style="background:#ffffff;border-radius:10px;border-top:8px solid #E30613;padding:8px 22px 10px;text-align:center"><div style="font-size:11px;font-weight:800;letter-spacing:.14em;color:#5C5C62;text-transform:uppercase">Virtual bib</div><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;font-size:40px;line-height:1;color:#0B0B0C;letter-spacing:.02em">${bib_(num)}</div><div style="font-size:10px;font-weight:700;color:#5C5C62;letter-spacing:.06em;text-transform:uppercase;margin-top:2px">Chasers Challenge 2027</div></td></tr></table>` : ''}
<div style="font-size:17px;line-height:1.5;color:#D8D8DC">${rem ? `Your challenge is <b style="color:#fff">${esc_(ch)}</b>, and Day 1 is <b style="color:#fff">Friday 1 January</b>. Keep this email: your bib and your board link are here.` : `Day 1 is <b style="color:#fff">Friday 1 January</b>. ${when} Run it anywhere: your street, a park or a treadmill.`}</div>
<div style="margin-top:24px">${btn(link, 'Open my board', '#E30613', '#ffffff')}</div>
<div style="font-size:13px;color:#A8A8AE;margin-top:12px">This button is your private link. Keep this email, or bookmark your board.</div>
</td></tr>
<tr><td style="padding:24px 22px 8px"><div style="font-size:13px;font-weight:800;letter-spacing:.06em;color:#5C5C62;text-transform:uppercase;padding:0 6px 6px">Your challenge</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${stats}</tr></table>
<p style="font-size:15px;line-height:1.55;color:#2A2A2E;margin:12px 6px 0">${plan}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0 0"><tr><td style="padding:0 6px"><div style="background:#FFC23D;border-radius:14px;padding:14px 16px;color:#0B0B0C"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;font-size:20px;text-transform:uppercase;line-height:1.1">&#127941; Finish it, earn the medal</div><div style="font-size:15px;line-height:1.5;margin-top:6px">Complete your challenge and, once Team Chasers approves your finish, you earn the <b>Chasers finisher medal</b>.</div></div></td></tr></table>
${c.type === 'weekly' ? `<p style="font-size:15px;line-height:1.55;margin:10px 6px 0;background:#ffffff;border-radius:12px;padding:12px 14px"><b>Your Chasers T-shirt${tee ? ' (size ' + esc_(tee) + ')' : ''}</b> also comes with 50K Weeks. We'll share the details soon.</p>` : ''}
</td></tr>
${joined ? `<tr><td style="padding:18px 22px 0"><div style="background:#0B0B0C;border-radius:18px;padding:18px 16px 14px;color:#F5F5F3">
<div style="font-size:12px;font-weight:800;letter-spacing:.08em;color:#FF4D5A;text-transform:uppercase;padding:0 6px 8px">The pack so far · Chasers pulse</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="33%" style="padding:4px 6px;vertical-align:top"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;font-size:30px;line-height:1">${joined}<span style="font-size:15px;color:#A8A8AE">/${MAX_RUNNERS}</span></div><div style="font-size:12px;color:#C4C4C9;margin-top:4px">Chasers joined</div></td>
<td width="33%" style="padding:4px 6px;vertical-align:top"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;font-size:30px;line-height:1;color:${left <= 20 ? '#FF4D5A' : '#F5F5F3'}">${left}</div><div style="font-size:12px;color:#C4C4C9;margin-top:4px">spots left</div></td>
<td width="33%" style="padding:4px 6px;vertical-align:top"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;font-size:30px;line-height:1">${left0 > 0 ? left0 : 'Day ' + (1 - left0)}</div><div style="font-size:12px;color:#C4C4C9;margin-top:4px">${left0 > 0 ? 'days to Day 1' : 'of the challenge today'}</div></td>
</tr></table>
<div style="height:8px;border-radius:4px;background:#2A2A2E;margin:12px 6px 8px;overflow:hidden"><div style="height:8px;width:${Math.min(100, Math.round(joined / MAX_RUNNERS * 100))}%;background:#E30613;border-radius:4px"></div></div>
<div style="font-size:13px;color:#C4C4C9;padding:0 6px">Only ${MAX_RUNNERS} Chasers get in. Watch the live pulse on <a href="${link}" style="color:#fff;font-weight:700">your board</a>.</div>
</div></td></tr>` : ''}
<tr><td style="padding:22px 28px 6px"><div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:24px;text-transform:uppercase;margin-bottom:14px">How it works</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${step(1, 'Run and record on Strava', 'Use Strava, or any watch or app that syncs to it. Keep your activities visible to everyone.')}
${step(2, 'Tick it off on your board', c.type === 'weekly' ? 'Enter your km for each run, by 11:59 PM the next day.' : 'Tick each day you run, by 11:59 PM the next day.')}
${step(3, 'We check and approve', 'When the challenge ends, Team Chasers checks your Strava and approves finishers. Every approved finisher earns the Chasers finisher medal.')}
</table></td></tr>
<tr><td style="padding:14px 28px 10px"><div style="background:#ffffff;border-radius:18px;padding:22px">
<div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:22px;text-transform:uppercase;margin-bottom:6px">${rem ? 'Bring a friend: only ' + left + ' spot' + (left === 1 ? '' : 's') + ' left' : 'Before 1 January'}</div>
<p style="font-size:15px;line-height:1.55;color:#2A2A2E;margin:0 0 16px">${rem ? `${joined} of ${MAX_RUNNERS} Chasers are already in, and sign-ups close when all ${MAX_RUNNERS} spots are taken. Know someone who should run with you? It's free for them too.` : 'Every chase is easier with a crew. Two things to do today:'}</p>
${rem ? `<p style="margin:0 0 12px">${btn('https://wa.me/?text=' + shareText, 'Invite a friend', '#E30613', '#ffffff')}</p><p style="font-size:14px;color:#5C5C62;margin:0 0 18px">Opens WhatsApp with the challenge link ready to send. Or share <a href="${SITE}/challenges.html" style="color:#0B0B0C;font-weight:700">chasersgroup.com/challenges</a></p>` : ''}
<p style="margin:0 0 12px">${btn(WA_GROUP, 'Join the challenge WhatsApp group', '#25D366', '#0B0B0C')}</p>
<p style="font-size:14px;color:#5C5C62;margin:0 0 18px">Your challenge group: daily reminders, running buddies and race alerts.</p>
${rem ? '' : `<p style="margin:0 0 12px">${btn('https://wa.me/?text=' + shareText, 'Challenge a friend', '#0B0B0C', '#ffffff')}</p>
<p style="font-size:14px;color:#5C5C62;margin:0">Send the challenge to one friend. It's free for them too${joined ? `, but only ${left} spot${left === 1 ? '' : 's'} are left` : ''}.</p>`}
</div></td></tr>
<tr><td style="padding:22px 28px 4px"><div style="background:#0B0B0C;border-radius:18px;padding:24px 22px;color:#F5F5F3;text-align:center">
<div style="font-size:12px;font-weight:800;letter-spacing:.08em;color:#FF4D5A;text-transform:uppercase">Tell the world</div>
<div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;font-size:26px;line-height:1.05;text-transform:uppercase;margin:6px 0 14px">Your Challenge Accepted poster</div>
<a href="${posterLink}"><img src="${IMG}poster-sample.jpg" width="260" alt="Challenge Accepted poster template: add your photo, name and virtual bib" style="display:block;margin:0 auto;width:260px;max-width:80%;height:auto;border:0;border-radius:12px"></a>
<p style="font-size:15px;line-height:1.55;color:#D8D8DC;margin:16px 0 18px">Add your photo and your poster is ready for Instagram and WhatsApp, with your name${num ? ' and virtual bib' : ''} already on it. Post it, tag <b style="color:#fff">@chasersgroup</b> and use <b style="color:#fff">#ChasersChallenge2027</b>.</p>
${btn(posterLink, 'Make my poster', '#E30613', '#ffffff')}
</div></td></tr>
<tr><td style="padding:26px 28px 8px"><div style="font-size:13px;font-weight:800;letter-spacing:.06em;color:#E30613;text-transform:uppercase">Give your challenge a race day</div>
<div style="font-family:'League Spartan','Arial Black','Arial Bold',Gadget,Arial,sans-serif;font-weight:900;letter-spacing:-.01em;font-size:26px;line-height:1.05;text-transform:uppercase;margin:6px 0 16px">Two big mornings on your calendar</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${race(IMG + 'green-noida.jpg', 'Green Noida Half Marathon', gnLine, 'NPX Tower, Sector 153, Noida · 21K, 10.5K, 5K, 2K', GREEN_NOIDA, '#D4F213')}
${race(IMG + 'chase-delhi.jpg', 'Chase Delhi Half Marathon', cdLine, 'Dwarka, Delhi · 21K, 10K, 5K, 3K', CHASE_DELHI, '#FF8A00')}
</table></td></tr>
<tr><td style="padding:6px 28px 30px;font-size:16px;line-height:1.55;color:#2A2A2E">See you on the board, ${first}.<br><b>Keep chasing,<br>Team Chasers</b></td></tr>`;

  if (rem) return { subject: `${left0 > 1 ? left0 + ' days to go' : left0 === 1 ? '1 day to go' : 'Day 1 is today'}, ${nm || 'Chaser'}! Bib ${num ? bib_(num) : ''} · ${ch}`.replace('Bib  · ', ''), html: wrap(inner, true) };
  return { subject: `You're in, ${nm || 'Chaser'}! ${ch} starts Friday 1 January`, html: wrap(inner, true) };
}

/* ---------- countdown reminder, 28 Dec 2026: the welcome email's look with a countdown headline ---------- */
/** Builds the reminder for one runner: name, challenge, virtual bib, spots left, invite a friend, race cards. */
function buildReminder_(r, info) { return buildEmail_(r, 'reminder', info); }

/** Run by hand: sends the countdown reminder to everyone who signed up, once each.
 *  Stays inside Gmail's daily limit (keeps 10 for new sign-ups). If some are left,
 *  it schedules itself to carry on in 24 hours. Safe to run again: nobody gets it twice. */
function sendReminderEmails() {
  const KEY = 'reminder1_sent', props = PropertiesService.getScriptProperties();
  const done = JSON.parse(props.getProperty(KEY) || '{}');
  const sh = sheet_(), last = sh.getLastRow();
  if (last < 2) return;
  const joined = last - 1;
  let sent = 0, waiting = 0;
  for (let row = 2; row <= last; row++) {
    const r = rowObj_(sh, row);
    if (!r['Email'] || !r['Token'] || done[r['Token']]) continue;
    if (MailApp.getRemainingDailyQuota() <= 10) { waiting++; continue; }
    const m = buildReminder_(r, { num: row - 1, joined: joined });
    try {
      MailApp.sendEmail({ to: r['Email'], subject: m.subject, htmlBody: m.html, name: 'Chasers Group', replyTo: REPLY_TO });
      done[r['Token']] = 1; sent++;
    } catch (x) { waiting++; }
  }
  props.setProperty(KEY, JSON.stringify(done));
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendReminderEmails').forEach(t => ScriptApp.deleteTrigger(t));
  if (waiting) ScriptApp.newTrigger('sendReminderEmails').timeBased().after(24 * 60 * 60 * 1000).create();
  Logger.log('Reminders sent now: ' + sent + ' · still waiting: ' + waiting + (waiting ? ' (will continue in 24 hours)' : ' · all done'));
}

/** Run by hand first: sends the real reminder for sheet row 2 (bib 001, Abhishek) to that runner's own email, marked [SAMPLE].
 *  It does not count as sent, so sendReminderEmails() still sends the real one later. */
function sendTestReminder() {
  const sh = sheet_(), r = rowObj_(sh, 2);
  const m = buildReminder_(r, { num: 1, joined: sh.getLastRow() - 1 });
  MailApp.sendEmail({ to: r['Email'], subject: '[SAMPLE] ' + m.subject, htmlBody: m.html, name: 'Chasers Group', replyTo: REPLY_TO });
}

function sendEmail_(sh, row, kind) {
  const r = rowObj_(sh, row);
  if (MailApp.getRemainingDailyQuota() < 1) { sh.getRange(row, C['Email sent']).setValue('Pending'); return false; }
  const m = buildEmail_(r, kind, { num: row - 1, joined: sh.getLastRow() - 1 });
  try {
    MailApp.sendEmail({ to: r['Email'], subject: m.subject, htmlBody: m.html, name: 'Chasers Group', replyTo: REPLY_TO });
    if (kind === 'welcome') sh.getRange(row, C['Email sent']).setValue('Yes');
    return true;
  } catch (x) {
    sh.getRange(row, C['Email sent']).setValue('Failed: ' + String(x.message || x).slice(0, 80));
    return false;
  }
}

/** Run this by hand to see the three welcome emails in the groupchasers inbox. */
function sendTestEmails() {
  Object.keys(CHALLENGES).forEach(ch => {
    const m = buildEmail_({ Name: 'Test Chaser', Challenge: ch, Token: '0'.repeat(32), 'T-shirt': 'M', Email: REPLY_TO }, 'welcome', { num: 37, joined: 37 });
    MailApp.sendEmail({ to: REPLY_TO, subject: '[TEST] ' + m.subject, htmlBody: m.html, name: 'Chasers Group', replyTo: REPLY_TO });
  });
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

/* ---------- app login: email + last 4 digits of the contact number ---------- */
// No email is sent, so the daily email limit does not matter. Wrong tries are limited per email.
function login_(b) {
  const email = txt_(b.email, 160).toLowerCase();
  const last4 = String(b.last4 || '').replace(/\D/g, '');
  const NO = { ok: false, error: 'That email and number don\'t match a sign-up. Check both and try again.' };
  if (!EMAIL_RE.test(email) || last4.length !== 4) return NO;
  const cache = CacheService.getScriptCache(), key = 'login_' + Utilities.base64EncodeWebSafe(email).slice(0, 200);
  const tries = Number(cache.get(key) || 0);
  if (tries >= 5) return { ok: false, error: 'Too many tries. Please wait an hour, or message us on WhatsApp.' };
  const sh = sheet_();
  const row = findRow_(sh, C['Email'], email);
  if (row) {
    const r = rowObj_(sh, row);
    const digits = String(r['WhatsApp'] || '').replace(/\D/g, '');
    if (digits.length >= 4 && digits.slice(-4) === last4 && r['Token']) {
      cache.remove(key);
      return { ok: true, t: String(r['Token']) };
    }
  }
  cache.put(key, String(tries + 1), 3600);
  return NO;
}

/* ---------- who uses the app: one line per runner in the "App logins" tab ---------- */
const APP_HEAD = ['First login', 'Last opened', 'Bib', 'Name', 'Email', 'Challenge', 'Times opened', 'On home screen'];
function appSeen_(r, row, opened, homeScreen) {
  // Never let this list stop or slow down a runner's board: written at most once in 10 minutes per runner, and skipped when the sheet is busy.
  try {
    const cache = CacheService.getScriptCache(), ck = 'seen_' + row + (homeScreen ? 'h' : '');
    if (cache.get(ck)) return;
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(300)) return;
    cache.put(ck, '1', 600);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sh = ss.getSheetByName(APP_TAB);
      if (!sh) {
        sh = ss.insertSheet(APP_TAB, ss.getSheets().length);
        sh.getRange(1, 1, 1, APP_HEAD.length).setValues([APP_HEAD]).setFontWeight('bold');
        sh.getRange(1, 10).setFormula('="Runners in the app: "&COUNTA(E2:E)').setFontWeight('bold');
        sh.setFrozenRows(1);
      }
      const now = new Date(), at = findRow_(sh, 5, r['Email']);
      if (at) {
        const old = sh.getRange(at, 1, 1, APP_HEAD.length).getValues()[0];
        sh.getRange(at, 2).setValue(now);
        if (opened) sh.getRange(at, 7).setValue((Number(old[6]) || 0) + 1);
        if (homeScreen && old[7] !== 'Yes') sh.getRange(at, 8).setValue('Yes');
      } else {
        sh.appendRow([now, now, bib_(row - 1), r['Name'], r['Email'], r['Challenge'], opened ? 1 : 0, homeScreen ? 'Yes' : '']);
      }
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
  } catch (x) {}
}

/* ---------- phones that opened the app link: one line per phone, with the name and number if they gave them ---------- */
const PHONE_HEAD = ['First opened', 'Last opened', 'Phone', 'On home screen', 'Days used', 'Random ID', 'Name', 'Contact number'];
function phoneSeen_(id, os, homeScreen, name, contact) {
  if (!/^[a-f0-9]{16}$/.test(String(id || ''))) return { ok: false };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false };
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName('App phones');
    if (!sh) {
      sh = ss.insertSheet('App phones', ss.getSheets().length);
      sh.setFrozenRows(1);
    }
    if (sh.getRange(1, 8).getValue() !== PHONE_HEAD[7]) {
      sh.getRange(1, 1, 1, PHONE_HEAD.length).setValues([PHONE_HEAD]).setFontWeight('bold');
      sh.getRange(1, 9).setValue('');
      sh.getRange(1, 10).setFormula('="Phones that opened the link: "&COUNTA(F2:F)').setFontWeight('bold');
      sh.getRange(1, 11).setFormula('="Saved to home screen: "&COUNTIF(D2:D,"Yes")').setFontWeight('bold');
      sh.getRange(1, 12).setFormula('="Gave their name: "&COUNTA(G2:G)').setFontWeight('bold');
    }
    const nm = safe_(txt_(name, 40).replace(/[<>]/g, ''));
    const tel = /^[6-9]\d{9}$/.test(String(contact || '')) ? String(contact) : '';
    const now = new Date(), at = findRow_(sh, 6, 'p' + id);
    if (at) {
      const old = sh.getRange(at, 1, 1, PHONE_HEAD.length).getValues()[0];
      const day = d => Utilities.formatDate(new Date(d), 'Asia/Kolkata', 'yyyy-MM-dd');
      if (day(old[1]) !== day(now)) sh.getRange(at, 5).setValue((Number(old[4]) || 0) + 1);
      sh.getRange(at, 2).setValue(now);
      if (homeScreen) sh.getRange(at, 4).setValue('Yes');
      if (nm) sh.getRange(at, 7).setValue(nm);
      if (tel) sh.getRange(at, 8).setValue(tel);
    } else if (sh.getLastRow() < 5000) {
      sh.appendRow([now, now, ['iPhone', 'Android'].indexOf(os) < 0 ? 'Other' : os, homeScreen ? 'Yes' : '', 1, 'p' + id].concat(nm || tel ? [nm, tel] : []));
    }
    SpreadsheetApp.flush();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- My Results in the app: one line per phone, with the runner's name once they tap "This is me" ---------- */
const RES_TAB = 'Results check';
const RES_RACES = { gn1: 'Green Noida HM, Ed. 1', c10k1: 'Chase 10K Noida, Ed. 1', c10k2: 'Chase 10K Noida, Ed. 2' }; // add new races here
const RES_HEAD = ['First checked', 'Last checked', 'Runner (tapped "This is me")', 'Race', 'Past bib', 'Name given in the app', 'Contact number', 'Phone', 'Days checked', 'Random ID'];
function resultsSeen_(b) {
  if (!/^[a-f0-9]{16}$/.test(String(b.d || ''))) return { ok: false };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false };
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet(), id = 'p' + b.d, now = new Date();
    let sh = ss.getSheetByName(RES_TAB);
    if (!sh) {
      sh = ss.insertSheet(RES_TAB, ss.getSheets().length);
      sh.getRange(1, 1, 1, RES_HEAD.length).setValues([RES_HEAD]).setFontWeight('bold');
      sh.getRange(1, 12).setFormula('="Phones that checked results: "&COUNTA(J2:J)').setFontWeight('bold');
      sh.getRange(1, 13).setFormula('="Runners we can name: "&COUNTIF(C2:C,"?*")').setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    const t = (v, max) => safe_(txt_(v, max).replace(/[<>]/g, ''));
    const me = [t(b.n, 60), t(RES_RACES[b.r] || b.r, 40), t(b.b, 12)], known = me[0] || me[2];
    // the name and number this phone gave on its first visit
    const ph = ss.getSheetByName('App phones'), pr = ph ? findRow_(ph, 6, id) : 0;
    const gave = pr ? ph.getRange(pr, 7, 1, 2).getValues()[0] : ['', ''];
    const os = ['iPhone', 'Android'].indexOf(b.os) < 0 ? 'Other' : b.os;
    const at = findRow_(sh, 10, id);
    if (at) {
      const old = sh.getRange(at, 1, 1, RES_HEAD.length).getValues()[0];
      const day = d => Utilities.formatDate(new Date(d), 'Asia/Kolkata', 'yyyy-MM-dd');
      const n = (Number(old[8]) || 0) + (day(old[1]) !== day(now) ? 1 : 0);
      sh.getRange(at, 2).setValue(now);
      if (known) sh.getRange(at, 3, 1, 3).setValues([me]);
      if (gave[0] || gave[1]) sh.getRange(at, 6, 1, 2).setValues([[safe_(String(gave[0])), gave[1]]]);
      sh.getRange(at, 9).setValue(n);
    } else if (sh.getLastRow() < 5000) {
      sh.appendRow([now, now].concat(me, [safe_(String(gave[0])), gave[1], os, 1, id]));
    }
    SpreadsheetApp.flush();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- board ---------- */
function board_(t, app, homeScreen) {
  if (!/^[a-f0-9]{32}$/.test(String(t || ''))) return { ok: false, error: 'This board link is not valid.' };
  const sh = sheet_();
  const row = findRow_(sh, C['Token'], t);
  if (!row) return { ok: false, error: 'This board link is not valid.' };
  const r = rowObj_(sh, row);
  if (app) appSeen_(r, row, true, homeScreen);
  let data = {};
  try { data = JSON.parse(r['Data'] || '{}'); } catch (x) {}
  return {
    ok: true, name: String(r['Name']).replace(/^'/, ''), challenge: r['Challenge'],
    strava: String(r['Strava']).replace(/^'/, ''), approved: String(r['Approved'] || ''), bib: bib_(row - 1), group: WA_GROUP,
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

/* ---------- group stats (no names: counts only) ---------- */
function stats_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('stats');
  if (hit) return JSON.parse(hit);
  const sh = sheet_();
  const last = sh.getLastRow();
  const rows = last < 2 ? [] : sh.getRange(2, 1, last - 1, HEAD.length).getValues();
  const t = todayIdx_();
  const by = {};
  Object.keys(CHALLENGES).forEach(k => by[k] = { joined: 0, ontrack: 0, late: 0, missed: 0, dropped: 0, finished: 0 });
  const perDay = {};
  let ranToday = 0;
  rows.forEach(v => {
    const ch = CHALLENGES[v[C['Challenge'] - 1]];
    if (!ch) return;
    const g = by[v[C['Challenge'] - 1]];
    g.joined++;
    let d = {};
    try { d = JSON.parse(v[C['Data'] - 1] || '{}'); } catch (x) {}
    Object.keys(d).forEach(k => { if (+d[k] > 0) perDay[k] = (perDay[k] || 0) + 1; });
    if (d[t] > 0) ranToday++;
    if (t < 0) return;
    const logged = i => +d[i] > 0;
    const recent = [t, t - 1, t - 2].some(logged);
    if (ch.type === 'daily') {
      let missed = false; // a day that can no longer be ticked (older than yesterday) with no run
      for (let i = 0; i <= t - 2 && i < ch.n; i++) if (!logged(i)) { missed = true; break; }
      if (t >= ch.n + 1) { if (!missed) g.finished++; else g.missed++; return; }
      if (missed) { recent ? g.missed++ : g.dropped++; return; }
      if (t - 1 >= 0 && t - 1 < ch.n && !logged(t - 1)) g.late++; else g.ontrack++;
    } else {
      const blocks = [{ s: 0, e: 2, km: 20, days: 3 }];
      for (let k = 1; k <= 10; k++) blocks.push({ s: 3 + 7 * (k - 1), e: 9 + 7 * (k - 1), km: 50, days: 5 });
      const sum = b => { let km = 0, days = 0; for (let i = b.s; i <= b.e; i++) { const x = +d[i] || 0; km += x; if (x >= 2) days++; } return { km, days }; };
      const short = blocks.some(b => t > b.e + 1 && (sum(b).km < b.km || sum(b).days < b.days));
      if (t > 73) { if (!short) g.finished++; else g.missed++; return; }
      if (short) { recent ? g.missed++ : g.dropped++; return; }
      const closing = blocks.find(b => t === b.e + 1); // last week's Sunday can still be logged today
      if (closing && (sum(closing).km < closing.km || sum(closing).days < closing.days)) { g.late++; return; }
      const cur = blocks.find(b => t >= b.s && t <= b.e) || blocks[blocks.length - 1];
      const len = cur.e - cur.s + 1, done = Math.min(len, t - cur.s); // full days gone in this block
      const pace = cur.km * done / len;
      if (sum(cur).km + 10 < pace) g.late++; else g.ontrack++;
    }
  });
  const series = [];
  for (let i = Math.max(0, t - 13); i <= Math.min(t, 79); i++) series.push([i, perDay[i] || 0]);
  const joined = rows.length;
  const out = { ok: true, today: t, max: MAX_RUNNERS, joined: joined, spotsLeft: Math.max(0, MAX_RUNNERS - joined), ranToday: ranToday, by: by, series: series };
  try { cache.put('stats', JSON.stringify(out), 300); } catch (x) {}
  return out;
}
