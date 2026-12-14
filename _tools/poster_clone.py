"""Make I AM CHASER poster pages for other races from poster/gnhm2/index.html."""
import pathlib, re

REPO = pathlib.Path('/home/claude/chasers-website')
SRC = (REPO / 'poster/gnhm2/index.html').read_text(encoding='utf-8')

RACES = [
    dict(slug='cdhm27', name='Chase Delhi Half Marathon 2027', date='Sun 14 Mar 2027', date_short='14 Mar 2027',
         upper='CHASE DELHI HALF MARATHON 2027 · SUN 14 MAR 2027',
         dists="[['21K',''],['10K',''],['5K',''],['3K','Fun run']]", first='21K', fun='3K',
         logo='logo-chase-delhi.png', logo_w=(230, 250), accent='#FF8A00', rgb='255,138,0', ink='#0A1640',
         colour_word='Chase Delhi orange', tag='#ChaseDelhiHalfMarathon', file='chase-delhi'),
    dict(slug='c10k3', name='Chase 10K Noida 3.0', date='Sun 19 Sep 2027', date_short='19 Sep 2027',
         upper='CHASE 10K NOIDA 3.0 · SUN 19 SEP 2027',
         dists="[['10K',''],['5K',''],['2K','Fun run']]", first='10K', fun='2K',
         logo='logo-chase-10k-clean.png', logo_w=(240, 260), accent='#19C6F5', rgb='25,198,245', ink='#060708',
         colour_word='Chase 10K cyan', tag='#Chase10KNoida', file='chase-10k'),
]

def build(r):
    s = SRC
    def rep(a, b, n=None):
        nonlocal s
        c = s.count(a)
        assert c and (n is None or c == n), (r['slug'], a, c)
        s = s.replace(a, b)
    rep('Green Noida Half Marathon 2.0 · Sun 31 Jan 2027', f"{r['name']} · {r['date']}")
    rep('GREEN NOIDA HALF MARATHON 2.0 · SUN 31 JAN 2027', r['upper'])
    rep('at Green Noida Half Marathon 2.0 on 31 Jan 2027', f"at {r['name']} on {r['date_short']}")
    rep('Green Noida Half Marathon 2.0', r['name'])
    rep('Green Noida Half Marathon logos', f"{r['name'].replace(' 2027', '').replace(' 3.0', '')} logos")
    rep('Green Noida lime', r['colour_word'])
    rep('#GreenNoidaHalfMarathon', r['tag'])
    rep('poster/gnhm2/', f"poster/{r['slug']}/")
    rep('i-am-chaser-green-noida-', f"i-am-chaser-{r['file']}-")
    rep("../../assets/logo-green-noida.png", f"../../assets/{r['logo']}")
    rep("const D=[['21K',''],['10.5K',''],['5K',''],['2K','Fun run']];", f"const D={r['dists']};")
    rep("const S={dist:'21K',", f"const S={{dist:'{r['first']}',")
    rep("const dn=S.dist==='2K'?'2K FUN RUN':S.dist;", f"const dn=S.dist==='{r['fun']}'?'{r['fun']} FUN RUN':S.dist;")
    rep("if(L.gn){const w=story?290:270,", f"if(L.gn){{const w=story?{r['logo_w'][1]}:{r['logo_w'][0]},")
    rep('--lime:#D4F213', f"--lime:{r['accent']}")
    rep('--navy:#0B1730', f"--navy:{r['ink']}")
    rep('212,242,19', r['rgb'])
    rep("'#D4F213'", f"'{r['accent']}'")
    rep("x.fillStyle='#0B1730';", f"x.fillStyle='{r['ink']}';")
    left = [m.group(0) for m in re.finditer(r'(?i)green noida|gnhm2|31 jan|green-noida|GreenNoida|D4F213|212,242,19|0B1730|10\.5K', s)]
    assert not left, (r['slug'], left)
    out = REPO / 'poster' / r['slug'] / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding='utf-8')
    print('wrote', out)

for r in RACES:
    build(r)
