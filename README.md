# HadiArts Gallery

Online gallery and commission shop for hand-painted oil paintings. Next.js 15, Neon Postgres with Drizzle, Cloudinary,
Resend, Cloudflare Turnstile, deployed to Vercel by GitHub Actions.

Read `CLAUDE.md` first, then `docs/PROJECT_PLAN.md`.

## First-time setup on your PC

1. Install Node 22 and enable pnpm: `corepack enable`
2. `pnpm install`
3. `.env.local` is already filled with the keys shared during the build. Never commit it.
4. Connect Neon (writes the connection strings to your env file):
   ```
   npx neon@latest login
   npx neon@latest init -y --agent claude-code --org-id org-restless-breeze-99703088 --project-id bold-wave-05775446
   ```
   Then in the Neon console create a branch named `staging` from `main` **with no expiry**. In `.env.local`:
   - `DATABASE_URL` and `DATABASE_URL_UNPOOLED` point to **staging** (local dev and previews)
   - `DATABASE_URL_PRODUCTION` and `DATABASE_URL_PRODUCTION_UNPOOLED` point to **main**
5. Paste the full Resend API key into `RESEND_API_KEY`, and the Upstash keys when you have them.
6. `pnpm db:migrate` to create the tables on staging.
7. Create the GitHub repo, push, set secrets and sync Vercel env vars in one go:
   ```
   powershell -ExecutionPolicy Bypass -File scripts/setup-remote.ps1
   ```
8. `pnpm dev` and open http://localhost:3000

## Everyday commands

| Task                  | Command                                    |
| --------------------- | ------------------------------------------ |
| Dev server            | `pnpm dev`                                 |
| All checks            | `pnpm lint && pnpm typecheck && pnpm test` |
| End-to-end            | `pnpm build && pnpm test:e2e`              |
| New migration         | `pnpm db:generate --name <change>`         |
| Re-sync env to Vercel | `node scripts/sync-vercel-env.mjs`         |

## Release flow

Every push and pull request runs CI. When CI is green, Deploy ships pull requests to a Vercel preview and `main` to
production, running database migrations against the matching Neon branch first. Roll back with Instant Rollback in
the Vercel dashboard.
