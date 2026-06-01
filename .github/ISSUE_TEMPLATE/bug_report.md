---
name: Bug report
about: A wrong or unexpected lint result
title: ""
labels: bug
assignees: ""
---

**What happened**
A clear description of the bug.

**Minimal reproduction**
The smallest `.env` snippet that triggers it (REDACT real secrets — use a fake
placeholder):

```dotenv
FOO=bar
```

```bash
envlint scan ...
```

**Expected vs actual**
What you expected, and what envlint reported (paste the rule id, e.g.
`secret-detected`).

**Environment**
- envlint version: (`envlint --version`)
- Node version: (`node -v`)
- OS:
