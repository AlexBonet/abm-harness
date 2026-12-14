---
name: security-audit
description: Full security audit of a project on demand. Use when the user asks for a "security audit", "auditoría de seguridad", "audita la seguridad" or "pentest del proyecto". Not for routine reviews of a change; those get the security radar lens inside the Reviewer.
---

# security-audit

Read `{{CORE}}protocols/SECURITY-AUDIT.md` and follow it step by step. Chat in the language of the project; anything written to files in English.

## Non-negotiables

- Read-only on cloud and production. Attacks run only against a local stack (Docker, local database, local dev server). Nothing leaves the machine without {{OWNER}}'s OK.
- No proof, no finding. Each finding needs a failing test or an attack script that runs; without one it is dropped or kept as low, "needs validation".
- Fresh eyes at every judging step: at least two independent passes, a fresh verifier that tries to refute each finding, and an agent that never saw the fix tries variants against it.
- Fixes go through the Bug lane, one per finding, each with a regression test that fails before and passes after. Infra and cloud fixes are apply and rollback scripts that {{OWNER}} runs.

## Reference files

Every pass and every verifier reads both:

- `references/checklist.md`: where to look and the questions to ask of each route, edge and deploy surface.
- `references/judging.md`: threat model, git-history mining, chains, dedupe, false-positive rules, severity and the finding record.

Sources: ideas from Cloudflare's `security-audit` skill (MIT licence) and Google's Mantis (Apache-2.0 licence). Ideas only; the wording is our own.
