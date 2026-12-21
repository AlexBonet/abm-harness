# Lane: SPEC

> One document, then build. For always-SPEC items and work that spans sessions. First line of the turn: `Carril: SPEC — <reason>`.

## Entry

- An always-SPEC item: DB schema or migrations, auth/RLS, payments or billing, fiscal rules, contracts between modules, data deletion, cloud/infra.
- Work that spans sessions or whose behavior is worth agreeing first.
- Any work in doubt between Cambio and SPEC.

## Steps

1. Measure the risk first.
2. Write `specs/SPEC-NNN-{slug}.md` in the project docs with the `spec` skill (`{{CORE}}templates/SPEC.template.md`): goal, why and done-when; for an always-SPEC item also risk and rollback. If scope is unclear, interview first (`{{CORE}}protocols/GRILL.md`).
3. {{OWNER}} confirms the summary. Nothing is built before that.
4. Large work or many tasks: add a TASKS list (`{{CORE}}templates/TASK.template.md`) as {{OWNER}}'s progress tracker, one status per T.
5. Implement; tests first where the project has tests. A design decision or a change to a contract between modules is recorded as an ADR in the docs' `decisions/`; `{{ABMH}}strict.md` applies when it exists. Delegate only when it pays (`{{CORE}}AGENT_BASELINE.md` §9).
6. Run the Verify Gate, then launch the Reviewer yourself (Revisión gate): tier `alto` for always-SPEC items, at least `medio` otherwise. A second REJECTED stops and goes to {{OWNER}}.
7. {{OWNER}} applies what cannot be undone, such as migrations on a hosted database.
8. Close with a short summary for {{OWNER}}: what was built, what changed from the SPEC, what is left, in the Post-Flight shape (`{{CORE}}templates/POST_FLIGHT.template.md`).

## Ends when

- Every done-when item is ticked with evidence, the Verify Gate passes, the Reviewer verdict is APPROVED with `Tier:`, `Diff:`, `Reviewer:` and `Round:`, and the closing summary is delivered.

## Gates

- Prueba (`{{ABMH}}gates/test.md`) and Revisión (`{{ABMH}}gates/review.md`), always; also Seguridad when auth, payments or RLS are touched (`{{ABMH}}gates/security.md`).

## Escalates to SPEC when

- This is the top lane. The SPEC grows past 16 KB: split it by concern.
