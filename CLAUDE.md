# CLAUDE.md

Acme Cloud Console — frontend workspace starter.

## Commands
- `npm run dev` — start local Vite dev server
- `npm run build` — type-check (`tsc -b`) and build production bundle
- `npm test` — run Vitest test suite

## Project Rules
- **Strict TypeScript**: Keep `strict: true` and `noImplicitAny`; never use `any` in components, schemas, or services.
- **Forms & Schemas**: All forms must use `react-hook-form` with `zodResolver` and a Zod schema in `src/schemas/` verified against its domain interface in `src/types/` via a compile-time exact-type assertion; never validate with ad-hoc `useState` handlers or uncontrolled refs.
- **UI Primitives**: Reuse `Input` (`src/components/ui/Input.tsx`) and `Button` (`src/components/ui/Button.tsx`) for text/number/email/url inputs and actions; never duplicate inline button or input styles.
- **Webhook URL Security**: Validate user-supplied webhook URLs with `https:` protocol, a non-empty `URL.hostname` (rejecting `https:///`), and empty `URL.username`/`URL.password` (rejecting embedded credentials).
- **Cross-Field & Banner State**: Dependent fields (such as `notificationsEnabled` -> `webhookUrl`) must call `trigger('<dependentField>')` unconditionally in `onChange` so validation updates in both directions, and any `"Saved"` status banner must clear as soon as `isDirty` becomes `true`.
- **Accessibility & Async Safety**: Every form control—including checkboxes—must bind `<label htmlFor>`, `aria-invalid`, and `aria-describedby`, with `role="alert"` on errors, `role="status"` (`aria-live="polite"`) on status feedback, `shouldFocusError: true`, and `beforeunload` protection when dirty; async loaders and submit handlers must guard against unmount and concurrent retries.
