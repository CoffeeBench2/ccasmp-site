# ccasmp.com

The website of Coffee's Aero SMP. Plain HTML, CSS and JavaScript, no build step and nothing to install.

- `index.html`, `join.html`, `pilots.html`, `404.html`: the pages
- `js/feed.js`: reads `site.json` and `site-now.json`, which the server writes into the store's gist. While they are missing, the pages use the copy in `data/site.json`.
- `py tools/stamp.py` before every commit, so browsers never mix old and new files. `npm test`: the tests. `py -m http.server` in this folder shows the site on your own PC; `test/phone.html` shows it at phone width.
- `img/item/<mod>/<item>.webp`: a picture of every item of the pack, drawn from the mods' own models.
- `data/market.json`: what players sell at spawn. It never holds a shop's place. The page reads the server's own file first and this copy when there is none.
