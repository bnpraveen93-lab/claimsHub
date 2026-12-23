# Claims Knowledge Hub API

Spring Boot 3.5 / Java 21 / SQLite backend for a hackathon claims knowledge application. All seeded records are fictional and marked synthetic.

## Run

Requirements: JDK 21 and Maven 3.9+.

```bash
mvn spring-boot:run
```

The API starts at `http://localhost:8080`. Swagger UI: `http://localhost:8080/swagger-ui.html`. Health: `http://localhost:8080/actuator/health`.

The application creates `claims_hub.db` in its working directory and creates or updates the schema on startup. On first startup it seeds 10 synthetic claims and their evidence. Override `DB_URL` to use another SQLite file, for example `jdbc:sqlite:C:/data/claims_hub.db`.

## Endpoints

- `GET /api/dashboard`
- `GET /api/claims?status=RESOLVED&lossType=AUTO_COLLISION`
- `GET /api/claims/{id}`
- `POST /api/claims`
- `POST /api/claims/similar`
- `GET /api/claims/{id}/evidence`
- `POST /api/ai/ask`
- `POST /api/ai/analyze` (opt-in enterprise AI analysis)
- `GET /api/analytics/outcomes`

### Similar claims example

```json
{
  "lossType": "AUTO_COLLISION",
  "description": "Rear-end collision with front bumper and headlight damage",
  "location": "Dallas",
  "vehicleMake": "Toyota",
  "vehicleModel": "Camry",
  "vehicleYear": 2022,
  "damageType": "Front bumper and headlight",
  "liabilityStatus": "Under investigation",
  "coverageType": "Collision",
  "limit": 5
}
```

### Create claim example

```json
{
  "claimNumber": "CLM-2026-2001",
  "lossType": "AUTO_COLLISION",
  "description": "Rear-end collision with front bumper damage",
  "location": "Dallas",
  "lossDate": "2026-12-20",
  "vehicleMake": "Toyota",
  "vehicleModel": "Camry",
  "vehicleYear": 2022,
  "damageType": "Front bumper",
  "liabilityStatus": "Under investigation",
  "coverageType": "Collision"
}
```

## Database and search

Hibernate creates and updates the SQLite schema based on the JPA entities. SQLite foreign-key enforcement is enabled for application connections.

The schema includes `claims` and `claim_evidence`, with indexes for claim status and loss type. PostgreSQL-specific full-text and pgvector indexes are not available in this SQLite configuration; similar-claim search continues to use the application’s weighted field and keyword matching.

```bash
sqlite3 claims_hub.db "SELECT status, COUNT(*) FROM claims GROUP BY status ORDER BY status;"
```

## Current AI boundary

`/api/ai/ask` remains a structured-facts placeholder. The opt-in
`/api/ai/analyze` endpoint uses the enterprise LiteLLM gateway with the
configured chat and embedding models. It retrieves resolved claims and their
evidence, caches historical embeddings in SQLite, validates model citations
against retrieved evidence, and returns uncertainty and proposed investigation
options. It does not approve, reject, determine coverage/liability, or set
payments. The UI presents past claim outcomes separately from proposed actions.

AI is disabled by default in `application.yml`. The workspace launcher enables it
for the backend process when its configured key file is present; for manual
backend launches, set `CLAIMS_LLM_ENABLED=true` and `CLAIMS_LLM_API_KEY` in that
process's environment.
The workspace launcher also configures Java to validate TLS using the Windows
root certificate store. For manual launches on this machine, set
`JAVA_TOOL_OPTIONS` to include
`-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE`.
The frontend uses the configured backend URL and does not contain a separate AI
enable flag. Never put the API key in a `VITE_` variable, frontend environment
file, or source control. The default
integration makes no retries, makes one batched embedding request for uncached
resolved claim content plus the current query, and makes one structured chat
request per explicit analysis. Each upstream request has a 60-second backend
read timeout, configurable with `CLAIMS_LLM_TIMEOUT`. It makes no model request when there are no
resolved claims.

## Important production work not included

Authentication/authorization, tenant isolation, encryption/key management, retention policy, migration-managed schema, rate limiting, full audit event model, observability and integration tests must be added before production use. `ddl-auto: update` is development-only.

For a frontend running on another origin, set `CORS_ALLOWED_ORIGINS` to a comma-separated list of trusted origins, for example `http://localhost:4200`.
