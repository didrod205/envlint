# envlint — Product & Launch Strategy

The strategy brief behind envlint, so the project can be maintained, marketed,
and grown by one person.

## 1. Idea & rationale

Every backend and full-stack project has `.env` files, and they cause two
recurring, expensive problems: **drift** (a key added to `.env` but not
`.env.example`, breaking onboarding and prod) and **leaks** (a real AWS/Stripe
key hardcoded and committed). Both are mechanical and high-stakes. envlint is a
**deterministic, local CLI** that syncs `.env` against its example, validates
syntax/schema, and scans for hardcoded secrets — with a score you can gate a
commit or CI run on. Because `.env` is sensitive, this *must* run locally; you
can't paste it into a SaaS or an LLM.

## 2. Competitor analysis

| Tool | Focus | Gap envlint fills |
| --- | --- | --- |
| **dotenv** | Loads `.env` at runtime | No validation at all |
| **dotenv-linter (Rust)** | Syntax linting | No example-sync, no secret detection, no schema/score |
| **gitleaks / trufflehog** | Repo-wide secret scanning | Heavy, security-team tools; not `.env`-focused, no key-sync or schema |
| **envalid / zod env schemas** | Runtime schema validation in code | Requires app code; not a standalone file linter or secret scanner |
| **dotenv-safe** | Fails app if keys missing | Runtime only; no secret scan, no report, no CI-friendly output |

**White space:** one lightweight CLI that does **example-sync + syntax/schema +
secret detection + a gate-able score/report**, with zero runtime coupling.

## 3. Differentiation

- **Three jobs in one** — sync, hygiene/schema, and secret scanning.
- **Local & private** — secrets masked, never transmitted; works offline.
- **Deterministic** — same file → same result; perfect for pre-commit/CI.
- **Dependency-light** — hand-rolled `.env` parser; only `cac` + `picocolors`.
- **Transparent** — every rule and secret pattern is inspectable and tunable.

## 4. Folder structure

```
envlint/
├─ src/
│  ├─ parse.ts             # dependency-free .env parser
│  ├─ secrets.ts           # provider patterns + entropy + placeholder logic
│  ├─ rules/               # sync / syntax / secretScan / schema + registry
│  ├─ score.ts, config.ts, types.ts
│  ├─ report/{json,markdown,console}.ts
│  ├─ index.ts, loader.ts, cli.ts
├─ tests/                  # vitest specs
├─ examples/ .env.example, .env.local, config + sample reports
└─ .github/, README.md, CONTRIBUTING.md, CHANGELOG.md, LICENSE, package.json
```

## 5. Source

Full TypeScript in `src/` (ESM+CJS via tsup), MIT-licensed. See README
"Programmatic API" and CONTRIBUTING "Adding a rule / secret pattern".

## 6. README

See [README.md](./README.md): one-liner, why-it-exists, features, install,
quick start, CLI usage, example result, config, 3 use cases, roadmap, FAQ,
contributing, license, sponsor (Lemon Squeezy), screenshot placeholder.

## 7. License

[MIT](./LICENSE).

## 8. GitHub topics

`dotenv`, `env`, `environment-variables`, `env-validation`, `dotenv-lint`,
`env-linter`, `secret-detection`, `secret-scanner`, `leaked-secrets`,
`12factor`, `config-validation`, `cli`, `devops`, `typescript`.

## 9. Product Hunt blurb

> **envlint — lint your `.env` and catch leaked secrets before you commit.**
> A free, local CLI that syncs your `.env` against `.env.example`, validates
> syntax and schema, and scans for hardcoded secrets (AWS, Stripe, GitHub,
> OpenAI, private keys…) with a score and JSON/Markdown reports. Nothing leaves
> your machine. `npx @didrod2539/envlint scan .env`. Gate it in a pre-commit
> hook or CI with `--min-score`.

## 10. npm name

Package `@didrod2539/envlint`, bin `envlint`. Scoped to satisfy npm's
name-similarity policy while keeping the memorable `*lint` brand and the
high-intent `env` keyword. ESM+CJS+types.

## 11. SEO/keyword strategy

- **Primary:** dotenv lint, env validation, env file checker, secret detection,
  leaked secret scanner, .env.example sync, environment variable validation.
- **Long-tail:** "check .env against example", "detect aws key in .env",
  "pre-commit hook for secrets in env", "env file linter CI".
- **Channels:** README (keyword-rich + FAQ), npm keywords, GitHub topics, a
  dev.to post ("How a hardcoded key in .env leaked — and the linter that catches
  it"), Product Hunt, r/node, r/webdev, r/devops, Show HN, lobste.rs.
- **Content moat:** a "secret patterns reference" page (which providers, formats)
  that doubles as docs and ranks for "AWS/Stripe key format".

## 12. Monetization

- **Sponsorship via Lemon Squeezy only** (one-time/recurring) — FUNDING.yml +
  README. Funds: more secret patterns, a pre-commit hook + GitHub Action, a
  `--fix` mode, multi-environment diffing, issue triage.
- **Future optional paid tier (never gates the OSS):** a hosted org-wide
  secret-leak dashboard / scheduled scans / PR-commenting GitHub App. CLI +
  library stay free and MIT forever.

## 13. Maintenance plan (one person)

- Each rule is an isolated pure function with its own test → low-risk changes.
- Secret patterns are a declarative table; adding one is a one-line PR + a fake
  fixture test.
- CI matrix (Node 18/20/22) + example smoke test guards regressions.
- Tagged releases auto-publish via `release.yml`.
- Determinism + committed sample reports make output changes obvious in diffs.
