#!/usr/bin/env python3
"""One banner per race, everywhere (Abhishek, 1 Jan 2027: "whenever we will change the banner should be placed everywhere").

  python3 _tools/update_banner.py chase-delhi new-banner.jpg   # new banner, 16:9, at least 1600x900
  python3 _tools/update_banner.py chase-delhi                  # refresh every copy from the current banner

Makes every size from the master, raises the ?v= number wherever a page uses one of them (so phones, browsers and
WhatsApp fetch the new picture), and lists the pages it changed. Emails use the same files, so they follow by
themselves. Before running: no W CHASER / WeChaser branding may be visible in the photo (T-shirts, bibs, arches).
"""
import io, re, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
# copy: (width, biggest size in KB)
RACES = {
    'chase-delhi': {'assets/brand/race-chase-delhi-2027-share.jpg': (1200, 150),  # share previews, registration form
                    'assets/poster-chase-delhi.jpg': (1200, 150),                 # registration emails
                    'assets/email/chase-delhi.jpg': (1000, 120),                  # challenge emails and board
                    'assets/photos/ev-cd.jpg': (900, 70),                         # app: Your Events
                    'assets/photos/board-cd.jpg': (460, 26)},                     # small
    'green-noida': {'assets/brand/race-green-noida-2027-share.jpg': (1200, 150),
                    'assets/poster-green-noida-wide.jpg': (1200, 150),
                    'assets/email/green-noida.jpg': (1000, 120),
                    'assets/photos/ev-gn.jpg': (900, 70),
                    'assets/photos/board-gn.jpg': (460, 26)},
    'chase-10k': {'assets/brand/race-chase-10k-2027-share.jpg': (1200, 150)},
    'stadium-run': {'assets/brand/race-stadium-run-2027-share.jpg': (1200, 150)},
}

def jpeg(im, kb):
    for q in range(90, 48, -4):
        b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True, progressive=True)
        if b.tell() <= kb * 1024: break
    return b.getvalue()

def main():
    if len(sys.argv) < 2 or sys.argv[1] not in RACES: sys.exit(__doc__ + '\nRaces: ' + ', '.join(RACES))
    race, master = sys.argv[1], f'assets/brand/race-{sys.argv[1]}-2027.jpg'
    src = Image.open(sys.argv[2] if len(sys.argv) > 2 else ROOT / master).convert('RGB')
    if abs(src.width / src.height - 16 / 9) > .01 or src.width < 1600: sys.exit(f'The banner must be 16:9 and at least 1600 wide. This one is {src.size}.')
    files = list(RACES[race])
    if len(sys.argv) > 2:
        (ROOT / master).write_bytes(jpeg(src.resize((1600, 900), Image.LANCZOS), 300)); files.append(master)
    for f, (w, kb) in RACES[race].items():
        (ROOT / f).write_bytes(jpeg(src.resize((w, round(w * 9 / 16)), Image.LANCZOS), kb))

    names = '|'.join(re.escape(f.split('assets/')[1]) for f in files)
    pages = [ROOT / p for p in subprocess.check_output(['git', 'ls-files', '-co', '--exclude-standard', '*.html', '*.js'], cwd=ROOT, text=True).split()
             if not p.startswith(('_hidden/', '_tools/', 'shots/'))]
    use = re.compile(r'(' + names + r')(?:\?v=(\d+))?')
    text = {p: p.read_text(encoding='utf-8') for p in pages}
    v = max([1] + [int(m.group(2) or 1) for t in text.values() for m in use.finditer(t)]) + 1
    changed = []
    for p, t in text.items():
        n = use.sub(lambda m: f'{m.group(1)}?v={v}', t)
        if n != t: p.write_text(n, encoding='utf-8'); changed.append(str(p.relative_to(ROOT)))
    if 'my-challenge.html' in changed:  # phones keep the board page; a new number makes the app fetch it again
        a = ROOT / 'app/index.html'; t = a.read_text(encoding='utf-8')
        n = re.sub(r"var BOARD='(\d+)'", lambda m: f"var BOARD='{int(m.group(1)) + 1}'", t)
        if n == t: sys.exit('BOARD number not found in app/index.html: raise it by hand.')
        a.write_text(n, encoding='utf-8')
    print(f'{race}: version {v}. Changed: ' + ', '.join(sorted(set(changed))))

if __name__ == '__main__': main()
