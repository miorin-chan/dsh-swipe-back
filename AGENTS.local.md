# AGENTS.local

Project rules for this DSH plugin bundle.
This file supplements [AGENTS.md](AGENTS.md) and takes precedence where the two conflict.
Inside `default-workspace`, shared plugin development, UI, Atlas, and release rules live
in the workspace root's `AGENTS.local.md` and `.agents/skills/`; keep only rules specific to this bundle here.

## Scope

This bundle adds a left-edge back gesture.
It depends on the `layout` and `sidebarRight` services and on the frame’s layout attributes,
which [docs/README.md](docs/README.md) lists.

## Documentation and locales

- Keep `README.md` (Chinese) and `README.en.md` (English) for users; read [DESIGN.md](DESIGN.md)
  before changing product behavior, and index implementation notes and verification records
  in [docs/README.md](docs/README.md).
- Maintain all eight locales (`en`, `zh`, `ja`, `de`, `es`, `fr`, `pt`, `ru`) together across `locale/*.json`.
  The plugin adds no runtime text, so `locale/*.json` holds only Plugin Manager metadata.
- Keep the plugin page to a short `meta.description` plus one image and a guide link in `docs/DETAIL.md` (English)
  and `docs/DETAIL.zh.md` (Chinese); other locales fall back to English.
- Write design and development documents in Chinese.
- Screenshots are defined in `scripts/shots.mts`; refresh them with `npx @miorin/dsh-plugin-shots --write`.

## Structure and boundaries

- Keep this bundle independently installable and toggleable,
  using supported DSH plugin APIs only (do not modify DSH or patch its internals).
  Keep the factory side-effect-free and release resources in `apply` via `ctx.effect` or `ctx.on`.
- Source lives under `src/` (`host/`, `client/`); `index.js`, `client.js`,
  and compiled `scripts/*.mjs` are build outputs ignored by Git.
- Go back in this order: drawer, parent level within a panel, global panel, right sidebar, and finally the session list.
- Reuse the page’s own back button on plugin pages and the Escape back action on the scheduled tasks page.
- An open drawer closes with a swipe in either direction from anywhere.
  Limit every other action to a standalone PWA or a tab without history, swiping right from the left edge.
- Take care with system back gestures, touch scrolling, and DOM attribute changes.

## Build, check, and format

- Run `pnpm install --frozen-lockfile` on checkout.
  Run `npm test`, `npm run check`, and `npm pack --dry-run --json` to verify.
- After a DSH upgrade, recheck the DOM markers behind the plugin pages, the scheduled tasks page,
  and the layout attributes.
- For device checks, use a temporary profile to confirm the back order and two-way drawer closing at phone width.
  Compare a standalone PWA with Safari tabs with and without history to verify the boundary with the system gesture.
- Format edited Markdown with `docs/scripts/reflow md <path>`, and run `prek install` once
  after cloning, because Git does not copy hooks (in the DSH sandbox,
  commit with `PREK_HOME="${TMPDIR:?}/prek-dsh" git commit -m "..."`).
