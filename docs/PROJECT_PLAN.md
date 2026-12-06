# HadiArts Gallery: project plan

Mirrors the milestones in the Claude Doc "HadiArts Gallery - Website Plan" (https://claude.ai/artifact/LKpd5ueXB67MGHDdTNWmW3). Detail and test guides live in `docs/milestones/`.

| Milestone                                                      | Week         | Status                                                            |
| -------------------------------------------------------------- | ------------ | ----------------------------------------------------------------- |
| [M0 · Accounts and content](milestones/M0.md)                  | Week 1       | In progress                                                       |
| [M1 · Project skeleton and pipeline](milestones/M1.md)         | Week 1       | Code complete, waiting for the first push                         |
| [M2 · Design system and home page](milestones/M2.md)           | Week 2       | Built and verified locally, closes with M1's first green pipeline |
| [M3 · Database, admin and content](milestones/M3.md)           | Weeks 2 to 3 | In progress                                                       |
| [M4 · Gallery pages](milestones/M4.md)                         | Weeks 3 to 4 | Not started                                                       |
| [M5 · Commission flow](milestones/M5.md)                       | Weeks 4 to 5 | Not started                                                       |
| [M6 · Pricing, shipping and the other pages](milestones/M6.md) | Weeks 5 to 6 | Not started                                                       |
| [M7 · 3D virtual gallery](milestones/M7.md)                    | Weeks 6 to 7 | Not started                                                       |
| [M8 · SEO, speed and testing](milestones/M8.md)                | Week 7       | Not started                                                       |
| [M9 · Launch](milestones/M9.md)                                | Week 8       | Not started                                                       |

## Blockers

- GitHub repo not created yet: run `scripts/setup-remote.ps1` (or connect GitHub to the Claude session)
- Neon connection strings: run `pnpm install`, then `neon init`, then `npx neon@latest checkout staging`
- Rate limiting (Upstash) deferred by Hadi; public forms rely on Turnstile until it is added

## Change log

| Date       | Change                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| 2026-12-06 | M3: catalog read and write services, admin sign-in with magic link and /admin guard; README quick start; `pnpm check` |
| 2026-12-06 | Full Resend key added; rate limiting (Upstash) deferred; pnpm 12 build approval fixed (`allowBuilds`)                 |
| 2026-12-06 | M1 code, M2 design system and home page, M3 schema, migrations and product type registry built and verified locally   |
