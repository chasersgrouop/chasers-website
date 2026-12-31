/* Chasers Group: New Year greeting on every page. Shows until 7 Jan 2027 (IST), once per visit. */
(function () {
  var END = new Date('2027-01-08T00:00:00+05:30').getTime();
  if (Date.now() > END) return;
  var home = location.pathname === '/' || /\/index\.html$/.test(location.pathname);
  // Homepage: every visit. Other pages: once per visit.
  if (!home) { try { if (sessionStorage.getItem('cgNY27')) return; } catch (e) {} }
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function run() {
    var css = document.createElement('style');
    css.textContent =
      '#cgny{position:fixed;left:50%;top:14px;z-index:9999;transform:translate(-50%,-140%);transition:transform .7s cubic-bezier(.2,1.2,.3,1);' +
      'width:min(560px,calc(100% - 24px));background:#141A26;color:#fff;border-radius:20px;padding:16px 18px 16px 18px;' +
      'box-shadow:0 22px 60px rgba(10,14,22,.45);font-family:"Plus Jakarta Sans",Inter,system-ui,-apple-system,"Segoe UI",sans-serif;' +
      'display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;overflow:hidden}' +
      '#cgny.on{transform:translate(-50%,0)}' +
      '#cgny::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,#2E7D1F,#0B78A8,#C85A00,#B3262F,#A87A00)}' +
      '#cgny .yr{font-weight:800;font-size:30px;line-height:1;letter-spacing:-.03em;background:linear-gradient(90deg,#FFD54A,#FF6B76);-webkit-background-clip:text;background-clip:text;color:transparent}' +
      '#cgny b{display:block;font-size:17px;font-weight:800;letter-spacing:-.01em}' +
      '#cgny span{display:block;font-size:13.5px;color:#C9CDD6;margin-top:2px;line-height:1.35}' +
      '#cgny a{color:#fff;font-weight:800;text-decoration:underline;text-underline-offset:3px}' +
      '#cgny button{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.1);font-size:18px;line-height:1}' +
      '#cgny button:hover{background:rgba(255,255,255,.2)}' +
      '#cgnyc{position:fixed;inset:0;pointer-events:none;z-index:9998}' +
      '@media (max-width:480px){#cgny{grid-template-columns:1fr auto;padding:14px 14px 14px 16px}#cgny .yr{display:none}#cgny b{font-size:15.5px}}';
    document.head.appendChild(css);

    var box = document.createElement('div');
    box.id = 'cgny';
    box.setAttribute('role', 'status');
    box.innerHTML =
      '<div class="yr">2027</div>' +
      '<div><b>Happy New Year from the Chasers! 🎉</b>' +
      '<span>New year, new chase. Start strong with the <a href="/challenges.html">1 January challenge</a>.</span></div>' +
      '<button type="button" aria-label="Close">×</button>';
    document.body.appendChild(box);

    var close = function () {
      box.classList.remove('on');
      setTimeout(function () { box.remove(); }, 800);
    };
    box.querySelector('button').addEventListener('click', close);
    try { sessionStorage.setItem('cgNY27', '1'); } catch (e) {}

    setTimeout(function () { box.classList.add('on'); if (!calm) confetti(); }, 900);
    setTimeout(close, 9000);
  }

  function confetti() {
    var c = document.createElement('canvas');
    c.id = 'cgnyc';
    document.body.appendChild(c);
    var x = c.getContext('2d'), W, H, dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    var cols = ['#2E7D1F', '#0B78A8', '#C85A00', '#B3262F', '#A87A00', '#FFD54A', '#FFFFFF'];
    var P = [];
    for (var i = 0; i < 140; i++) {
      var a = Math.random() * Math.PI - Math.PI;
      var s = 6 + Math.random() * 9;
      P.push({ x: W / 2 + (Math.random() - .5) * 200, y: 70, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
        c: cols[i % cols.length] });
    }
    var t0 = performance.now();
    (function f(now) {
      var k = (now - t0) / 1000;
      x.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.vy += .25; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - k / 3.2);
        x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
      });
      if (k < 3.3) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  // On the homepage, wait for the opening graphic to finish first.
  function start() {
    var intro = document.getElementById('intro');
    if (intro && getComputedStyle(intro).display !== 'none') {
      var w = setInterval(function () { if (!document.getElementById('intro')) { clearInterval(w); run(); } }, 300);
      setTimeout(function () { clearInterval(w); if (!document.getElementById('cgny')) run(); }, 9000);
    } else run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
