# How the harness works

> **Summary:** One page for people and agents. A request is measured for risk, takes a lane, is built under automatic rules, is proven with evidence and is reviewed by someone who did not write it. {{OWNER}} decides on the result, not on the mechanics. Rules live in `{{CORE}}AGENT_BASELINE.md`; this page only explains how the pieces fit.

## 1. The idea behind the pieces

The trust order is a rule of `{{CORE}}AGENT_BASELINE.md` §1; this section explains it. The pieces below lean on four things, from most to least dependable:

1. **The code itself:** architecture, types, lint, tests.
2. **Automatic rules:** scripts that say the same thing every time (§6).
3. **Verification with evidence:** real command output and screenshots (§5, §7).
4. **Prose:** written rules and memories, for what needs judgement.

That is why rule packs give each rule an id and a script, why the gates ask for observed evidence, and why a correction that repeats becomes a check.

## 2. Who does what

| Role | What it is | What it looks at | What it decides |
|---|---|---|---|
| Rules (checks and hooks) | Scripts, no model | The file or the command, at that moment | Warns or blocks, always the same |
| Coder | The agent that builds (`{{ABMH}}agents/coder.md`) | Real output: tests, `verify.sh`, screenshots | Nothing on its own: ticks each item with its evidence or NOT RUN |
| Reviewer | A separate agent with clean context (`{{ABMH}}agents/reviewer.md`) | The diff, the SPEC and what the Coder claims | APPROVED or REJECTED |
| {{OWNER}} | The person | The summary and the evidence | Whether the result is what was wanted |

The Coder shows "it works" with evidence. The Reviewer answers "is it well made and is it what was asked?". Their cards are the only ones in `{{ABMH}}agents/`; what each kind of work needs is in its lane and gates. Only the Reviewer has its own session.

## 3. The path of one request

1. **Risk first.** The agent measures the risk and, when there is work to do, names the lane in the first line of the turn.
2. **Lane.** The lane fixes the steps and the documents (table in §4).
3. **Mini plan.** The agent says what it understood and what it will change, and waits for {{OWNER}}'s yes. "sin plan" skips the wait. A hook repeats the rule with each message.
4. **Build.** Inline by default; handed to coders only when the work splits into sizeable independent pieces or a long build needs a clean context (`{{CORE}}AGENT_BASELINE.md` §9).
5. **Checks on edit.** Each edited source file is checked at once by a hook (§6).
6. **Prueba gate.** `verify.sh`, tests and rule packs; for interface changes, the evidence page (§7).
7. **Revisión gate.** The agent launches the Reviewer itself. First REJECTED: fix and review again. Second REJECTED: stop and tell {{OWNER}}.
8. **Report.** Post-Flight report, opened by `En corto:` with what {{OWNER}} must decide.

## 4. Lanes

| Lane | For | Documents |
|---|---|---|
| Consulta | Explain, compare, audit, propose. Read-only | none |
| Cambio | Authorised work that is understood and contained | none: goal and done-when in the chat or the Plane ticket |
| SPEC | Always-SPEC items, work that spans sessions, anything in doubt | one SPEC; a TASKS list only for large work |
| Bug | Something broken, failing or slow | diagnosis, fix with a regression test |
| Deploy | Publishing through the existing pipeline | checklist, rollback, {{OWNER}}'s OK per cloud write |

Always SPEC, from any lane: database schema or migrations, auth and row-level rules, payments or billing, fiscal rules, contracts between modules, data deletion, cloud and infrastructure. Steps of each lane: `{{ABMH}}lanes/`.

## 5. Gates

| Gate | Asks | Applies |
|---|---|---|
| Prueba | Does it behave as asked, with observed evidence? | every lane that changes the project |
| Revisión | Did someone with fresh context approve this exact diff? | every lane that leaves a change, docs included |
| Diseño | Is the screen legible, consistent and finished? | interface work |
| SEO | Can search engines find and read it? | public websites with the web pack |
| Seguridad | Are secrets, permissions and personal data safe? | when the change touches them; the radar spots it from the diff |
| Despliegue | Is the release ready, approved and reversible? | Deploy lane |

Each gate lists its rule ids and is run with `sh {{ABMH}}checks/check.sh <gate>`. A FAIL blocks. A check that did not run is reported as NOT RUN and is never ticked. Detail: `{{ABMH}}gates/`.

## 6. Rules that run alone

- **Rule packs** (`{{ABMH}}packs/`): each rule has an id (COD, COM, SEC, MIG, DEP, DSN, SEO) and one script in `{{ABMH}}checks/` that proves it.
- **Checks on edit:** a hook runs the fast code rules (pure domain, 300 lines, no comments, no `any`, no hardcoded interface text) on the file just edited and says how to fix a break. Mode per project with `edit_checks:` (`warn`, `block`, `off`); `sh {{ABMH}}checks/edit-stats.sh <project>` shows what it caught.
- **Security radar:** before each review, `{{ABMH}}reviewer/radar.sh` reads the diff for security signals (patterns in `radar-signals.txt`). A hit adds the questions of `{{CORE}}protocols/SECURITY-LENS.md` to the Reviewer at tier `alto` and prints `Radar:` to the Coder; no hit costs nothing. Docs-only changes never trigger it. A deep audit on request is the `security-audit` skill.
- **Review guard:** a stop hook refuses to close a turn once while the session's diff has no Reviewer verdict.
- **Git hook:** `pre-push` blocks a push that carries a secret or `.claude/` files, and stops agents from pushing to `main` or `master`.

## 7. Evidence page

For interface changes, `sh {{ABMH}}evidence/run.sh <project-dir> --request <file>` screenshots the named screens before (the base branch) and after (the working tree) and builds a local HTML page with both side by side.

- The screens and their names come from the project's feature map; the names are the shared vocabulary for "that screen".
- Scripts capture and assemble. A cheap model only writes what is seen. It approves nothing.
- {{OWNER}} approves by looking. The agent never ticks "seen" for {{OWNER}} and never takes the screen.
- Everything stays on localhost and in git-ignored files. Off unless `evidence: on`.

## 8. Switches per project

Settings live in the project's `.abmh/harness.yaml`. The ones used most:

| Key | Values | Default |
|---|---|---|
| `docsDir` | docs folder | `00-docs` |
| `edit_checks` | `warn`, `block`, `off` | `warn` |
| `evidence` | `on`, `off` | `off` |
| `evidence_map` | path to the feature map | none |
| `evidence_base` | git ref for "before" | `staging` |
| `reviewer` | `claude` | `claude` |

## 9. Changing the harness

- A rule changes once: in `{{CORE}}AGENT_BASELINE.md` for all projects, or in the project's `AGENTS.md` for one.
- The harness has one source. Copies in projects are generated from it and are never edited by hand.
- Rules a script can prove live in a pack, each with an id and its check in `{{ABMH}}checks/`; the rest is prose in the Baseline.
