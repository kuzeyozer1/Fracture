# Fracture SMP website

The website for **Fracture SMP**, the free SMP toolbox for Minecraft (Fabric mod, Paper plugin and Bedrock add-on).

GitHub Actions builds and publishes it to GitHub Pages on every push to `main`
(`.github/workflows/pages.yml`).

The mod, plugin and add-on code and their downloads live in
[kuzeyozer1/kuzey-arcade2](https://github.com/kuzeyozer1/kuzey-arcade2) (`fracture-smp/`, `fracture-paper/`,
`fracture-bedrock/`). Their workflows put the newest files on the `fracture-smp-latest`, `fracture-paper-latest` and
`fracture-bedrock-latest` releases. The download buttons here point at those releases, and `assets/site.js` checks the
release for the newest jar name, so the buttons stay right after an update.

## Pages

| File | Page |
|---|---|
| `src/index.html` | Home: hero, what's new, modes, menu tour, features, weapons, worlds, downloads, FAQ |
| `src/download.html` | The three downloads, install steps, running a server, comparison, troubleshooting |
| `src/guides.html` | World Edit, staff tools, grief log, army battles, bots, cannons, kits, story, worlds |
| `src/commands.html` | Every command, with search and filters |
| `src/changelog.html` | Every update |
| `src/404.html` | Page not found |

Every page starts with a `<!--page title="…" desc="…" nav="…"-->` line. The nav bar, footer and meta tags come from
`src/_partials/layout.html`. Styles are in `assets/site.css` and shared scripts in `assets/site.js`.

## Build and check it yourself

```
python3 tools/build.py --check      # builds into _site/ and fails if any link, image or #anchor is broken
python3 -m http.server -d _site 8080
```

No other tools are needed.

## Rules

- Never commit `.litematic` files (the Unstable SMP builds are paid content). The workflow stops if it finds one.
- Don't put secrets here: this repository is public.
- When a new version comes out, update the version numbers and the changelog here, and tell the Kuzey AI helper
  (see `CLAUDE.md`).

Fracture SMP is an original fan-made project. Not an official Minecraft product, and not approved by or associated
with Mojang or Microsoft.
