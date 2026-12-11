# Site build tools

These scripts turn the Chasers Group design (Claude Design canvas) into the plain website in this repository.
GitHub Pages does not publish folders whose names start with an underscore, so nothing here appears on the live site.

- `export.py` – converts each design page into a static HTML page, copies images into `assets/`, and wires forms to email.
- `dc-lite.js` – the small script that powers interactive pages (Results, Challenges, race-page tabs). A copy lives in `assets/`.
- `winners.py` – fills race winners from the official results.

No runner phone numbers or other private data are stored in this repository.
