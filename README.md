# opthukral.me

Opkirat Thukral’s portfolio. The static site lives in `public/`. A Cloudflare Pages Function refreshes the GitHub calendar. There is no package install or compilation step.

## Local preview

From the project root, run the following command and open [localhost](http://127.0.0.1:8731/).

```sh
python3 -m http.server 8731 --bind 127.0.0.1 --directory public
```

## Interactions

- Press **R** to draw a new valley. Use the moon or sun to switch themes.
- Press **⌘ K** or **Ctrl K** to open the terminal. Try `contact`, `help`, `seed`, `roll 802` or `github`. Seed 802 restores the original scene at the current viewport size.
- Follow the arrow or the OP monogram to About. The navigation links jump directly to Experience and Side quests.
- Try `quests` or `activity` in the terminal. Hover, tap or use the arrow keys to explore daily GitHub counts. On narrow screens, scroll the graph horizontally to see earlier dates.

## Cloudflare Pages

The site is the `opthukral` project on Cloudflare Pages, also served at [opthukral.pages.dev](https://opthukral.pages.dev). Pushing to GitHub does not deploy it. Run this from the project root, so the `functions/` folder is included:

```sh
npx wrangler pages deploy public --project-name opthukral --branch main
```

The domain `opthukral.me` is registered at Namecheap and needs Cloudflare's nameservers. Connect it under **Custom domains** in the Pages project.

## Artwork and experience

Select the traveler to open About. The portrait opens at full resolution. Select an employer in the introduction or type `sanofi` or `toyota` in the terminal. Use `skills` for the technical toolkit.

Below the valley, `public/terrain.js` draws the river, forest and campsite on one low resolution canvas, using the palette and seed of the landscape above. `public/trail.js` plans the route around the page content and walks OP along it as you scroll. With reduced motion enabled, the character waits at the campfire. The festival description comes from [Dynasty Arts Organization](https://dynastyartsorganization.com/).

The Sanofi lab illustration keeps the original `public/toronto.svg` URL. The character is drawn in `public/landscape.js`. The [Sanofi](https://commons.wikimedia.org/wiki/File:Sanofi-2022.svg) and [Toyota](https://commons.wikimedia.org/wiki/File:Toyota_carlogo.svg) logos are sourced from Wikimedia Commons. The [University of Waterloo](https://en.wikipedia.org/wiki/File:University_of_Waterloo_logo.svg) shield is cropped from the logo on Wikipedia. The case competition entry comes from [Opkirat’s LinkedIn profile](https://ca.linkedin.com/in/opthukral).

### GitHub calendar

Deploy from the repository root so [Pages Functions](https://developers.cloudflare.com/pages/functions/routing/) picks up `functions/activity.json.js`. It reads [Opkirat’s public calendar](https://github.com/users/opkirat/contributions) on request and caches a valid result for an hour. No token is required. The Python preview and the function’s fallback both use `public/activity.json`. The date below the graph indicates the last day included. If GitHub changes the calendar markup, check the parser in the function.

### Portrait

`public/opkirat.png` is AI-generated pixel art.
