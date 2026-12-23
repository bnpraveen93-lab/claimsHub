# API Resource Links

The backend runs locally at `http://localhost:8080`. These links work on the machine running the server.

| Method | Resource | Full URL |
| --- | --- | --- |
| GET | Health check | [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health) |
| GET | Dashboard metrics | [http://localhost:8080/api/dashboard](http://localhost:8080/api/dashboard) |
| GET | List claims | [http://localhost:8080/api/claims](http://localhost:8080/api/claims) |
| GET | Filter claims by status and loss type | [http://localhost:8080/api/claims?status=RESOLVED&lossType=AUTO_COLLISION](http://localhost:8080/api/claims?status=RESOLVED&lossType=AUTO_COLLISION) |
| GET | Claim details | `http://localhost:8080/api/claims/{id}` |
| GET | Evidence for a claim | `http://localhost:8080/api/claims/{id}/evidence` |
| POST | Create a claim | [http://localhost:8080/api/claims](http://localhost:8080/api/claims) |
| POST | Find similar claims | [http://localhost:8080/api/claims/similar](http://localhost:8080/api/claims/similar) |
| GET | Outcome analytics | [http://localhost:8080/api/analytics/outcomes](http://localhost:8080/api/analytics/outcomes) |
| POST | Ask the structured-facts assistant placeholder | [http://localhost:8080/api/ai/ask](http://localhost:8080/api/ai/ask) |
| POST | Analyze a claim with the opt-in enterprise AI service | [http://localhost:8080/api/ai/analyze](http://localhost:8080/api/ai/analyze) |

Replace `{id}` in the claim detail and evidence URLs with a numeric claim ID. For example:

- [http://localhost:8080/api/claims/1](http://localhost:8080/api/claims/1)
- [http://localhost:8080/api/claims/1/evidence](http://localhost:8080/api/claims/1/evidence)

POST endpoints expect JSON request bodies. Interactive API documentation is available at [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html).
