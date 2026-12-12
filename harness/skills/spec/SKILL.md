---
name: spec
description: Start, create or define a SPEC. Use whenever the user says they want to start a spec, define a feature before building it, or turn an idea or a ticket into a specification. Measures the risk first, interviews the user in Spanish only as deep as that risk needs, then writes SPEC-NNN in English with a short Spanish summary on top.
---

# Spec

Goal: one SPEC the Coder can build without inventing anything, as short as the risk allows. {{OWNER}} reads only the "{{SUMMARY}}". The SPEC lane and its steps are in `{{ABMH}}lanes/spec.md`.

Chat in Spanish. Files in English, except the "{{SUMMARY}}" block, which is Spanish.

## 1. Prepare (no questions yet)

1. Identify the project. If it is not obvious from the working directory or the request, ask once.
2. Read what exists in the docs folder: `MEMORY.md`, `GAPS.md` (an open gap this spec depends on becomes a question), `GLOSSARY.md` and `PROJECT_CONTEXT.md` if present, earlier `specs/` and `decisions/`, the ticket or request, and `{{CORE}}templates/SPEC.template.md`.
3. Facts are your job. Never ask what you can read in the repo, the docs folder or the tracker. Ask only for decisions.
4. Take the next free `SPEC-NNN` number. Numbers never reset.

## 2. Measure the risk

Decide the depth before the first question and say it in one line: `Riesgo: alto | medio | bajo — <reason>`. The same value goes in the summary's `Riesgo:` line.

- **Alto:** an always-SPEC item (`{{CORE}}AGENT_BASELINE.md` §7): database schema or migrations, auth or RLS, payments or billing, fiscal rules, contracts between modules, data deletion, cloud or infrastructure.
- **Medio or bajo:** everything else that came to the SPEC lane (work that spans sessions, or behaviour worth agreeing first). Both get the short interview.

## 3. Interview

- Rounds of at most 4 numbered questions. Each: one line for the question, one for the recommended answer, worded so "sí" accepts it. Prefer closed options. Wait for the answers before the next round.
- Settled answers unlock the questions that depend on them. Do not ask those earlier.
- Challenge a term that conflicts with the glossary and a request outside the current focus. If the scope itself is unclear, run `{{CORE}}protocols/GRILL.md` first.

Always cover:

1. **Goal and why:** what is built, for whom, why now, and what is explicitly out.
2. **Done when:** observable results, each with its proof (command, test, screenshot) and the evidence that stays.
3. **Must keep working:** earlier SPECs, decisions or features it touches. Propose the list from what you read; ask only to confirm it.

Only for risk `alto`, also:

4. **Security, auth and data:** what changes in login, tokens, permissions, deletion or migration. Never decide these yourself; behaviour nobody asked for is not in the spec.
5. **Risk and rollback:** what can go wrong, how to undo it once live, whether the data comes back, what to watch after deploy. Propose the answer from the stack; an irreversible change goes to human-only decisions.
6. **Human-only decisions:** what the agent must stop and ask about while building, and what {{OWNER}} applies by hand (such as migrations on a hosted database).

Edge cases only when they change behaviour, at either depth.

## 4. Write

1. Fill `SPEC.template.md` into `specs/SPEC-NNN-{slug}.md` in the docs folder. Fill only the sections the work needs; a `medio` or `bajo` SPEC usually needs Overview, requirements, Must keep working and Done when. Aim for ≤ 8 KB, never over 16 KB; above that, split by concern.
2. Every requirement is testable. Every assumption you made goes in the "{{SUMMARY}}" under "Decisiones que tomó el agente" or in Open questions. Never hide one.
3. What the project does not know and nobody answered goes to `GAPS.md`, not into the SPEC as an assumption.
4. Large work or many tasks: propose a TASKS list (`{{CORE}}templates/TASK.template.md`) as {{OWNER}}'s progress tracker, one status per T. Otherwise none.
5. Write the "{{SUMMARY}}" last: Spanish, ≤ 10 lines, plain words. Set `Status: draft`.

## 5. Close

Show {{OWNER}} only the "{{SUMMARY}}" and the file path, and ask: "¿Esto te encaja o cambio algo?". Apply changes and repeat. Set `Status: approved` only after {{OWNER}} confirms. Nothing is built before that.

Suggest `abms-spec-review` only for risk `alto`; otherwise only if {{OWNER}} asks.
