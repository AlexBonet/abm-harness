# Post-Flight report

> The report after a task that changed something, delivered at the closing step of every lane except Consulta. Not after a plain answer.

```
En corto: <one sentence in Spanish: outcome + what {{OWNER}} must do, or "nada que decidir">
Lane: <Cambio | SPEC | Bug | Deploy> · Tier: <pasivo | medio | alto>
Review: <APPROVED | REJECTED, stopped | NOT RUN> · <reviewer family and model> · Round: <1 | 2> · Diff: <fingerprint>
Changed: <files touched>
Tested: <commands run + result>
Not done: <anything skipped, with reason>
Decisions: <non-obvious trade-offs>
Pending: <what human must confirm>
Reversible: <yes | no> — <blast radius>
```

- `Review:` comes from `review.sh` and the Revisión gate (`{{ABMH}}gates/review.md`). If `review.sh` did not run, write `NOT RUN`, never APPROVED; a review by any other agent does not replace it.
- Repeat only claims the Reviewer saw.
