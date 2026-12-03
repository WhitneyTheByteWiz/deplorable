# Swarm

Marketing site for **Swarm** — an AI agent platform built on a bee metaphor: castes, a comb, and a directive loop that does not exit until the work is done.

## Live

https://whitneythebytewiz.github.io/deplorable/

## Stack

Plain static HTML, CSS and JavaScript. No build step, no dependencies, no framework.

- `index.html` — the single page
- `styles.css` — all tokens and styling (tokens live in `:root`; nothing past the token block)
- `main.js` — comb canvas, flying bees, hive trace, mobile nav, form states
- `swarm.svg` — hexagon/bee logo mark (fallback for the raster logo)
- `404.html` — themed not-found page
- `robot.txt`, `sitemap.xml` — crawler metadata
- `.github/workflows/deploy-pages.yml` — present, but **the live deployment is the automatic `pages-build-deployment` workflow**. The custom workflow's deploy step currently fails (it needs `id-token: write` resolved); the dynamic GitHub Pages build is what actually ships the site, so pushes deploy without it.

## Running locally

Open `index.html` in a browser. No server is required.

To serve it (for accurate canvas sizing and relative paths):

```sh
python -m http.server 8080
```

then visit http://localhost:8080

## Design notes

- **Palette** — honey amber `#e79a10` / `#ffc63d`, pollen cream `#ffe9a8`, wax-black ink `#17120a`, sting red `#f2704a` for failures.
- **Type** — Anton for display, Archivo for body, JetBrains Mono for the hive trace.
- **Signature animation** — the wordmark dropping into hexagonal wax cells, staggered.
- **Motion budget** — one comb canvas (pauses off-screen and when the tab is hidden), a bee flight loop (also gated), and scroll reveals. Everything collapses to a static page under `prefers-reduced-motion`.
- **Content rule** — no invented metrics, testimonials, logos or case-study counts. Everything claims structure: the castes, the loop, the verification step.

## Changing the brand image

Replace `swarm.jpg` with a square image. `swarm.svg` is used automatically if the raster file is missing.

## Custom domain

Not configured. To serve on a custom domain, add the CNAME record at the DNS provider pointing the host to `whitneythebytewiz.github.io`, add a `CNAME` file at the repo root containing that host, and enable HTTPS in the Pages settings.

## Accessibility

Skip link, one `h1`, labelled form fields with per-field error text wired via `aria-describedby` / `aria-invalid`, a live-region hive trace, visible `:focus-visible` rings, `scroll-padding-top` for the sticky header, and a full static fallback with motion disabled.