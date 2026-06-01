# Changelog

All notable changes are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/) and this project adheres to
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-06-01

### Added

- Initial public release.
- `scan` command: lint `.env` files / directories.
- `report` command: re-render a saved JSON report as Markdown.
- `init` command: scaffold an `envlint.config.json` (with an example schema).
- Dependency-free `.env` parser (quotes, `export`, comments, duplicate tracking).
- Sync rules: missing keys and extra/undocumented keys vs `.env.example`
  (auto-detected: `.env.example` / `.env.sample` / `.env.template` / `.env.dist`).
- Syntax & hygiene rules: duplicate keys, invalid key names, empty values,
  placeholder values, unquoted values with spaces, trailing whitespace,
  lowercase keys.
- Secret detection: provider patterns (AWS, GitHub, Stripe, Google, OpenAI,
  Anthropic, Slack, Twilio, SendGrid, npm, JWT, private keys) plus a Shannon-
  entropy fallback; placeholders ignored; secrets masked in output.
- Optional per-key schema: `type` (string/number/boolean/url/email/port),
  `enum`, `pattern`.
- Score with an A–F grade per file and overall; secrets weighted heaviest.
- JSON (`--json`) and Markdown (`--md`) export; colored console output.
- CI gate: `--min-score` (non-zero exit); `--no-secrets` toggle.
- Config file support: example, ignore lists, allow-empty, entropy tuning,
  schema, rule severities.
- Programmatic API: `analyze`, `buildReport`, `parseEnv`, `scanValue`,
  `toJSON`, `toMarkdown`.
- ESM + CJS + TypeScript types.

[0.1.0]: https://github.com/didrod205/envlint/releases/tag/v0.1.0
