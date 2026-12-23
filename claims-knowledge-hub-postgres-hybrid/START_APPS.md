# Start the Claims Hub Apps

This workspace contains two applications:

- `claims-knowledge-hub`: Spring Boot API backed by a local SQLite database.
- `claim-compass-insight-hub-main`: frontend that loads claims and evidence from the API.

Start the backend before the frontend. PostgreSQL and Docker are not required.

## Quick start on Windows

Double-click `START_APPS.bat` in the workspace root, or run it from PowerShell:

```powershell
.\START_APPS.bat
```

The script checks for Java, Node.js, and installed frontend dependencies, then
opens separate terminal windows for the backend and frontend. If Maven is not
already available, it downloads Apache Maven 3.10.3 from the official Apache
distribution site, verifies its SHA-512 checksum, and caches it under
`%LOCALAPPDATA%\ClaimIQ\tools`. If the frontend's `.env.development.local` file
is missing, it creates one pointing to the backend's LAN address. The script
detects the active LAN IPv4 address and sets the API URL and backend CORS
origins for both `localhost` and that address.

If the automatic download is blocked, download and extract Maven from
[the official Maven download page](https://maven.apache.org/download.cgi), then
set `MAVEN_HOME` in PowerShell before starting:

```powershell
$env:MAVEN_HOME = 'C:\tools\apache-maven-3.10.3'
.\START_APPS.bat
```

The batch file uses `%MAVEN_HOME%\bin` for that launch. Alternatively, add the
Maven `bin` folder to `PATH`. If you set a persistent environment variable,
open a new terminal before running the batch file.

Use the manual steps below if you prefer to start each application yourself.

## Prerequisites

- Java 21 or newer
- Maven 3.9 or newer
- Node.js 22.12 or newer

Oxlint's TypeScript configuration requires Node.js 22.18 or newer if you also want to run the frontend linter.

## 1. Start the backend

Open a PowerShell terminal at the workspace root and run:

```powershell
Set-Location .\claims-knowledge-hub
mvn spring-boot:run
```

The backend creates `claims_hub.db` in the `claims-knowledge-hub` folder, creates the schema, and seeds 10 synthetic claims and their evidence on first startup.

Verify that it is ready:

- Health: [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)
- Claims: [http://localhost:8080/api/claims](http://localhost:8080/api/claims)
- Swagger UI: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)

Leave this terminal running.

## 2. Configure and start the frontend

Open a second PowerShell terminal at the workspace root:

```powershell
Set-Location .\claim-compass-insight-hub-main
```

Make sure `.env.development.local` contains the backend URL. Create or update it with:

```powershell
@'
VITE_CLAIMIQ_API_URL=http://localhost:8080
'@ | Set-Content .env.development.local
```

Enterprise AI is optional. `START_APPS.bat` reads the existing key from
`Y:\Hackathon\Chennai\Siruseri\team16\key.txt` and sets
`CLAIMS_LLM_API_KEY` and `CLAIMS_LLM_ENABLED=true` only in the backend process.
The key is never printed or passed to the frontend process. Keep the key file
outside the repository; if it moves, update `AI_KEY_FILE` near the top of
`START_APPS.bat`. If the file is missing or empty, the script warns and starts
the backend with AI disabled. No AI setting is required in
`.env.development.local`.

The backend launcher also configures Java to use the Windows root certificate
store for TLS validation. This is needed on machines where the enterprise
gateway certificate is trusted by Windows but not by Java's bundled truststore;
certificate verification remains enabled.

The backend performs no retries and only calls the model when an adjuster
explicitly runs an analysis. The first call may embed uncached resolved claims
in one batch; subsequent calls reuse those SQLite-cached vectors. Restart the
backend after changing backend environment variables. When backend AI is
disabled or not configured, the frontend keeps deterministic results and
displays the backend's explicit AI error. Each enterprise request has a
60-second backend read timeout; a timeout error now identifies whether the
embedding or chat request failed.

To restart only the backend while leaving the frontend running, stop the
backend in its terminal, open a terminal at the workspace root, and run
`.\START_APPS.bat backend`.

If frontend dependencies have not yet been installed, run `npm.cmd install --no-package-lock` once. Then start the frontend:

```powershell
npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

Open the frontend at the LAN URL printed by the batch file, such as
`http://10.16.168.241:5173`. From the same computer, `http://localhost:5173`
also works. The backend API is available at the same host on port `8080`.

If opening the frontend from another device on the network, Windows Firewall
may need inbound TCP access to ports 5173 and 8080 on the private network.
The demo API does not include authentication; keep it on a trusted network and
do not expose it directly to the internet.

The frontend reads resolved historical claims from `GET /api/claims?status=RESOLVED`
and their evidence from `GET /api/claims/{id}/evidence`. Deterministic matching
runs in the frontend; the optional AI analysis calls `POST /api/ai/analyze`.

## Stop the apps

Press `Ctrl+C` in each terminal. The SQLite database file remains on disk, so the data persists between runs.
