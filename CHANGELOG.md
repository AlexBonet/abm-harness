# Changelog

> **Summary:** version history of the ABMH baseline (`harness/core/AGENT_BASELINE.md`), moved out of the baseline so it is not loaded in every session. Newest first.

- **v2.5** (2026-12-31): plan first. Every lane shows a mini plan and waits for the owner's yes before the first change; Consulta ends in a proposal and stops; "sin plan" / "hazlo directo" skips the wait, never always-SPEC. `guard.sh prompt` (UserPromptSubmit) repeats the rule with each message, except in runs without a person.
- **v2.4** (2026-12-21, SPEC-ABMS-024): baseline under 8 KB. The Post-Flight template moves to `core/templates/POST_FLIGHT.template.md`, the tier table to `gates/review.md`, the delegation hand-off to `agents/coder.md`, the Verify Gate checklist to `gates/test.md`; rules a check enforces shrink to their id and one sentence; prompt-audit findings F1–F5 applied (stale `AGENT_CODER.md` and `AGENT_*.md` pointers, "Loaded by", effort as a setting). The four hat cards (architect, designer, diagnostician, release-operator) were archived in T2.
- **v2.3** (2026-12-14, SPEC-ABMS-023): security lens and radar in §6, `security-audit` skill.
- **2026-12-11** (SPEC-ABMS-022): pruning after "Unhobbling agent harnesses": no mid-build review, no re-anchor cadence, five lanes, delegation only when it pays, effort and time.
- **2026-12-09:** trust order in §1 and pointer to `HOW_IT_WORKS.md` in §6.
- **2026-11-24** (SPEC-ABMS-018): checks named by id.
- **2026-11-11** (SPEC-ABMS-010): lanes, gates and agent cards in their own folders.
- **v2.2:** earlier history not recorded here.
