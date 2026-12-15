# Chasers Group website (chasersgroup.com)

GitHub Pages serves this repository's `main` branch at chasersgroup.com. A push to `main` goes live in about a minute.

## Edit the HTML files directly

The HTML files in this folder are the source of truth. Since 12 Dec 2026 they have been edited by hand, with changes that exist nowhere else:
- the homepage hero ("What are you chasing?"), the Chaser belief section, photos, the founder collage and the event-services banner
- the race-page countdowns, pacesetter summaries and race-morning checklists
- the removal of every [PLACEHOLDER]

Do **not** regenerate pages from the old Claude Design canvas or with `_tools/export.py` / `_tools/racepage.py`. Doing that on 12 Dec 2026 overwrote the homepage and the Chase Delhi page with an older version. For a small change, such as a link, a price or a date, edit that text in place. If a page must be rebuilt, compare it with the live version first and carry every change across.

## Conventions
- Show no `[BRACKET]` placeholders on the live site. Hide a section until its real content exists.
- Photos go in `assets/photos/`, resized (1,600 px at most) with EXIF data stripped.
- Never publish Kwikpic links that contain `adminToken`. Use the public link only (`groupCode=` without an admin token).
- Registration: Green Noida HM → `registrations.indiarunning.com/greennoidahalfmarathon20-52434`; Chase Delhi HM → `registrations.indiarunning.com/chasedelhihalfmarathon2027-20236`.
- Logo: always use the complete Chasers lockup (mark, CHASERS, #CHASERSGROUP), `assets/cg-lockup.png` on dark backgrounds. Never rebuild the logo from the mark plus typed text in images, banners or emails (Abhishek, 15 Dec 2026).
- After editing, check the homepage on a 1366×650 laptop screen and on a phone: the Green Noida Register button must be visible without scrolling.
