# Chasers Group website (chasersgroup.com)

GitHub Pages serves this repository's `main` branch at chasersgroup.com. A push to `main` goes live in about a minute.

## Edit the HTML files directly

The HTML files in this folder are the source of truth. Since 12 Dec 2026 they have been edited by hand, with changes that exist nowhere else:
- the homepage hero ("What are you chasing?"), the Chaser belief section, photos, the founder collage and the event-services banner
- the race-page countdowns, pacesetter summaries and race-morning checklists
- the removal of every [PLACEHOLDER]

Do **not** regenerate pages from the old Claude Design canvas or with `_tools/export.py` / `_tools/racepage.py`. Doing that on 12 Dec 2026 overwrote the homepage and the Chase Delhi page with an older version. For a small change, such as a link, a price or a date, edit that text in place. If a page must be rebuilt, compare it with the live version first and carry every change across.

## Theme: new light theme (Abhishek, 31 Dec 2026; replaces the 18 Dec freeze)
- The homepage went live on 31 Dec 2026 in the new light theme. Build from the live `index.html`; the work branch `homepage-redesign` holds its history.
- **Look:** white background, Plus Jakarta Sans font, ink colour #141A26. Crimson #B3262F is used only for "chasing?" and small labels. General buttons are dark navy.
- **Race colours,** used on cards, calendar rows, Register buttons and posters:

  | Race | Colour |
  |---|---|
  | Green Noida HM | #2E7D1F |
  | Chase Delhi HM | #C85A00 |
  | Stadium Run | #A87A00 |
  | Chase 10K Noida | #0B78A8 |
  | TriChase | #0E747D |
  | HyChase | #8E1F2B |
  | TrailChase | #3B6B35 |

- **Homepage features:**
  - an opening intro with the tune `assets/video/chasers-sonic.mp3` (spoken "Welcome, Chasers!")
  - a video hero (`assets/video/hero-loop.mp4`, to be replaced with real footage) and a rotating strap
  - compact race cards in the hero
  - scroll reveals, a centred Back to top button and a race-colour Register bar
  - the Chasers Captain helper (`assets/captain.js`, art in `assets/brand/chasers-captain*.png`): spins in with a colour burst, walks back and forth with a flapping headband, and opens a "How can I help you?" card with quick answers. On every page except `event-management.html`; on form and poster pages (`/register`, `/corporate-registration`, `/poster`, `/my-challenge`) it is a small round face button. Tapping him opens the help chat below.
  - the help chat (`assets/chat.js`), bottom right on every page: instant answers to standard questions, then "Ask the team on WhatsApp", which opens WhatsApp to the team number 8750011755 with the message and page ready. The answers live only in `chat.js`; keep their race dates, prices and links in step with the site.
  - a small Register tab that stays under the menu while scrolling, and a travelling race-colour line on the strap and that tab
  - a New Year greeting on every page (`assets/newyear.js`), which switches itself off after 7 Jan 2027
- **Chasers Group app** (`app/`, share link chasersgroup.com/app/): a home-screen web app with four options only: Chasers Challenge (login with email + last 4 digits of the contact number, board in `my-challenge.html?embed=1`), My Results (added 1 Jan 2027; reads `CG_RESULTS` out of `results.html`, so keep it as one line of JSON there; add new races only in that file), Pace Plus (`train/?from=app`) and Your Events. Inside the app there is no website menu or footer; other links open in the phone's browser. Help in the app is one thing only (Abhishek, 1 Jan 2027): the small full-figure Captain, bottom right, with the bubble "Need help? Ask me!"; he opens the chat, with app-only answers in `chat.js`. `captain.js` is not loaded in the app. **Your Events shows only races with a final date** (now Green Noida HM and Chase Delhi HM): add each race to `app/index.html` and to the chat answers as soon as its date is final. Updates go live for every installed copy automatically. The first visit asks for a name and an optional 10-digit contact number (Skip allowed); they go to the "App phones" tab of the challenge sheet, never into the page. The home screen greets by name, and shows a picture guide for adding the app until it is opened from the home screen. **Keep it fast (Abhishek, 1 Jan 2027):** about 270 KB in all; the board opens from the copy saved on the phone (`cgBoard`) and refreshes behind it; the board frame must be created new with its address set (`mount()`), never re-pointed, or the iPhone back button empties it; fonts come from `assets/fonts/`, not Google; use small pictures (`assets/photos/app-*`, `ev-*`, `board-*`, `cg-lockup-edge-sm.png`); when a file in `CORE` of `app/sw.js` changes, raise its `?v=` or the cache name; and with every change to `my-challenge.html` raise `BOARD` in `app/index.html` (phones keep a page for about 10 minutes, so an old board showed inside the new app on 1 Jan).
- **Challenge board** (`my-challenge.html`, new look 1 Jan 2027): the challenge is a winding road the Captain runs, with a progress ring, badges, one dot per Chaser who ran today, and a new Captain line each day (`BEFORE` / `AFTER`). The top panel stays light: Abhishek turned down a navy version. Keep the main button red (the guide video says "tap the red button"). Messages use `toast()`, which places itself on the visible part of the screen inside the app.
- `event-management.html` keeps its own existing theme (Abhishek, 31 Dec).
- Since 31 Dec 2026 every page except `event-management.html` uses this light theme (white background, Plus Jakarta Sans, navy text and buttons, dark lockup). Race pages keep their event look: the top section is a rounded panel in the race's deep colour with the race logo and bright accent, the rest of the page is white with the race colour for buttons, labels and prices. Race page banners use the homepage race posters (`assets/brand/race-*-2027.jpg`).
- **One banner per race, everywhere (Abhishek, 1 Jan 2027):** whenever a race banner changes, it must change in every place at once: homepage, race page, registration form, WhatsApp share previews, registration and challenge emails, challenge board and app. Never replace one copy by hand. Run `python3 _tools/update_banner.py <race> new-banner.jpg` (16:9, at least 1600 wide), which makes every size and raises the `?v=` numbers. Races: `chase-delhi`, `green-noida`, `chase-10k`, `stadium-run`. Chase Delhi was brought in line on 1 Jan 2027. **Green Noida is not yet:** its share preview and emails still show the old poster, because the bibs in the new banner show a green W logo; wait for Abhishek's decision before running the tool for it.
- New pages and sections must follow this light theme. Never bring back the old dark navy/black page backgrounds.
- The "Chasers Group website" Claude Design canvas is an older version from before 12 Dec. Never copy, sync or rebuild anything from it.
- Show Abhishek a preview of every change, such as a private artifact or screenshots, and push to `main` only after he says go.

## Conventions
- Never use any photo where "W CHASER" / WeChaser branding is visible (for example the yellow Green Noida Edition 1 T-shirts in most `gn1-*` photos). This includes video frames (Abhishek, 31 Dec 2026).
- Show no `[BRACKET]` placeholders on the live site. Hide a section until its real content exists.
- Photos go in `assets/photos/`, resized (1,600 px at most) with EXIF data stripped.
- Never publish Kwikpic links that contain `adminToken`. Use the public link only (`groupCode=` without an admin token).
- Registration: Green Noida HM → `registrations.indiarunning.com/greennoidahalfmarathon20-52434`; Chase Delhi HM → `registrations.indiarunning.com/chasedelhihalfmarathon2027-20236`.
- Policies (Abhishek, 1 Jan 2027): `terms.html`, `refund-policy.html`, `privacy.html`, `delivery-policy.html`, `contact.html`, look in `assets/policy.css`. Rules he set: 50% refund up to 10 days before race day, bib transfer up to 7 days before, and no cash refund if a race is postponed or cancelled (entry moves to the new date or next race). For Chase Delhi that is 4 and 7 March 2027; the same dates are on its registration form. Change all places together.
- Razorpay on `register/chase-delhi/`: the page asks the sheet script whether Razorpay is on. Keys live only in the script's Script properties (`RZP_KEY_ID`, `RZP_KEY_SECRET`, `RZP_ON`), never in this public repository. Off = the old UPI QR and screenshot. Test keys work only on `/register/chase-delhi/?test=1`.
- Logo: always use the complete Chasers lockup (mark, CHASERS, #CHASERSGROUP), `assets/cg-lockup.png` on dark backgrounds, `assets/brand/cg-lockup-edge.png` on light backgrounds: the official dark lockup with a thin white edge, so it stays visible when a phone browser darkens the page. Keep `scale:1.1` in its style, which offsets the edge so the logo keeps its size. Never rebuild the logo from the mark plus typed text in images, banners or emails (Abhishek, 15 Dec 2026).
- After editing, check the homepage on a 1366×650 laptop screen and on a phone: the Green Noida Register button must be visible without scrolling.
