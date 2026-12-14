# Judging — how to think and decide

> Read by every audit pass and every verifier. Use it to build the threat model, to drop noise and to give each finding a fair severity.

---

## Threat model (short format)

One page, written before any pass starts:

- **Assets:** what is worth stealing or breaking (personal and fiscal data, money flows, accounts, secrets, availability).
- **Entry points:** every route, handler, job, webhook, upload, import and admin tool, with who can reach it.
- **Trust boundaries:** where data crosses from a lower to a higher trust level (browser to server, tenant to tenant, edge to origin, CI to production, third party to us).
- **Attacker positions:** anonymous internet; signed-in user of another tenant; low role in the same tenant; already inside the access layer (passed SSO or Access); a compromised dependency or CI job; the owner.
- **Not wanted:** the outcomes the owner would call a breach, in plain words.

## Git-history mining

- List past commits whose message or diff touches security: fix, auth, permission, escape, sanitize, validate, CVE, leak, token, injection, revert.
- For each, ask: was the same mistake made in a sibling file, route or method? Was the fix complete for every path to the same effect? Was it later reverted or bypassed by a refactor?
- A past fix is the best map to the next bug: same author, same pattern, same layer.

## Chains

Two lows can make a red. After the list is proven, ask for each pair: does the output of one (a leaked id, an open redirect, a readable token, a self-XSS) meet the precondition of another? Prove the chain end to end like any finding; a chain is one finding with its own record that names its parts.

## Dedupe by root cause

Merge candidates that share one root cause (one missing check, one unsafe helper) even when they show on many routes. Keep one record, list every location. Split when the fix differs.

## False-positive rules

Drop a candidate when:

- The code is unreachable from any entry point, or only test, script or dev code that never ships (trace it; a `test` path name alone is not proof).
- The input is already validated or typed upstream, and the cited line shows it.
- The attacker needs a capability equal to or greater than what they would gain (already admin, already has shell, already the owner of the data).
- It relies on another caller hypothetically misusing a function that behaves safely.
- It is pedantic: a standard safe library used as intended (bound parameters, framework escaping) without extra paranoia.
- The trigger is so fragile it cannot be automated or repeated. A race that can be retried is not fragile.
- The cited file, function or line does not exist as described.

**Our exception:** missing security headers, missing rate limits on auth or costly routes, and absent controls on personal or fiscal data are reported as amber, not dropped, even without an exploit chain. They need a check that shows the absence (a test or a request against the local stack), not an attack.

## Severity

Score 1-10 from impact and likelihood, then map:

| Score | Level | Meaning |
|---|---|---|
| 8-10 | red | proven; crosses a tenant or role boundary, exposes personal or fiscal data, money or secrets, reachable by an anonymous or low-trust attacker |
| 4-7 | amber | proven but limited reach or impact; or one of our exception items |
| 1-3 | green | hygiene, defence in depth, or unproven |

Caps and downgrades:

- **Marginal capability:** severity is bounded by what the attacker gains over the position they start from. If they must already be inside the access layer, be an admin of the same tenant or be the owner, lower it one level at least.
- **Unproven means low:** no running proof caps the finding at green with status `needs-validation`.
- **Dependency CVEs:** green unless a path from our input to the vulnerable function is shown.
- **XSS:** amber by default; red only when stored and it runs for an admin or another tenant without a click.
- **Self-contained:** if the worst outcome stays inside the attacker's own account or data, green.

## Finding record

One record per finding, in `report.md`:

```
id: SEC-YYYY-MM-NN
title: <what an attacker can do, in one line>
location: <file:line>[, <file:line>…]
attacker position: <from the threat model>
proof path: <test or script path> · <command to run it>
severity: <score> · red | amber | green
status: proven | refuted | needs-validation
notes: <what would settle needs-validation, or the chain parts>
```

A refuted record stays in the report with the verifier's reason, so the next audit does not raise it again.
