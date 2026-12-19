# legacyiotcontrol-www

Website of Legacy IoT Control: secure remote access for industrial machines that standard remote
access tools are leaving behind. Plain HTML, CSS and JavaScript, no build step.

## Layout

| Path | What it is |
|---|---|
| `site/` | The published website. Only this folder is served. |
| `site/index.html` | The main page |
| `site/legal.html`, `site/privacy.html` | Legal notice and privacy notice |
| `site/_headers` | Cloudflare Pages rules: security headers, no indexing of preview copies |
| `site/fonts/` | IBM Plex, served from the site itself so no visitor data goes to a font service (OFL) |
| `functions/api/contact.js` | Contact form handler, a Cloudflare Pages Function |
| `tests/` | Tests for the form handler, no network needed |

## Work on it

```bash
python3 -m http.server 8788 --directory site
```

```bash
npm test
```

Locally, `/legal` and `/privacy` need their `.html` ending; Cloudflare Pages serves them without it.

## Hosting (free)

Live since 2026-12-19 at <https://legacyiotcontrol.pages.dev> on Cloudflare Pages, free plan.
Project settings:

| Setting | Value |
|---|---|
| Project name | `legacyiotcontrol` (this becomes the address) |
| Production branch | `main` |
| Build command | empty |
| Output directory | `site` |

After that every push to `main` publishes the site.

## Contact form

On since 2026-12-19. The page loads a Turnstile widget (its public site key is in `site/index.html`), and
`functions/api/contact.js` checks it and sends the message through Resend. The four settings listed
at the top of that file live on the Pages project, never in git. A changed setting applies only
after the next deployment.

The business address is left off `site/legal.html` on purpose (owner's decision, 2026-12-19).

## With a custom domain later

Replace `legacyiotcontrol.pages.dev` in `site/` (canonical, `og:`, robots, sitemap), set `SITE_HOST`
on the project, and add the name to the Turnstile widget.

## Keeping the comparison right

The table names other products, so it must stay true. Check it every three months against the linked
vendor pages and change the date with it. Known traps: AnyDesk lists Windows XP as supported, and
TeamViewer 15 does run on 64-bit Debian 8.

## Next

1. German version, since the first markets are Austria and Germany
2. One page per system people search for: Windows XP, Windows 7, Debian 6
3. A short case study, once a customer agrees to be named
