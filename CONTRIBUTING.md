# Contributing to envlint

Thanks for your interest! envlint is built so that **adding a check is small,
isolated, and testable**. Most contributions are a new rule or a new secret
pattern.

## Getting started

```bash
git clone https://github.com/didrod205/envlint.git
cd envlint
npm install
npm test            # vitest
npm run typecheck   # tsc --noEmit
npm run build       # tsup -> dist/
node dist/cli.js scan examples/.env.local --example examples/.env.example
```

## Project layout

```
src/
  parse.ts          # dependency-free .env parser
  secrets.ts        # provider patterns + entropy + placeholder detection
  rules/            # sync / syntax / secretScan / schema (the interesting part)
  score.ts          # issues -> score & grade
  report/           # json | markdown | console renderers
  config.ts, types.ts, index.ts, loader.ts, cli.ts
tests/              # vitest specs
examples/           # .env.example, .env.local, config + sample reports
```

## Adding a rule

1. Add the rule id to `RuleId` and `RULE_LABELS` in `src/types.ts`.
2. Write the rule in the relevant `src/rules/*.ts`:

   ```ts
   import type { Issue } from "../types.js";
   import { makeIssue, notIgnored, type Rule, type RuleContext } from "./context.js";

   export const myRule: Rule = {
     id: "my-rule",
     severity: "warning",
     run(ctx: RuleContext): Issue[] {
       const issues: Issue[] = [];
       for (const e of ctx.parsed.entries) {
         if (!notIgnored(e.key, ctx.config)) continue;
         // inspect e.key / e.value / e.line and push makeIssue(...)
       }
       return issues;
     },
   };
   ```

3. Register it in `src/rules/index.ts` (order = report order).
4. Add a test in `tests/` proving it fires (and doesn't fire on clean input).

## Adding a secret pattern

Append to `SECRET_PATTERNS` in `src/secrets.ts` with a stable `id`, a human
`label`, and an anchored `regex`. **Use only fake, format-matching fixtures in
tests** — never a real credential. Keep patterns specific enough to avoid false
positives.

## Principles

- **Deterministic.** No randomness, no network, no time-dependent output.
- **Secrets never leave the machine.** No telemetry, no uploads; mask secrets in
  any output.
- **Dependency-light.** Only `cac` and `picocolors` at runtime.
- **Actionable.** Every problem finding should carry a concrete `fix` message.
- **Conservative.** Prefer a missed edge case over a false positive; document
  heuristics in code comments and the README "FAQ".

## Checklist before opening a PR

- [ ] `npm run typecheck` passes
- [ ] `npm test` passes (tests added for new behavior)
- [ ] New rules/patterns have stable ids; secret tests use fake fixtures
- [ ] `CHANGELOG.md` updated for user-facing changes
- [ ] Regenerated `examples/sample-report.*` if output changed

This project follows the [Contributor Covenant](./CODE_OF_CONDUCT.md).
