# abm-harness

> **In short:** a working harness for coding agents (Claude Code first). It gives each project written rules, lanes chosen by risk, automatic checks and a reviewer who did not write the code. It installs inside the project from a plan you approve first, and it uninstalls the same way.

Español: [README.md](README.md)

## Quick start

You need Node 20 or later, git and pnpm. At the root of your project (detail in [Install and uninstall](#install-and-uninstall)):

```sh
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 init                      # shows the plan; writes nothing
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 init --accept-plan <id>   # installs exactly that plan
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 update                    # plan to update; accepted the same way
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 doctor                    # checks the install; changes nothing
pnpm dlx github:AlexBonet/abm-harness#v0.3.0 remove                    # plan to remove what it installed
```

## What the harness is

A good model with no harness touches files it should not, forgets what you said three messages ago or hands you 1000 lines nobody reviews. The harness is everything around the model that makes it work with discipline: written rules, scripts that check them, one path per kind of task and someone who reviews the result.

This repo holds two things:

- **The harness (ABMH)**, in `harness/`: working rules, lanes, gates, rule packs with their scripts, agent cards, skills, the reviewer and the evidence page.
- **The installer (`abmh`)**, a dependency-free Node script that copies the harness inside a project, shows the assistant where it is and can remove it without a trace.

It works with Claude Code, Codex, Gemini, Cursor and OpenCode, but the parts that need subagents (the reviewer, SPEC review) only run on Claude Code.

## How it works

Trust goes in this order: first the code itself (architecture, types, lint, tests), then automatic rules, then verification with real evidence and, last, prose (written rules, memories) only for what needs judgement. That is why a correction that repeats gets a check that verifies it.

### The path of one request

1. **Risk first.** The agent measures the risk and, when there is work, says so in the first line: `Carril: Cambio — …`.
2. **Lane.** The lane fixes the steps and the documents:

   | Lane | For | Documents |
   |---|---|---|
   | Consulta | Explain, compare, audit, propose. Read-only | none |
   | Cambio | Authorised, contained work (the default) | none: goal and done-when in the chat or the ticket |
   | SPEC | Risky work and work that spans sessions | one SPEC; a task list only when it is large |
   | Bug | Something broken, failing or slow | diagnosis and a test that fails before and passes after |
   | Deploy | Publishing through the existing pipeline | checklist, rollback and your OK for each cloud write |

   Always SPEC, from any lane: database schema or migrations, auth and RLS, payments, fiscal rules, contracts between modules, data deletion and cloud or infrastructure.
3. **Mini plan.** Before the first change, the agent says in 1 to 4 points what it understood, what it will change and what it will not, and waits for your yes. With "sin plan" or "hazlo directo" it starts at once, except for what always goes through a SPEC. If you ask for a review or an opinion, it answers with a proposal and stops.
4. **Build.** The agent works in the main session. It hands work to subagents only when it splits into sizeable independent pieces or a long build needs a clean context.
5. **Checks on edit.** If you wire the hook (the installer does not, see [Known limits](#known-limits)), saving a source file runs the fast rules (pure domain, 300 lines, no comments, no `any`, no text outside i18n) and says how to fix a break.
6. **Prueba gate.** `verify.sh`, tests and rule packs. For interface changes, also the evidence page.
7. **Revisión gate.** The agent itself launches a reviewer with clean context (Claude Sonnet) that reads the diff, the request and what the agent claims. First REJECTED: fix and ask again. Second REJECTED: stop and tell you.
8. **Report.** Opens with `En corto:` (what happened, what you must decide, next step) and at most three decisions with the recommended answer.

### The pieces

- **Baseline** (`.abmh/core/AGENT_BASELINE.md`): the universal rules. A rule changes in one place: here for every project, or in the project's `AGENTS.md` for that one. It loads in every session, so it stays under 8 KB: procedures (the final report shape in `core/templates/POST_FLIGHT.template.md`, review tiers in `gates/review.md`) are read only when needed, and the version history is in `CHANGELOG.md`.
- **Lanes** (`.abmh/lanes/`) and **gates** (`.abmh/gates/`: Prueba, Revisión, Diseño, SEO, Seguridad, Despliegue). Lanes say which path a request takes; gates, what it must pass before it counts as done.
- **Rule packs** (`.abmh/packs/` and `.abmh/checks/`): each rule has an id (COD, COM, SEC, MIG, DEP, DSN, SEO) and a script that proves it. `sh .abmh/checks/check.sh prueba` (or `seguridad`, `despliegue`, `diseño`, `seo`) prints PASS, FAIL or NOT RUN per rule. What could not run is NOT RUN and never counts as done.
- **Reviewer** (`.abmh/reviewer/`): `review.sh` launches the review. First the radar (`radar.sh`) reads the diff: when it touches something sensitive (login, permissions, uploads, SQL from user data, unescaped HTML, personal data, secrets, dependencies, cloud, payments), the reviewer adds a security pass with the questions in `core/protocols/SECURITY-LENS.md` and reviews at tier alto; when it touches nothing, it costs nothing. A stop hook refuses, once, to close the turn while the session's diff has no verdict. It lets the turn close when the last message carries ❓ (waiting for your decision) or a background task is still running. A ❓ question about the review itself ("shall I run the review?") is still blocked: the review is never asked for. A change made by a shell command only counts for the session when it falls inside the folder the session started in, so it does not carry what another session writes in the same repo.
- **Evidence page** (`.abmh/evidence/`, off by default): screenshots the requested screens before (base branch) and after (your working tree) and builds a local HTML page with both side by side. A cheap model only describes what it sees; you approve by looking.
- **Git hook** `pre-push`: blocks a push that carries secrets, `.claude/` files or agent configs a worm could plant (`.gemini/`, `.cursor/`, `.github/setup.js`, a `.vscode/tasks.json` that runs on folder open), and an agent pushing to `main` or `master`.
- **Agent cards** (`.abmh/agents/`): Coder and Reviewer. What each kind of work needs (design, release, bugs) is in its lane and gates; only the reviewer has its own session.
- **Project docs** (`00-docs/`): `LEEME`, `STATUS`, `MEMORY`, `GAPS` and `decisions/`, each with its audience and a three-line summary.

The full explanation, for people and agents, is in `harness/core/HOW_IT_WORKS.md`.

### What to expect

- Before touching anything, the agent names the lane and the risk, shows a mini plan and waits for your yes. Risky work goes through a SPEC you approve.
- Each task ends with tests that actually ran and the verdict of a reviewer who did not write it.
- The report starts with what you must decide, and bad news goes up there.
- The cloud, a hosted database and `main` are not touched without your explicit OK.
- What could not be checked is reported as NOT RUN.

What it does not do: replace your tests or your CI, decide for you whether the result is what you wanted, or commit or push on install. Nor can it force an agent that ignores instructions; that is why the important rules have a script behind them.

## Install and uninstall

### Requirements

Node 20 or later, git and pnpm. The installer never uses npm or npx. The evidence page also needs Playwright in the project.

### Install

Clone the repo once (the alias is optional: with it, `abmh init` is the same as the full line below):

```sh
git clone https://github.com/AlexBonet/abm-harness.git ~/abm-harness
alias abmh='node ~/abm-harness/bin/abmh.mjs'
```

At the root of the project (the folder that holds `.git`):

```sh
node ~/abm-harness/bin/abmh.mjs init                      # shows the plan; writes nothing
node ~/abm-harness/bin/abmh.mjs init --accept-plan <id>   # installs exactly that plan
```

The plan looks like this (shortened):

```
abmh init plan for /path/to/your-project
plan id: c32bb855310e…
[harness]
  create-file .abmh/core/ (34 files) - harness file
[claude]
  link .claude/skills/spec -> .abmh/skills/spec - expose to the assistant
[instructions]
  block AGENTS.md - add the harness block to the existing file
[hooks]
  config core.hooksPath=.abmh/hooks - run the harness git hook

Nothing is written until you accept this exact plan:
  node ~/abm-harness/bin/abmh.mjs init --accept-plan c32bb855310e…
```

If the project changes between the plan and the acceptance, the installer refuses (`ABMH_PLAN_CHANGED`, exit 3) and asks for a new plan. In a terminal, `init` asks what it cannot detect (profile, assistants, SEO pack, CI); with `--yes` or without a terminal it never asks. Running `init` again on an installed project changes nothing.

### What gets written

| Where | What |
|---|---|
| `.abmh/` | A copy of the harness, `manifest.json` (the record of everything installed) and `harness.yaml` (version, profile, docs folder, packs). |
| `00-docs/` | `LEEME.md`, `STATUS.md`, `MEMORY.md`, `GAPS.md` and `decisions/` (path with `--docs-dir`). |
| `.claude/skills/`, `.claude/agents/` | Links to `.abmh/` for Claude Code. |
| `.claude/settings.json` | The reviewer hooks (session start and turn stop) and the mini plan reminder with each message. Whatever you already had is kept. |
| `.agents/skills/` | Links to the skills for Codex, Gemini, Cursor and OpenCode. |
| `AGENTS.md`, `GEMINI.md` | A block between `<!-- abmh:start -->` and `<!-- abmh:end -->`. Created if missing; your content is never touched. |
| `.git/config` | `core.hooksPath` pointing to `.abmh/hooks`, only if the repo has no hooks of its own. |

It touches nothing outside the project, never reads or writes `.env` and never commits or pushes: commit `.abmh/` yourself if you want to share it.

### `init` options

| Option | What it does |
|---|---|
| `--assistants claude,codex,gemini,cursor,opencode` | Which assistants to install for (default: all). |
| `--profile universal` or `abm-estricto` | `universal` (default) installs the essentials; `abm-estricto` adds `strict.md` (pnpm, clean architecture, zero comments) and the ABMS project templates. |
| `--packs code-kotlin`, `code-astro-react`, `code-swift`, `data`, `design` or `seo` | Adds a pack detection missed. With no stack detected it stays "pending" and is completed with `update --packs <id>`. |
| `--lang es` or `en` | Language of "Summary" and "In short" (default: Spanish). |
| `--docs-dir <folder>` | Docs root (default `00-docs`). Also valid in `update`. |
| `--ci` | Also writes `.github/workflows/abmh-ci.yml`. |
| `--no-hooks` | Skips the git hook and the reviewer hooks in `.claude/settings.json` (you lose the turn-stop guard and the mini plan reminder). |
| `--yes` | Never asks, even in a terminal. |
| `--root <folder>` | Installs into another folder. |
| `--accept-plan <id>` | Applies the plan with that id. |

### Check the install

`node ~/abm-harness/bin/abmh.mjs doctor` changes nothing. It prints one line per check (`OK`, `FAIL` or `NOT RUN`) and, for each `FAIL`, how to fix it: manifest and version (D1), untouched files and links (D2), git hook (D3), packs (D4), docs (D5) and the security and deploy gates (SEC, DEP). Exit: 0 all OK · 1 some FAIL · 2 only NOT RUN.

### Update

```sh
cd ~/abm-harness && git pull    # get the new harness
node ~/abm-harness/bin/abmh.mjs update                     # in the project: a new plan, accepted like init
```

`update` never overwrites what you edited by hand: it skips and lists it.

### Uninstall

```sh
node ~/abm-harness/bin/abmh.mjs remove                      # shows what it would remove
node ~/abm-harness/bin/abmh.mjs remove --accept-plan <id>   # removes it
```

- It deletes only what the manifest says it installed and is unchanged. What you edited stays and is listed.
- From `AGENTS.md` it removes only the block; if the installer created the file and it holds only the block, the file goes. The same for the hooks in `.claude/settings.json`.
- If an install stopped halfway, `remove` still works. If something fails, do not delete by hand: use `remove`.

### Migrate `shared-domain/` to `00-docs/`

```sh
node ~/abm-harness/bin/abmh.mjs migrate
```

It shows a plan and writes nothing. Accepting it with `--accept-plan <id>` saves a `.tar.gz` copy in `<parent folder>/_backups/` (another folder with `--backup-dir`; the only write outside the project), renames the folder and rewrites the paths in text files. It deletes nothing. `migrate --restore <copy.tar.gz>` undoes it.

### Exit codes

0 ok · 2 usage error · 3 plan changed · 4 refused for safety or conflict · 5 apply failed.

## Skills

The core is ten. Seven ship with the harness: `spec`, `abms-spec-review`, `grill`, `wizard`, `diagnose`, `humanizador` and `security-audit`. Three belong to Claude Code and are only named: `code-review`, `simplify` and `security-review`.

- A skill enters only if it replaces another or fixes a measured failure. Growing the core is a human decision and edits `tests/skills.test.mjs`.
- `grill` and `wizard` run only when asked for by name; `diagnose` may run on its own. `abms-spec-review` (four clean-context reviewers) only on request or for a high-risk SPEC. `humanizador` rewrites Spanish text for people (web, social, messages, READMEs) so it does not read as AI; if the docs folder has a `VOICE.md`, it follows that voice.
- `security-audit` is the deep security audit, on request only: threat model, at least two independent passes, every finding proven against the local stack (never production), a clean verifier that tries to refute it, and fixes with tests. Ideas from Cloudflare's `security-audit` skill and Google's Mantis (see `NOTICES.md`). Day-to-day work is covered by the reviewer's radar.
- Named, not installed packs: web (`impeccable`, `landing`, `design:accessibility-review`, `design:design-system`) and deploy (`wrangler`, `workers-best-practices`, `web-perf`, `engineering:deploy-checklist`).

## Known limits

- The checks-on-edit hook ships in `.abmh/checks/edit-check.sh`, but the installer does not wire it: add it by hand in Claude Code's settings (PostToolUse).
- Some templates (mostly the `abm-estricto` ones) keep examples written for ABMS; in another project they may not apply as is.
- `abms-spec-review`, the reviewers and the reviewer hooks only run on Claude Code.
- With husky or another hook manager, `init` does not install the git hook: the secret scan runs only in CI. `doctor` says so.
- If the project ignores `.claude/skills/` or `.agents/skills/` in `.gitignore`, the links exist in your copy but are not shared.
- `RELEASE.md` and `RECOVERY.md` are installed empty: the deploy gate fails until you fill them in.
- Windows and monorepos are untested.

## Development

`harness/` is the source of the harness; the copies in projects are generated and never edited by hand. `sh scripts/verify.sh` checks the repo rules and tests and, when the repo lives inside the tree that consumes it, that `node scripts/sync.mjs --check` matches (otherwise NOT RUN). Rules for agents working on this repo: `AGENTS.md`.

## Licence and sources

MIT, see `LICENSE`. Ideas taken from third parties (repos, videos, talks and articles), with their source and licence, are listed in `NOTICES.md`.
