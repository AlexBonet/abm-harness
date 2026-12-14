# Security lens

> **Summary:** the short security look every risky change gets. The radar (`{{ABMH}}reviewer/radar.sh`) spots risky changes from the diff and hands this lens to the Reviewer; the Coder uses it from the start when a task will touch a signal. A deep audit is the `security-audit` skill, not this.

## Signals

A change is risky when it touches any of these (patterns in `{{ABMH}}reviewer/radar-signals.txt`):

- Login, sessions, tokens, access checks, middleware, cookies, CORS, CSP.
- File uploads, attachments, storage, files read or written by a path.
- SQL built from input, migrations, row-level rules, roles and grants.
- HTML written raw into a page, shell commands, `eval`.
- Outbound requests whose address or body comes from data.
- Personal data (DNI/NIF, IBAN, birth dates), tenant or owner ids, admin flags.
- Secrets, environment files, keys; new dependencies; deploy, CI and edge config; payments, invoices, webhooks.

Docs-only changes (`.md`, `.mdx`) never trigger it.

## Questions

Answer each one for this diff, with `file:line`, or "n/a" with a reason.

1. **Who can call it?** Every new or changed entry point checks who the caller is before doing anything; missing config fails closed.
2. **Whose data?** Reads and writes are scoped to the caller's tenant or owner; an id from the request cannot reach another tenant's rows.
3. **What can the body set?** Owner, tenant, role, state, totals and flags come from the server, never from the request.
4. **Input to a dangerous place?** No input reaches SQL text, a shell, a file path, raw HTML or an outbound URL without a parameter, an allowlist or an escape.
5. **Uploads:** size limit, type checked by content, stored outside any served path, name not trusted.
6. **Secrets:** none in code, logs, fixtures, error messages or client bundles; a new secret has a home and a rotation note.
7. **Personal data:** only the fields the screen needs leave the server; nothing personal in logs or third-party calls.
8. **Edge and headers:** CSP, cookies and CORS stay as strict as before; a new route is covered by the access layer and the middleware.
9. **Dependencies:** each new one is named, needed and from a known source.
10. **Proof:** a security claim in the change (a check added, a hole closed) has a test that would fail without it.

A hole the code shows is a blocking finding. A doubt with no proof goes in `Notes:` with what would settle it.
