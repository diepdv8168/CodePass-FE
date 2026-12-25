# CodePass Frontend — Agent & UI Guidelines

## Project Overview
This is the Next.js (App Router) + React + TypeScript + Tailwind CSS frontend for **CodePass**, paired with the Laravel 12 REST API in `../Code-Pass-Backend`.

## Installed Agent Skills (Read Before Editing UI or React Code)
Located in `.agents/skills/`:
- `frontend-design` (`anthropics/skills`): Studio-grade visual direction that avoids generic AI templates.
- `impeccable` (`pbakaus/impeccable`): Craft floor, Operate-mode product UI rules, critique, polish, typography, and layout checks.
- `ui-ux-pro-max` & `ui-styling` (`nextlevelbuilder/ui-ux-pro-max-skill`): Design intelligence (palettes, font pairings, UX guidelines, shadcn/Tailwind styling).
- `better-ui`, `better-typography`, `better-colors`, `better-layout`, `better-interface` (`jakubkrehel/skills`): Quantitative craft rules for border radius, optical alignment, type scale, contrast, responsive layout, and full interface review.
- `vercel-react-best-practices` & `web-design-guidelines` (`vercel-labs/agent-skills`): React/Next.js architecture, accessibility, keyboard navigation, and interaction standards.

Always read `.agents/skills/frontend-design/SKILL.md` and `.agents/skills/impeccable/reference/craft-floor.md` before designing or refactoring UI screens.

## Anti-AI-Slop Rules (Strict)
1. **Operate-mode clarity**: Prioritize scanability, crisp borders, dense data tables, and calm hierarchy over decorative cards or marketing fluff.
2. **No template tells**:
   - No uppercase tracked-out eyebrow/kicker labels above headings.
   - No numbered badges (`01`, `02`, `03`) unless the content is an actual sequential flow.
   - No gradient text, neon glows, soft rainbow shadows, or `→` arrows appended to button labels.
   - No nested cards or uniform 3-column icon+heading+paragraph feature grids.
   - Use `JetBrains Mono` strictly for source code, MSSV, course codes, invite codes, test I/O, and tabular metrics (`tabular-nums`).
3. **Palette & Elevation**:
   - Canvas `#F8F9FB`, Elevated Surface `#FFFFFF`, Secondary Chrome `#F1F4F8`, Ink `#0F172A`, Muted `#475569`, Border `#E2E8F0`.
   - Primary action accent: `#1D4ED8` (Cobalt). Use semantic colors only for Judge0 statuses and validation states.
   - Prefer crisp `1px` borders over heavy drop shadows.

## Backend Contract (`../Code-Pass-Backend`)
- Base URL: `process.env.NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api`).
- Auth: Laravel Sanctum Bearer token (`Authorization: Bearer <token>`), CORS `supports_credentials = false`.
- Envelope (`TransformResponse` middleware):
  - Success: `{ success: true, statusCode, message, data, meta?, timestamp }`
  - Error: `{ success: false, statusCode, message, errors?, data: null, timestamp }`
- Use `src/lib/api-client.ts` and `src/services/*.ts` instead of raw `fetch`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
