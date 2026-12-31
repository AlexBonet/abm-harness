# Lane: Bug

> Something is broken, throwing, failing or slow. First line of the turn: `Carril: Bug — <reason>`.

## Entry

- A failure is observed: an error, a wrong result or a regression, often from a monitoring alert.

## Steps

1. Measure the risk first: a fix that touches an always-SPEC item goes to SPEC.
2. Diagnose with the `diagnose` skill (`{{CORE}}protocols/DIAGNOSE.md`): reproduce, isolate, state the cause in one line.
3. Show the cause and the mini plan of the fix, and wait for {{OWNER}}'s yes (`{{CORE}}AGENT_BASELINE.md` §7, Plan first).
4. Write a regression test that fails before the fix.
5. Make the smallest fix that makes it pass.
6. Run the Verify Gate.
7. Launch the Reviewer yourself (Revisión gate): tier `medio`, `alto` if data is involved. A second REJECTED stops and goes to {{OWNER}}.
8. Deliver the Post-Flight report (`{{CORE}}templates/POST_FLIGHT.template.md`) with the cause in `Decisions:`.

## Ends when

- The test failed before and passes after, the cause is written down in one line, and the Reviewer verdict is APPROVED.

## Gates

- Prueba (`{{ABMH}}gates/test.md`) and Revisión (`{{ABMH}}gates/review.md`).

## Escalates to SPEC when

- The fix touches an always-SPEC item (stop before that edit and ask).
- The cause is a design flaw: use the SPEC lane (`{{ABMH}}lanes/spec.md`).
