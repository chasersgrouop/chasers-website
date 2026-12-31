/* Chasers Captain: a helper who stands on the page and answers "How can I help you?" with quick options. */
(function () {
  var IMG = window.CG_CAPTAIN_IMG || '/assets/brand/chasers-captain.png';
  var HEAD = '/assets/brand/chasers-captain-head.png';
  var WA = 'https://wa.me/message/7CLF2CGXNVAXG1';
  var GN = 'https://registrations.indiarunning.com/greennoidahalfmarathon20-52434';
  var CD = 'https://registrations.indiarunning.com/chasedelhihalfmarathon2027-20236';

  var css = document.createElement('style');
  css.textContent =
    '#cap{position:fixed;left:16px;bottom:96px;z-index:60;font-family:"Plus Jakarta Sans",Inter,system-ui,sans-serif}' +
    '#cap .fig{all:unset;cursor:pointer;display:block;width:84px;height:144px;position:relative;filter:drop-shadow(0 10px 18px rgba(20,26,38,.28));transition:transform .25s}' +
    '#cap .fig:hover{transform:translateY(-4px) scale(1.04)}' +
    '#cap .fig img{width:100%;height:100%;object-fit:contain;object-position:bottom}' +
    '#cap .tease{position:absolute;left:78px;bottom:96px;white-space:nowrap;background:#141A26;color:#fff;font-size:13px;font-weight:700;padding:8px 12px;border-radius:14px 14px 14px 4px;box-shadow:0 10px 24px rgba(20,26,38,.25);opacity:0;transform:translateY(6px);transition:all .35s;pointer-events:none}' +
    '#cap.hi .tease{opacity:1;transform:none}' +
    '#cap .box{position:absolute;left:0;bottom:152px;width:min(340px,calc(100vw - 32px));background:#fff;border:1px solid #E6E8EC;border-radius:20px;box-shadow:0 24px 60px rgba(20,26,38,.22);overflow:hidden;opacity:0;transform:translateY(12px) scale(.97);transform-origin:bottom left;pointer-events:none;transition:all .3s cubic-bezier(.2,.8,.2,1)}' +
    '#cap.open .box{opacity:1;transform:none;pointer-events:auto}' +
    '#cap.open .tease{opacity:0}' +
    '#cap .hd{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;background:#141A26;color:#fff}' +
    '#cap .hd img{width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:center 20%;background:#fff}' +
    '#cap .hd b{display:block;font-size:15px}#cap .hd small{display:block;font-size:12px;color:#B9BDC7}' +
    '#cap .x{all:unset;cursor:pointer;margin-left:auto;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.12);font-size:16px}' +
    '#cap .body{padding:14px;max-height:min(56vh,420px);overflow:auto}' +
    '#cap .msg{background:#F3F4F6;border-radius:14px 14px 14px 4px;padding:10px 12px;font-size:14px;line-height:1.45;color:#141A26;margin-bottom:10px}' +
    '#cap .msg a{color:#B3262F;font-weight:700}' +
    '#cap .me{background:#141A26;color:#fff;border-radius:14px 14px 4px 14px;margin-left:auto;width:max-content;max-width:85%}' +
    '#cap .opts{display:flex;flex-wrap:wrap;gap:6px}' +
    '#cap .opts button,#cap .opts a{all:unset;cursor:pointer;font-size:13px;font-weight:700;padding:8px 12px;border-radius:999px;border:1.5px solid #141A26;color:#141A26}' +
    '#cap .opts button:hover,#cap .opts a:hover{background:#141A26;color:#fff}' +
    '#cap .opts .wa{border-color:#25D366;color:#128C4A}#cap .opts .wa:hover{background:#25D366;color:#fff}' +
    '@keyframes capbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}' +
    '@media (max-width:640px){#cap{left:8px;bottom:92px}#cap .fig{width:58px;height:100px}#cap .tease{left:54px;bottom:66px;font-size:12px}#cap .box{bottom:108px}}' +
    '@media (prefers-reduced-motion:reduce){#cap .fig{animation:none}}' +
    '#cap{--range:210px}#cap.live{animation:cappatrol 16s ease-in-out infinite}' +
    '#cap .cw{position:relative;display:block;width:100%;height:100%;transform-origin:50% 100%}' +
    '#cap .cw img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:bottom}' +
    '#cap .tl{transform-origin:36% 16%;animation:capflap .38s ease-in-out infinite alternate}' +
    '#cap.live .cw{animation:capstep .42s ease-in-out infinite alternate,capface 16s steps(1) infinite}' +
    '#cap .fig{opacity:0;animation:none}#cap.in .fig{animation:capin 1.1s cubic-bezier(.2,1.3,.4,1) forwards}#cap.live .fig{opacity:1;animation:none}' +
    '@keyframes capin{0%{opacity:0;transform:translateX(-260px) rotate(-30deg) scale(.4)}55%{opacity:1;transform:translateX(18px) rotate(8deg) scale(1.12)}75%{transform:translateX(-6px) rotate(-3deg) scale(.97)}100%{opacity:1;transform:none}}' +
    '@keyframes capflap{from{rotate:-7deg}to{rotate:10deg}}' +
    '#cap .burst{position:absolute;left:42px;bottom:60px;width:0;height:0;pointer-events:none}' +
    '#cap .burst i{position:absolute;left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;border:5px solid transparent;background:conic-gradient(#2E7D1F,#0B78A8,#FFD54A,#C85A00,#B3262F,#2E7D1F) border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:0;transform:scale(.2)}' +
    '#cap .burst i+i{border-width:3px}' +
    '#cap .burst b{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:3px;opacity:0}' +
    '#cap.in .burst i{animation:capring .9s ease-out .45s forwards}#cap.in .burst i+i{animation-delay:.6s}' +
    '#cap.in .burst b{animation:capspark .9s ease-out .5s forwards}' +
    '@keyframes capring{0%{opacity:1;transform:scale(.2)}100%{opacity:0;transform:scale(2.2)}}' +
    '@keyframes capspark{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(200deg)}}' +
    '#cap.open,#cap.open .cw,#cap:hover,#cap:hover .cw{animation-play-state:paused}' +
    '@keyframes cappatrol{0%{transform:translateX(0)}42%{transform:translateX(var(--range))}50%{transform:translateX(var(--range)) translateY(-14px)}54%{transform:translateX(var(--range))}92%{transform:translateX(0)}96%{transform:translateY(-14px)}100%{transform:translateX(0)}}' +
    '@keyframes capstep{from{rotate:-4deg;translate:0 0}to{rotate:4deg;translate:0 -4px}}' +
    '@keyframes capface{0%{scale:1 1}50%{scale:-1 1}100%{scale:1 1}}' +
    '@media (max-width:640px){#cap{--range:150px}}' +
    '@media (prefers-reduced-motion:reduce){#cap,#cap .cw,#cap .tl,#cap .fig{animation:none!important;opacity:1!important}}';
  document.head.appendChild(css);

  var root = document.createElement('div');
  root.id = 'cap';
  root.innerHTML =
    '<div class="box" role="dialog" aria-label="Chasers Captain">' +
      '<div class="hd"><img src="' + HEAD + '" alt=""><div><b>Chasers Captain</b><small>Usually helps in seconds</small></div><button class="x" type="button" aria-label="Close">×</button></div>' +
      '<div class="body" id="capbody"></div>' +
    '</div>' +
    '<span class="tease">Need help, Chaser? 👋</span>' +
    '<span class="burst" aria-hidden="true"><i></i><i></i><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b></span>' +
    '<button class="fig" type="button" aria-label="Ask Chasers Captain"><span class="cw"><img class="tl" src="/assets/brand/chasers-captain-tail.png" alt=""><img class="bd" src="/assets/brand/chasers-captain-body.png" alt="Chasers Captain"></span></button>';
  document.body.appendChild(root);

  var body = root.querySelector('#capbody');
  function say(html, me) {
    var d = document.createElement('div');
    d.className = 'msg' + (me ? ' me' : '');
    d.innerHTML = html;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }
  var A = {
    register: { q: 'I want to register', a: 'Entries are open for two races, up to 40% off:<br>🌿 <b>Green Noida Half Marathon</b>, Sun 31 Jan 2027: <a href="' + GN + '">Register →</a><br>🧡 <b>Chase Delhi Half Marathon</b>, Sun 14 Mar 2027: <a href="' + CD + '">Register →</a>' },
    races: { q: 'Race dates and venues', a: '<b>Green Noida HM</b>: Sun 31 Jan 2027, 5:30 AM, NPX Tower, Sector 153, Noida. 21.1K, 10.5K, 5K, 2K. <a href="/green-noida-half-marathon.html">Race page</a><br><br><b>Chase Delhi HM</b>: Sun 14 Mar 2027, Dwarka, Delhi. 21.1K, 10K, 5K, 3K. <a href="/chase-delhi-half-marathon.html">Race page</a>' },
    included: { q: "What's included?", a: 'A dry-fit race T-shirt, a chip-timed run, a finisher medal, race photos, refreshments, and Zumba and entertainment at the finish. Hydration and medical support run along the course.' },
    first: { q: "It's my first race", a: 'Perfect! Start with the <b>5K</b> or the <b>2K fun run</b> at Green Noida. There are pacers on the longer distances and a crowd cheering at the finish. <a href="/train/">Get a free training plan →</a>' },
    challenge: { q: 'The 1 Jan challenge', a: 'Run 3 km a day for 30 or 80 days, or 50 km a week all the way to Chase Delhi. It\'s free. <a href="/challenges.html">Take the challenge →</a>' },
    results: { q: 'Find my results', a: 'Search your name or bib number on the <a href="/results.html">Results page</a>. Every Chasers race you\'ve run shows up in one profile.' },
    poster: { q: 'Make my poster', a: 'Make your I AM CHASER poster in a minute: <a href="/poster/gnhm2/">Green Noida</a> · <a href="/poster/cdhm27/">Chase Delhi</a>' },
    business: { q: 'Partner or organise an event', a: 'Brands: <a href="/partners.html">partner with our races →</a><br>Companies, townships, causes: <a href="/event-management.html">we organise your event →</a>' }
  };
  function menu() {
    var o = document.createElement('div');
    o.className = 'opts';
    Object.keys(A).forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = A[k].q;
      b.onclick = function () { o.remove(); say(A[k].q, true); setTimeout(function () { say(A[k].a); say('Anything else?'); menu(); }, 350); };
      o.appendChild(b);
    });
    var w = document.createElement('a');
    w.className = 'wa'; w.href = WA; w.target = '_blank'; w.rel = 'noopener';
    w.textContent = 'Talk to the team on WhatsApp';
    o.appendChild(w);
    body.appendChild(o);
    body.scrollTop = body.scrollHeight;
  }
  var started = false;
  function open() {
    root.classList.add('open');
    if (!started) { started = true; say('Hi Chaser! 👋 I\'m <b>Chasers Captain</b>. How can I help you?'); menu(); }
  }
  root.querySelector('.fig').addEventListener('click', function () { root.classList.contains('open') ? root.classList.remove('open') : open(); });
  root.querySelector('.x').addEventListener('click', function () { root.classList.remove('open'); });
  var cols = ['#2E7D1F','#0B78A8','#FFD54A','#C85A00','#B3262F','#3B6B35','#0E747D','#FF5A5F'];
  [].forEach.call(root.querySelectorAll('.burst b'), function (b, i) {
    var ang = i / 8 * Math.PI * 2, r = 70 + (i % 3) * 16;
    b.style.background = cols[i]; b.style.setProperty('--x', Math.round(Math.cos(ang) * r) + 'px'); b.style.setProperty('--y', Math.round(Math.sin(ang) * r) + 'px');
  });
  function enter() {
    if (root.classList.contains('in')) return;
    root.classList.add('in');
    setTimeout(function () { root.classList.add('live'); root.classList.add('hi'); setTimeout(function () { root.classList.remove('hi'); }, 6000); }, 1300);
  }
  (function waitIntro() {
    var intro = document.getElementById('intro');
    if (intro && getComputedStyle(intro).display !== 'none') { setTimeout(waitIntro, 300); return; }
    setTimeout(enter, 600);
  })();
  setTimeout(enter, 9000);
})();
