<p align="center">
  <a href="https://holdout.hamitcf.com/"><img src="og-image.png" alt="HOLDOUT" width="640"></a>
</p>

<h3 align="center">First to give up loses.</h3>

<p align="center">
  The website for Holdout, the habit tracker that turns every habit into a 1-on-1 duel.
</p>

<p align="center">
  <a href="https://holdout.hamitcf.com/"><b>holdout.hamitcf.com</b></a> ·
  <a href="https://holdout.hamitcf.com/support.html">Support</a> ·
  <a href="https://holdout.hamitcf.com/privacy.html">Privacy</a> ·
  <a href="https://holdout.hamitcf.com/terms.html">Terms</a>
</p>

> [!NOTE]
> This repository is **only the website**. The mobile app's code lives in a separate repository.

## About Holdout

<img src="assets/mockup-full.png" alt="Holdout home screen showing a live workout duel, 11 days against 10" width="260" align="right">

You and a friend commit to the same goal and check in every day. Whoever breaks the streak first loses.

- **Duels:** invite a rival with a link or a 4-digit code
- **Solo habits:** private streaks on your own schedule
- **Quit goals:** a clean-day counter with milestones
- **Weekly leagues:** five tiers, from Bronze to Diamond

<br clear="right">

## What's in here

Plain HTML, CSS and JavaScript, with no framework and no build step.

| Path | What it is |
|---|---|
| `index.html` | Landing page: features, how it works, pricing, download |
| `support.html` | Help center and FAQ |
| `privacy.html`, `terms.html` | Legal pages |
| `i/index.html` | Duel invite page: `/i/?t=<token>` opens the invite in the app |
| `styles.css` | Shared styles; colors, radii and fonts are variables at the top |
| `app.js` | Language switch, mobile menu, FAQ, pricing toggle, animations |
| `assets/`, `og-image.png` | Images and the link preview card |
| `CNAME` | Custom domain for GitHub Pages |

## Run it locally

```bash
python3 -m http.server 4321
```

Then open <http://localhost:4321>.

## Editing text

The site is in English and Turkish, and both versions sit side by side in the HTML. Always change them together:

```html
<span lang="en">Features</span><span lang="tr">Özellikler</span>
```

The home page title and description are also set per language in `META`, at the top of `app.js`. The invite page (`i/index.html`) is Turkish only and carries its own styles.

## Deploying

GitHub Pages serves the `main` branch, so **every push to `main` goes live**. Keep the `CNAME` file: it holds the custom domain.

---

<sub>Apple and App Store are trademarks of Apple Inc. Google Play is a trademark of Google LLC. Holdout is not affiliated with either.</sub>
