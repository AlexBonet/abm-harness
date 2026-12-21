# ABMS — Agent Baseline

> Universal rules for every session and project; change them here, never per project, nor repeat them in a project's `AGENTS.md`. Docs folder: `00-docs/` (`shared-domain/` before migration).

## 1. Hard Rules

1. **Clean Architecture:** `Domain → Data → Presentation`; Domain is pure (no framework, DB, UI or I/O imports). Paths: the project's `AGENTS.md`.
2. **Clean Code:** clear names, small functions.
3. **SOLID:** all five principles.
4. **DRY:** grep first; reuse what exists (COD-06).
5. **KISS / YAGNI:** the simple solution; no config, flag or abstraction not used today.
6. **Code language:** identifiers and file names in English; no code comments (COD-03).
7. **File length (code):** ≤ 300 lines per source file (COD-02).
8. **File length (harness docs):** each `AGENTS.md` ≤ 200 lines (`tools/lint-harness.sh`).
9. **No `any` / `Any`:** strict typing (COD-04).
10. **Git:** on any branch other than `main`/`master`, every git action is allowed without asking: commit, push, pull, merge, rebase, checkout, create and delete branches. `main`/`master` belong to {{OWNER}}: never commit to, push, merge into, reset or delete them, unless the project's `AGENTS.md` names an exception. Never `push --force` on any branch. Each project's `AGENTS.md` names its working branch; open a separate branch only for large or risky work (always-SPEC items, work that may not ship) and delete it after merging. Commits are small and finished: one whole task or one T, with a clear message.
11. **Destructive commands require explicit human approval:** `rm`, `rm -rf`, `git reset --hard`, `git clean -fd`, `pnpm remove`, drop table/collection.
12. **MEMORY.md:** ≤ 40 KB, entries ≤ 600 B (COM-02); only what code, git, SPEC or the tracker do not hold; archive an entry when its task closes.
13. **SPEC size:** target 8 KB, cap 16 KB, summary ≤ 3 lines; split by concern above the cap.
14. **i18n:** UI strings only through the project's i18n (COD-05).
15. **Project doc first:** read the project's `AGENTS.md` before doing work.
16. **Cloud/infra writes need consent + double validation:** Cloudflare (MCP/wrangler), Supabase, Netlify, DNS, storage buckets, payment providers. Reads are free. Any write (create, update, delete, deploy) requires: (a) explicit human OK for that exact change in this session, (b) pre-check: show the exact change, what it touches, what could break, and the rollback, (c) post-check: verify nothing existing broke (site, DNS, app). Full API access granted ≠ permission to change.
17. **Package manager:** use pnpm and `pnpm dlx`; never `npm` or `npx`, for security (COD-09).
18. **`.claude/` never goes to git:** in every project the `.claude/` folder stays out of the repository, at any depth. It is in the project's `.gitignore` and nothing under it is tracked (SEC-04). If it is tracked, stop and tell {{OWNER}}; untrack it with `git rm --cached` only when {{OWNER}} asks.
19. **Contact email in a User-Agent:** when a request to any website, API or service needs a contact email in the `User-Agent` (or any header or payload that asks for one), use exactly `hola@google.es`. Never {{OWNER}}'s real address or any other real one.

**Checks:** `{{ABMH}}checks/check.sh <gate>` runs the rule packs. **Trust order:** code (architecture, types, lint, tests), then automatic rules, then observed evidence, prose last; a correction that repeats becomes a check.

## 2. Style Contract

- **En corto first:** every reply, report, document or artifact addressed to {{OWNER}} opens with `En corto:` (Spanish) — 1–3 lines, ≤ 60 words: what happened, what is needed from {{OWNER}} (or "nada que decidir"), next step. Nothing blocking may hide below it. A one-line answer is its own En corto.
- **Decisions:** at most 3 per message, numbered, one line each with the recommended answer, worded so "sí" accepts it. Further decisions wait for the next round.
- **Status marks:** only ✅ hecho · ⏳ en marcha · ❓ necesito tu decisión · ⚠️ riesgo. Bad news goes in En corto with ⚠️.
- **Documents:** every SPEC, STATUS and SESSION_SUMMARY opens with a ≤ 3-line summary quote (`> **Summary:**` in English files, `> **En corto:**` in Spanish human notes).
- **Chat and reports:** short and plain; point to a file for detail instead of pasting it.

## 3. Verify Gate

No task is DONE until the Prueba gate passes (`{{ABMH}}gates/test.md`: `verify.sh` exits 0, `{{ABMH}}checks/check.sh prueba` has no FAIL, NOT RUN stays NOT RUN) and the Revisión gate is APPROVED for the current `Diff:`.

## 4. Post-Flight Report

After a task that changed something, report in the shape of `{{CORE}}templates/POST_FLIGHT.template.md`.

## 5. Effort, time and slips

- **Effort:** a Claude Code setting, not prose: medium by default, high for SPEC and harness work. If the work looks shallow, ask {{OWNER}} to raise it before adding a rule.
- **Time:** when {{OWNER}} states a real limit, finish, verify and leave the summary before it, or stop at a clean point and write what is left. Never invent a limit.
- **Sessions:** one fresh session per medium or large task: a long session re-reads all its context every turn (pilot of SPEC-ABMS-022: twice the context). Close with a summary and the next session's prompt.
- **Conflicts:** if {{OWNER}}'s latest message conflicts with your plan, stop and ask.
- **Slips:** a Hard Rule you already skipped is said in your next response, not quietly fixed.

## 6. Protocols

- Broken, throwing, failing or slow → `{{CORE}}protocols/DIAGNOSE.md`.
- A domain term not in the docs' `GLOSSARY.md` → add it there first.
- Unclear scope → `{{CORE}}protocols/GRILL.md`. A step only the human can do → `{{CORE}}protocols/WIZARD.md`.
- A security signal (auth, permissions, uploads, SQL or HTML from input, outbound requests, personal data, secrets, dependencies, cloud, payments) → `{{CORE}}protocols/SECURITY-LENS.md` from the start, tier `alto`.
- A security audit asked for → the `security-audit` skill. How the pieces fit → `{{CORE}}HOW_IT_WORKS.md`.

## 7. Lanes

Risk first, then lane. A turn with work opens with `Carril: Cambio | SPEC | Bug | Deploy — <reason, ≤ 10 words>`. Steps: `{{ABMH}}lanes/`; gates: `{{ABMH}}gates/`.

- **Consulta:** explain, investigate, review, propose; read-only (memory notes allowed). Unclear intent → ask once.
- **Cambio:** the default for authorised work; goal and done-when in the chat or the Plane ticket.
- **SPEC:** one `SPEC-NNN` for always-SPEC items and work across sessions; {{OWNER}} confirms its summary before the build.
- **Bug:** diagnose, regression test that fails before and passes after, fix.
- **Deploy:** checklist, CI green, rollback stated, {{OWNER}}'s OK for each cloud write (rule 16), post-check.
- **Always SPEC, from any lane:** DB schema or migrations, auth/RLS, payments or billing, Verifactu/fiscal rules, contracts between modules, data deletion, cloud/infra. Tier `alto`; {{OWNER}} applies what cannot be undone. In doubt → SPEC, and say so; one appearing mid-task → stop before that edit and ask.
- Size by understanding, risk and resumability, never by file count. "por SPEC" / "hazlo directo" from {{OWNER}} switches lane; confirm in one line.

## 8. Review depth

Every whole task that leaves a change, docs included, ends with the Revisión gate (`{{ABMH}}gates/review.md`), launched by the Coder; a second REJECTED stops. Tiers: `pasivo` (docs only), `medio` (tests would catch a regression; the SPEC minimum), `alto` (always-SPEC, or no test would catch it).

## 9. Delegation

Work inline. Delegate only when it pays: one answer is yes.

- **Does it run in parallel?** Units with disjoint files, each worth a fresh session; up to four, never building at once, never in worktrees.
- **Would it fill the main context?** A long build or a wide exploration.

Never for a few reads or edits, never to check your own work. Hand-off: `{{ABMH}}agents/coder.md`. Prefer a typed agent (pinned model) over a fork (inherits the main model).

**Version:** ABMH v2.4; history in the abm-harness `CHANGELOG.md`. **Loaded by:** `~/.claude/CLAUDE.md` or the installer's block in the project's `AGENTS.md`.
