# HadiArts Gallery

Online gallery and commission shop for hand-painted oil paintings. Next.js 15, Neon Postgres with Drizzle, Cloudinary,
Resend, Cloudflare Turnstile, deployed to Netlify by GitHub Actions.

Read `CLAUDE.md` first, then `docs/PROJECT_PLAN.md`.

## Start the project

```
pnpm install
pnpm dev
```

Open http://localhost:3000. The home page works with no database. Admin and gallery pages need the Neon setup below.

`pnpm install` is needed once, and again whenever `package.json` changes. If PowerShell says `pnpm` is not
recognized, run `npm install -g pnpm@12.26.0` and open a new terminal.

## First-time setup on your PC

1. Install Node 22, then pnpm: `npm install -g pnpm@12.26.0`
2. `pnpm install`
3. `.env.local` is already filled with the keys shared during the build. Never commit it.
4. Connect Neon. Run these one at a time in the project folder; each must finish without `ERROR`:
   ```
   npx neon@latest init -y --agent claude-code --org-id org-restless-breeze-99703088 --project-id bold-wave-05775446
   npx neon@latest checkout staging --create
   ```
   - `init` links the folder to the Neon project and writes a `.neon` file. It may open your browser to log in.
   - `checkout staging --create` creates the permanent `staging` branch (`neon.ts` keeps it from expiring) and adds
     its `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to `.env.local`. Local dev, `pnpm db:migrate` and the tests all
     use staging. `neon.ts` is a settings file the CLI reads by itself; never type it as part of a command.
   - Keep only one `DATABASE_URL` line in `.env.local`, and never an empty one.
   - For production, copy the `main` branch connection string from the Neon console (Connect button) into
     `.env.local` as `DATABASE_URL_PRODUCTION`. It is only needed before the first deploy.
5. Rate limits are stored in the database (`rate_limits` table); no extra service is needed.
6. `pnpm db:migrate` creates the 18 tables on staging. Check it worked with `pnpm test`: the database tests run
   instead of being skipped (72 passed, 0 skipped).
7. Hosting is Netlify (project `hadiarts-gallery`). Settings live in Netlify > Project configuration > Environment
   variables; GitHub needs the `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` secrets. See `docs/milestones/M9.md`.
8. `pnpm dev` and open http://localhost:3000

## Everyday commands

| Task                                                                               | Command                                                          |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Dev server                                                                         | `pnpm dev` (warns first if the database needs `pnpm db:migrate`) |
| All checks                                                                         | `pnpm check`                                                     |
| End-to-end                                                                         | `pnpm build && pnpm test:e2e`                                    |
| New migration                                                                      | `pnpm db:generate --name <change>`                               |
| Import paintings from `content/paintings`                                          | `pnpm import:paintings` (add `--dry-run` to preview)             |
| Give paintings a frame by category (portraits gold, abstract black, nature walnut) | `pnpm frames:assign` (add `--dry-run` to preview)                |
| Check the live site                                                                | `pnpm smoke https://hadiarts.com`                                |

## Release flow

Work happens on the `develop` branch. Every push to `develop` or `main`, and every pull request, runs CI (format,
lint, types, unit and database tests, build, browser tests, Lighthouse). When CI passes on `develop`, the Deploy
workflow publishes a branch preview at `develop--hadiarts-gallery.netlify.app` (Netlify login needed, no migrations,
no production credits for the deploy). When `develop` is ready, open a pull request into `main` and merge it: CI passes
on `main`, then the Deploy workflow checks the settings (`pnpm launch:check`), applies database migrations, deploys to
production and runs `pnpm smoke` against the live site. That merge is the only production deploy (about 15 credits;
the free plan has 300 a month, reset on the 12th). To go back to an older version, fix forward with a new commit, or
use Publish deploy on an older deploy in the Netlify dashboard.
