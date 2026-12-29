# Fracture SMP website — notes for Claude

Static site, built by `tools/build.py` from `src/` and deployed to GitHub Pages by `.github/workflows/pages.yml` on
every push to `main`. Run `python3 tools/build.py --check` before every push; it fails on broken links, images or
anchors.

- The mod/plugin/add-on code and downloads are in `kuzeyozer1/kuzey-arcade2`. When a version changes there, update the
  version numbers (`data-ver`/`data-dl` links in `src/index.html` and `src/download.html`, and the changelog).
- **Keep the "Kuzey AI" helper in sync**: when Fracture's features, versions or this site change, also update the
  `ai-chat` Supabase Edge Function's SYSTEM prompt (project `ahdidgzraaisooduipkt`, `verify_jwt: false`). Always start
  from the live version of the function.
- Never commit `.litematic` files: the Unstable SMP builds are paid content.
- Claiming a kit replaces the player's whole inventory (armour and offhand too; the ender chest stays), and operators
  never get kit cooldowns. Keep the site's wording in line with that.
- Don't put secrets here: the repository is public.
- Only say what the mod really does. Check the code in kuzey-arcade2 before adding a claim.
