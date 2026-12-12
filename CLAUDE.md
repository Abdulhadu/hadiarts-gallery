# HadiArts Gallery: rules for every coding session

The design source of truth is the Claude Doc "HadiArts Gallery - Website Plan"
(https://claude.ai/artifact/LKpd5ueXB67MGHDdTNWmW3). `docs/PROJECT_PLAN.md` mirrors its milestones and
`docs/milestones/M*.md` hold the detail and status of each milestone. If code and the plan disagree, the plan wins
until it is changed on purpose.

## Before any code

- Read this file, `docs/PROJECT_PLAN.md` and the current milestone file. Never assume the state.
- Find where the task sits in the milestones and check it matches the documented design and order.
- If anything is unclear or ambiguous, ask Hadi before writing code. Never guess.

## Code rules

- Clean, optimised, production-ready code at senior level. TypeScript strict, no `any`.
- No code comments unless Hadi asks for them.
- Reusable and modular, SOLID where it applies. One domain per folder in `src/modules`, no file over about 300 lines.
- No duplicate logic: shared services, repositories, schemas and utilities.
- Every server function runs through `withErrorHandling` (`src/lib/errors.ts`), which returns a typed `Result` and
  logs failures with a request ID.
- Every input validated with Zod on the server; every admin action checks the session; every multi-table write in one
  short transaction with no network calls inside it.
- Database: fewest queries possible, no N+1, an index for every filter and sort, batched writes, cursor pagination.
- Performance: static pages and on-demand revalidation first, 3D code only on `/virtual-gallery`, idempotent order
  submission (`orders.idempotency_key`).
- Security: secrets only in env vars (`src/lib/env.ts`), signed Cloudinary uploads, rate limits, Turnstile, strict CSP
  (`next.config.ts`), no customer data in logs (pino redacts email, WhatsApp, name).
- Money is integer cents plus a currency code.

## Databases and testing

- Neon has two branches: `main` (production) and `staging` (development and tests). No other test database.
- `DATABASE_URL` in `.env.local` (written by `neon checkout staging`) points to staging; `DATABASE_URL_PRODUCTION`
  points to main and is only used by the sync script. `drizzle.config.ts` and the tests read `.env.local` and `.env`.
- Tests run in the `node` environment. A browser-component test opts into jsdom with `// @vitest-environment jsdom`.
- Test data uses a unique prefix and is removed after the run.
- Migrations only add or widen in one release and remove in a later release.

## Commands

| Task                       | Command                                                         |
| -------------------------- | --------------------------------------------------------------- |
| Dev server                 | `pnpm dev`                                                      |
| Lint, types, unit tests    | `pnpm lint && pnpm typecheck && pnpm test`                      |
| End-to-end                 | `pnpm build && pnpm test:e2e`                                   |
| Lighthouse (mobile, 90+)   | `pnpm build && pnpm lighthouse`                                 |
| New migration              | edit `src/db/schema/*`, then `pnpm db:generate --name <change>` |
| Apply migrations (staging) | `pnpm db:migrate`                                               |
| Push env to Vercel         | `node scripts/sync-vercel-env.mjs`                              |

## Skills per step

| Step                          | Skill                                                                  |
| ----------------------------- | ---------------------------------------------------------------------- |
| Unclear design or new feature | superpowers:brainstorming, then update the plan                        |
| Milestone into tasks          | superpowers:writing-plans                                              |
| Isolated branch per milestone | superpowers:using-git-worktrees                                        |
| Each task                     | superpowers:test-driven-development                                    |
| Carry out the plan            | superpowers:subagent-driven-development or superpowers:executing-plans |
| Any bug or failing test       | superpowers:systematic-debugging                                       |
| Before saying done            | superpowers:verification-before-completion                             |
| Final checkpoint              | superpowers:requesting-code-review                                     |
| Merge                         | superpowers:finishing-a-development-branch                             |

## Final checkpoint after every piece of code

- Lint, typecheck, unit, integration and e2e pass locally and in CI
- No N+1 queries; every new filter or sort has an index
- Short transactions, no network calls inside them
- Inputs validated, admin routes protected, rate limits on public writes
- Errors caught, typed and logged; no customer data in logs
- No duplicate logic, no comments, no file over about 300 lines
- Bundle size checked; 3D code not loaded outside its page
- Lighthouse 90+ on mobile for changed pages

## Definition of done

Code merged with a green pipeline, checkpoint passed, a manual testing guide in the milestone file, the milestone
ticked in the milestone file, `docs/PROJECT_PLAN.md` and the Claude Doc, and a line in the change log.
