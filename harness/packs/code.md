# Pack: code

> **Summary:** rules every project's code follows, always strict. Each rule has an id and a named check; `{{ABMH}}checks/check.sh prueba` runs them and reports PASS, FAIL or NOT RUN per id.
> The stack packs (`code-kotlin`, `code-swift`, `code-astro-react`) give the checks their syntax; with no stack installed the stack-bound checks report NOT RUN.

| id | rule | check | type | gate |
| --- | --- | --- | --- | --- |
| COD-01 | Domain code imports no framework, database or UI | cod-01.sh | script | Prueba |
| COD-02 | No source file has more than 300 lines | cod-02.sh | script | Prueba |
| COD-03 | No code comments (tool directives allowed) | cod-03.sh | script | Prueba |
| COD-04 | No `any` / `Any` types | cod-04.sh | script | Prueba |
| COD-05 | No UI text outside the i18n resources | cod-05.sh | script | Prueba |
| COD-06 | No top-level function signature repeated in two files | cod-06.sh | script | Prueba |
| COD-07 | Changed source comes with a changed test | cod-07.sh | script | Prueba |
| COD-08 | The pre-push hook is active | cod-08.sh | hook | Prueba |
| COD-10 | A changed file keeps its line endings (no CRLF to LF or back) | cod-10.sh | script | Prueba |

## Settings

- `edit_checks` in `{{ABMH}}harness.yaml`: `off`, `warn` (default) or `block`. `checks/edit-check.sh` is a `PostToolUse` hook for `Edit`, `Write`, `MultiEdit` and `NotebookEdit`; it runs COD-01 to COD-05 on the edited file only and tells the agent how to fix each break. `warn` returns the message as context; `block` exits 2 only for breaks the edit introduced. The project is the nearest folder with `.abmh/harness.yaml`, else the git top level; a file with no installed stack, or a failure of the hook itself, ends silently. Every hit is logged in `.git/abmh-reviews/edit-checks.log`; `sh {{ABMH}}checks/edit-stats.sh [project...]` prints counts per project and rule. `ABMH_EDIT_BUDGET` sets the time limit in seconds (default 2).
- The code rules (COD-01 to COD-06) skip hidden folders (any name starting with `.`), `node_modules`, `build`, `dist`, `venv`, `site-packages`, `Pods`, `DerivedData`, `Vendor` and `vendor`, also for the edit hook. The other packs keep scanning them. Projects with `web_syntax: true` are the exception: there only `generated_sources` decides what is skipped, so a maintained file in a hidden folder is still checked.
- `domain_dir` in `{{ABMH}}harness.yaml`: the domain folder when it is not called `domain`.
- `ui-allowlist.txt` in the docs folder: files COD-05 skips, one path per line.
- `ABMH_BASE`: the git revision COD-07 and COD-10 compare against (default `HEAD`, so it sees uncommitted work only). After committing, or in CI, set it to the branch base, for example the merge-base with the main branch.
- `web_syntax: true` in the active harness configuration opts Astro/React COD-02/03/04/05 into syntax-aware detection; other stacks and unconfigured projects keep their existing checks. It requires Node, the project's TypeScript, and its Astro compiler for `.astro` files; analysis failures block the gate.
- `generated_sources` names an optional UTF-8 manifest for those opted-in checks only: one root-relative exact file or directory ending in `/`, followed by `|` and a reason. No globs, traversal or blanket test exemption. Review each entry; missing build output is allowed. Generated paths do not exempt other rules.
- Syntax-aware UI detection checks JSX/Astro text and literal `alt`, `title`, `placeholder` and `aria-label` values. It preserves the test/UI allowlist policy and does not infer arbitrary runtime strings, translations or text assembled in expressions.

## Fix on edit

| id | fix |
| --- | --- |
| COD-01 | Depend on an interface declared in the domain and implement it outside the domain. |
| COD-02 | Split the file by responsibility so each part stays under 300 lines. |
| COD-03 | Delete the comment and rename the code until the name says it. |
| COD-04 | Replace `any` with the real type. |
| COD-05 | Move the text to the project's i18n resources and read it from there. |

## Waiting for an agent

No script can judge these; they stay out until an agent check exists:

- Identifiers, variables, functions and file names in English (baseline rule 6).
- Small functions, self-explanatory names, SOLID (rules 2 and 3).
- DRY beyond top-level signatures, KISS and YAGNI (rules 4 and 5).
- Tests written before the code.
