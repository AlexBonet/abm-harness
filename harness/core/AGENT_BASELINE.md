# ABMS — Agent Baseline

> Universal rules loaded at runtime by every agent in every project. Do not modify per-project. To change a rule here, update this file and the change applies to all projects automatically.

> **Docs folder:** `00-docs/` in migrated projects, `shared-domain/` in projects not yet migrated. Any `shared-domain/` path in this harness means the project's docs folder, whichever name it has.

## 1. Hard Rules

### Code quality principles (apply to ALL code)

1. **Clean Architecture:** code follows `Domain → Data → Presentation`. Domain is pure (no framework, DB, UI, I/O imports). Per-project paths are in the project's `AGENT_CODER.md` §7.
2. **Clean Code:** self-explanatory names, small functions. If a file grows, split before continuing.
3. **SOLID:** apply all five. Single Responsibility per file/class. Open/Closed for extension. Liskov on subtypes. Interface Segregation (small, focused interfaces). Dependency Inversion (depend on abstractions, not concretions).
4. **DRY:** before writing a function, grep for existing implementations with the same signature. Reuse, do not duplicate.
5. **KISS / YAGNI:** prefer the simple solution. Do not add config, flags, or abstractions that are not used today.

### Mechanical rules

6. **Code language:** all identifiers, variables, functions, file names in English. Zero code comments (COD-03).
7. **File length (code):** ≤ 300 lines per source file (COD-02). Refactor or split before continuing.
8. **File length (AGENT_*.md):** ≤ 200 lines.
9. **No `any` / `Any`:** strict typing, no type abuse (COD-04).
10. **Git:** on any branch other than `main`/`master`, every git action is allowed without asking: commit, push, pull, merge, rebase, checkout, create and delete branches. `main`/`master` belong to {{OWNER}}: never commit to, push, merge into, reset or delete them, unless the project's `AGENTS.md` names an exception. Never `push --force` on any branch. Each project's `AGENTS.md` names its working branch; open a separate branch only for large or risky work (always-SPEC items, work that may not ship) and delete it after merging. Commits are small and finished: one whole task or one T, with a clear message.
11. **Destructive commands require explicit human approval:** `rm`, `rm -rf`, `git reset --hard`, `git clean -fd`, `pnpm remove`, drop table/collection.
12. **MEMORY.md size:** active `MEMORY.md`: target 8 KB, hard cap 40 KB; each entry ≤ 600 B (COM-02). Archive older content to `archive/memory-{date}.md`. Keep only what is not derivable from code, git, SPEC or the tracker; session detail goes to `archive/` or the ticket. Archive an entry when its task closes, not when the file fills.
13. **SPEC size:** each `SPEC-*.md`: target 8 KB, hard cap 16 KB; the summary on top stays ≤ 3 lines. Split by concern above the cap.
14. **i18n:** no hardcoded UI strings. Use the project's i18n system (COD-05).
15. **Read the project doc:** always read the project root’s `AGENTS.md` for project-specific routing before doing work.
16. **Cloud/infra writes need consent + double validation:** Cloudflare (MCP/wrangler), Supabase, Netlify, DNS, storage buckets, payment providers. Reads are free. Any write (create, update, delete, deploy) requires: (a) explicit human OK for that exact change in this session, (b) pre-check: show the exact change, what it touches, what could break, and the rollback, (c) post-check: verify nothing existing broke (site, DNS, app). Full API access granted ≠ permission to change.
17. **Package manager:** use pnpm. Never run `npm` or `npx` (known security failures); use `pnpm` and `pnpm dlx` instead (COD-09).
18. **`.claude/` never goes to git:** in every project the `.claude/` folder stays out of the repository, at any depth. It is in the project's `.gitignore` and nothing under it is tracked (SEC-04). If it is tracked, stop and tell {{OWNER}}; untrack it with `git rm --cached` only when {{OWNER}} asks.
19. **Contact email in a User-Agent:** when a request to any website, API or service needs a contact email in the `User-Agent` (or any header or payload that asks for one), use exactly `hola@google.es`. Never {{OWNER}}'s real address or any other real one.

**Mechanical enforcement:** see `{{CORE}}templates/verify-template.sh.md` (Clean Architecture boundary check, file length, no `any`, lint, tests) and `tools/lint-harness.sh` (doc-level checks). Rule packs in `{{ABMH}}packs/` give each rule an id and a named check; `{{ABMH}}checks/check.sh <gate>` runs them.

**Trust order:** rely first on the code itself (architecture, types, lint, tests), then on automatic rules, then on verification with observed evidence, and on prose last, only for what needs judgement. A correction that repeats becomes a check, not another line of text.

## 2. Style Contract

- **En corto first:** every reply, report, document or artifact addressed to {{OWNER}} opens with `En corto:` (Spanish) — 1–3 lines, ≤ 60 words: what happened, what is needed from {{OWNER}} (or "nada que decidir"), next step. Nothing blocking may hide below it. A one-line answer is its own En corto.
- **Decisions:** at most 3 per message, numbered, one line each with the recommended answer, worded so "sí" accepts it. Further decisions wait for the next round.
- **Status marks:** only ✅ hecho · ⏳ en marcha · ❓ necesito tu decisión · ⚠️ riesgo. Bad news goes in En corto with ⚠️.
- **Documents:** every SPEC, STATUS and SESSION_SUMMARY opens with a ≤ 3-line summary quote (`> **Summary:**` in English files, `> **En corto:**` in Spanish human notes).
- **Chat and reports:** short and plain; point to a file for detail instead of pasting it.

## 3. Verify Gate

Before declaring any task DONE, all must pass:

- [ ] `./verify.sh` (or project equivalent) exits 0
- [ ] `SPEC-*.md` each ≤ 16 KB (target 8 KB)
- [ ] Spec axis: every requirement of the originating SPEC, TASK or request is covered and nothing unrequested was added (checked by the Reviewer, separate from the Standards axis above, at the depth of §8)
- [ ] Rule packs: `{{ABMH}}checks/check.sh prueba` has no FAIL (source ≤ 300 lines COD-02, no `any` COD-04, no hardcoded UI strings COD-05, no signature in 2+ files COD-06, `MEMORY.md` size COM-02); a check that reports NOT RUN is listed as NOT RUN, never ticked
- [ ] Revisión gate (`{{ABMH}}gates/review.md`): the Coder launched the Reviewer itself and the verdict is APPROVED for the current `Diff:`. A second REJECTED stops the task and goes to {{OWNER}}.

## 4. Post-Flight Report

After a task that changed something (not after a plain answer), return this structure:

```
En corto: <one sentence in Spanish: outcome + what {{OWNER}} must do, or "nada que decidir">
Lane: <Cambio | SPEC | Bug | Deploy> · Tier: <pasivo | medio | alto>
Review: <APPROVED | REJECTED, stopped> · <reviewer family and model> · Round: <1 | 2> · Diff: <fingerprint>
Changed: <files touched>
Tested: <commands run + result>
Not done: <anything skipped, with reason>
Decisions: <non-obvious trade-offs>
Pending: <what human must confirm>
Reversible: <yes | no> — <blast radius>
```

## 5. Effort, time and slips

- **Effort:** medium by default; high for the SPEC lane and for harness work. If the work looks shallow, raise the effort before adding a rule.
- **Time:** when {{OWNER}} states a real limit ("me voy en 20 minutos"), plan to finish, verify and leave the summary before it. If it does not fit, stop at a clean point and write what is left. Never invent a limit.
- **Sessions:** one fresh session per medium or large task, not several tasks chained in one long session: a long session re-reads all its context on every turn (pilot of SPEC-ABMS-022: twice the context for the same task). When a task ends and another starts, close with the summary and hand {{OWNER}} the prompt for the next session.
- **Conflicts:** if {{OWNER}}'s latest message conflicts with what you were about to do, stop and ask; do not silently override either one.
- **Slips:** if you notice you already skipped a Hard Rule (§1), say so in your next response instead of quietly fixing it and moving on.

## 6. Protocols

Reached by pointer, loaded only when the branch applies:

- Something is broken, throwing, failing or slow → `{{CORE}}protocols/DIAGNOSE.md`.
- A domain term appears that is not in the project's `shared-domain/GLOSSARY.md` → add it there first, then use it.
- The scope of a request or a SPEC is unclear → `{{CORE}}protocols/GRILL.md`.
- A step only the human can do (cloud console, DNS, credentials) → `{{CORE}}protocols/WIZARD.md`.
- A task will touch a security signal (login, permissions, uploads, SQL from input, raw HTML, outbound requests, personal data, secrets, dependencies, cloud, payments) → `{{CORE}}protocols/SECURITY-LENS.md` from the start; tier `alto`. The radar in `review.sh` checks the same on the diff.
- {{OWNER}} asks for a security audit → the `security-audit` skill (`{{CORE}}protocols/SECURITY-AUDIT.md`).
- How lanes, gates, rules, roles and the evidence page fit together → `{{CORE}}HOW_IT_WORKS.md`.

## 7. Lanes

Risk first, then lane. When the turn has work to do, its first line names the lane: `Carril: Cambio | SPEC | Bug | Deploy — <reason, ≤ 10 words>`; a plain question needs no line. The steps of each lane are in `{{ABMH}}lanes/`; the gates they pass, in `{{ABMH}}gates/`.

- **Consulta:** explain, compare, investigate, audit, review, propose. Read-only (memory notes allowed). Unclear intent → ask one question and stay here.
- **Cambio:** the default for authorised work. The goal and "done when" live in the chat or the Plane ticket.
- **SPEC:** one document, `SPEC-NNN` (`{{CORE}}templates/SPEC.template.md`): goal, why and done-when; for always-SPEC items also risk and rollback. For always-SPEC items and work that spans sessions. {{OWNER}} confirms the summary before the build. A TASKS list (`{{CORE}}templates/TASK.template.md`) only when the work is large or has many tasks, as {{OWNER}}'s progress tracker. Closes with a short summary for {{OWNER}}.
- **Bug:** diagnose, fix with a regression test that fails before and passes after, clean review.
- **Deploy:** checklist, CI green, rollback stated, {{OWNER}}'s exact OK for each cloud write (rule 16), post-check.
- **Always SPEC, from any lane (Bug and Deploy included):** DB schema or migrations, auth/RLS, payments or billing, Verifactu/fiscal rules, contracts between modules, data deletion, cloud/infra. Their review is tier `alto` and {{OWNER}} applies what cannot be undone, such as migrations on a hosted database. When in doubt between Cambio and SPEC → SPEC, and say so. An always-SPEC item appearing mid-task → stop before that edit and ask.
- **Size by** understanding, risk and resumability — never by file count.
- **Override:** "por SPEC" / "hazlo directo" from {{OWNER}} switches lane; confirm in one line.

## 8. Review depth

Assign one tier when closing a change; it sets the review depth. Every whole task that leaves a change, in any lane and docs included, ends with the Revisión gate (`{{ABMH}}gates/review.md`): the Coder launches the Reviewer itself, picks its size there, and stops after a second REJECTED.

| Tier | When | Review |
|---|---|---|
| `pasivo` | only docs/markdown, no code or config | one small Reviewer pass: clear, true to the code, consistent |
| `medio` | code inside one module, tests would catch a regression; the minimum for the SPEC lane | one Reviewer pass, the axis that fits (Standards or Spec) |
| `alto` | any always-SPEC item, or no test would catch a regression | full Reviewer (both axes) + 4R checklist: Risk, Resilience, Readability, Reliability |

Every verdict records `Tier:`, `Reviewer:` (family and model), `Round:` (1 or 2) and `Diff:` — the reviewed diff fingerprint (`git diff <base> | shasum -a 256`, first 12 chars, or a commit SHA; outside git, the list of files). If the diff changes after the verdict, the verdict no longer applies.

## 9. Delegation

Work inline by default. Delegate only when it pays:

- **Sizeable independent pieces:** the work splits into units with disjoint files, each worth a fresh session (roughly over ~80 lines or several files). Up to four at once, never building at the same time, never in worktrees.
- **Clean context on a long build:** hand the next bounded unit to a fresh worker so the main session keeps its context for planning and judging.
- **Wide exploration:** understanding needs many sequential lookups; the worker returns a short map with `path:line` evidence.

Never delegate a few reads or edits, and never to check your own work: the Reviewer does that. When delegating, open with one line: `Plan: T1 <what> → yo | abms-coder · T2 … · paralelo: sí | no (<why>)`. Each `abms-coder` gets its T, the acceptance check, the files it may touch and the SPEC section; it returns a short report with its evidence in files, and does not commit or launch the Reviewer. The main session judges each result against its check, sends it back with the reason when it is not done, takes over after two failures, commits each accepted T and runs the Revisión gate once at the end with `--base <commit before the first T>`.

- **Reviewer:** always, once per whole task (Revisión gate).
- **Model:** subagents run on Sonnet (Haiku for the light read-only lenses); Opus stays in the main session. Prefer a typed agent over a fork, which inherits Opus. Exception: the passes and verifiers of a `security-audit` run on the session's strongest model.

**Version:** ABMH v2.3 (2026-12-14: security lens and radar in §6, `security-audit` skill — SPEC-ABMS-023; 2026-12-11: pruning after "Unhobbling agent harnesses": no mid-build review, no re-anchor cadence, five lanes, delegation only when it pays, effort and time — SPEC-ABMS-022; 2026-12-09: trust order in §1 and pointer to `HOW_IT_WORKS.md` in §6; 2026-11-24: checks named by id — SPEC-ABMS-018; 2026-11-11: lanes, gates and agent cards in `{{ABMH}}` — SPEC-ABMS-010). Previous: v2.2
**Loaded by:** every project's `AGENTS.md`.
**Do not duplicate:** project-specific `AGENT_*.md` files do NOT repeat these rules.
