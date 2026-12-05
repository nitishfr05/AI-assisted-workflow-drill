# Workflow Comparison: Vague Prompt vs. Spec-Driven Loop

I built the **Workspace Settings Form** twice on independent branches from `main` using fresh AI sessions:
- **Round 1 (`round-1/vague-prompt`)**: Single one-sentence prompt (*"Add a workspace settings form with validation to this app."*) with output accepted untouched.
- **Round 2 (`round-2/spec-driven`)**: Explore-plan-code-verify prompt specifying file references (`src/types/settings.ts`, `src/services/settingsService.ts`, `src/components/ui/`), constraints, exact edge cases, and a test/build verification loop.

Git diff across the feature branches (`git diff --stat round-1/vague-prompt..round-2/spec-driven`): `6 files changed, 666 insertions(+), 411 deletions(-)`.

## Correctness
Because the starter repo already exposed `WorkspaceSettings` and `Input`/`Button`, Round 1 inferred `react-hook-form` + `zod`, yet guessed product bounds in `src/schemas/workspaceSettingsSchema.ts`: `workspaceName` `2–80` chars, `workspaceSlug` `3–48` chars, and `retentionDays` `1–365`. Round 2 (`src/schemas/settingsSchema.ts`) enforced the exact spec (`3–50`, `3–40`, and `7–365`) and added a strict `AssertExact<WorkspaceSettingsFormValues, WorkspaceSettings>` compile-time check.

## AI Mistakes Caught in Round 1
Reviewing Round 1's diff uncovered four concrete bugs that passed its 14 tests:
1. **Permissive URL check**: `isValidHttpsUrl` only checked `parsed.protocol === 'https:'`, allowing embedded credentials (`https://user:pass@hooks.acme.dev`) and triple-slash hosts (`https:///path`). Round 2's `isValidHttpsWebhookUrl` explicitly rejects both.
2. **One-way conditional validation**: In Round 1's `WorkspaceSettingsForm.tsx`, `notificationsEnabled`'s `onChange` ran `if (errors.webhookUrl) { void trigger('webhookUrl'); }`. Toggling notifications **on** with an empty `webhookUrl` failed to surface the required error until submit. Round 2 calls `trigger('webhookUrl')` unconditionally in both directions.
3. **Stale status banner**: Round 1 left `"Workspace settings saved successfully."` visible after the user edited fields again, simultaneously displaying `"You have unsaved changes."` Round 2 clears `submitStatus` when `isDirty` flips `true`.
4. **Unguarded async retry**: Round 1's Retry button passed `() => false` as the cancellation check with no in-flight guard or unmount check in `onSubmit`; Round 2 tracks `isMountedRef` and `isFetchingRef`.

## Accessibility & Edge Cases
Round 1 omitted `aria-describedby` and `aria-invalid` on the `notificationsEnabled` checkbox, lacked `aria-live="polite"` on the dirty indicator and success banner, and skipped a `beforeunload` dirty guard. Round 2 wired all of them, added `shouldFocusError: true` (focusing the first invalid field on submit), and verified them across 19 tests (vs. 14 in Round 1).

## Review Effort & Timing
Round 1 generated in ~1.5 minutes, but reviewing the diff revealed four bugs requiring manual follow-up fixes (~10–15 minutes of rework). Round 2 took ~1 minute to specify plus ~2 minutes for its explore-plan-code-verify loop—slightly slower upfront, yet zero rework after review. Upfront specs and mandatory verification tests are faster end-to-end.
