# Notices

abm-harness is released under the MIT licence (see `LICENSE`). This file names every part that takes ideas from a third party, with its source and licence. Where a file says "nothing is copied", only the idea was used and the text was written independently; the third-party notice is kept here anyway.

## Third-party sources

| File in this repo | Source | Licence |
| --- | --- | --- |
| `harness/core/protocols/GRILL.md` | Matt Pocock, `grilling` and `grill-with-docs` skills | MIT |
| `harness/skills/grill/SKILL.md` | Matt Pocock, `grilling` and `grill-with-docs` skills | MIT |
| `harness/core/protocols/WIZARD.md` | Matt Pocock, `wizard` skill | MIT |
| `harness/skills/wizard/SKILL.md` | Matt Pocock, `wizard` skill | MIT |
| `harness/core/protocols/DIAGNOSE.md` | Matt Pocock, `diagnosing-bugs` skill | MIT |

Source repository: https://github.com/mattpocock/skills

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

| File in this repo | Source | Licence |
| --- | --- | --- |
| `harness/skills/humanizador/SKILL.md` | blader/humanizer v4.0.0, adapted to Spanish (itself based on Wikipedia's "Signs of AI writing", WikiProject AI Cleanup) | MIT |
| `harness/skills/humanizador/CREDITS.md` | blader/humanizer v4.0.0: credit and licence text | MIT |
| `harness/skills/humanizador/references/patrones.md` | blader/humanizer v4.0.0, adapted to Spanish; patterns 10, 27 and 28 and the Spanish examples are original | MIT |

Source repository: https://github.com/blader/humanizer

```
MIT License

Copyright (c) 2025 Siqi Chen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Ideas and influences (nothing copied)

These sources shaped how the harness works. Only ideas were taken; every file in this repo was written independently. Each source keeps its own licence and copyright.

### Repositories

| Source | Licence | What it shaped |
| --- | --- | --- |
| `google/elephant-goldfish-model` (https://github.com/google/elephant-goldfish-model) | Apache-2.0 | `abms-spec-review`: several fresh-context reviewers, one lens each, findings ranked by severity |
| `cloudflare/security-audit-skill` (https://github.com/cloudflare/security-audit-skill), commit 9d03f14 | MIT | `security-audit` skill, `SECURITY-AUDIT.md`, `references/checklist.md`: where to look per route, Cloudflare Access, Pages and Functions traps, data isolation and lifecycle, absent-controls pass, a fresh verifier per finding. Read in full 2026-12-14; nothing copied, nothing run |
| `google/mantis` (https://github.com/google/mantis), commit fcb9c41 | Apache-2.0 | `security-audit` skill, `references/judging.md`: threat model first, git-history mining, chains, dedupe by root cause, false-positive rules, severity calibration with the marginal-capability rule, unproven means low, re-attack of each fix with variants. Read in full 2026-12-14; nothing copied, nothing run |
| `ericrisco/rsc-harness` (https://github.com/ericrisco/rsc-harness), v3.3.0 | see its repository | Lanes sized to the request instead of one full flow for everything; a harness installed inside the repo with a plan first; a versioned harness that updates every project |
| `gentle-ai` (Alan Buscaglia, Gentleman Programming), v4.2.0 | see its repository | Artifacts, not the chat, as the source of truth: recoverable state in the docs folder, spec-driven phases |
| `engram`, `AIS-OS`, `hallmark`, `claude-seo` | see each repository | Read while designing v3 (memory as linked markdown, design and SEO rule families); none adopted as is |

### Videos

| Source | What it shaped |
| --- | --- |
| "20 Agent Harnesses para programar con disciplina", Alan Buscaglia (Gentleman Programming) | The vocabulary of the harness: what goes wrong without one, state that survives the session |
| "Esto es lo que Aprendí Adaptando Claude Code para SDD" | The harness matters more than the model; the spec as source of truth |
| "Qué es esto del Harness Engineering" | The repository as the system: rules, maps and context live in the repo |
| "OpenCode Agents in 16 Minutes & my best tips" | Agent cards shipped inside the repo so the whole team shares them |
| "Construí un agente de IA... y te enseño cómo" | Approval gates before risky actions |
| "Introducción al Spec-Driven Development (SDD)", Líder AI for Devs | Comparison of spec-driven frameworks; keep the spec flow light |
| "Así programa Eric Risco con agentes de IA en 2026" | rsc-harness in practice (see above) |
| "Así Programa Alpaca Tech" (https://www.youtube.com/watch?v=AEWKiU3WRxU) | A programmatic flow: enrich the ticket, plan, build, check the acceptance list |
| "El código generado por IA funciona. Ese es el problema." (https://www.youtube.com/watch?v=t-Ilj_NgbNI) | The last 10 % is where slop hides: rules that a script proves |
| "Programar con agentes ya no basta: monta tu Software Factory"; Jan Marshal, "How I Turned Claude Code Into a Software Factory" (https://youtu.be/sPpTWl3Cs14); Euge Oller, "Así Utilizo los Agentes de IA a Diario" (https://www.youtube.com/watch?v=JuAQILH7dkQ) | Considered and parked: the main session with subagents covers what is launched by hand; factories stay for work that arrives unattended |

### Talks and articles

| Source | What it shaped |
| --- | --- |
| AI Engineer Code Summit 2026, livestreams (https://www.youtube.com/live/ZZ19zhYnDKY, https://www.youtube.com/live/y9JtCCZP2MQ) | Each repeated correction becomes a deterministic check (rule packs with ids); the reviewer reads receipts, not summaries; review by lenses |
| Lauren Tan, "All Code Is Slop (Except Mine)", AI Engineer Code Summit 2026 | Trust order (code, automatic rules, evidence, prose); checks on edit; the before/after evidence page |
| Lydia Hallie, talk at AI Engineer Code Summit 2026 | The main session plans and judges, coders on a cheaper model build, one review at the end |
| Lance Martin (Anthropic), "Unhobbling agent harnesses", December 2026 | Pruning rules written for older models: no mid-build review, five lanes, delegation only when it pays |

## Named but not shipped

The design and deploy packs name skills and tools by their public names (`impeccable`, `landing`, `wrangler`, `workers-best-practices`, `web-perf`, and others). Nothing from them is included; each keeps its own licence and the user installs them separately.

## Method

Spec-driven development (a written spec before risky code, then build, verify and review) is a generic working method. In this harness it is one SPEC document per risky or multi-session task; the templates and protocols are original text.
