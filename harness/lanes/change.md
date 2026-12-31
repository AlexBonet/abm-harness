# Lane: Cambio

> Authorised work that is understood and contained. The default lane. First line of the turn: `Carril: Cambio — <reason>`.

## Entry

- The work is authorised, understood and has no always-SPEC item.
- The goal and "done when" live in the chat or the Plane ticket. No task document.

## Steps

1. Measure the risk first.
2. Show the mini plan and wait for {{OWNER}}'s yes (`{{CORE}}AGENT_BASELINE.md` §7, Plan first). Reading to write it is fine; editing is not.
3. Implement; tests first where the project has tests. Delegate only when it pays (`{{CORE}}AGENT_BASELINE.md` §9).
4. Update the project docs only if something not derivable from the code changed.
5. Run the Verify Gate (`{{ABMH}}gates/test.md`). Assign the tier (`{{ABMH}}gates/review.md`).
6. Launch the Reviewer yourself (Revisión gate): APPROVED closes, one REJECTED is fixed and reviewed again, a second one stops and goes to {{OWNER}}.
7. Deliver the Post-Flight report (`{{CORE}}templates/POST_FLIGHT.template.md`).

## Ends when

- The Verify Gate passes, the Reviewer verdict is APPROVED and the Post-Flight report is delivered.

## Gates

- Prueba (`{{ABMH}}gates/test.md`) and Revisión (`{{ABMH}}gates/review.md`), always.

## Escalates to SPEC when

- An always-SPEC item appears: stop before that edit and ask.
- The work spans sessions or its behavior needs to be agreed before building (`{{ABMH}}lanes/spec.md`).
- In doubt between Cambio and SPEC: SPEC, and say so.
