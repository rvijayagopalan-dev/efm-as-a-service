# Enterprise Foundation Model Generator

A Next.js application that transforms organisation context into complete architecture foundation models across 30 enterprise architecture domains — powered by Claude Opus 5.5. Access is limited to signed-in Google accounts.

## Overview

Select an architecture domain, provide your organisation context (Industry, Organisation, Region, Regulations, Strategic Objectives), and generate a comprehensive Foundation Model. Each domain has its own focus, frameworks and key decisions built into the prompt (`DOMAIN_GUIDANCE` in `lib/prompts.ts`). The document has 19 sections:

- Executive Summary
- Strategy & Vision
- Current State Assessment
- Target State Architecture
- Reference Architecture
- High-Level Design (HLD) & Low-Level Design (LLD)
- Operating Model & Governance Model
- Security & Risk Controls
- Standards, Patterns, Principles
- CoE Operating Model
- Maturity Model
- Roadmap
- KPIs & Metrics
- Validation Checklist
- Architecture-as-Code Representation
- AI/Digital Workforce Impacts
- Industry Best Practices

## Architecture Domains

| Group | Domains |
|---|---|
| Cloud & Infrastructure | Cloud, Platform, Infrastructure, Network, Edge |
| AI, Data & Knowledge | AI, Agentic AI, Digital Worker, Analytics, MLOps, LLMOps, AgentOps, Knowledge |
| Operations & Delivery | Observability, SRE, DevSecOps, Digital Twin, IoT |
| Governance & Risk | Governance, Risk, Compliance, Resilience, FinOps |
| Experience & Information | Customer Experience, Product, Information |
| Enterprise & Strategy | Digital Enterprise, Autonomous Enterprise, Architecture-as-Code, Enterprise Semantic |

## Export Formats

Generated outputs can be downloaded as:
- **Markdown** (`.md`) — raw structured text
- **PDF** (`.pdf`) — A4 document with styled headings, tables, and page numbers
- **Word** (`.docx`) — native Word styles, editable in Word or Google Docs

## Getting Started

### Prerequisites

- Node.js 20+
- An [Anthropic API key](https://console.anthropic.com/)
- A Google OAuth client ID (the same one the portfolio workspace uses works)

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Claude API key, used only on the server |
| `GOOGLE_CLIENT_ID` | Yes | Google Identity Services client ID for sign-in |
| `SESSION_SECRET` | Yes | At least 32 random characters; signs the session cookie (`openssl rand -base64 48`) |
| `WORKSPACE_ALLOWED_EMAILS` | Recommended | Comma-separated Google accounts allowed in. If empty, any verified Google account can sign in and spend API credit |
| `GENERATION_LIMIT_PER_HOUR` | No | Generations per account per hour, per server instance (default 30) |

In the Google Cloud console, add each site origin (for example `https://efm-as-a-service.vercel.app` and `http://localhost:3000`) to the OAuth client's **Authorized JavaScript origins**.

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with Google.

## Security

- `proxy.ts` sends every page to `/login` and returns 401 from every API route until the visitor signs in with Google. The API routes check the session again before calling Claude.
- Sessions are HMAC-signed, HttpOnly, Secure cookies that last 8 hours.
- Inputs are length-limited, the organization context is passed to the model as data inside tags, and each account has an hourly generation limit.
- Model output is rendered with `react-markdown` without raw HTML, so it cannot inject markup or scripts.
- When the browser stops reading (Stop button or closed tab), the server cancels the Claude request.

## Generation

- Model: `claude-opus-5-5` with adaptive thinking at `high` effort. On a safety refusal the API retries on Anthropic's recommended fallback model (`fallbacks: "default"`).
- The shared system prompt is marked for prompt caching.
- Up to 64,000 output tokens for a foundation model and 32,000 for an academy section. If a document reaches the limit, or the stream ends early, the app says so instead of presenting a cut-off document as complete.
- `maxDuration` on the API routes is 300 seconds, the most the Vercel Hobby plan allows. On a Pro plan, raise it to 800 in `app/api/generate/route.ts` so the longest documents can finish.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Styling:** Tailwind CSS
- **AI:** Anthropic Claude Opus 5.5 via `@anthropic-ai/sdk` (streaming)
- **Auth:** Google Identity Services + signed session cookie
- **Markdown:** react-markdown + remark-gfm
- **PDF Export:** jsPDF
- **Word Export:** docx

## Framework Alignment

Generated models apply industry standards including TOGAF, ArchiMate, BIZBOK, DAMA-DMBOK, ITIL, COBIT, NIST, ISO 27001, ISO 42001, FinOps, Data Mesh, MLOps, LLMOps, and AgentOps.

## Project Docs

- [Work log](docs/WORK_LOG.md): what has been done, deploy checklist and next steps.
- [Enterprise workspace design](docs/design/enterprise-workspace-design.md): current state, constrained decisions and stakeholder alignment.
