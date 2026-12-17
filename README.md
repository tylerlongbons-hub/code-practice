# Code Practice

Duolingo-style micro-learning for Python and programming. Quick sessions, a review queue, and a streak, sized for an iPhone at the gym.

The app is a static site. Progress stays in `localStorage` on the device. After the first online load, a service worker keeps the whole app available offline. A new deploy updates the cache the next time the app is opened online.

Live site, once GitHub Pages is on: [https://tylerlongbons-hub.github.io/code-practice/](https://tylerlongbons-hub.github.io/code-practice/)

## Install on an iPhone

1. Open the site in **Safari** (Add to Home Screen is a Safari feature).
2. Tap **Share**.
3. Tap **Add to Home Screen**.
4. Open Code Practice from the icon. The first launch needs a connection so it can cache itself. After that it works offline, including in the gym.

The home-screen app keeps its own saved progress. Use the icon, not a fresh Safari tab, if you want the same streak.

## Practice

- **Quick 5** is the default session, about three minutes.
- **Challenge 12** is highlighted every 4th session and pays bonus XP.
- New units start with a short tip. Each question then shows the right answer and a one-line why.
- Hints cost 2 XP when the answer is right.
- Misses go into **Review mistakes** and come back on a spaced schedule. There are no hearts.

## Add questions

Questions live in [`src/data/questions/`](src/data/questions/), one JSON file per unit. Units are listed in [`src/data/units.json`](src/data/units.json). Tips are in [`src/data/tips.json`](src/data/tips.json).

To add a question, append an object to the unit file. Keep the `id` stable (`comp-25`, `sql-17`, …). Spaced repetition stores progress by that id, so don't renumber questions that already shipped. The id's number also decides when a fill-in question is typed instead of tapped.

```json
{
  "id": "comp-25",
  "u": "comp",
  "k": "fill",
  "q": "Pick the missing word",
  "code": "squares = [x * x ___ x in nums]",
  "ans": "for",
  "chips": ["for", "in", "if", "while"],
  "why": "The for comes right after the expression you want.",
  "hint": "Say it: what I want, for each thing, in the collection."
}
```

Kinds:

| `k` | What to include |
| --- | --- |
| `mc` | `opts` (one of them is `ans`) and an optional `code` block |
| `fill` | `code` with `___` blanks, `ans` (`;;` between blanks), and `chips` that include every answer piece |
| `type` | `ans`, optional `accept` list of other strings that should pass, optional `code` |
| `bug` | `lines` of code, `ans` as the 1-based bad line |
| `order` | `lines` already in the correct order |

Write real newlines and real leading spaces in the JSON strings. Matching ignores extra spaces and treats `'` and `"` as the same, so `accept` only needs genuinely different answers (`x * x` versus `x**2`).

A new unit needs a row in `units.json` and a file named after its id, for example `src/data/questions/regex.json`. Check the data before you commit:

```bash
npm install
npm run validate
npm test
npm run dev
```

`npm run build` writes the static site to `dist/`. It is built for the project path `/code-practice/`. If the repository name changes, update `base` in `vite.config.ts` and the `start_url` / `scope` in that same file.

## GitHub Pages

Pushing `main` runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The workflow checks the question bank, tests the session rules, builds the site, and deploys with `configure-pages` (`enablement: true`), `upload-pages-artifact`, and `deploy-pages`.

If the deploy fails because Pages is still off, open **Settings → Pages** and set **Source** to **GitHub Actions**, then re-run the workflow.
