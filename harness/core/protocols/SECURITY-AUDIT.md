# SECURITY-AUDIT — Full Security Audit Protocol

> Applies when {{OWNER}} asks for a security audit of a project. Loaded by the `security-audit` skill. Routine reviews of a change use the radar lens instead. Ideas from Cloudflare's `security-audit` skill (MIT) and Google's Mantis (Apache-2.0); wording our own.

---

## Rule

A finding counts only with proof that runs against a local stack. Production and cloud are read-only. Nothing (code, data, logs) leaves the machine without {{OWNER}}'s OK.

---

## Steps

Each step ends on its checkable criterion. Do not start the next one before it holds.

### 0. Scope and context

Write down: what data the project holds (personal, fiscal, payment, credentials), who logs in and with which roles, the deploy surface (hosts, preview URLs, functions, buckets, queues, cron, webhooks) and what is out of scope. Ask {{OWNER}} only what the code and docs cannot answer.

Done when the scope fits in ten lines and {{OWNER}} has seen it.

### 1. Threat model first

Follow the format in the skill's `references/judging.md`: assets, entry points, trust boundaries, attacker positions (anonymous, signed-in user of another tenant, low role, already inside the access layer, CI or dependency). Mine git history for past security fixes. Build the coverage list: every route, handler, job and webhook the passes must reach.

Done when each entry point has an owner position and a line in the coverage list.

### 2. Independent passes

Launch at least two fresh subagents on the session's strongest model, each with no view of the other. Each reads both reference files, takes the whole coverage list (or a disjoint half when it is large, with a second pass crossing the halves), and returns candidates with `file:line`, attacker position and a proof idea. Also run, inline:

- Dependency audit with the project's package manager's own audit command.
- Secrets in history: `sh {{ABMH}}checks/check.sh seguridad` (SEC-03 reads every added line of every commit).

Done when every coverage line is marked reached by at least one pass and the candidate list is deduped by root cause.

### 3. Proof or it does not count

For each candidate write a failing test or an attack script against a local stack (Docker, local database, local dev server), never production or a shared environment. Keep payloads bounded: show the boundary crossed, nothing more.

No proof: drop it, or keep it as low with status `needs-validation` and the exact fact that would settle it.

### 4. Refute

One fresh verifier per finding, whose only job is to refute it: re-read the path, check the attacker really controls the input, run the proof again. It returns `proven`, `refuted` or `needs-validation`, with reason.

### 5. Severity

Calibrate each proven finding with `references/judging.md`: score 1-10, then red, amber or green, applying the marginal-capability rule and "unproven means low". Look for chains of two lows before closing the list.

### 6. Fixes

Bug lane, one finding per fix, in order of severity. Each fix has a regression test that fails before and passes after (often the proof from step 3). Then a different agent that has not seen the fix tries at least three variants of the attack (encoding, sibling route, other role, other method). Full suite green before the next finding.

### 7. Infra and cloud

Never change cloud, DNS, access policies or secrets directly. Write an apply script and a rollback script with what each touches and what could break; {{OWNER}} runs them (WIZARD protocol for console steps). Rotate any leaked key, do not only delete it.

### 8. Evidence

In the project's docs folder, `evidence/security-YYYY-MM/`:

- `report.md`: scope, threat model, coverage, findings table red, amber, green with status, what was not covered and why.
- `fixes.md`: per fix, file, lines, regression test, variant results, rollback.
- `proofs/`: the test or script for each finding, redacted of real personal data.

### 9. Close

Post-Flight report. One ticket per finding left open, per `needs-validation` item and per infra script waiting for {{OWNER}}. Nothing red stays without a ticket and a date.
