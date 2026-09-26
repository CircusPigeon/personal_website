# ethan-mader.com

The source of [ethan-mader.com](https://ethan-mader.com). GitHub Pages builds
it from `main` with its default Jekyll build; the pages are plain HTML with no
front matter, so Jekyll copies them through unchanged. `CNAME` sets the domain.

## Layout

| Where | What goes there |
| --- | --- |
| `*.html` at the root | Every page. Pages serves `knights.html` at `/knights`, so pages stay at the root to keep those short URLs -- moving one breaks every link to it. |
| `assets/` | What the whole site uses: `style.css`, `script.js`, `favicon.svg`; `files/` for PDFs (resume, CV, papers, CS 381 problem sets); `videos/`; and `images/` -- `home/`, `research/`, and `projects/`, the thumbnail and link-preview card the site shows for each project. |
| `projects/<name>/` | Everything a project's pages need besides the page itself: code, data, levels, figures, photos. |

| Project folder | Pages | Notes |
| --- | --- | --- |
| `projects/blackjack/` | `blackjack.html` (Blackjack Lab), `card_count.html` (Blackjack Trainer) | `figures/` holds the Lab's charts. The two heaviest, `bankroll_paths` and `practical_player`, are WebP re-encodes (quality 90) of the PNGs the `blackjack_sim` repo writes, so convert a regenerated copy before replacing them. `discard-tray/` holds the Trainer's tray photos, which its code loads by name (`tray_000.jpg` to `tray_312.jpg`), so keep those names. `400.html`, the times-table drill that the faint "20²" in the footer links to, is self-contained. |
| `projects/kalah/` | `kalah.html` | Build output: `assets/index-*.js` has a hashed name from the build. `index.html` in the folder only redirects to `/kalah.html`. |
| `projects/knights/` | `knights.html`, `bishops.html`, `404.html` | Generated; see below. `knights_writeup.html` is written by hand and self-contained. |
| `projects/laser_maze/` | `laser_maze.html` | `laser_maze_writeup.html` is self-contained. |
| `projects/rush_hour/` | `rush_hour.html` | |

`index.html`, `research.html`, `projects.html`, `resume.html` and `cs381.html`
are the site's own pages.

Three site-level files also sit at the root: `robots.txt` points crawlers at
`sitemap.xml`, which lists every public page by its short URL (add a new page
there when you add it to the site), and `apple-touch-icon.png` is the "EM"
icon a phone uses when any page is added to its home screen.

Every page carries two one-line snippets at the end of its `<head>`, both
cookie-free: Cloudflare Web Analytics (visit counts by country), and a beacon
to the site-visits Worker (by state and city; its code is in the private
`site_visits` repo). Give a new page the same two lines. The generated pages
get them from their publishers: `publish_game.py` and `publish_writeup.py` in
the Knights repo, and `publish_writeup.py` in the Laser Maze repo.

## Generated pages

`knights.html`, `bishops.html`, `404.html` and everything in
`projects/knights/` are written by `publish_game.py` in the private
`knights_and_bishops` repo. Change the game there and republish; edits made
here get overwritten. That includes `manifest.webmanifest` and the app icons,
which let the game be added to a phone's home screen as its own app.

`404.html` is the game itself. GitHub Pages serves `404.html` for any address
that is not a file, which is how a shared board at `/knights/<id>` or
`/bishops/<id>` opens: the game reads the board from the path. Any other
unknown address shows today's puzzle with a "no page at that address" note.

`400.html` is unrelated to errors: it is the times-table drill at `/400`.

## Cache-busting

Pages link assets with a version, as in `assets/style.css?v=1a2b3c4d`, so a
changed file is fetched fresh instead of served from a cache. The version is
the first eight hex digits of the file's git blob id, kept in step by
`.githooks/sync_versions.py`. The pre-commit hook runs it and stages the pages
it updates; turn the hook on once per clone:

    git config core.hooksPath .githooks

Or run it by hand with `python .githooks/sync_versions.py`. It is safe to run
any time; unchanged files keep their versions. It skips the three generated
pages, whose versions `publish_game.py` sets.

## Previewing locally

    python -m http.server 8741

Then open `http://localhost:8741/index.html`. Short URLs such as `/knights`
only resolve on GitHub Pages, so use the `.html` names locally.

This README lives in `.github/` because Jekyll would publish a root
`README.md` as a page of the site; it skips folders whose names start with a
dot, and GitHub still shows this file on the repo's front page.
