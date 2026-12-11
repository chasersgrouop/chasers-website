import json, pathlib, re
d = json.load(open('/home/claude/cg/results/clean.json'))
rows = [r for r in d['rows'] if r['secs'] is not None and r['age'] != 'Pacer' and r['g'] in 'MF']
def fmt(s):
    s = int(s); h, r = divmod(s, 3600); m, x = divmod(r, 60)
    return f'{h}:{m:02d}:{x:02d}' if h else f'{m}:{x:02d}'
def win(race, dist, g):
    c = [r for r in rows if r['race'] == race and r['dist'] == dist and r['g'] == g and r['gr'] == 1]
    assert len(c) == 1, (race, dist, g, c)
    return c[0]['name'], fmt(c[0]['secs'])
L = pathlib.Path('/home/claude/cg/live')

def block(race, dists, title, accent_hex, panel, line, muted, hashkey):
    cards = ''
    for dd in dists:
        wn, wt = win(race, dd, 'F'); mn, mt = win(race, dd, 'M')
        cards += f'''<div style="flex: 1 1 240px; min-width: 0; border-radius: 16px; background: rgba(255,255,255,0.04); border: 1px solid {line}; padding: 18px 20px; box-sizing: border-box">
<p style="margin: 0 0 10px; font-family: 'League Spartan', sans-serif; font-weight: 800; font-size: 26px; line-height: 1">{dd}</p>
<p style="margin: 0; display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid {line}; font-size: 15px"><span><span style="color: {muted}">Women ·</span> <strong>{wn}</strong></span><span style="font-family: 'JetBrains Mono', monospace; font-weight: 700">{wt}</span></p>
<p style="margin: 0; display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid {line}; font-size: 15px"><span><span style="color: {muted}">Men ·</span> <strong>{mn}</strong></span><span style="font-family: 'JetBrains Mono', monospace; font-weight: 700">{mt}</span></p>
</div>
'''
    return f'''<div style="flex: 1 1 100%; min-width: 0">
<p style="margin: 0 0 14px; font-size: 14px; font-weight: 800; letter-spacing: 1.5px; color: {{{{accent}}}}">{title}</p>
<div style="display: flex; flex-wrap: wrap; gap: 14px">
{cards}</div>
</div>
'''
def patch(fname, old_link, new_link, blk):
    p = L / fname; s = p.read_text()
    assert s.count(old_link) == 1, fname
    i = s.index(old_link) + len(old_link)
    s = s[:i].replace(old_link, new_link) + '\n' + blk + s[i:]
    p.write_text(s)

if 'WINNERS-GN' not in (L / 'GreenNoida.dc.html').read_text():
    patch('GreenNoida.dc.html',
          '<a href="Results.dc.html" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 52px; padding: 0 26px; border-radius: 999px; border: 1.5px solid {{accent}}; color: #FFFFFF; font-weight: 700">Find my Edition 1 result →</a>',
          '<a href="Results.dc.html#gn1" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 52px; padding: 0 26px; border-radius: 999px; border: 1.5px solid {{accent}}; color: #FFFFFF; font-weight: 700">Find my Edition 1 result →</a>',
          '<!-- WINNERS-GN -->\n' + block('gn1', ['21.1K', '10.5K', '5K'], 'EDITION 1 WINNERS', None, '#132447', '#2A3D66', '#A9B6CF', 'gn1'))
if 'WINNERS-10K' not in (L / 'Chase10K.dc.html').read_text():
    patch('Chase10K.dc.html',
          '<a href="Results.dc.html" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 52px; padding: 0 26px; border-radius: 999px; border: 1.5px solid {{accent}}; color: #FFFFFF; font-weight: 700">Find my result →</a>',
          '<a href="Results.dc.html#c10k2" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 52px; padding: 0 26px; border-radius: 999px; border: 1.5px solid {{accent}}; color: #FFFFFF; font-weight: 700">Find my result →</a>',
          '<!-- WINNERS-10K -->\n' + block('c10k2', ['10K', '5K'], 'EDITION 2 WINNERS', None, '#111417', '#262B31', '#AEB7C0', 'c10k2'))

# Partners: real podiums and timed distances
p = L / 'Partners.dc.html'; s = p.read_text()
def pod(race, dists):
    out = []
    for dd in dists:
        for g, gl in (('M', 'Men'), ('F', 'Women')):
            n, t = win(race, dd, g); out.append({'cat': f'{dd} · {gl}', 'name': n, 'time': t})
    return json.dumps(out, ensure_ascii=False)
reps = [
  ('results: podium(["21K", "[DISTANCE]"])', 'results: ' + pod('gn1', ['21.1K', '10.5K', '5K'])),
  ('runners: "700+", distances: "[DISTANCES]",\n            results: podium(["10K", "5K"])', 'runners: "700+", distances: "10K · 5K",\n            results: ' + pod('c10k1', ['10K', '5K'])),
  ('results: podium(["10K", "5K"]), partners, highlight: "[ADD 2–3 HIGHLIGHTS FROM EDITION 2]"', 'results: ' + pod('c10k2', ['10K', '5K']) + ', partners, highlight: "[ADD 2–3 HIGHLIGHTS FROM EDITION 2]"'),
]
for a, b in reps:
    if a in s: s = s.replace(a, b, 1)
    else: print('skip (already done?)', a[:50])
s = s.replace('venue: "NPX Tower, Sector 153, Noida", runners: "700+", distances: "[DISTANCES]"', 'venue: "NPX Tower, Sector 153, Noida", runners: "700+", distances: "21.1K · 10.5K · 5K"', 1)
p.write_text(s)
print('podium placeholders left in Partners:', s.count('podium('), s.count('[WINNER NAME]'))
for race, dd in [('c10k1','10K'),('c10k1','5K'),('gn1','21.1K'),('gn1','10.5K'),('gn1','5K'),('c10k2','10K'),('c10k2','5K')]:
    print(race, dd, 'W', win(race, dd, 'F'), 'M', win(race, dd, 'M'))
