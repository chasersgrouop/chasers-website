/* Chasers pulse: live group numbers for the challenge (counts only, no names).
   CGPulse.render(el, stats, {mine:'Daily 3K · 80 days', me:'ontrack'|'late'|'missed'|null})
   CGPulse.load(api) -> Promise<stats> */
(function () {
  var NAMES = ['Daily 3K · 30 days', 'Daily 3K · 80 days', '50K Weeks'];
  var LINE = { ontrack: '#E30613', late: '#F2A0A6', missed: '#0B0B0C', dropped: '#B3B3B3', finished: '#5C5C62' };
  var SEG = [
    ['ontrack', 'On track', '#1D9E75'],
    ['late', 'Running late', '#EF9F27'],
    ['missed', 'Missed a day', '#E24B4A'],
    ['dropped', 'Dropped out', '#B3B3B3'],
    ['finished', 'Finished', '#0B0B0C']
  ];
  var START = Date.UTC(2027, 0, 1);
  function day(i) { return new Date(START + i * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }); }
  function n(x) { return Number(x || 0).toLocaleString('en-IN'); }
  var TH = {};
  function tile(label, big, sub, bar) {
    return '<div style="flex:1 1 150px;' + (TH.line ? 'border:2px solid #0b0b0c26;background:#0b0b0c08;border-radius:22px;padding:18px 20px' : 'background:#F5F5F3;border-radius:16px;padding:16px 18px') + '">' +
      '<p style="margin:0;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#5C5C62">' + label + '</p>' +
      '<div style="font-family:' + TH.font + ';font-weight:' + TH.w + ';font-size:36px;line-height:1;margin-top:6px;letter-spacing:-.03em">' + big + '</div>' +
      (bar != null ? '<div style="height:8px;border-radius:4px;background:#E4E4E2;margin-top:10px;overflow:hidden"><i style="display:block;height:100%;width:' + bar + '%;background:#E30613"></i></div>' : '') +
      (sub ? '<p style="margin:8px 0 0;font-size:13px;color:#5C5C62">' + sub + '</p>' : '') + '</div>';
  }
  function render(el, s, o) {
    o = o || {};
    TH = o.theme === 'line' ? { line: true, font: "'Plus Jakarta Sans',system-ui,sans-serif", w: 800 } : { font: "'Plus Jakarta Sans',system-ui,sans-serif", w: 800 };
    var col = function (k) { return TH.line ? LINE[k[0]] : k[2]; };
    if (!el || !s || !s.ok || typeof s.joined !== 'number') { if (el) el.hidden = true; return; }
    el.hidden = false;
    var t = s.today, started = t >= 0;
    var pct = Math.min(100, Math.round(s.joined / s.max * 100));
    var h = '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px">' +
      (TH.line ? '<h2 class="cc-h cc-h--l" style="margin:0">Chasers <span class="cc-u">pulse.</span></h2>' : '<h2 style="margin:0;font-family:\'Plus Jakarta Sans\',sans-serif;font-weight:900;text-transform:uppercase;letter-spacing:-.02em;font-size:30px">Chasers <span class="cg-stripe">pulse</span></h2>') +
      '<p style="margin:0;font-size:13px;color:#5C5C62">Live from every Chaser\'s board · no names shown</p></div>';
    if (o.line) h += '<p style="margin:14px 0 0;font-size:17px;font-weight:700;line-height:1.45">' + o.line + '</p>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">' +
      tile('Chasers joined', n(s.joined) + '<span style="font-size:.5em;color:#8A8A90">/' + s.max + '</span>', null, pct) +
      tile('Spots left', n(s.spotsLeft), s.spotsLeft ? 'Only ' + s.max + ' Chasers in this challenge' : 'All spots taken') +
      (started ? tile('Ran today', n(s.ranToday), 'logged a run on ' + day(t)) : tile('Starts in', -t + ' day' + (t < -1 ? 's' : ''), 'Friday 1 January')) +
      '</div>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px">';
    var order = NAMES.slice();
    if (o.mine && order.indexOf(o.mine) > -1) { order.splice(order.indexOf(o.mine), 1); order.unshift(o.mine); }
    order.forEach(function (name) {
      var g = (s.by && s.by[name]) || {};
      var j = g.joined || 0, me = name === o.mine;
      h += '<div style="flex:1 1 260px;border:' + (me ? '2px solid #0B0B0C' : (TH.line ? '2px solid #0b0b0c26' : '1.5px solid #E4E4E2')) + ';border-radius:' + (TH.line ? 22 : 16) + 'px;padding:16px 18px;background:' + (TH.line ? '#ffffffb3' : '#fff') + '">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:16px">' + name + (me ? ' <span style="font-size:11px;font-weight:800;background:#0B0B0C;color:#fff;border-radius:999px;padding:3px 8px;vertical-align:2px">YOURS</span>' : '') + '</b><span style="font-size:14px;color:#5C5C62">' + n(j) + ' joined</span></div>';
      var tot = SEG.reduce(function (a, k) { return a + (g[k[0]] || 0); }, 0);
      if (started && tot) {
        h += '<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin:12px 0 10px;background:#EDEDEA">';
        SEG.forEach(function (k) { var v = g[k[0]] || 0; if (v) h += '<i title="' + k[1] + ': ' + v + '" style="display:block;width:' + (v / tot * 100) + '%;background:' + col(k) + '"></i>'; });
        h += '</div><div style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:#2A2A2E">';
        SEG.forEach(function (k) { var v = g[k[0]] || 0; if (v || k[0] !== 'finished') h += '<span style="display:inline-flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:' + col(k) + '"></i>' + k[1] + ' <b>' + v + '</b></span>'; });
        h += '</div>';
      } else {
        h += '<p style="margin:10px 0 0;font-size:13px;color:#5C5C62">' + (started ? 'No runs logged yet.' : 'Progress shows from 1 January.') + '</p>';
      }
      h += '</div>';
    });
    h += '</div>';
    var ser = (s.series || []).filter(function (x) { return x[0] >= 0; });
    if ((el.clientWidth || 999) < 560) ser = ser.slice(-7);
    if (started && ser.length) {
      var mx = Math.max.apply(null, ser.map(function (x) { return x[1]; }).concat([1]));
      h += '<p style="margin:20px 0 8px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#5C5C62">Chasers who ran each day</p>' +
        '<div style="display:flex;align-items:flex-end;gap:4px;height:110px">';
      ser.forEach(function (x, i) {
        var last = i === ser.length - 1;
        h += '<div style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end">' +
          '<span style="font-size:11px;font-weight:800;color:#2A2A2E">' + x[1] + '</span>' +
          '<i style="display:block;width:100%;max-width:34px;border-radius:5px 5px 2px 2px;height:' + Math.max(3, x[1] / mx * 72) + 'px;background:' + (last ? '#E30613' : '#0B0B0C') + '"></i>' +
          '<span style="font-size:10px;color:#5C5C62;white-space:nowrap">' + (last ? 'Today' : day(x[0]).split(' ')[0]) + '</span></div>';
      });
      h += '</div>';
    }
    el.innerHTML = h;
  }
  function load(api) {
    return fetch(api + '?action=stats').then(function (r) { return r.json(); });
  }
  window.CGPulse = { render: render, load: load };
})();
