# ClaimIQ Frontend and API Architecture

This document describes how the frontend pages map to the Spring Boot API and
how claim data moves through the application.

## Architecture diagram

```mermaid
flowchart LR
  User["Adjuster"]

  subgraph Frontend["React + TypeScript frontend · port 5173"]
    Pages["Routes and UI<br/>Dashboard · Claims · Assistant<br/>History · Insights · Claim Analysis"]
    Client["src/lib/claims-api.ts<br/>Typed requests · Zod validation<br/>API response mapping"]
    Engine["src/lib/analysis-engine.ts<br/>Local deterministic claim matching"]
    AiPanel["Enterprise AI findings<br/>Citations · uncertainty · recommendations"]
    Mock["Bundled JSON fallback<br/>historical-claims.json"]
    User --> Pages
    Pages --> Client
    Client --> Engine
    Client --> AiPanel
    Mock --> Engine
  end

  subgraph Backend["Spring Boot REST API · port 8080"]
    Controllers["REST controllers<br/>Claims · Dashboard · Analytics · Assistant · AI analysis"]
    Services["Services<br/>Claims · Evidence · Similarity · Dashboard · RAG analysis"]
    Repositories["Spring Data repositories"]
    AiClient["LiteLLM chat + embedding client"]
    Actuator["Spring Boot Actuator<br/>Health endpoint"]
    Controllers --> Services --> Repositories
    Services --> AiClient
  end

  Database[("SQLite<br/>claims_hub.db<br/>Claims · evidence · cached embeddings")]
  Llm["Enterprise LiteLLM gateway"]
  Client -->|"HTTP JSON · CORS"| Controllers
  Client --> Actuator
  Repositories --> Database
  AiClient --> Llm
  Engine -->|"Historical claims loaded by client"| Pages
```

For local-only access, the frontend API base URL is
`VITE_CLAIMIQ_API_URL=http://localhost:8080`. When started with
`START_APPS.bat`, the frontend and backend instead receive the detected LAN
IPv4 address: Vite uses it for the API URL, and Spring uses it in
`CORS_ALLOWED_ORIGINS`. This supports opening the UI at
`http://<LAN-IP>:5173` and the API at `http://<LAN-IP>:8080`.

When the API base URL is unset, the API client uses the bundled
historical-claims JSON for historical analysis; API-backed screens require the
backend URL to be configured.

## Frontend page to endpoint mapping

| Frontend page | Backend resource(s) | What the page does |
| --- | --- | --- |
| `/dashboard` | `GET /api/dashboard`<br>`GET /api/analytics/outcomes`<br>`GET /actuator/health` | Shows database metrics, resolved-claim outcomes, and backend health. |
| `/claims` | `GET /api/claims`<br>`GET /api/claims?status=…&lossType=…`<br>`GET /api/claims/{id}`<br>`GET /api/claims/{id}/evidence`<br>`POST /api/claims`<br>`POST /api/claims/similar` | Filters and searches claims, displays selected claim and evidence, creates claims, and requests backend-ranked similar claims. |
| `/assistant` | `GET /api/claims`<br>`POST /api/ai/ask` | Loads claim choices and submits questions to the structured-facts assistant endpoint. |
| `/history` | `GET /api/claims`<br>`GET /api/claims/{id}/evidence` for each historical claim | Presents the historical claims and their evidence. |
| `/insights` | `GET /api/claims`<br>`GET /api/claims/{id}/evidence` for each historical claim<br>`GET /api/analytics/outcomes` | Builds investigation insights from historical records and displays backend outcome totals. |
| `/` (claim analysis) | `GET /api/claims?status=RESOLVED`<br>`GET /api/claims/{id}/evidence` for each resolved claim<br>`POST /api/ai/analyze` when explicitly enabled | Runs deterministic matching in the frontend. The optional backend AI endpoint retrieves resolved records and returns grounded findings with validated evidence citations. |
| `/about` | None | Static informational page. |

The claim list endpoint accepts optional `status` and `lossType` query
parameters. Replace `{id}` with the numeric database ID of a claim.

## Data flow and responsibilities

1. A page calls the shared API functions in `claim-compass-insight-hub-main/src/lib/claims-api.ts`.
2. The API client sends JSON requests to the configured backend and validates
   request/response shapes with Zod. Historical comparison loads resolved
   claims only, then requests evidence for each claim.
3. Spring MVC controllers dispatch requests to backend services and
   repositories. The repositories read or write the SQLite database configured
   by `claims-knowledge-hub/src/main/resources/application.yml`.
4. The `/` workflow always runs deterministic matching in the browser. When a
   backend API URL is configured, it additionally sends one explicit analysis
   request to `/api/ai/analyze`; the backend alone controls whether the model is
   enabled. The backend retrieves resolved claims, embeds
   uncached claim content plus the new query in a batched request, caches
   historical vectors in SQLite, ranks a maximum of five cases, and asks the
   enterprise LiteLLM gateway for structured JSON. Returned evidence IDs are
   validated against retrieved records before citations are included.
5. Similar-claim search on `/claims` remains a separate request to the
   backend's `/api/claims/similar` endpoint.
6. Backend and frontend run as separate local processes. Browser requests are
   allowed from `http://localhost:5173` by the backend CORS configuration.

## Important behavior notes

- The database is local SQLite (`claims_hub.db`), not PostgreSQL.
- `/api/ai/ask` remains a structured-facts placeholder. `/api/ai/analyze`
  uses the opt-in enterprise LLM integration and is disabled by default.
- The backend API key belongs only in the backend process environment as
  `CLAIMS_LLM_API_KEY`; never put it in a `VITE_` variable or browser bundle.
- One user-triggered analysis makes no automatic retries. If historical
  embeddings are cached, only the new query is embedded; with no resolved
  claims, no model request is made.
- Claim matching is not an approval, coverage decision, or payment
  calculation. It is local historical comparison for adjuster assistance.
- The similar-claim endpoint is distinct from the frontend's local matching
  engine and returns its own ranked matches and explanation fields.
- The demo API has no authentication. Keep LAN access limited to trusted
  networks; CORS is not an access-control or authentication mechanism.
