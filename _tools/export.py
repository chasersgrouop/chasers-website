"""Export the design canvas pages to a plain static website in /home/claude/cg/site."""
import json, re, shutil, pathlib, datetime

SRC = pathlib.Path('/home/claude/cg/live')
OUT = pathlib.Path('/home/claude/cg/site')
ASSETS = pathlib.Path('/home/claude/cg/assets')

PAGES = {  # source -> (output, title, description)
    'Main.dc.html': ('index.html', 'Chasers Group – Running races in Delhi NCR',
                     'Chasers Group runs road races in Delhi NCR: Green Noida Half Marathon, Chase Delhi Half Marathon, Chase 10K Noida and more.'),
    'GreenNoida.dc.html': ('green-noida-half-marathon.html', 'Green Noida Half Marathon 2.0 – 31 Jan 2027 | Chasers Group',
                           'Green Noida Half Marathon, Edition 2: Sun 31 Jan 2027, Sector 153, Noida. 21K, 10.5K, 5K and 2K. 40% off entries for a limited time.'),
    'ChaseDelhi.dc.html': ('chase-delhi-half-marathon.html', 'Chase Delhi Half Marathon – 14 Mar 2027 | Chasers Group',
                           'Chase Delhi Half Marathon, Edition 1: Sun 14 Mar 2027, Dwarka, Delhi. 21K, 10K, 5K and 3K. 40% off entries for a limited time.'),
    'Chase10K.dc.html': ('chase-10k-noida.html', 'Chase 10K Noida – Edition 3, 19 Sep 2027 | Chasers Group',
                         'Chase 10K Noida, Edition 3: Sun 19 Sep 2027 at Noida Stadium, Sector 21A. 10K, 5K and 2K.'),
    'Partners.dc.html': ('partners.html', 'Partners & sponsors – Chasers Group',
                         'Partner with Chasers Group races in Delhi NCR: title, timing, hydration, medical, sampling and media partnerships.'),
    'Services.dc.html': ('event-management.html', 'Event management – Chasers Group',
                         'Chasers Group plans and runs races for companies, townships and causes: production, branding, timing and runner mobilisation.'),
    'Results.dc.html': ('results.html', 'Results – Chasers Group', 'Find your Chasers Group race results across every edition.'),
    'Challenges.dc.html': ('challenges.html', 'Challenges – Chasers Group', '30, 50 and 100-day challenges from 1 January with Chasers Group.'),
}
BLOBS = {
    '38feb3f7d1b59acd686db235efd9b4bd': 'cg-mark.png', '65f4fd22a4b73b33248b94032527b992': 'cg-lockup.png',
    'd8a4be7f4163cfc35641836bd628c48c': 'logo-chase-delhi.png', 'b9df411c28d0109a7f605c936b1b4c23': 'logo-green-noida.png',
    '19c2e54b20b047a7944df4465ea7c183': 'poster-chase-delhi.jpg', 'cf89fdfe281b208b74525b0323632b7d': 'poster-green-noida.jpg',
    'f66167fb343b8e673c7c18620c5209fd': 'poster-season-2027.jpg', '88edd94cca823589e35f199903d8b420': 'logo-stadium-run.png',
    '92a70abe65a936f4b87f117799acc98c': 'logo-chase-10k.png', '8dd78ccea6fa92841e68531e77734874': 'poster-green-noida-wide.jpg',
}
SLOT_CSS = '''.cg-slot{position:relative;overflow:hidden;color:transparent!important;font-size:0!important;background-color:#141416!important;background-image:radial-gradient(500px 260px at 80% 0%,rgba(227,6,19,.35),transparent 70%),repeating-linear-gradient(-62deg,transparent 0 26px,rgba(255,255,255,.05) 26px 28px)!important}
.cg-slot::after{content:"";position:absolute;inset:0;background:url(assets/cg-mark.png) center/min(96px,40%) no-repeat;opacity:.22}
.cg-slot-logo{display:flex!important;align-items:center;justify-content:center;font-size:12px!important;font-weight:700;color:#8A8A90!important;background:#EDEDEA!important;border:1.5px dashed #C9C9C4}'''


def run():
    if OUT.exists(): shutil.rmtree(OUT)
    (OUT / 'assets').mkdir(parents=True)
    used = set()
    shutil.copy('/home/claude/cg/tools/dc-lite.js', OUT / 'assets' / 'dc-lite.js')
    report = {}
    for src, (dst, title, desc) in PAGES.items():
        s = (SRC / src).read_text()
        helmet = re.search(r'<helmet>(.*?)</helmet>', s, re.S).group(1)
        body = re.search(r'<x-dc>.*?</helmet>(.*)</x-dc>', s, re.S).group(1)
        script = re.search(r'<script type="text/x-dc"[^>]*data-props=\'(.*?)\'>(.*?)</script>', s, re.S)
        props = json.loads(script.group(1)); logic = script.group(2)
        defaults = {k: v.get('default') for k, v in props.items() if not k.startswith('$') and isinstance(v, dict)}

        # links between pages
        for a, (b, _, _) in PAGES.items():
            body = body.replace(f'href="{a}', f'href="{b}')
            body = body.replace(f'action="{a}', f'action="{b}')
        # images
        def blob(m):
            f = BLOBS[m.group(1)]; used.add(f); return f'assets/{f}'
        body = re.sub(r'/_blob/([0-9a-f]{32})', blob, body)
        # empty picture slots
        def slot(m):
            tag_open, inner = m.group(1), m.group(2)
            if '<img' in inner: return m.group(0)
            if 'data-picture-slot="contain"' in tag_open:
                return tag_open.replace('<div ', '<div class="cg-slot-logo" ', 1) + 'Partner spot open</div>'
            return tag_open.replace('<div ', '<div class="cg-slot" aria-hidden="true" ', 1) + '</div>'
        body = re.sub(r'(<div data-picture-slot[^>]*>)(.*?)</div>', slot, body, flags=re.S)

        body, logic = patch_forms(src, body, logic)
        interactive = bool(re.search(r'<sc-(if|for)|on[A-Z][a-z]+="\{\{', body))
        head_extra = ''
        if interactive:
            body = re.sub(r'<sc-(for|if)\b', lambda m: '<template data-sc="' + m.group(1) + '"', body)
            body = re.sub(r'</sc-(for|if)>', '</template>', body)
            content = ('<div id="dc-root"></div>\n<template id="dc-tpl">' + body + '</template>\n'
                       '<script src="assets/dc-lite.js"></script>\n<script>\n' + logic.strip() +
                       f'\nDCMount(Component, {json.dumps(defaults)});\n</script>')
        else:
            for k, v in defaults.items():
                body = body.replace('{{' + k + '}}', str(v))
            iso = re.search(r"new Date\('([^']+)'\)", logic)
            if '{{days}}' in body:
                t = datetime.datetime.fromisoformat(iso.group(1))
                now = datetime.datetime.now(t.tzinfo)
                d = max(0, -(-int((t - now).total_seconds()) // 86400))
                body = body.replace('{{days}}', f'<span class="cg-days" data-to="{iso.group(1)}">{d}</span>')
                body += ('\n<script>document.querySelectorAll(".cg-days").forEach(function(e){var d=Math.ceil((new Date(e.dataset.to)-Date.now())/864e5);e.textContent=Math.max(0,d);});</script>')
            left = re.findall(r'\{\{[^}]*\}\}', body)
            assert not left, (src, left)
            content = body
            if dst == 'event-management.html':
                content = enquiry_form(content)

        html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="assets/poster-season-2027.jpg">
<link rel="icon" type="image/png" href="assets/cg-mark.png">
{helmet.strip()}
<style>{SLOT_CSS}</style>{head_extra}
</head>
<body>
{content.strip()}
</body>
</html>
'''
        (OUT / dst).write_text(html)
        report[dst] = sorted(set(re.findall(r'\[[A-Z][A-Z0-9 ,/₹.&;-]*\]', html)))
    used.update({'cg-mark.png', 'poster-season-2027.jpg'})
    for f in used: shutil.copy(ASSETS / f, OUT / 'assets' / f)
    return report


MAILTO = "window.location.href = 'mailto:groupchasers@gmail.com?subject=' + encodeURIComponent(SUBJ) + '&body=' + encodeURIComponent(BODY);"

def patch_forms(src, body, logic):
    if src == 'Challenges.dc.html':
        a = "this.setState({ stage: 'joined', err: '' });"
        assert logic.count(a) == 1
        m = MAILTO.replace('SUBJ', "'Challenge sign-up: ' + st.name.trim() + ' (' + st.len + ' days)'").replace('BODY', "['Name: ' + st.name, 'Email: ' + st.email, 'WhatsApp: ' + st.phone, 'Date of birth: ' + st.dob, 'Gender: ' + st.gender, 'T-shirt size: ' + st.size, 'Address: ' + st.address, 'Challenge: ' + st.len + ' days', 'Daily minimum: ' + st.goal].join('\\n')")
        logic = logic.replace(a, m + ' ' + a)
        b = 'Confirmation sent to {{email}}.'
        assert body.count(b) == 1
        body = body.replace(b, 'Your email app has opened with your details: press Send to confirm your spot.')
    if src == 'Partners.dc.html':
        a = 'this.setState({ sent: true, err: "" });'
        assert logic.count(a) == 1
        m = ('const st = this.state; ' + MAILTO.replace('SUBJ', "'Partnership enquiry: ' + st.fCompany + ' for ' + st.fRace")
             .replace('BODY', "['Name: ' + st.fName, 'Company: ' + st.fCompany, 'Email: ' + st.fEmail, 'Phone: ' + st.fPhone, 'Race: ' + st.fRace, '', st.fMsg].join('\\n')"))
        logic = logic.replace(a, m + ' ' + a)
        b = '<p style="'
        i = body.index('{{sentName}}'); j = body.index('</p>', i) + 4
        body = body[:j] + '\n<p style="margin: 6px 0 0; font-size: 15px; font-weight: 600">Your email app has opened with your enquiry: press Send so it reaches us.</p>' + body[j:]
    return body, logic


def enquiry_form(s):
    s = s.replace('<form style="flex: 999 1 560px;', '<form name="enquiry" id="enquiry" style="flex: 999 1 560px;', 1)
    for fid, name in [('q-name', 'name'), ('q-org', 'organisation'), ('q-email', 'email'), ('q-phone', 'phone'),
                      ('q-type', 'event_type'), ('q-size', 'expected_runners'), ('q-msg', 'message')]:
        assert s.count(f'id="{fid}"') == 1, fid
        s = s.replace(f'id="{fid}"', f'id="{fid}" name="{name}"')
    s = s.replace('id="q-name" name="name"', 'id="q-name" name="name" required').replace('id="q-email" name="email"', 'id="q-email" name="email" required')
    assert s.count('<button type="button" style="min-height: 56px; padding: 0 32px') == 1
    s = s.replace('<button type="button" style="min-height: 56px; padding: 0 32px', '<button type="submit" style="min-height: 56px; padding: 0 32px')
    s += '''
<script>
document.getElementById('enquiry').addEventListener('submit', function (e) {
  e.preventDefault();
  var f = e.target, v = function (n) { return (f.elements[n] && f.elements[n].value || '').trim(); };
  var body = 'Name: ' + v('name') + '\\nOrganisation: ' + v('organisation') + '\\nEmail: ' + v('email') + '\\nPhone: ' + v('phone') +
    '\\nEvent type: ' + v('event_type') + '\\nExpected runners: ' + v('expected_runners') + '\\n\\n' + v('message');
  window.location.href = 'mailto:groupchasers@gmail.com?subject=' + encodeURIComponent('Event enquiry from ' + (v('organisation') || v('name'))) + '&body=' + encodeURIComponent(body);
});
</script>'''
    return s


def _old_enquiry_form(s):
    s = s.replace('<form style="flex: 999 1 560px;', '<form name="enquiry" method="POST" action="thank-you.html" data-netlify="true" netlify-honeypot="bot-field" style="flex: 999 1 560px;', 1)
    s = s.replace('data-netlify="true" netlify-honeypot="bot-field" style="flex: 999 1 560px; min-width: 0; display: flex; flex-wrap: wrap; gap: 16px">',
                  'data-netlify="true" netlify-honeypot="bot-field" style="flex: 999 1 560px; min-width: 0; display: flex; flex-wrap: wrap; gap: 16px">\n'
                  '<input type="hidden" name="form-name" value="enquiry"><p style="display: none"><label>Leave this empty <input name="bot-field"></label></p>', 1)
    for fid, name in [('q-name', 'name'), ('q-org', 'organisation'), ('q-email', 'email'), ('q-phone', 'phone'),
                      ('q-type', 'event_type'), ('q-size', 'expected_runners'), ('q-msg', 'message')]:
        assert s.count(f'id="{fid}"') == 1, fid
        s = s.replace(f'id="{fid}"', f'id="{fid}" name="{name}"')
    s = s.replace('id="q-name" name="name"', 'id="q-name" name="name" required').replace('id="q-email" name="email"', 'id="q-email" name="email" required')
    assert s.count('<button type="button" style="min-height: 56px; padding: 0 32px') == 1
    s = s.replace('<button type="button" style="min-height: 56px; padding: 0 32px', '<button type="submit" style="min-height: 56px; padding: 0 32px')
    return s


THANKS = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Thanks – Chasers Group</title><link rel="icon" type="image/png" href="assets/cg-mark.png">
<link href="https://fonts.googleapis.com/css2?family=League+Spartan:wght@800&amp;family=Inter:wght@400;700&amp;display=swap" rel="stylesheet">
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0B0B0C;color:#F5F5F3;font-family:Inter,sans-serif;text-align:center;padding:32px;box-sizing:border-box}h1{font-family:'League Spartan',sans-serif;font-size:56px;text-transform:uppercase;margin:24px 0 12px}a{color:#FF4D5A;font-weight:700}</style></head>
<body><main><img src="assets/cg-mark.png" alt="" width="72"><h1>Got it.</h1><p>Thanks for your enquiry. The Chasers Group team will get back to you shortly.</p><p><a href="index.html">Back to Chasers Group</a> · <a href="https://wa.me/message/7CLF2CGXNVAXG1">WhatsApp us</a></p></main></body></html>
'''

if __name__ == '__main__':
    for k, v in run().items(): print(k, v)
