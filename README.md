# AI-Assisted Workflow Drill

A frontend engineering drill comparing two AI-assisted development workflows on the same feature—a **Workspace Settings Form** with validation in **Acme Cloud Console** (React 19 + TypeScript + Vite + Tailwind CSS).

## Repository Structure

| Branch | Purpose | Verification |
| --- | --- | --- |
| `main` | Starter app shell, shared UI primitives, mock service, [`WORKFLOW.md`](WORKFLOW.md), and [`CLAUDE.md`](CLAUDE.md) | `npm run build` passes |
| `round-1/vague-prompt` | Built in an independent session from a single vague one-sentence prompt, accepted untouched | `npm test` (`14/14`), `npm run build` pass |
| `round-2/spec-driven` | Built in a fresh session via an explore-plan-code-verify loop with explicit specs, constraints, and test verification | `npm test` (`19/19`), `npm run build` pass |

## Key Files (`main`)

- [`WORKFLOW.md`](WORKFLOW.md) — 394-word diff analysis comparing correctness, accessibility, edge cases, AI mistakes caught, and review effort across both rounds.
- [`CLAUDE.md`](CLAUDE.md) — Project-specific, testable rules learned from the comparison.
- [`src/types/settings.ts`](src/types/settings.ts) — `WorkspaceSettings` interface and `RESERVED_WORKSPACE_SLUGS`.
- [`src/services/settingsService.ts`](src/services/settingsService.ts) — `localStorage`-backed async `fetchWorkspaceSettings` and `updateWorkspaceSettings` (including simulated `fail-test` rejection).
- [`src/components/ui/`](src/components/ui/) — Shared `Button` and `Input` primitives.

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite dev server
- `npm run build` — Run TypeScript type-checking (`tsc -b`) and build `dist/`
- `npm test` — Run the Vitest test suite once (`vitest run`)
- `npm run test:watch` — Run Vitest in watch mode

## Comparing the Branches

```bash
git diff --stat round-1/vague-prompt..round-2/spec-driven
git diff round-1/vague-prompt..round-2/spec-driven
```
