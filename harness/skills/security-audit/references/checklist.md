# Checklist — where to look and what to ask

> Read by every audit pass and every verifier. A question answered "no" or "not sure" becomes a candidate with `file:line`, never a finding until proven (see `judging.md`).

---

## Per route or handler

Ask each question of every route, server action, function, job and webhook in the coverage list.

- **Auth on every handler:** is the session checked here, or only by a router, layout or middleware that some path skips? Does a sibling handler for the same resource check more?
- **Authorization, not only authentication:** is the right permission checked for the right resource? A signed-in user is not an owner.
- **Cross-tenant read and write:** does every query filter by the tenant or company id taken from the session, never from the URL, body or a header? Lists, search, export, counts and "by id" lookups included.
- **Mass assignment:** can the body set owner, tenant, company, state, role, totals, prices, `verified`, `paid` or timestamps? Is there a server-side allowlist of writable fields per role?
- **SQL built from input:** any string concatenation or template into a query? Column, sort, table or operator names chosen by the request need an allowlist; value binding does not protect a name.
- **Uploads:** size limit before reading the body, type decided from content and not the declared header, stored under a generated name, served with a fixed type, `nosniff` and attachment disposition, outside any path that runs code.
- **Files by path:** does a request value reach a read, write, delete or include? Traversal (`..`, encoded forms, absolute paths, symlinks) and files of another tenant.
- **HTML injection sinks:** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, framework raw-HTML escapes (`dangerouslySetInnerHTML`, `v-html`, `{@html}`, `set:html`, `|safe`, `raw`), Markdown rendered as HTML, URLs without a scheme allowlist (`javascript:`).
- **Outbound requests (SSRF):** does user input pick a URL, host, port or webhook target? Are private, loopback and metadata addresses blocked after DNS resolution and after each redirect?
- **CSRF and same origin:** state-changing routes with cookie auth need a token, an `Origin` check or `SameSite` cookies. GET never changes state.
- **CORS:** no reflected origin or `*` together with credentials; the allowlist is exact.
- **Rate limits:** on login, reset, codes, invites, mail or SMS senders, uploads, exports, AI calls and anything that costs money or CPU. Keyed on the account and the address, across every route to the same effect.
- **Errors:** no stack traces, SQL, internal paths or secrets in responses or client logs.
- **Output fields:** responses built from an allowlist per role, not the whole row; hidden fields (hashes, tokens, notes, other users' data) never serialized.

## Web and edge

- **CSP:** present on HTML responses, no `unsafe-inline` for scripts without nonces, `frame-ancestors` set.
- **Headers:** HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, on every host and path, including function responses.
- **Cookies:** session cookies `HttpOnly`, `Secure`, `SameSite`, scoped path and domain, rotated on login and role change, cleared on logout.
- **Open redirects:** `next`, `return`, `redirect`, `url` parameters checked against an allowlist.
- **Debug and mode flags:** what sets them and their value when unset; dev routes, seed users and source maps absent from shipped builds.

## Cloudflare traps

- **Access JWT:** the `Cf-Access-Jwt-Assertion` header or cookie alone proves nothing. Verify the signature against the team certs (`/cdn-cgi/access/certs`) and check `aud` and `iss`. Another Worker or a service binding can send any header.
- **Every host:** `workers.dev`, version and preview URLs, `pages.dev` preview and branch URLs run the same code and are public unless Access covers them.
- **`_routes.json`:** an excluded path is served as a static asset; Functions and `_middleware` auth do not run for it.
- **`_headers` and `_redirects`:** they do not apply to responses from Functions or Worker code; the code must set those headers itself.
- **Module-level state:** one isolate serves many requests; a module variable or in-memory cache holding request or user data leaks to the next request.
- **Fail open:** past the Functions request limit, or with `passThroughOnException()`, requests reach static assets or the origin without the code's checks.
- **Assets before code:** without `run_worker_first`, static files skip the Worker and its auth.
- **Environments:** `[env.*]` does not inherit bindings; preview and staging must not bind production data. Values in `vars` are in the repository.
- **Storage by name:** KV, R2 and Durable Object names from input need a tenant prefix from the session; D1 values go through `bind()`.
- **Tunnel and service tokens:** the tunnel ingress ends in a 404 catch-all; tunnel credentials and service tokens are not in the repository; the origin checks the Access token itself when it can be reached around the edge.
- **Cache:** `cacheEverything`, custom cache keys or `cache.put` on authenticated responses share them with every user.

## Express-like servers (Hono included)

- **Trust proxy:** the client address and protocol come from forwarding headers only behind a known proxy; never trust a client-set `X-Forwarded-For` for limits or logs.
- **Body limits:** JSON, form and multipart parsers have a size cap; uploads stream with a cap.
- **Errors:** the default error handler never sends stack traces in production.
- **Middleware order:** auth runs before every route it guards, including routes mounted later or on a sub-app.

## Secrets lifecycle

- No secret in code, config files, fixtures, client bundles (public env prefixes are public) or history (SEC-03).
- CI tokens scoped to the job, with expiry; jobs from forks or pull requests get no secrets; logs never echo them.
- Preview environments use their own keys and data, never production's.
- A leaked key is rotated, not only removed.

## Data isolation and lifecycle

- **Tenant boundary:** row-level policies or query filters match on every table with tenant data; caches, search indexes and file buckets are partitioned the same way.
- **Export:** a user exports only their own tenant's rows, without other tenants' data or deleted records.
- **Backup:** encrypted, access-limited, restore tested, retention stated.
- **Deletion:** deleting a user or tenant removes or anonymizes rows, files, cache entries, search entries and queued jobs; soft-deleted rows stay out of every read.
- **Logs and fixtures:** no personal or fiscal data (names, DNI/NIF, IBAN, addresses, invoices) in logs, analytics, error trackers, test fixtures or seed files.
- **RGPD:** legal basis, retention per data type, access and erasure requests can be met, processors listed.

## Webhooks

- Signature verified with a constant-time compare, on the raw body, before parsing; timestamp checked to stop replays; events deduplicated by id.
- Each webhook source has its own key, stored as a secret and rotated.
- The handler acts on the provider's record fetched by id, not on amounts or states in the payload.

## Dependencies and supply chain

- The package manager's own audit command run; lockfile committed; no install scripts from unknown packages.
- New dependencies checked for name typos, maintainer and age; pinned versions in CI actions.

## Absent controls (second pass)

Before reading an implementation, list the controls it must have, then find the line for each. Compare siblings: the handler with fewer checks than its neighbours is the candidate. Check every path to the same effect (alias host, old API version, internal call, preview URL). Check failure paths: an exception, timeout or empty value in a security check must deny.

## State that outlives its request

Module variables, singletons, pooled connections, warm workers, async context. Identity set for one request must be cleared on every exit, errors included. Jobs, cron and queue consumers: where do they get their principal and tenant?
