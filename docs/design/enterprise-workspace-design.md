# EFM as a Service — design: current state, constrained decisions and stakeholder alignment

Draft, 11 December 2026 · Author: Vijay

Working copy: [Claude doc](https://claude.ai/artifact/MTB4eyzhAgJTRSdH7iG3JX). This file is a snapshot of it.

## Overview

EFM as a Service will move from a one-shot document generator to a project workspace. A plan there is built from confirmed client facts, checked against real constraints, and approved by named stakeholders. Today the app takes five form fields, writes a generic foundation model, and keeps nothing. This design adds three capabilities on top of a shared project store.

| Capability | Problem it removes | What the user gets |
| --- | --- | --- |
| Current state | Plans ignore the systems, contracts, skills and technical debt the client actually has | A confirmed fact base with a source for every fact, and a cited current-state assessment |
| Constrained decisions | Recommendations ignore budget, vendor lock-in, capacity and politics | Decision records with options checked against constraints by code, plus a roadmap that fits budget and contract dates |
| Alignment and execution | Plans are written, presented once, and abandoned | Review, objections, approvals, a Jira or Azure DevOps sync, and alerts when a fact change invalidates a decision |

**Goals**

- Every claim in a generated plan traces to a confirmed fact, a stated constraint, or a labelled assumption.
- Hard numbers are calculated by code: costs against budget, contract dates, team capacity. The model reasons and explains; it never does the arithmetic.
- A plan has an owner, approvers and a version history, and it stays linked to delivery work after approval.
- Each customer company's data is isolated, encrypted and access-controlled down to sensitive fields.

**Non-goals for this design**

- Replacing an enterprise architecture repository such as LeanIX or Ardoq. The product reads from them and writes decisions back.
- Portfolio financial management. Budgets are entered or imported, not managed here.
- Fully autonomous planning. A person confirms facts and chooses every decision.

**Success measures**

| Measure | Target for pilot customers |
| --- | --- |
| Time from first upload to an approved first-domain plan | Under 10 working days (today's consulting baseline: 4 to 12 weeks) |
| Share of plan statements with a fact or constraint citation | At least 80% |
| Extracted facts accepted without edits in review | At least 85% |
| Approved decisions later found to break a hard constraint | 0 |
| Pilot customers who sync the roadmap to their delivery tool | At least half |

## Users, roles and workflow

An architect runs a project through eight steps. Finance confirms money, reviewers object or approve, and nothing reaches delivery until named approvers sign off.

```mermaid
flowchart LR
  A["1 Gather sources<br/>uploads, connectors"] --> B["2 Confirm facts<br/>review queue, gaps"]
  B --> C["3 Set constraints<br/>budget, contracts"]
  C --> D["4 Decide<br/>options, checks, ADR"]
  D --> E["5 Generate plan<br/>cited documents"]
  E --> F["6 Review<br/>comments, objections"]
  F --> G["7 Approve and lock<br/>named approvers"]
  G --> H["8 Sync and monitor<br/>Jira, KPIs, staleness"]
  F -. objection becomes a constraint .-> C
  H -. new facts re-check .-> B
```

*Project workflow: 8 steps, 2 feedback loops. Dashed lines send work back when a reviewer objects or a fact changes.*

An objection in review becomes a constraint and re-runs the checks; a changed fact marks the decisions that rest on it for review.

| Role | Does | Sees restricted fields |
| --- | --- | --- |
| Admin | Users and roles, SSO, data region, retention, integrations, audit log | Yes |
| Architect | Runs the workflow: sources, facts, constraints, decisions, documents | Only those an admin grants |
| Finance | Confirms contract values and enters budgets | Contract values and budgets |
| Reviewer | Comments, objects, and approves where named in the RACI | No |
| Viewer | Reads approved documents, decisions and the roadmap | No |
| Question respondent (no account) | Answers one gap question through a one-time link | No |

## System architecture

The system has four tiers. The Next.js app on Vercel serves screens and short API calls. All long work (parsing, extraction, generation, syncs) runs in a separate worker tier fed by a durable job queue. Both tiers share one regional Postgres database and object store.

```mermaid
flowchart TB
  U["Users<br/>browser and answer links"] -- sign-in --> IDP["Identity provider<br/>Google, Okta, Entra"]
  subgraph WEB["Web tier on Vercel"]
    P["Pages and proxy<br/>screens, sign-in gate"]
    API["API routes<br/>roles, field sensitivity"]
    CHK["Checks and scheduler<br/>budget, contracts, capacity"]
  end
  subgraph DATA["Data, per region"]
    PG["Postgres<br/>row-level security, audit"]
    OS["Object storage<br/>encrypted files per org"]
    Q["Job queue<br/>durable, retried jobs"]
  end
  subgraph WORK["Worker tier"]
    X["Extraction and generation<br/>parse, extract, write"]
    S["Sync workers<br/>connectors and delivery"]
    ST["Staleness and reviews<br/>scans, quarterly summary"]
  end
  subgraph EXT["External services"]
    CL["Claude API<br/>claude-opus-5-5"]
    SRC["Source systems<br/>ServiceNow, LeanIX, cloud"]
    DEL["Delivery tools<br/>Jira, Azure DevOps"]
  end
  U --> API
  WEB -- "read, write, queue jobs" --> DATA
  WORK -- "claim jobs, save results" --> DATA
  WORK -- "model calls and syncs" --> EXT
```

*System architecture: 4 tiers. Code checks the numbers; Claude reads and writes in background workers.*

Budget, contract, capacity and policy checks and the roadmap scheduler are plain code in the web tier and run in under a second; only the workers call Claude.

| Component | Responsibility | Technology |
| --- | --- | --- |
| Pages and proxy | Screens; redirects anyone without a session to sign-in | Next.js 16 App Router, `proxy.ts` (exists today) |
| API routes | REST endpoints; role and field-sensitivity checks; enqueue jobs | Next.js route handlers |
| Checks and scheduler | Deterministic budget, contract, capacity, policy and dependency checks; roadmap placement; scenario differences | TypeScript library, unit-tested, no model calls |
| Job queue | Durable jobs with retries, progress and streaming | A managed queue (for example Inngest or Trigger.dev) |
| Extraction and generation workers | Parse files, extract facts, write options, scores, sections and ADRs | Node workers using `@anthropic-ai/sdk` |
| Sync workers | Connector syncs in; Jira and Azure DevOps sync out and back | Node workers |
| Staleness and review workers | Dependency walk after changes; quarterly summaries; reminders | Node workers |
| Postgres | All structured data, row-level security per organization, audit log | Managed Postgres in EU and US regions |
| Object storage | Uploaded files and exports, encrypted per organization | S3-compatible storage per region |

## Data model

All data lives in Postgres, and every table carries `org_id` (the customer company). Row-level security on `org_id` is the tenancy boundary, so a missed `WHERE` clause cannot leak another customer's data. Large files sit in object storage under an `org_id/project_id/` prefix, encrypted with a per-organization key.

**Core tables**

| Table | Purpose | Key fields |
| --- | --- | --- |
| `org` | Customer company | name, plan, data\_region, retention\_days, sso\_config |
| `user`, `membership` | People and their role per org | email, role (admin, architect, reviewer, viewer, finance), status |
| `project` | One engagement or programme | name, domains\[\], owner\_id, status, context\_pack\_version |
| `source` | An uploaded file or connector sync | kind (upload, servicenow, leanix, aws, ...), file\_key, sha256, parsed\_at, status |
| `fact` | One confirmed or proposed fact about the client | type, attributes (jsonb, validated per type), status (proposed, confirmed, rejected, superseded), confidence, sensitivity |
| `fact_citation` | Where a fact came from | fact\_id, source\_id, page, quote, char\_range |
| `fact_link` | Typed links between facts | from\_fact, to\_fact, relation (runs\_on, owned\_by, supports\_capability, covered\_by\_contract, depends\_on) |
| `question` | A gap the system needs filled | domain, text, why\_needed, assignee, status, answer, answer\_fact\_id |
| `constraint` | A limit the plan must respect | type, hard or soft, attributes (jsonb), origin (entered, derived\_from\_fact, from\_objection), sensitivity |
| `decision` | One architecture decision | domain, title, status (open, proposed, approved, superseded, needs\_review), chosen\_option\_id, adr\_markdown |
| `option`, `criterion`, `score` | Options for a decision and how they rate | option cost by year, required skills, check results; criterion weights; score with rationale and citations |
| `decision_dependency` | What a decision rests on | decision\_id, fact\_id or constraint\_id |
| `roadmap_item` | A unit of delivery work | decision\_id, phase, start, end, cost by year, capacity needed, external\_ref (Jira key) |
| `stakeholder` | A person whose agreement matters | name, role, influence (1 to 5), interest (1 to 5), concerns, position (sensitive) |
| `raci` | Who is responsible, accountable, consulted or informed | decision\_id, stakeholder\_id, letter |
| `document`, `document_version`, `section` | Generated plans and their versions | domain, version, status (draft, in\_review, approved, locked), section markdown, citations |
| `comment` | Discussion on a section or decision | target, kind (comment, objection, approval\_condition), body, resolution, constraint\_id |
| `approval` | A sign-off | target, approver\_id, decision (approve, reject, approve\_with\_conditions), at |
| `job` | Background work | kind, status, progress, input, output, error, cost\_tokens |
| `audit_event` | Who did what, append-only | actor, action, target, before, after, ip, at |

**Fact types and their attributes**

Each type has a JSON Schema. The same schema is used for structured extraction, for validation on write, and for the review form.

| Fact type | Main attributes |
| --- | --- |
| Application | name, business owner, capabilities supported, technology stack, hosting, users, criticality, end-of-support date, annual run cost |
| Contract | vendor, products, annual value, start, end, renewal notice period, minimum commitment, exit cost, data location terms |
| Team | name, headcount, skills with level, location, contractor share |
| Technical debt | system, description, severity, estimated remediation effort, risk if left |
| Capability | name, level, maturity (1 to 5), owning unit |
| Infrastructure | platform, region, resource counts, utilisation, end-of-life dates |
| Risk or audit finding | description, severity, owner, due date, related regulation |
| Policy | name, scope, rule text, regulation it implements |

**Rules that keep the data trustworthy**

- Only `confirmed` facts feed generation and checks. `proposed` facts appear only in the review queue.
- A fact is never edited in place after confirmation. A change creates a new version and marks the old one `superseded`, which is what triggers staleness detection.
- Field sensitivity is stored per fact and per constraint (normal, confidential, restricted). Contract values and stakeholder positions default to restricted.

## Feature 1: Current state

The current state is a set of confirmed facts, each with its source, built from the client's files and systems. A person reviews every extracted fact before any plan uses it.

**Pipeline**

1. **Ingest.** The user uploads files or a connector syncs. Each file is hashed, so a re-upload of the same file is skipped. Files are virus-scanned and stored encrypted, and a `source` row is created.
2. **Parse.** By format:
   - Spreadsheets and CSV: read in code. Claude only proposes the column mapping ("column 'App Owner' → business owner"), which the user confirms once per file layout.
   - PDF and Word: text with page numbers; scanned pages go through OCR.
   - Slides and diagrams: text plus page images for the model.
3. **Extract.** A background job sends each document to Claude with the fact-type JSON Schemas as structured output. It asks for every fact with a page and an exact quote, and runs in chunks of about 50 pages with overlap. Spreadsheet rows skip the model and map directly.
4. **Reconcile.** Code matches new facts against existing ones by normalised name and type ("SAP ECC 6.0" equals "SAP ECC"). The result is one of: new, duplicate (merge citations), or conflict (two sources disagree, both shown side by side).
5. **Confirm.** The review queue groups proposed facts by type and source. The reviewer accepts, edits or rejects, and can bulk-accept high-confidence rows. Only confirmed facts move on.
6. **Find gaps.** For each selected domain, a checklist states which facts that domain needs. For example, resilience needs RTO and RPO per critical application and the last DR test date. Code computes what is missing, and Claude turns the gaps into plain questions with the reason each matters.
7. **Collect answers.** Questions go to named owners as a short form (email link, no account needed, expires in 14 days) or are answered in a working session. Each answer becomes a fact with the respondent as its source.
8. **Assess.** The Current State section is generated from confirmed facts only. Every statement carries a citation; anything not backed by a fact is labelled an assumption.

**Contracts get special handling**

Contracts drive constraints, so their key fields are extracted and then confirmed by a user with the Finance or Admin role: annual value, end date, notice period, minimum commitment and exit cost. On confirmation, code creates the matching contract constraints (see Feature 2).

**Technical debt and skills**

- Technical debt comes from three places: uploaded assessments, code-quality connectors (SonarQube debt ratio, dependency age), and end-of-support dates on application and infrastructure facts. Code computes a debt register sorted by risk and end-of-support date.
- Skills come from a skills survey (a template the product provides), an HR export, or team facts. Code compares the skills each option needs with the skills that exist; see the capacity check in Feature 2.

**Quality controls**

- Every extracted fact must quote its source text exactly. Code verifies the quote appears on the cited page, and a fact that fails is shown with a warning.
- Confidence is calibrated against reviewer edits. Each month, measure what share of high-confidence facts were edited, and tune the bulk-accept threshold to it.
- Extraction accuracy is measured on a labelled set of 20 real (anonymised) inventories and contracts before each prompt or model change.

**Current-state outputs**

- Application landscape by capability, with criticality and end-of-support heat map.
- Contract calendar: renewals, notice deadlines, minimum commitments.
- Skills matrix against the target technologies.
- Technical-debt register.
- Gap list: what is still unknown, and which assumptions the plan therefore makes.

## Feature 2: Decisions under real constraints

Every recommendation becomes a decision record whose options are checked against the constraints register by code before a person chooses. The model proposes options and explains trade-offs; code decides what is affordable, allowed and staffable.

**Constraints register**

| Type | Hard or soft | Example | Source |
| --- | --- | --- | --- |
| Budget | Hard | Capex £4.2M in FY27, £3.0M in FY28; opex may not rise | Entered by Finance |
| Contract | Hard until the exit date, then soft | Oracle licence agreement to 31 Mar 2028; £1.1M exit cost; 6-month notice | Derived from a confirmed contract fact |
| Capacity | Hard | 3 platform engineers; 0 with Kubernetes skills | Team facts |
| Regulation and policy | Hard | Customer data stays in the EU | Form, policy facts |
| Timeline | Hard or soft | Mainframe exit before Dec 2029 | Objectives |
| Organizational | Soft, restricted | "CIO is committed to Azure"; "No change to billing in Q4" | Stakeholder positions, objections |

Soft constraints affect scores; hard constraints block. A user can override a hard block only with a written reason, which is stored on the decision and shown to approvers.

**Decision record lifecycle**

1. **Open.** Seeded from the domain's key decisions (`DOMAIN_GUIDANCE.decisions`), or added by an architect.
2. **Options.** Claude proposes 2 or 3 options as structured output. Each option carries: description, cost by year (capex and opex, as ranges), skills and headcount needed, vendors and products, prerequisites, and the facts it relies on.
3. **Check.** Code runs the deterministic checks (table below) and attaches pass, warn or fail with the numbers.
4. **Score.** The architect sets the criteria and weights, for example cost 30, risk 25, time to value 20, strategic fit 15, skills fit 10. Claude scores each option from 1 to 5 per criterion with a short reason and citations. Code computes the weighted totals, so a weight change re-ranks options instantly without another model call.
5. **Recommend.** The top-scoring option that passes all hard checks is the recommendation. The architect chooses, possibly a different option, with a reason.
6. **Record.** An ADR is generated with these sections: context, constraints, options, checks, scores, decision, consequences, and facts depended on. The decision moves to `proposed`, then to `approved` through Feature 3.

**Deterministic checks (code, not model)**

| Check | Rule |
| --- | --- |
| Budget | The sum of option costs plus already-approved items per year must not exceed the budget for that year. The check uses the high end of each cost range. |
| Contract conflict | An option that replaces a contracted product before its end date adds the exit cost and fails if the notice date has passed. |
| Renewal window | An option that keeps a contracted product past a renewal date warns if the notice deadline falls inside the plan. |
| Capacity | Headcount and skills needed per quarter, compared with available headcount and skills, giving the gap in people. |
| Policy and regulation | Option attributes (data location, hosting, vendor) are compared with policy rules written as simple predicates. |
| Dependency | A decision that depends on an unapproved or superseded decision is flagged. |

**Roadmap fitted to constraints**

- Claude proposes roadmap items and their order for each approved decision.
- A scheduler in code places items by quarter. It respects dependencies, yearly budgets, team capacity and contract dates: it prefers to replace a vendor at renewal and never schedules work before a prerequisite is done.
- Items that cannot fit are listed as unscheduled, with the constraint that blocks them. The schedule never quietly exceeds a budget.

**Scenarios**

A scenario is a copy of the constraints with changes, such as a 30% cut to the FY27 budget or a two-quarter delay to hiring. Code re-runs the checks and the scheduler and shows the differences:

- decisions whose recommendation changes;
- roadmap items that move or drop out;
- the cost per year compared with the baseline.

Creating a scenario needs no model call. Re-scoring is optional.

**Handling sensitive constraints**

Organizational constraints and stakeholder positions are visible only to Admin and Architect roles. They can shape scores, but generated text never quotes them. A decision influenced by one shows "organizational constraint applied" to other viewers.

## Feature 3: Agreement and follow-through

A plan is approved decision by decision by named stakeholders, then synced to delivery tools and watched for changes that invalidate it. Objections are not lost in comment threads: each one becomes a constraint or a recorded resolution.

**Stakeholder map**

- Each stakeholder has a role, influence (1 to 5), interest (1 to 5), concerns, and a RACI letter per decision. The map is drawn as a power-interest grid.
- Code suggests RACI by role: the CFO is Accountable for budget-impacting decisions and the CISO is Consulted on security. The architect edits it.
- Each decision needs at least one Accountable approver before it can move to `approved`.

**Views for each audience**

The same approved decisions and roadmap render four ways, with no new facts:

| View | For | Shows |
| --- | --- | --- |
| Executive | CEO, CIO | Target state, top 5 decisions, roadmap by year, cost by year, top risks |
| Financial | CFO, Finance | Cost by year against budget, contract exits and their costs, scenario differences |
| Risk | CISO, Risk, Compliance | Control coverage by regulation, risks accepted, policy check results |
| Delivery | Engineering leads | Roadmap items, dependencies, capacity needs by quarter |

**Review and approval states**

`draft` → `in_review` → `approved` or `changes_requested` → `locked`

- The owner sends a document for review. Each RACI A and C stakeholder gets a task with a due date (default 5 working days).
- Reviewers comment on a section or a decision. A comment is one of three kinds: comment, objection, or condition (approve if X).
- An **objection** must be resolved before approval. The architect resolves it one of three ways:
  - accept it as a new constraint, which triggers a re-check and, if needed, re-generation of the affected decisions and sections;
  - answer it with evidence (facts linked);
  - escalate it to the Accountable approver.
- **Conditions** become tracked items linked to roadmap items.
- Once all Accountable approvers on all decisions approve, the version locks. Later changes create a new version, with differences shown section by section and decision by decision.

**Execution sync**

- On approval, roadmap items are pushed to Jira or Azure DevOps as epics, under a parent named for the plan. Each epic links back to its decision record.
- A sync job every hour pulls epic status, dates and story points. The plan view then shows each item as on track, at risk or late, against its roadmap dates.
- KPIs from the plan have a target, an owner and a data source (manual entry, or a CSV or API feed). Each is checked monthly against its trajectory.

**Detecting stale decisions**

- Every decision stores the facts and constraints it depends on (`decision_dependency`).
- When one of them changes, code walks the dependencies and marks the affected decisions and roadmap items `needs_review`. Changes include: a superseded fact, a new contract version, a budget change, a new objection constraint, or a policy change. The owners and Accountable approvers are notified with what changed and why it matters.
- A quarterly review job builds a "what changed" summary for the governance board: new facts, stale decisions, roadmap slippage, KPI status.

**Audit trail**

Every confirmation, choice, override, approval and sync writes an `audit_event`. A locked plan therefore shows who decided what, on which facts, under which constraints, and when.

## Generation pipeline and Claude usage

Every model call is a background job that reads the project's context pack, returns structured or cited output, and is checked by code before anything is saved. All calls use `claude-opus-5-5` through `@anthropic-ai/sdk`, with server-side refusal fallback (`fallbacks: "default"`), as the app already does. Effort is set per task, not globally.

**Context pack**

The context pack is a versioned, compact summary of a project, rebuilt whenever confirmed facts or constraints change. It replaces today's five form fields.

- Organization profile: industry, size, regions, regulations, objectives.
- Confirmed facts relevant to the domain, as compact tables. Each row carries its fact id, so the model can cite it as `[F-123]`.
- Constraints, with restricted ones summarised as "organizational constraint" unless the job is a scoring job run for an Architect.
- Approved decisions from other domains, so domains stay consistent.
- Known gaps and the assumptions to use for them.

The pack is capped at about 60k tokens per request. Beyond that, code selects facts by relevance to the domain checklist and lists what it left out.

**Model tasks**

| Task | Output | Effort | Notes |
| --- | --- | --- | --- |
| Extract facts from a document | Structured output: arrays of typed facts with page and quote | medium | Bulk backfills go through the Message Batches API (asynchronous, 50% price) |
| Map spreadsheet columns | Structured output: column → attribute mapping | low | Once per file layout |
| Write gap questions | Structured output: question, why needed, suggested owner role | low |  |
| Propose options for a decision | Structured output: options with cost ranges, skills, prerequisites, fact ids | high |  |
| Score options | Structured output: score 1 to 5 and reason per criterion, with fact ids | high | Weighted totals are computed in code |
| Write a plan section or ADR | Markdown with `[F-n]` and `[C-n]` markers | high | Streamed to the browser |
| Answer a reviewer's question about a decision | Markdown with citations | medium |  |

**Citations**

- Cited fact and constraint markers (`[F-123]`) are the main mechanism. Code checks that every marker exists and is confirmed, removes unknown ones, and renders the rest as links to the fact and its source quote.
- For questions asked directly against uploaded documents ("what does the Oracle contract say about exit?"), the documents are sent as document blocks with citations enabled. The answer then carries exact quotes and page locations from the API. Citations cannot be combined with structured outputs in one request, so this path returns prose.

**Validation after each call**

- Structured outputs are validated again in code against the same JSON Schema, and records that fail are discarded and logged.
- Numbers the model produces (cost ranges) are stored as estimates with their stated basis. Budget and capacity checks treat them as ranges and use the high end.
- `stop_reason` is checked on every call. `max_tokens` marks the output incomplete, and `refusal` marks the job failed with a readable reason. Both are stored on the job and shown to the user.

**Caching and cost**

- System prompts and fact-type schemas are static and come first in every request, marked for prompt caching.
- The context pack comes next and is reused across a domain's section jobs, so it is cached for the length of a generation run.
- Uploaded documents that are read repeatedly are uploaded once through the Files API and referenced by `file_id`.
- Each job records input, output and cache-read tokens. A per-organization monthly budget stops new jobs when it is reached, and admins are notified at 80%.

## API design

The API is REST over JSON under `/api/v1`, scoped by organization from the session, with long work returned as a job id. Every route checks role and field sensitivity on the server; the browser never decides what a user may see.

**Routes**

| Method and path | Does | Minimum role |
| --- | --- | --- |
| `POST /projects` | Create a project | architect |
| `GET /projects/:id` | Project summary, counts, status | viewer |
| `POST /projects/:id/sources` | Get a signed upload URL; on completion queue parse and extract jobs | architect |
| `GET /projects/:id/facts?type=&status=` | List facts, filtered; restricted fields removed by role | viewer |
| `POST /facts/:id/review` | Accept, edit or reject one proposed fact | architect, finance for contracts |
| `POST /projects/:id/facts/bulk-review` | Accept many facts above a confidence threshold | architect |
| `GET /projects/:id/questions` | Open gap questions | architect |
| `POST /questions/:id/send` | Email a one-time answer link to an owner | architect |
| `POST /answer/:token` | Submit an answer (no account; single-use token, 14 days) | token holder |
| `GET, POST, PATCH /projects/:id/constraints` | Manage the constraints register | architect; finance for budget |
| `POST /projects/:id/decisions` | Open a decision | architect |
| `POST /decisions/:id/options:generate` | Queue the job that proposes options | architect |
| `POST /decisions/:id/check` | Run deterministic checks (synchronous, under 1 second) | viewer |
| `PUT /decisions/:id/criteria` | Set criteria and weights; recomputes totals | architect |
| `POST /decisions/:id/choose` | Choose an option, with a reason or a hard-block override reason | architect |
| `POST /projects/:id/roadmap:schedule` | Run the scheduler; returns placed and unscheduled items | architect |
| `POST /projects/:id/scenarios` | Create a scenario from constraint changes; returns the differences | architect |
| `POST /projects/:id/documents/:domain:generate` | Queue generation of a plan document | architect |
| `GET /jobs/:id` and `GET /jobs/:id/stream` | Job status; server-sent events with progress and streamed text | owner of the job |
| `POST /documents/:id/review` | Send for review; create reviewer tasks | architect |
| `POST /comments` | Comment, objection or condition on a section or decision | reviewer |
| `POST /comments/:id/resolve` | Resolve as constraint, evidence or escalation | architect |
| `POST /approvals` | Approve, reject or approve with conditions | named approver |
| `POST /projects/:id/integrations/jira:push` | Push approved roadmap items | admin, architect |
| `GET /projects/:id/audit` | Audit events, filterable, CSV export | admin |

**Jobs**

| Job | Trigger | Typical duration |
| --- | --- | --- |
| `parse_source` | Upload finished | Seconds to 2 minutes |
| `extract_facts` | Parse finished | 1 to 10 minutes per 100 pages |
| `reconcile_facts` | Extract finished | Seconds |
| `build_gap_questions` | Facts confirmed for a domain | Under 1 minute |
| `rebuild_context_pack` | Any confirmed fact or constraint change (debounced 30 s) | Seconds |
| `generate_options`, `score_options` | Architect request | 1 to 3 minutes |
| `generate_document` | Architect request | 5 to 15 minutes, streamed |
| `connector_sync` | Schedule (daily) or manual | Minutes |
| `delivery_sync` | Hourly | Minutes |
| `staleness_scan` | Any superseded fact or changed constraint | Seconds |
| `quarterly_review` | Schedule | Minutes |

Jobs are idempotent and keyed by input hash, and they retry with backoff. A job whose model call returns `refusal` or `max_tokens` finishes as `needs_attention`, never as a silent success.

**Webhooks and public API**

The public API is for the Enterprise tier. It offers the same routes with organization API keys, scoped to read or write, plus signed outgoing webhooks: `decision.approved`, `decision.needs_review`, `document.locked`, `job.finished`.

## Screens and user flows

The app becomes a project workspace whose left navigation follows the workflow. Today's domain grid and form become the "Quick draft" entry for a project with no data yet.

| Screen | Main parts | Primary actions |
| --- | --- | --- |
| Projects | List with status, domains, open reviews, stale decisions | New project, open |
| Project home | Progress strip (Sources → Facts → Decisions → Review → Delivery), counts, what needs attention | Jump to the next step |
| Sources | Upload area, connector cards, file list with parse and extract status | Upload, connect, re-run |
| Facts | Tabs per fact type; review queue; table with confidence and source; side panel showing the quote on the page | Accept, edit, reject, bulk-accept, resolve conflicts |
| Gaps | Questions by domain with why each matters; owner and status | Send, answer in place, mark as assumption |
| Constraints | Register table by type; contract calendar; budget by year | Add, edit, link to fact |
| Decisions | Board by status; decision page with options side by side, check results, weights slider, scores with reasons, ADR preview | Generate options, set weights, choose, override with reason |
| Roadmap | Quarter timeline by workstream; budget and capacity bars per year; unscheduled list with blocking reason | Schedule, drag (re-checked live), create scenario |
| Scenarios | Baseline vs scenario: changed decisions, moved items, cost per year | Create, compare, promote to baseline |
| Documents | Domain documents with versions; section editor; citations as links to facts | Generate, regenerate a section, edit, send for review |
| Review | Reviewer's task list; document with comment, objection and condition tools; approval panel | Comment, object, approve |
| Stakeholders | Power-interest grid; RACI matrix by decision | Add, set RACI |
| Delivery | Synced epics by roadmap item with on-track, at-risk and late status; KPI tracker | Push, re-sync |
| Admin | Users and roles, SSO, data region, retention, usage and spend, audit log | Configure, export |

**First-run flow for a new project (the pilot demo)**

1. Create a project, pick domains (for example Cloud and Resilience), and fill the organization profile.
2. Upload an application inventory spreadsheet and three contracts.
3. Confirm the column mapping, then review about 150 extracted facts. Bulk-accept the high-confidence ones and check the contracts one by one.
4. Enter the FY27 and FY28 budget and the platform team's size.
5. Open "single vs multi-cloud". Generate options, see one fail the Oracle contract check, set weights, and choose.
6. Schedule the roadmap and see an item move to after the contract's end date.
7. Generate the Cloud foundation model. Each statement links to the fact behind it.
8. Send it for review to the CFO and CISO. The CFO objects to FY27 spend; accept the objection as a constraint and the roadmap re-schedules.
9. Approve, lock, and push to Jira.

**Design rules**

- Every generated statement is one click from its evidence. Hovering over `[F-123]` shows the fact; clicking it opens the source page with the quote highlighted.
- Every number has a unit and a basis: "estimate", "from contract" or "entered by Finance".
- A failing check is never hidden. It shows as a red row with the numbers, and overriding it needs typed text.
- Long jobs show progress and can be left: the user is notified in the app and by email when they finish.

## Security, privacy and compliance

The product will hold contracts, budgets, application inventories and people's positions, so it is designed to pass an enterprise security review from the first pilot. Below are the controls, followed by the compliance path.

**Identity and access**

- Sign-in: Google (existing), then SAML and OIDC single sign-on per organization (Okta, Microsoft Entra), with SCIM provisioning and de-provisioning. Optional enforcement of SSO-only sign-in.
- Roles: admin, architect, finance, reviewer, viewer. Field-level sensitivity: normal, confidential, restricted. Restricted fields (contract values, stakeholder positions, organizational constraints) are visible only to admin and to roles the admin grants.
- One-time answer links for gap questions are single-use, expire after 14 days, and grant access to one question only.
- Sessions: signed, HttpOnly, Secure cookies (as today). An 8-hour lifetime, with idle timeout configurable per organization.

**Data protection**

- Tenancy: Postgres row-level security on `org_id` for every table, plus tests that try cross-organization reads on every route.
- Encryption: TLS in transit. At rest, database and storage encryption, plus a per-organization data key for files. The customer-managed key option is for the Enterprise tier.
- Data region: EU or US chosen at organization creation. The database, storage and model requests all stay in that region (the Claude API's `inference_geo` parameter covers inference location).
- Retention: a per-organization setting. Deleting a project or organization removes its files, facts and documents within 30 days, and backups age out within 35 days.
- Model data use: customer content is sent to the Claude API only to perform the requested task and is not used for model training. Customers whose policies require it can be placed on zero-data-retention arrangements, subject to Anthropic's terms for the features used.

**Application security**

- All uploads are virus-scanned and parsed in an isolated worker with no network access other than to storage.
- Model output is rendered without raw HTML (as today) and validated against schemas before it is stored.
- Uploaded documents and form text are treated as data in prompts, inside tags, with instructions to ignore any instructions they contain. Extraction output cannot trigger actions; only users can.
- Secrets live in the platform's secret store; there are no customer secrets in code or logs. Connector credentials are encrypted and scoped read-only.

**Audit and monitoring**

- An append-only `audit_event` table records sign-ins, exports, reviews, approvals, overrides, role changes and connector syncs. Admins can export it as CSV, and Enterprise customers can stream it to their SIEM.
- Alerts on unusual export volume, repeated access denials, and admin role changes.

**Compliance path**

| Item | When |
| --- | --- |
| Security overview, data processing agreement, subprocessor list, trust page | Before the first paid pilot |
| External penetration test | Before general availability, then yearly |
| SOC 2 Type I | About 3 months after controls are in place |
| SOC 2 Type II | 6 to 12 months of evidence after Type I |
| ISO/IEC 27001 | When the first EU enterprise customer requires it |
| AI governance statement aligned to ISO/IEC 42001 and the EU AI Act | Before general availability |

## Integrations and connectors

Connectors are added in order of what pilots ask for. Inbound connectors only read and create `proposed` facts through the same review queue as uploads; outbound connectors only write approved items.

| Connector | Direction | Brings in or sends | Priority |
| --- | --- | --- | --- |
| CSV and Excel templates | In | Applications, teams, skills, budgets in a documented layout | Pilot (Phase 2) |
| Jira Cloud | Out and status back | Roadmap items as epics; status, dates, points | Phase 5 |
| Azure DevOps | Out and status back | Same as Jira | Phase 5 |
| ServiceNow CMDB | In | Business applications, servers, ownership, lifecycle dates | Phase 6 |
| LeanIX, Ardoq | In and decisions out | Application and capability inventory; approved decisions as fact-sheet notes | Phase 6 |
| AWS Config, Azure Resource Graph, Google Cloud Asset Inventory | In | Resource counts by type and region, end-of-life runtimes | Phase 6 |
| SonarQube, GitHub | In | Debt ratio, dependency age, repository activity per application | Phase 6 |
| Workday or HR export | In | Team sizes and skills (aggregated, not per person by default) | Phase 6 |
| Confluence, SharePoint | Out | Locked plan documents and ADRs | Phase 6 |
| Slack, Microsoft Teams | Out | Review requests, objections, stale-decision alerts | Phase 6 |

**Connector framework**

- One interface per connector, with four operations: authenticate (OAuth or an API token, stored encrypted), list the available scopes, sync into staging records, and map them to fact types.
- Mapping is configurable per organization (for example, which CMDB field means "business owner"). It is saved and reused on every sync.
- Each sync is a `source`. Facts that disappear in a later sync are marked `superseded`, never deleted, so staleness detection works.
- Rate limits and failures are handled with backoff and recorded on the job. A failed sync never removes facts.

## Non-functional requirements, operations and cost

The main targets are: interactive pages under 1 second, checks and scenarios under 1 second, plan generation within 15 minutes, and 99.5% monthly availability at launch (99.9% for the Enterprise tier). Model spend is expected to be about US$10 to US$20 per project and domain. That is small next to a per-seat price, but it is metered per organization.

**Targets**

| Area | Target |
| --- | --- |
| Page load (p95) | Under 1 s for lists and decision pages up to 5,000 facts |
| Deterministic checks and scenario differences | Under 1 s for 200 decisions and 1,000 roadmap items |
| Fact extraction | 100 pages in under 10 minutes; progress shown per file |
| Plan document generation | Under 15 minutes, streamed; survives browser close |
| Availability | 99.5% monthly at launch; 99.9% for Enterprise with a written SLA |
| Recovery | Backups every 24 h with point-in-time restore for 7 days; RPO 15 minutes, RTO 4 hours |
| Scale per organization | 50 projects, 20,000 facts per project, 5 GB of files per project |
| Accessibility | WCAG 2.2 AA for all screens |

**Platform choices**

- Web and API: Next.js on Vercel, as today. Pages and short API routes only.
- Database: managed Postgres with row-level security, point-in-time recovery and EU and US regions (for example Neon or Supabase). Schema migrations in the repository, run by CI.
- Files: S3-compatible object storage per region, with signed upload and download URLs.
- Jobs: a durable job queue with workers outside Vercel's request time limit (for example Inngest, Trigger.dev, or a container worker on a cloud provider). This also removes today's 300-second limit on generation.
- Choose services with a self-hosted or customer-cloud option in mind. Some enterprise buyers will ask to run the product in their own cloud account.

**Operations**

- Error tracking and structured logs with a request id and job id. Traces cover each model call with its token counts.
- Dashboards: job success rate, job duration, extraction acceptance rate, model spend per organization, refusal and `max_tokens` rate.
- Alerts: job failure rate above 5% over 15 minutes, queue age over 10 minutes, spend above 80% of an organization's budget.
- A quality test set runs in CI before any prompt or model change. It is a fixed set of anonymised inputs with expected facts, checks and graded sections, and a drop of more than 5% blocks the release.

**Model cost estimate (Claude Opus 5.5 at US$4 input and US$20 output per million tokens; estimates)**

| Work | Assumed tokens | Estimated cost |
| --- | --- | --- |
| Extract facts from 100 pages | 70k input, 15k output | About US$0.60 (about US$0.30 through Batches) |
| Options and scoring for one decision | 40k input (mostly cached), 10k output | About US$0.30 |
| One domain plan document | 60k input, 30k output including thinking | About US$0.85 |
| Typical project: 500 pages, 2 domains, 15 decisions | Sum of the above plus questions and regeneration | About US$10 to US$20 |

The real figures are measured from each job's token counts during the pilot, and this table is replaced with them.

## Delivery plan

The pilot demo is ready after phases 1 to 3, about 12 weeks. Paid pilots start after phase 5, about week 19. Each phase ships to production behind a feature flag, so pilot users see progress every two weeks.

```mermaid
gantt
  title A pilot demo in about 12 weeks; paid pilots from week 19
  dateFormat X
  axisFormat Week %s
  section Phases
  1 Foundation (accounts, projects, job queue)        :p1, 0, 4
  2 Current state (upload, extract, confirm, gaps)    :p2, 4, 8
  3 Constraints and decisions (checks, options, ADRs) :p3, 8, 12
  4 Review and approval (comments, objections)        :p4, 12, 15
  5 Delivery and change (Jira, staleness, scenarios)  :p5, 15, 19
  6 Connectors and scale (ongoing)                    :p6, 19, 26
  section Gates
  Pilot demo  :milestone, m1, 12, 0
  Paid pilots :milestone, m2, 19, 0
```

*Delivery roadmap: 6 phases, 2 gates. Upper-bound estimates, two full-stack engineers plus the product owner.*

The pilot demo is the first-run flow in the Screens section, run on a real client's anonymised inventory and contracts.

| Phase | Delivers | Exit criteria |
| --- | --- | --- |
| 1 Foundation | Postgres with row-level security, organizations, roles, projects, job queue and workers, today's generator moved to jobs, audit log | Cross-organization access tests pass; a 15-minute generation survives a browser close |
| 2 Current state | Uploads, parsing, fact extraction with quotes, review queue, reconciliation, gap questions and answer links, cited current-state section | 85% of facts accepted without edits on the labelled test set; every current-state statement cites a fact |
| 3 Constraints and decisions | Constraints register, contract-derived constraints, decision records, options and scoring, deterministic checks, ADRs, roadmap scheduler | No approved option breaks a hard constraint in the test projects; checks run in under 1 second |
| 4 Review and approval | Stakeholders and RACI, review tasks, comments, objections to constraints, approvals, locked versions with differences | A full review round completes with 3 reviewers on a pilot project |
| 5 Delivery and change | Jira and Azure DevOps push and status sync, KPI tracker, staleness detection, scenarios, stakeholder views | A changed contract fact flags its decisions within 1 minute; the roadmap round-trips with Jira |
| 6 Connectors and scale | SAML and OIDC SSO with SCIM, ServiceNow, LeanIX, cloud inventories, Confluence, Slack and Teams, public API, SOC 2 work | Driven by pilot demand; SOC 2 Type I evidence in place |

**Changes to the current codebase in phase 1**

- Keep `proxy.ts`, `lib/session.ts`, the Google sign-in routes, `lib/generation.ts` and the Markdown renderer.
- Move `/api/generate` and `/api/academy` onto the job queue, keeping the NDJSON stream as the job's live output.
- Turn `DOMAIN_GUIDANCE` into seed data: each domain's key decisions become its starter decision records, and its artefacts become the domain fact checklist.
- Replace the in-memory rate limit with per-organization budgets stored in Postgres.

## Risks and open questions

The biggest risk is adoption, not technology: clients may not hand over contracts and inventories to a new vendor. The pilot must test that before the connectors are built.

**Risks**

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Clients will not upload contracts or inventories to a young vendor | High | High | Start with partners who already hold client data (consultancies); EU or US data region; data processing agreement and security overview ready; offer a customer-cloud deployment later |
| Extraction errors enter plans | Medium | High | Every fact needs human confirmation; quote verification; acceptance-rate monitoring; labelled test set |
| Model-proposed cost ranges are wrong | High | Medium | Costs are labelled estimates with a basis; Finance can overwrite them; checks use the high end of each range |
| Stakeholder positions leak | Low | High | Restricted sensitivity by default; excluded from exports and generated text; audit of every view |
| Too much process for small teams | Medium | Medium | Quick draft stays as an entry point; review and RACI are optional for projects below a size threshold |
| Scope grows into a full EA repository | Medium | Medium | Read from LeanIX and Ardoq rather than rebuild them; non-goals stated in this document |
| Model or API behaviour changes | Medium | Medium | Quality test set in CI; model id pinned per release; refusal fallback enabled |

**Open questions**

- [ ] Who is the first paying customer type: consultancies (including AutonomaZ engagements), in-house architecture teams, or mid-size CIOs? This sets the pilot's connectors and pricing.
- [ ] Which job queue and Postgres host to use? This depends on whether a customer-cloud deployment is needed within 12 months.
- [ ] Must contract values be visible to Architects by default, or to Finance and Admin only?
- [ ] Is per-seat pricing with metered generation acceptable to consultancies, or do they need per-engagement pricing?
- [ ] Which three pilot clients will supply anonymised inventories and contracts for the extraction test set?
- [ ] Should a project be able to share facts across domains and projects in the same organization from day one, or only within a project?
