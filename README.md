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

## Still to do

- [ ] `site/legal.html`: add the contact e-mail (see its `TO FILL` comment). The business address is left out
      on purpose (owner's decision, 2026-12-19)
- [ ] Create a Turnstile widget for `legacyiotcontrol.pages.dev` and put its public site key into the
      `turnstile-sitekey` line of `site/index.html`. While it is empty the form stays switched off.
- [ ] Set `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_EMAIL` and `TURNSTILE_SECRET_KEY` on the Pages
      project (the list is at the top of `functions/api/contact.js`), then redeploy
- [ ] Send one real message through the form
- [ ] Read the figures and the comparison table again: both carry a date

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
