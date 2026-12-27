# Starspace

A logic puzzle in the browser. Put one star in every row, every column and every coloured
region of the grid, and never let two stars touch, not even diagonally. Tap a cell once to
cross it out, twice for a star, three times to clear it. Every puzzle is generated on the
spot, has exactly one solution, and can be solved by reasoning alone. New players can go
through a step-by-step lesson at `/learn`. `docs/product.md` has the full rules;
`AGENTS.md` is the rulebook for working on the code.

Built with Next.js 16, React 19, Tailwind 4, shadcn/ui on Base UI and next-intl; checked
with Biome, Vitest and Playwright in CI and deployed to Vercel from GitHub Actions. Puzzles
are made in a web worker, so the page stays responsive while a large grid is generated.

## Run it

Requires:

- Node 26: with [mise](https://mise.jdx.dev), the committed `mise.toml` selects it in this
  folder without any user config (`mise trust && mise install` once per checkout). CI and
  Vercel read `.node-version`; change both together.
- pnpm 12, pinned in `site/package.json`. Node 26 no longer bundles corepack, so
  `npm install -g corepack && corepack enable` provides it.
- Docker, for Semgrep, and uv, for prek, the git hook runner.

```sh
cd site
pnpm install
pnpm dev            # http://localhost:3000
```

| Command | Does |
|---|---|
| `pnpm check` | Biome, TypeScript, Vitest |
| `pnpm build && pnpm e2e` | Playwright against a production build |
| `pnpm format` | Biome fixes |
| `scripts/check.sh` | everything CI runs (`--quick` skips build and e2e) |

After cloning, `uvx prek install` sets up the commit and push hooks.

## Icons

`site/src/app/icon.svg` is the site's mark, the icon modern browsers show. After changing it,
`python3 -I scripts/app-icon.py` draws `favicon.ico` (for browsers without SVG icons) and
`apple-icon.png` (home screens, the tile filling the square) from it. It reads flat shapes only:
`rect` (with `rx`), `circle`, `ellipse` and `polygon`, each with its own `#rgb` or `#rrggbb` fill
and an optional `opacity` or `fill-opacity`, in plain numbers; it stops at a group, transform,
stroke or style rather than draw it wrong. The first shape is the tile, which the home-screen
icon stretches to fill its square.

## Deploy

A push to `main` runs the checks, then `.github/workflows/deploy.yml` builds on Vercel and
puts the build live, as long as `main` hasn't moved on meanwhile. Vercel's own Git builds are
off (`site/vercel.json`), so nothing unchecked deploys. Once:

1. `cd site && npx vercel link` (creates the Vercel project; set its root directory to `site`).
2. In GitHub, add an environment `production` with the secrets `VERCEL_TOKEN`,
   `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (the last two are in `site/.vercel/project.json`).

## Licence

The code is under the MIT licence (`LICENSE`).
