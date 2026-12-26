# Working on starspace

Starspace is a browser logic puzzle: place one star in every row, column and coloured region,
with no two stars touching. `docs/product.md` has the rules and intent, `README.md` how to
run it; ideas for later go in `docs/ideas.md`.

| Part | What | Stack |
|---|---|---|
| `site/` | the app | Next.js 16, React 19, Tailwind 4, shadcn/ui (Base UI), next-intl |

The dev site runs on port 3000. The user runs the dev site themselves.

## Commands

`scripts/check.sh` runs everything CI runs, in order (`scripts/check.sh site`, `hooks` or
`semgrep` for one part, `--quick` to leave out the build and browser tests). Run it before
calling work done.

```sh
# site/
pnpm check                      # Biome, TypeScript, Vitest
pnpm build && pnpm e2e          # Playwright, against a production build
```

Commit hooks (prek: Biome, tsc) only format, lint and type-check; the pre-push hook adds the
tests and Semgrep; the build and e2e run in CI and `scripts/check.sh`. Never skip a hook.
`.claude/settings.json` denies Claude's Read and Edit tools on real `.env` files and denies
`git push`. A shell command can still read those files: the rule guards against accidents,
it is not a wall. Don't work around it, ask. After each edit,
`.claude/hooks/lint-edited-file.py` formats and lints that file and hands back what it can't
fix: fix it before moving on. Its tests are in `.claude/hooks/tests/` (`scripts/check.sh hooks`).

`site/AGENTS.md` is written by `next dev`; leave it as it is. This Next.js is newer than
most training data: read `site/node_modules/next/dist/docs/` before using a Next API.

## Code

- Modern, modular, DRY; small files with one job each.
- Types all the way: no `any`, `@ts-ignore` or `biome-ignore` to silence a checker (a
  `biome-ignore` with a real reason, like the constant theme script, is the exception).
- Logic that can be a pure function is one, in a `.helpers.ts` file with its tests beside it.
- Test what would hurt if it broke (the puzzle engine, saved progress, what players rely on)
  and the common cases, not every input or helper: one test per behaviour, a flow over many
  tiny tests, no unlikely edge cases or trivial code. A suite that tests everything grows slow
  and unmaintainable; merge or drop tests that only repeat others.
- Comments and logging: read `docs/comment-style.md` before writing or editing code, every
  time. It is short, and it is the only place those rules are written down.
- Every interface text in `site/messages/en.json` (ICU, next-intl), except the `error`
  namespace, which lives in `site/messages/en/error.json` so the root error page can import
  it alone; the Biome rule in `site/lint/interface-text.grit` rejects literal words in JSX.
  Biome skips `src/shared/ui`, so that rule never checks the primitives: move a new
  primitive's literal texts (such as a screen-reader-only "Close") to messages by hand.
- A choice kept in the browser goes through `createStoredChoice`
  (`site/src/shared/stored-choice.ts`; the theme and level are examples), and a hook reads any
  store React follows with `useStore` (`shared/use-store.ts`), not `useSyncExternalStore`.
- Light and dark themes; pages work on phones; a loading state while a puzzle is generated.
- Text sizes, line heights, letter spacing and boxes that hold text in rem (em when relative
  to their text), never px, so they follow the browser's font setting; `style-file.grit`
  refuses `text-[…px]`, `leading-[…px]` and `tracking-[…px]`. Borders, outlines and shadows
  stay px.
- A component rendered in the browser that reads a message namespace needs it in
  `CLIENT_NAMESPACES` (`site/src/i18n/index.ts`), or it gets no text there. A unit test
  checks the files that start with `"use client"`; the board and menu don't, so their
  namespaces are listed by hand.
- The puzzle engine (`site/src/game`) is plain TypeScript with no React or browser APIs, so
  it runs in the web worker and in tests alike. Generation is seeded and deterministic: keep
  it that way (no `Math.random`, no clock-based limits), the e2e tests depend on it.
- There is no backend or outside service. If one is ever added, it goes through one small
  client module (timeouts, errors turned into typed results); tests never call it for real.
- The content security policy in `site/next.config.ts` lets the browser load only from this
  site: an outside host it must reach (images, a browser-side fetch) goes into the matching
  directive. Every e2e test fails on a violation on any of its pages (`site/e2e/csp.ts`; import
  `test` from there); a browser context a test makes itself needs `watchCspViolations`, and a
  page or context it closes itself `flushAndClose`.
- Ask before adding a dependency.

## Site components

A component's logic and its look live in separate files, side by side in its feature
folder. For `panel-details.tsx`:

- `panel-details.tsx` puts the parts together. Each component in it gets its texts
  (`useTranslations`, or `getTranslations` when it is async), any React context
  (`use(Context)`), and everything else from one call named after it: `usePanelDetails()`
  from `use-panel-details.ts` if it needs state or effects, otherwise, when there is
  anything to work out, `panelDetailsView(…)` from `panel-details.helpers.ts`, given what
  it awaited or was handed, client or server alike. Its body and JSX only map lists to
  elements, branch on a flag or a missing value it was handed, and pass props on, handlers
  included; an inline callback that only binds a value to a handler is fine
  (`onClick={() => select(row.id)}`). No state, effects, router calls, comparisons,
  arithmetic, string building, reshaping data (the hook or view function returns it
  ready), `className` or `style`.
- `panel-details.style.tsx` holds its style components: small components named for their
  role (`PanelTitle`, `RetryButton`, not `GreySmallText`), each putting the Tailwind
  classes on one element. Differences are props (`<Bar empty />`, `<Swatch series={2} />`,
  with the class lookup in the style file), never a `className` passed in. No hooks,
  `"use client"`, `await` or data loading. Only its own `panel-details.tsx` imports it; a
  route's style file only that route's files.
- `use-panel-details.ts` holds the state, effects, refs, router calls and anything worked
  out from them, and returns named values and handlers (`{ isOpen, open, close }`). A
  file with several components has one hook or view function per component, all in its
  one `use-<name>.ts` or `<name>.helpers.ts`.
- Other pure functions and constants go in `<name>.helpers.ts`, or the feature's existing
  module when one fits, with unit tests in `<name>.helpers.test.ts`.

`"use client"` stays on the component that has it. The `shared/ui` primitives count as
style: use their `variant` and `size` directly, and wrap one in a style component as soon
as it needs a class; library parts such as Base UI's `Popover.Popup` too. Size a primitive
from a wrapping element rather than a `className` on it, and check the result in the
browser: `cn` does let a later class win a Tailwind conflict, but a primitive's classes
often sit on inner parts a `className` can't reach (a slider's track and thumb), and its own
classes are its design. Add primitives with `pnpm exec shadcn add <name>` (they land in
`src/shared/ui`); delete a new primitive's `outline-none`, which hides the focus outline
`globals.css` gives links and buttons. Route files load
their data; their markup follows the same rule, in `<feature>/<route>-page.style.tsx`
beside its view functions in `<route>-page.helpers.ts`, imported only by that route's files
(`layout/root.style.tsx`, the root layout's, also serves the root error and not-found
pages). `site/lint/style-file.grit` checks every style file and `component-file.grit` every
other `.tsx` under `site/src` except tests and `shared/ui`. The rest is left to review.

## Secrets and personal data

- Don't print or commit secrets. `.env*` files are git-ignored; read the `*.example` files
  for variable names. Ask before changing a real `.env` file.
- Keep personal details (names, emails, accounts) out of code, docs and commits.

## The template

starspace shares its setup with `app-template` (locally `~/dev/app-template`), which new apps
start from. When something learned here would help any app (a fix to the tooling, hooks,
checks, deploy, security headers or sign-in, or a rule or pattern worth reusing), carry it over
to `app-template` as well: its own commit there, without this app's features, following that
repo's AGENTS.md. Say in your report what was carried over, or why it wasn't.

## Git

- Work on `main`, one logical commit at a time, with a message that says what and why.
- No AI attribution in commits or PRs (no `Co-Authored-By`, no "Generated with").
- Never push, force-push or open a PR unless the user asks. A push to `main` deploys the
  site once CI passes.
- Don't declare work done until the checks for the part you changed pass; say plainly what
  was run and what wasn't.
