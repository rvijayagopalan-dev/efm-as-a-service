# Work log

What has been done on EFM as a Service, and what comes next.

## 11 December 2026

### Secured the app and moved generation to Claude Opus 5.5 (PR #1)

**Sign-in and access**
- Google sign-in, using the same Google client ID as the personal portfolio site.
- Signed sessions in an HttpOnly cookie (`efm_session`, HMAC-SHA256), checked by `proxy.ts` on every page and API route. Without a session, pages redirect to `/login` and APIs return 401.
- Access is limited to the addresses in `WORKSPACE_ALLOWED_EMAILS`.
- Google ID tokens are checked on the server, and the session endpoint refuses cross-origin requests.
- Sign-out button on the home page.

**Generation**
- Model `claude-opus-5-5` with adaptive thinking at high effort. Server-side refusal fallback is on, and the system prompt is cached.
- Responses stream as NDJSON events (text, done, error). Closing the page cancels the model call.
- The page reports each result as complete, truncated, refused or interrupted. It offers export only for complete or truncated output.
- Per-instance rate limit (`GENERATION_LIMIT_PER_HOUR`, default 30), plus size checks on every input field.

**Output quality**
- Domain guidance for all 30 architecture domains: focus, frameworks, key decisions and artefacts.
- Prompts are rebuilt with tagged organisation context and a 19-section structure.
- The Academy prompt tells the model not to invent sources, and no longer asks it for URLs.
- Output renders through react-markdown and does not run raw HTML, so model output cannot inject script.

**Maintenance**
- `.env.example` and a rewritten README.
- A CI workflow on Node 22 that runs type checks, lint and build.
- A hook-order bug on the Academy page is fixed.
- Docs cleanup: deleted a stray text file, fixed a misspelled file name, and removed a personal email header from one document.

**Checks run**
- Type checks, lint and production build pass.
- Local tests of the auth and validation paths:
  - redirects and 401s without a session
  - forged, expired and unlisted sessions refused
  - cross-origin requests refused
  - oversized and invalid input refused
  - the rate limit returns 429
- Browser tests with a mocked model stream: script payloads in output did not run, and each outcome shows the right warning and export state.
- Not yet tested: a real Google sign-in and a real Claude generation, because no keys were available.

### Design document (PR #2)

`docs/design/enterprise-workspace-design.md` designs three features that would make the product fit for enterprise use:

1. **Current state:** the systems, contracts, skills and technical debt a company actually has. Facts come from uploads and connectors, and people confirm them before use.
2. **Decisions under real constraints:** budget, existing vendor commitments, capacity and politics. Code runs the checks; decisions are recorded as ADRs.
3. **Agreement and follow-through:** review with recorded objections, named approvers, a locked plan, sync to Jira or Azure DevOps, and alerts when facts go out of date.

It also covers architecture, the data model, the API, screens, security, operations and cost, a 26-week delivery plan and open risks. The editable working copy is a Claude Doc, linked from the top of the file.

### Agent marketplace design (moved to agentic-economy-network)

The design for a marketplace of agents from any industry lives in the agentic-economy-network repository, as [docs/product/enterprise-agent-marketplace-design.md](https://github.com/rvijayagopalan-dev/agentic-economy-network/blob/claude/agent-marketplace-design/docs/product/enterprise-agent-marketplace-design.md). EFM's 30 domain generators are planned as early listings in that marketplace.

## Before the first deploy

- [ ] On Vercel, set `GOOGLE_CLIENT_ID`, `SESSION_SECRET` (32 or more random characters), `WORKSPACE_ALLOWED_EMAILS` and `ANTHROPIC_API_KEY`.
- [ ] In Google Cloud Console, add the deployed address to the client ID's authorised JavaScript origins.
- [ ] On Vercel Pro, raise `maxDuration` from 300 to 800 so long generations are not cut off.
- [ ] Sign in and run one full generation and one Academy section to confirm the whole path works.

## Next (on hold)

- Phase 1 of the design: accounts, projects and a job queue on Postgres.
- Phases 2 to 6 follow the delivery plan in the design document.
