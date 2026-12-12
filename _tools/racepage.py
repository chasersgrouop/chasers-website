"""Generate themed race pages (GreenNoida.dc.html, ChaseDelhi.dc.html)."""
import pathlib

MARK = "/_blob/38feb3f7d1b59acd686db235efd9b4bd"
LOCKUP = "/_blob/65f4fd22a4b73b33248b94032527b992"

ICONS = {
 'shirt': '<path d="M8 3 3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"></path>',
 'chip': '<rect x="7" y="7" width="10" height="10" rx="1.5"></rect><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"></path>',
 'medal': '<circle cx="12" cy="15" r="5"></circle><path d="M8 3l4 7 4-7"></path>',
 'trophy': '<path d="M8 4h8v5a4 4 0 0 1-8 0z"></path><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"></path>',
 'camera': '<path d="M4 8h3l2-3h6l2 3h3v11H4z"></path><circle cx="12" cy="13" r="3.5"></circle>',
 'cup': '<path d="M7 8h10l-1 13H8z"></path><path d="M6 8h12M13 8l2-5"></path>',
 'music': '<path d="M9 18V5l10-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="16" cy="16" r="3"></circle>',
}

def icon(k, color):
    return f'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[k]}</svg>'

H = "font-family: 'League Spartan', sans-serif; font-weight: 800; text-transform: uppercase; line-height: 1"

def fee(full):
    if full is None:
        return '<p style="margin: 0; font-size: 15px; font-weight: 700">Fee · [₹ AMOUNT]</p>'
    off = round(full * 0.6)
    return (f'<p style="margin: 0; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap">'
            f'<span style="font-family: \'JetBrains Mono\', monospace; font-weight: 700; font-size: 26px">₹{off:,}</span>'
            f'<s style="font-size: 15px; opacity: 0.6">₹{full:,}</s>'
            f'<span style="font-size: 12px; font-weight: 800; padding: 3px 8px; border-radius: 6px; background: {{{{accent}}}}; color: #0B0B0C">40% OFF</span></p>')

def page(c):
    bg, panel, line, muted, ink = c['bg'], c['panel'], c['line'], c['muted'], c['ink']
    A = '{{accent}}'
    hl = c['headline_style']  # style for highlighted words
    btn = f"text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 28px; border-radius: 999px; background: {A}; color: {ink}; font-weight: 800; font-size: 16px"
    ghost = f"text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 26px; border-radius: 999px; border: 1.5px solid {line}; color: #FFFFFF; font-weight: 700; font-size: 16px"

    chips = ''.join(f'<span style="padding: 8px 16px; border-radius: 10px; background: {panel}; border-left: 4px solid {col}; font-family: \'League Spartan\', sans-serif; font-weight: 800; font-size: 22px">{d}</span>' for d, col in c['distances_chips'])

    # hero right column
    if c['poster_side']:
        right = f'<div style="flex: 1 1 340px; min-width: 0; display: flex; justify-content: center"><img src="{c["poster"]}" alt="{c["poster_alt"]}" style="width: 100%; max-width: 420px; height: auto; display: block; border-radius: 20px; box-shadow: 0 30px 60px rgba(0,0,0,0.45)"></div>'
        wide = ''
    else:
        right = f'''<aside style="flex: 1 1 340px; min-width: 0; background: {panel}; border: 1px solid {line}; border-radius: 22px; padding: 28px; box-sizing: border-box; display: flex; flex-direction: column; gap: 18px">
<p style="margin: 0; font-size: 14px; font-weight: 800; color: {A}">Race at a glance</p>
<dl style="margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 12px 20px; font-size: 15px">
<dt style="color: {muted}">Date</dt><dd style="margin: 0; font-weight: 700">{c["date_long"]}</dd>
<dt style="color: {muted}">Flag-off</dt><dd style="margin: 0; font-weight: 700">5:30 AM</dd>
<dt style="color: {muted}">Venue</dt><dd style="margin: 0; font-weight: 700">{c["venue"]}</dd>
<dt style="color: {muted}">Ages</dt><dd style="margin: 0; font-weight: 700">{c["age"]}</dd>
<dt style="color: {muted}">Entry</dt><dd style="margin: 0; font-weight: 700">From ₹{c["frm"]} · 40% off for a limited time</dd>
</dl>
<a href="{c["register"]}" style="{btn}">Register now</a>
</aside>'''
        wide = f'''<section style="max-width: 1280px; margin: 0 auto; padding: 0 32px 88px; box-sizing: border-box">
<img src="{c["poster"]}" alt="{c["poster_alt"]}" style="width: 100%; height: auto; display: block; border-radius: 22px; box-shadow: 0 30px 60px rgba(0,0,0,0.45)">
</section>'''

    cats = ''.join(f'''<article style="flex: 1 1 250px; min-width: 0; background: {panel}; border: 1px solid {line}; border-radius: 20px; padding: 26px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; border-top: 6px solid {col}">
<p style="margin: 0; {H}; font-size: 64px">{d}<span style="font-size: 28px">KM</span></p>
<h3 style="margin: 6px 0 0; font-size: 20px; font-weight: 800">{name}</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.55; color: {muted}">{desc}</p>
<p style="margin: 0; font-size: 13px; font-weight: 600; color: {muted}">{meta}</p>
<div style="margin-top: auto; padding-top: 14px; border-top: 1px solid {line}">{fee(full)}</div>
</article>''' for d, col, name, desc, meta, full in c['cats'])

    gets = ''.join(f'''<div style="flex: 1 1 150px; min-width: 0; padding: 22px 18px; box-sizing: border-box; border-radius: 16px; background: {panel}; border: 1px solid {line}; display: flex; flex-direction: column; gap: 14px">
{icon(k, c["icon_color"])}<p style="margin: 0; font-size: 15px; font-weight: 700; line-height: 1.35">{label}</p>
</div>''' for k, label in c['gets'])

    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{c["title"]}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@700;800;900&amp;family=Inter:wght@400;500;600;700;800&amp;family=JetBrains+Mono:wght@500;700&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0;background:{bg}}}
a{{color:inherit}}a:hover{{opacity:.85}}
{c.get("css", "")}
</style>
</helmet>
<div style="font-family: Inter, system-ui, sans-serif; color: #FFFFFF; background: {c["page_bg"]}">

<header style="border-bottom: 1px solid {line}">
<nav style="max-width: 1280px; margin: 0 auto; padding: 16px 32px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 28px">
<a href="Main.dc.html" style="text-decoration: none; display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 700; color: {muted}; padding: 6px 0"><img src="{MARK}" alt="" style="width: 34px; height: auto; display: block">← Chasers Group races</a>
<div style="margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; font-size: 15px; font-weight: 600">
<a href="#distances" style="text-decoration: none; padding: 12px 0">Distances</a>
<a href="#included" style="text-decoration: none; padding: 12px 0">What you get</a>
<a href="#venue" style="text-decoration: none; padding: 12px 0">Venue</a>
<a href="Results.dc.html" style="text-decoration: none; padding: 12px 0">Results</a>
<a href="{c["register"]}" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; border-radius: 999px; background: {A}; color: {ink}; font-weight: 800">Register</a>
</div>
</nav>
</header>
{c.get("stripe", "")}
<section style="max-width: 1280px; margin: 0 auto; padding: 56px 32px 72px; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 48px; align-items: center">
<div style="flex: 999 1 560px; min-width: 0">
<p style="margin: 0 0 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; font-size: 15px; font-weight: 700; color: {muted}"><span>Chasers Group presents · {c["edition"]}</span><span style="padding: 6px 12px; border-radius: 8px; background: {A}; color: {ink}; font-weight: 900; letter-spacing: 0.5px">40% OFF · LIMITED TIME</span></p>
<img src="{c["logo"]}" alt="" style="width: 100%; max-width: {c["logo_w"]}px; height: auto; display: block">
<h1 style="margin: 22px 0 0; font-size: 20px; font-weight: 800">{c["name"]}, {c["edition"]}</h1>
<p style="margin: 8px 0 0; font-size: 17px; line-height: 1.5; color: {muted}">{c["date_long"]} · Flag-off 5:30 AM · {c["venue"]}</p>
<div style="margin-top: 26px; display: flex; flex-wrap: wrap; gap: 10px">{chips}</div>
<div style="margin-top: 30px; display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
<div style="display: flex; align-items: baseline; gap: 10px; padding: 8px 20px 8px 0"><span style="font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: 52px; line-height: 1; color: {A}">{{{{days}}}}</span><span style="font-family: 'JetBrains Mono', monospace; font-size: 12px; letter-spacing: 2px; color: {muted}">DAYS TO<br>FLAG-OFF</span></div>
<a href="{c["register"]}" style="{btn}">Register · from ₹{c["frm"]}</a>
<a href="#included" style="{ghost}">What's included</a>
</div>
</div>
{right}
</section>

{wide}

<section id="distances" style="max-width: 1280px; margin: 0 auto; padding: 0 32px 88px; box-sizing: border-box">
<h2 style="margin: 0 0 12px; {H}; font-size: clamp(33px, 4.5vw, 60px)">Pick your <span style="{hl}">distance.</span></h2>
<p style="margin: 0 0 36px; max-width: 620px; font-size: 18px; line-height: 1.55; color: {muted}">{c["dist_intro"]} Entries are 40% off for a limited time.</p>
<div style="display: flex; flex-wrap: wrap; gap: 20px">{cats}</div>
</section>

<section id="included" style="background: {panel}; border-block: 1px solid {line}">
<div style="max-width: 1280px; margin: 0 auto; padding: 80px 32px; box-sizing: border-box">
<h2 style="margin: 0 0 36px; {H}; font-size: clamp(33px, 4.5vw, 60px)">Every runner <span style="{hl}">gets.</span></h2>
<div style="display: flex; flex-wrap: wrap; gap: 14px">{gets}</div>
</div>
</section>

{c["story"]}

<section id="venue" style="max-width: 1280px; margin: 0 auto; padding: 88px 32px; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 40px; align-items: stretch">
<div style="flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
<h2 style="margin: 0; {H}; font-size: clamp(33px, 4.5vw, 60px)">Race <span style="{hl}">morning.</span></h2>
<table style="width: 100%; border-collapse: collapse; font-size: 16px">
<tbody>
<tr style="border-bottom: 1px solid {line}"><th scope="row" style="text-align: left; padding: 16px 16px 16px 0; color: {muted}; font-weight: 600">Venue</th><td style="padding: 16px 0; font-weight: 700">{c["venue_full"]}</td></tr>
<tr style="border-bottom: 1px solid {line}"><th scope="row" style="text-align: left; padding: 16px 16px 16px 0; color: {muted}; font-weight: 600">Reporting</th><td style="padding: 16px 0; font-weight: 700">[REPORTING TIME]</td></tr>
<tr style="border-bottom: 1px solid {line}"><th scope="row" style="text-align: left; padding: 16px 16px 16px 0; color: {muted}; font-weight: 600">Flag-off</th><td style="padding: 16px 0; font-weight: 700">{c["flagoffs"]}</td></tr>
<tr style="border-bottom: 1px solid {line}"><th scope="row" style="text-align: left; padding: 16px 16px 16px 0; color: {muted}; font-weight: 600">Bib collection</th><td style="padding: 16px 0; font-weight: 700">[BIB EXPO VENUE AND DATES]</td></tr>
<tr style="border-bottom: 1px solid {line}"><th scope="row" style="text-align: left; padding: 16px 16px 16px 0; color: {muted}; font-weight: 600">Who can run</th><td style="padding: 16px 0; font-weight: 700">{c["age"]}</td></tr>
</tbody>
</table>
</div>
<div data-picture-slot style="flex: 1 1 460px; min-width: 0; min-height: 360px; border-radius: 22px; background: {panel}; border: 1px dashed {line}; color: {muted}; display: flex; align-items: center; justify-content: center; font-size: 14px">Course map</div>
</section>

<section style="background: {c["band_bg"]}; color: {ink}">
<div style="max-width: 1280px; margin: 0 auto; padding: 72px 32px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 28px">
<p style="margin: 0; {H}; font-size: clamp(39px, 5.6vw, 80px); max-width: 860px">{c["tagline"]}</p>
<a href="{c["register"]}" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 56px; padding: 0 32px; border-radius: 999px; background: {ink}; color: #FFFFFF; font-weight: 800; font-size: 17px">Grab your bib →</a>
</div>
</section>

<footer style="max-width: 1280px; margin: 0 auto; padding: 32px; box-sizing: border-box; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px; font-size: 14px; color: {muted}">
<a href="Main.dc.html" style="text-decoration: none"><img src="{LOCKUP}" alt="Chasers · #ChasersGroup" style="width: 150px; height: auto; display: block"></a>
<div style="display: flex; flex-wrap: wrap; gap: 8px 24px"><a href="mailto:groupchasers@gmail.com" style="padding: 8px 0">groupchasers@gmail.com</a><a href="https://www.instagram.com/chasersgroup" style="padding: 8px 0">Instagram @chasersgroup</a><a href="https://wa.me/message/7CLF2CGXNVAXG1" style="padding: 8px 0">WhatsApp us</a><a href="Main.dc.html#calendar" style="padding: 8px 0">All races</a></div>
<p style="margin: 0">© 2026 Chasers Group</p>
</footer>

</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"accent":{{"editor":"color","default":"{c["accent"]}","options":{c["accent_opts"]}}},"$preview":{{"width":1440,"height":{c["height"]}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    const target = new Date('{c["iso"]}').getTime();
    const days = Math.max(0, Math.ceil((target - Date.now()) / 86400000));
    return {{ accent: this.props.accent ?? '{c["accent"]}', days: days }};
  }}
}}
</script>
</body>
</html>
'''

GETS = [('shirt', 'Dry-fit race T-shirt'), ('chip', 'Chip-timed run'), ('medal', 'Finisher medal'),
        ('trophy', 'Trophies &amp; prizes for winners'), ('camera', 'Race photos'), ('cup', 'Refreshments'), ('music', 'Zumba &amp; entertainment')]

VOLT, NAVY = '#D4F213', '#0B1730'
gn = dict(
    title='Green Noida Half Marathon 2.0 – Chasers Group', name='Green Noida Half Marathon', edition='Edition 2',
    bg=NAVY, page_bg=f'radial-gradient(1200px 600px at 85% 0%, #1B3566 0%, {NAVY} 60%)', panel='#132447', line='#2A3D66', muted='#A9B6CF', ink=NAVY,
    accent=VOLT, accent_opts='["#D4F213","#B8E600","#E6FF4D"]', icon_color=VOLT,
    headline_style='color: {{accent}}',
    logo='/_blob/b9df411c28d0109a7f605c936b1b4c23', logo_w=620,
    poster='/_blob/cf89fdfe281b208b74525b0323632b7d', poster_side=True,
    poster_alt='Green Noida Half Marathon 2nd edition poster: 31 Jan 2027, 21K, 10K, 5K and 2K',
    date_long='Sun, 31 Jan 2027', venue='NPX Tower, Sector 153, Noida', venue_full='NPX Tower, Sector 153, Noida',
    age='21K: 18+ · 10.5K: 12+ · 5K: 10+ · 2K: families welcome',
    register='https://registrations.indiarunning.com/greennoidahalfmarathon20-52434', frm='480',
    iso='2027-01-31T05:30:00+05:30',
    distances_chips=[('21K', VOLT), ('10.5K', VOLT), ('5K', VOLT), ('2K', VOLT)], flagoffs='21K 5:30 AM · 10.5K 5:45 AM · 5K 6:00 AM',
    dist_intro='Four distances on one green, flat course. Chase a half-marathon PB or bring the whole family for the 2K.',
    cats=[('21', VOLT, 'Half marathon · timed', 'The full chase. Chip-timed, with podiums for the fastest.', 'Starts 5:30 AM · 3 hr cut-off · 18+', 1600),
          ('10.5', '#9FD600', '10.5K · timed', 'The most popular start line. Fast enough to race, friendly enough to enjoy.', 'Starts 5:45 AM · 1 hr 30 min cut-off · 12+', 1400),
          ('5', '#6FB800', '5K · timed', 'Your first race, or your fastest one. Over before the sun is fully up.', 'Starts 6:00 AM · no cut-off · 10+', 1200),
          ('2', '#FFFFFF', '2K fun walk/run', 'For kids, families and first-timers. Not timed, just fun.', 'Non-timed', 800)],
    gets=GETS,
    story=f'''<section style="max-width: 1280px; margin: 0 auto; padding: 88px 32px 0; box-sizing: border-box">
<div style="border-radius: 24px; background: #132447; border: 1px solid #2A3D66; padding: 44px; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 32px; align-items: center">
<div style="flex: 999 1 460px; min-width: 0">
<p style="margin: 0; font-size: 14px; font-weight: 800; color: {{{{accent}}}}">Edition 1 · Sun, 11 Jan 2026</p>
<p style="margin: 12px 0 0; {H}; font-size: clamp(39px, 5.2vw, 72px)">1,000+ runners.<br>One green start line.</p>
<p style="margin: 16px 0 0; max-width: 560px; font-size: 17px; line-height: 1.55; color: #A9B6CF">The first Green Noida Half Marathon started and finished at NPX Tower. If you ran it, your time is already on your Chasers profile.</p>
</div>
<a href="Results.dc.html" style="text-decoration: none; display: inline-flex; align-items: center; min-height: 52px; padding: 0 26px; border-radius: 999px; border: 1.5px solid {{{{accent}}}}; color: #FFFFFF; font-weight: 700">Find my Edition 1 result →</a>
</div>
</section>''',
    band_bg='{{accent}}', tagline='Keep running,<br>keep chasing.', height=3400,
)

ORANGE, BLUE = '#FF8A00', '#0A1640'
tricolour = '<div aria-hidden="true" style="height: 6px; background: linear-gradient(90deg, #FF9933 0 33.3%, #FFFFFF 33.3% 66.6%, #138808 66.6% 100%)"></div>'
cd = dict(
    title='Chase Delhi Half Marathon 2027 – Chasers Group', name='Chase Delhi Half Marathon', edition='Edition 1',
    bg=BLUE, page_bg=f'radial-gradient(1100px 620px at 80% 0%, #1E3A9E 0%, {BLUE} 62%)', panel='#12235E', line='#2A3F8A', muted='#B3BEE0', ink=BLUE,
    accent=ORANGE, accent_opts='["#FF8A00","#FFB000","#FF5E1A"]', icon_color='#FFC72C',
    headline_style='background: linear-gradient(90deg, #FFC72C, #FF5E1A); -webkit-background-clip: text; background-clip: text; color: transparent',
    logo='/_blob/d8a4be7f4163cfc35641836bd628c48c', logo_w=480,
    poster='/_blob/19c2e54b20b047a7944df4465ea7c183', poster_side=False,
    poster_alt='Chase Delhi Half Marathon poster: 14 March 2027, Dwarka, Delhi, 21K, 10K, 5K and 3K',
    date_long='Sun, 14 Mar 2027', venue='Dwarka, Delhi', venue_full='The Omaxe State, Sector 19B, Dwarka, Delhi',
    age='Open from age 12 (older age limits on longer distances)',
    register='https://registrations.indiarunning.com/chasedelhihalfmarathon2027-20236', frm='480', flagoffs='5:30 AM',
    iso='2027-03-14T05:30:00+05:30',
    distances_chips=[('21K', '#E30613'), ('10K', '#1FA8FF'), ('5K', ORANGE), ('3K', '#FFD400')],
    dist_intro='Our first race in the capital: wide Dwarka roads, metro in the background and four ways to take part.',
    cats=[('21', '#E30613', 'Half marathon · timed', 'The headline race. Chip-timed, with trophies and prizes for the podium.', 'Timed', 1600),
          ('10', '#1FA8FF', '10K · timed', 'Big enough to test you, short enough to enjoy brunch after.', 'Timed', None),
          ('5', ORANGE, '5K · timed', 'A fast first race, or a fun one with friends. Medal guaranteed.', 'Timed', None),
          ('3', '#FFD400', '3K fun walk/run', 'Families, beginners, walkers. Everyone who crosses the line is a Chaser.', 'Non-timed', 800)],
    gets=GETS,
    story=f'''<section style="max-width: 1280px; margin: 0 auto; padding: 88px 32px 0; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 24px">
<div style="flex: 999 1 520px; min-width: 0; border-radius: 24px; background: #12235E; border: 1px solid #2A3F8A; padding: 44px; box-sizing: border-box">
<p style="margin: 0; font-size: 14px; font-weight: 800; color: #FFC72C">Debut edition</p>
<p style="margin: 12px 0 0; {H}; font-size: clamp(39px, 5.2vw, 72px)">Be on the very<br>first start line.</p>
<p style="margin: 16px 0 0; max-width: 560px; font-size: 17px; line-height: 1.55; color: #B3BEE0">Every Edition 1 finisher gets bib numbers that start our Delhi story, and a results page that follows them into every edition after.</p>
</div>
<div style="flex: 1 1 300px; min-width: 0; border-radius: 24px; background: linear-gradient(160deg, #FFC72C, #FF5E1A); color: {BLUE}; padding: 36px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between; gap: 24px">
<p style="margin: 0; font-size: 15px; font-weight: 800">Running with your office, RWA or club?</p>
<p style="margin: 0; {H}; font-size: 40px">Group entries welcome.</p>
<a href="Main.dc.html#join" style="text-decoration: none; align-self: flex-start; display: inline-flex; align-items: center; min-height: 50px; padding: 0 24px; border-radius: 999px; background: {BLUE}; color: #FFFFFF; font-weight: 800">Ask about group rates</a>
</div>
</section>''',
    stripe=tricolour,
    band_bg='linear-gradient(90deg, #FFC72C, #FF8A00 55%, #FF5E1A)', tagline='Book your<br>chasing goals.', height=3800,
)

out = pathlib.Path('/home/claude/cg/project')
(out / 'GreenNoida.dc.html').write_text(page(gn))
(out / 'ChaseDelhi.dc.html').write_text(page(cd))
print('written')
