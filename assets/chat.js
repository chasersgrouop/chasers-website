/* Chasers chat: bottom-right help box. Standard questions are answered instantly here;
   for anything else, a link opens WhatsApp to the Chasers team (8750011755).
   The Chasers Captain opens this same box, so there is one set of answers to keep up to date. */
(function () {
  var NUM = '918750011755';
  var GN = 'https://registrations.indiarunning.com/greennoidahalfmarathon20-52434';
  var CD = 'https://registrations.indiarunning.com/chasedelhihalfmarathon2027-20236';
  var BIZ = /event-management/.test(location.pathname);

  // Standard answers. Keep dates, prices and links in step with the race pages.
  var A = [
    { q: 'I want to register', a: 'Entries are open, up to 40% off:<br>🌿 <b>Green Noida Half Marathon</b>, Sun 31 Jan 2027: <a href="' + GN + '">Register →</a><br>🧡 <b>Chase Delhi Half Marathon</b>, Sun 14 Mar 2027: <a href="' + CD + '">Register →</a>' },
    { q: 'Race dates and venues', a: '<b>Green Noida HM</b>: Sun 31 Jan 2027, 5:30 AM, NPX Tower, Sector 153, Noida. 21.1K, 10.5K, 5K, 2K. <a href="/green-noida-half-marathon.html">Race page</a><br><br><b>Chase Delhi HM</b>: Sun 14 Mar 2027, 5:00 AM, Dwarka, Delhi. 21.1K, 10K, 5K, 3K. <a href="/chase-delhi-half-marathon.html">Race page</a>' },
    { q: 'Bib collection', a: '<b>Green Noida HM</b>: Sat 30 Jan 2027, 10 AM to 6 PM, at NPX Tower, Sector 153, Noida. Report by 5:15 AM on race morning.<br><br><b>Chase Delhi HM</b>: bib collection details come on WhatsApp and email in race week.' },
    { q: "What's included?", a: 'A dry-fit race T-shirt, a chip-timed run, a finisher medal, race photos, refreshments, and Zumba and entertainment at the finish. Hydration and medical support run along the course.' },
    { q: "It's my first race", a: 'Perfect! Start with the <b>5K</b> or the <b>2K fun run</b> at Green Noida. There are pacers on the longer distances and a crowd cheering at the finish. <a href="/train/">Get a free training plan →</a>' },
    { q: 'Group or corporate entry', a: 'Running as a company team? Use our <a href="/corporate-registration-gnhm-2/">corporate registration for Green Noida HM →</a><br>For a club or a big group, tap <b>Chat with us on WhatsApp</b> below and tell us how many runners.' },
    { q: 'The 1 Jan challenge', a: 'Run 3 km a day for 30 or 80 days, or 50 km a week all the way to Chase Delhi. It\'s free. <a href="/challenges.html">Take the challenge →</a>' },
    { q: 'Find my results', a: 'Search your name or bib number on the <a href="/results.html">Results page</a>. Every Chasers race you\'ve run shows up in one profile.' },
    { q: 'Make my poster', a: 'Make your I AM CHASER poster in a minute: <a href="/poster/gnhm2/">Green Noida</a> · <a href="/poster/cdhm27/">Chase Delhi</a>' },
    { q: 'Partner or organise an event', a: 'Brands: <a href="/partners.html">partner with our races →</a><br>Companies, townships, causes: <a href="/event-management.html">we organise your event →</a>' }
  ];
  // Inside the Chasers Group app: only questions about what the app does
  var STANDALONE = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  var APP = /^\/app\//.test(location.pathname) || (/^\/train\//.test(location.pathname) && (/[?&]from=app/.test(location.search) || STANDALONE));
  if (APP) A = [
    { q: 'How do I log in to the Challenge?', a: 'Tap <b>Chasers Challenge</b> on the app home. Enter the email you signed up with and the <b>last 4 digits of your contact number</b>, then tap <b>Open my board</b>. The app remembers you after that.' },
    { q: "I can't log in", a: 'Use the same email you signed up with, and the last 4 digits of the number you gave us. Changed your number? Tap <b>Changed your number? Get a login link by email</b> on the login screen. Still stuck? Chat with us on WhatsApp below.' },
    { q: 'How do I tick off a run?', a: 'Daily 3K: open your board and tap <b>I ran 3 km today</b>. Forgot yesterday? You can still tick it before midnight tonight. 50K Weeks: enter your km for the day.' },
    { q: 'Where are my past race results?', a: 'Tap <b>My Results</b> on the app home. Type your name or your bib number from any past Chasers race, then tap <b>This is me</b>. The app remembers you, so your results open straight away next time.' },
    { q: 'How does Pace Plus work?', a: '<b>Time &amp; pace</b>: enter a recent race time to see your predicted finish and your pace km by km. <b>Race plan</b>: pick your race and level for a week-by-week plan to race day.' },
    { q: 'Upcoming events', a: '🌿 <b>Green Noida Half Marathon</b>: Sun 31 Jan 2027, 5:30 AM, NPX Tower, Sector 153, Noida. 21.1K, 10.5K, 5K, 2K. <a href="' + GN + '" target="_blank" rel="noopener">Register ↗</a><br><br>🧡 <b>Chase Delhi Half Marathon</b>: Sun 14 Mar 2027, 5:00 AM, Dwarka, Delhi. 21.1K, 10K, 5K, 3K. <a href="' + CD + '" target="_blank" rel="noopener">Register ↗</a>' }
  ];
  if (BIZ) A = [
    { q: 'What events do you organise?', a: 'Corporate runs, township and RWA runs, cause runs, stadium runs and fitness days. We handle the route, permissions, timing, medals, T-shirts, crew and the race-day show.' },
    { q: 'How does it work?', a: 'Tell us the date, place and number of people. We send a plan and a quote, then run everything on the day. Tap <b>Chat with us on WhatsApp</b> below to start.' },
    { q: 'Sponsor a Chasers race', a: 'Put your brand in front of thousands of runners: <a href="/partners.html">see partner options →</a>' },
    { q: 'See our own races', a: '<a href="/#calendar">All Chasers races →</a>' }
  ];

  var css = document.createElement('style');
  css.textContent =
    '#cgchat{position:fixed;right:16px;bottom:24px;z-index:61;font-family:"Plus Jakarta Sans",Inter,system-ui,sans-serif}' +
    '#cgchat .btn{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;height:52px;padding:0 18px 0 14px;border-radius:999px;background:#141A26;color:#fff;font-weight:800;font-size:14.5px;box-shadow:0 10px 26px rgba(20,26,38,.28);transition:transform .2s;position:relative}' +
    '#cgchat .btn:hover{transform:translateY(-2px)}#cgchat .btn svg{flex:none}' +
    '#cgchat .dot{position:absolute;top:-3px;right:-3px;width:14px;height:14px;border-radius:50%;background:#25D366;border:2px solid #fff;animation:cgpulse 1.8s infinite}' +
    '@keyframes cgpulse{0%{box-shadow:0 0 0 0 rgba(37,211,102,.6)}70%{box-shadow:0 0 0 10px rgba(37,211,102,0)}100%{box-shadow:0 0 0 0 rgba(37,211,102,0)}}' +
    '#cgchat .pnl{position:absolute;right:0;bottom:64px;width:min(360px,calc(100vw - 24px));max-height:min(560px,calc(100vh - 170px));display:flex;flex-direction:column;background:#fff;border:1px solid #E6E8EC;border-radius:20px;box-shadow:0 24px 60px rgba(20,26,38,.22);overflow:hidden;opacity:0;transform:translateY(12px) scale(.97);transform-origin:bottom right;pointer-events:none;transition:all .3s cubic-bezier(.2,.8,.2,1)}' +
    '#cgchat.open .pnl{opacity:1;transform:none;pointer-events:auto}#cgchat.open .dot{display:none}' +
    '#cgchat .hd{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#141A26;color:#fff;flex:none}' +
    '#cgchat .hd img{width:40px;height:40px;border-radius:50%;background:#fff;object-fit:cover;object-position:top}' +
    '#cgchat .hd b{display:block;font-size:15px}#cgchat .hd small{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.85}' +
    '#cgchat .hd small i{width:7px;height:7px;border-radius:50%;background:#25D366}' +
    '#cgchat .x{all:unset;cursor:pointer;margin-left:auto;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.15);font-size:16px}' +
    '#cgchat .bd{padding:14px;overflow-y:auto;flex:1;background:#F6F7F9}' +
    '#cgchat .m{max-width:88%;background:#fff;border:1px solid #ECEEF1;border-radius:4px 14px 14px 14px;padding:9px 12px;font-size:14px;line-height:1.45;color:#141A26;margin-bottom:8px;animation:cgin .3s ease}' +
    '#cgchat .m.me{margin-left:auto;background:#141A26;color:#fff;border-color:#141A26;border-radius:14px 4px 14px 14px}' +
    '#cgchat .m a{color:#B3262F;font-weight:700}' +
    '@keyframes cgin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '#cgchat .opts{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}' +
    '#cgchat .opts button{all:unset;cursor:pointer;font-size:13px;font-weight:700;padding:7px 11px;border-radius:999px;background:#fff;color:#141A26;border:1px solid #D9DDE3}' +
    '#cgchat .opts button:hover{border-color:#141A26}' +
    '#cgchat .opts .ask{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:800;padding:7px 12px;border-radius:999px;background:#25D366;color:#fff;text-decoration:none}#cgchat .opts .ask svg{width:16px;height:16px}' +
    '#cgchat .frm{background:#fff;border:1px solid #ECEEF1;border-radius:14px;padding:12px;margin-top:4px;animation:cgin .3s ease}' +
    '#cgchat .frm p{margin:0 0 8px;font-size:13px;color:#5B6470}' +
    '#cgchat input,#cgchat textarea{width:100%;box-sizing:border-box;border:1px solid #D9DDE3;border-radius:12px;padding:10px 12px;font:500 14px inherit;font-family:inherit;margin-bottom:8px;background:#fff;color:#141A26}' +
    '#cgchat textarea{height:72px;resize:none}' +
    '#cgchat .send{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;height:44px;border-radius:999px;background:#25D366;color:#fff;font-weight:800;font-size:14.5px}' +
    '#cgchat .send:hover{background:#1EBE5B}' +
    '@media (max-width:640px){#cgchat{right:10px}#cgchat .btn{padding:0;width:54px;justify-content:center}#cgchat .btn span{display:none}}' +
    // in the app the Captain himself is the help button: small, full figure, with a speech bubble that folds away while scrolling
    (APP ? '#cgchat{pointer-events:none;right:8px;bottom:calc(10px + env(safe-area-inset-bottom))}' +
    '#cgchat .btn.cp{display:flex;align-items:flex-end;gap:7px;width:auto;height:auto;padding:0;background:none;box-shadow:none;border-radius:16px;pointer-events:none}' +
    '#cgchat .btn.cp:hover{transform:none}#cgchat .btn.cp:focus-visible{outline:3px solid #141A26;outline-offset:3px}' +
    '#cgchat .cp img{display:block;height:92px;width:auto;pointer-events:auto;filter:drop-shadow(0 5px 8px rgba(20,26,38,.28));transform-origin:50% 100%;animation:cpin .5s cubic-bezier(.2,1.4,.4,1) both,cphi 7s 2s ease-in-out infinite}' +
    '#cgchat .cp span.bb{display:block;position:relative;margin-bottom:46px;padding:9px 13px 10px;border-radius:14px 14px 3px 14px;background:#141A26;color:#fff;font-size:13.5px;line-height:1.2;font-weight:800;white-space:nowrap;pointer-events:auto;box-shadow:0 8px 20px rgba(20,26,38,.25);transition:opacity .2s,transform .2s;transform-origin:100% 100%}' +
    '#cgchat.mv .cp .bb,#cgchat.open .cp .bb{opacity:0;transform:scale(.7);pointer-events:none}' +
    '@keyframes cpin{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}@keyframes cphi{0%,8%,100%{transform:none}2%{transform:translateY(-7px) rotate(-3deg)}4%{transform:none}6%{transform:translateY(-4px) rotate(2deg)}}' +
    '@media (prefers-reduced-motion:reduce){#cgchat .cp img{animation:none}}' +
    '#cgchat .pnl{bottom:104px;max-height:min(560px,calc(100vh - 150px))}' : '');
  document.head.appendChild(css);

  var old = document.querySelector('.fab a[href*="wa.me"]');
  if (old) old.style.display = 'none';

  var waIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>';
  var chatIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></svg>';
  var root = document.createElement('div');
  root.id = 'cgchat';
  root.innerHTML =
    '<div class="pnl" role="dialog" aria-label="Chasers help">' +
      '<div class="hd"><img src="/assets/brand/chasers-captain-head.png" alt=""><div><b>Chasers Captain</b><small><i></i>Instant answers · team on WhatsApp</small></div><button class="x" type="button" aria-label="Close">×</button></div>' +
      '<div class="bd"></div>' +
    '</div>' +
    (APP ? '<button class="btn cp" type="button" aria-label="Need help? Ask the Chasers Captain"><span class="bb">Need help? Ask me!</span><img src="/assets/brand/chasers-captain-sm.png" alt="" width="58" height="92"></button>' :
    '<button class="btn" type="button" aria-label="Need help? Chat with us">' + chatIcon + '<span>Need help?</span><i class="dot"></i></button>');
  document.body.appendChild(root);
  var body = root.querySelector('.bd');

  // sit above any bar fixed to the bottom of the screen (Register bar etc.)
  function lift() {
    var h = 0;
    [].forEach.call(document.querySelectorAll('body *'), function (el) {
      if (el.closest && el.closest('#cgchat,#cap,#cgny,#cgnyc')) return;
      var cs = getComputedStyle(el);
      if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return;
      var r = el.getBoundingClientRect();
      if (r.width > innerWidth * 0.5 && r.bottom >= innerHeight - 40 && r.height < 160 && r.top > innerHeight * 0.5) h = Math.max(h, innerHeight - r.top);
    });
    root.style.bottom = (h ? h + 14 : 24) + 'px';
  }
  if (APP) {
    // the bubble shows for a few seconds, then folds away so it never sits on the text; on the app home it pops up again now and then
    var bt, hint = function (ms) { clearTimeout(bt); root.classList.toggle('mv', scrollY > 40); bt = setTimeout(function () { root.classList.add('mv'); }, ms); };
    var home = function () { return location.pathname.indexOf('/app/') === 0 && !location.hash; };
    hint(6000);
    addEventListener('popstate', function () { if (home()) hint(5000); });
    setInterval(function () { if (home() && !document.hidden && scrollY < 40 && !root.classList.contains('open')) hint(4500); }, 25000);
    addEventListener('scroll', function () { if (scrollY > 40) root.classList.add('mv'); }, { passive: true });
  }
  else { lift(); setTimeout(lift, 1500); addEventListener('resize', lift);
  var lt; addEventListener('scroll', function () { clearTimeout(lt); lt = setTimeout(lift, 250); }, { passive: true }); }

  function say(html, me) {
    var d = document.createElement('div');
    d.className = 'm' + (me ? ' me' : '');
    d.innerHTML = html;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }
  function menu() {
    var o = document.createElement('div');
    o.className = 'opts';
    A.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = it.q;
      b.onclick = function () { o.remove(); say(it.q, true); setTimeout(function () { say(it.a); say('Anything else?'); menu(); }, 350); };
      o.appendChild(b);
    });
    var ask = document.createElement('a');
    ask.className = 'ask'; ask.href = 'https://wa.me/' + NUM; ask.target = '_blank'; ask.rel = 'noopener';
    ask.innerHTML = waIcon + 'Chat with us on WhatsApp';
    o.appendChild(ask);
    body.appendChild(o);
    body.scrollTop = body.scrollHeight;
  }
  var started = false;
  function open() {
    root.classList.add('open');
    if (window.CGCaptainClose) window.CGCaptainClose();
    if (!started) { started = true; var nm = ''; try { nm = (localStorage.getItem('cgName') || '').split(/\s+/)[0].replace(/[<>&"]/g, '').slice(0, 18); } catch (e) {}
      say(APP ? 'Hi ' + (nm || 'Chaser') + '! 👋 I\'m <b>Chasers Captain</b>. How can I help you?' : 'Hi Chaser! 👋 Pick a question for an instant answer, or chat with our team on WhatsApp.'); menu(); }
  }
  function close() { root.classList.remove('open'); }
  root.querySelector('.btn').addEventListener('click', function () { root.classList.contains('open') ? close() : open(); });
  root.querySelector('.x').addEventListener('click', close);
  window.CGChat = { open: open, close: close };
})();
