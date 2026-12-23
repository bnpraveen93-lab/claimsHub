@echo off
setlocal

set "ROOT=%~dp0"
set "BACKEND_DIR=%ROOT%claims-knowledge-hub"
set "FRONTEND_DIR=%ROOT%claim-compass-insight-hub-main"
set "AI_KEY_FILE=Y:\Hackathon\Chennai\Siruseri\team16\key.txt"
set "BOOTSTRAP_MAVEN_VERSION=3.10.3"
set "BOOTSTRAP_MAVEN_HOME=%LOCALAPPDATA%\ClaimIQ\tools\apache-maven-%BOOTSTRAP_MAVEN_VERSION%"

if /I "%~1"=="backend" goto :backend_process

rem Keep backend AI configuration out of the frontend process environment.
set "CLAIMS_LLM_ENABLED="
set "CLAIMS_LLM_API_KEY="
set "CLAIMS_LLM_API_BASE_URL="
set "CLAIMS_LLM_CHAT_MODEL="
set "CLAIMS_LLM_EMBEDDING_MODEL="
set "CLAIMS_LLM_CONNECT_TIMEOUT="
set "CLAIMS_LLM_TIMEOUT="
set "CLAIMS_LLM_MAX_OUTPUT_TOKENS="

if defined MAVEN_HOME if exist "%MAVEN_HOME%\bin\mvn.cmd" set "PATH=%MAVEN_HOME%\bin;%PATH%"

if not exist "%BACKEND_DIR%\pom.xml" (
    echo ERROR: Backend pom.xml was not found at "%BACKEND_DIR%".
    goto :failed
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo ERROR: Frontend package.json was not found at "%FRONTEND_DIR%".
    goto :failed
)

where java >nul 2>nul
if errorlevel 1 (
    echo ERROR: Java was not found on PATH. Install Java 21 or newer.
    goto :failed
)

where mvn.cmd >nul 2>nul
if errorlevel 1 (
    if not exist "%BOOTSTRAP_MAVEN_HOME%\bin\mvn.cmd" (
        echo Maven was not found. Downloading Apache Maven %BOOTSTRAP_MAVEN_VERSION%...
        powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $version='3.10.3'; $root=Join-Path $env:LOCALAPPDATA 'ClaimIQ\tools'; $archive=Join-Path $env:TEMP ('apache-maven-'+$version+'-bin.zip'); $url='https://dlcdn.apache.org/maven/maven-3/'+$version+'/binaries/apache-maven-'+$version+'-bin.zip'; $expected='008350813d96c3c8acfb9aab794f4ee6604d6834a48b313201a4dbd37836b65b1a116dd1f70a6352155fd9cde0296574beb00ee74e9d3484ecd233932d298fe9'; New-Item -ItemType Directory -Force -Path $root | Out-Null; Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive; $actual=(Get-FileHash -LiteralPath $archive -Algorithm SHA512).Hash; if ($actual -ne $expected) { throw 'Maven archive SHA-512 does not match the official checksum.' }; Expand-Archive -LiteralPath $archive -DestinationPath $root -Force; Remove-Item -LiteralPath $archive -Force"
        if errorlevel 1 (
            echo ERROR: Maven download or checksum verification failed.
            echo Check your internet connection, or install Maven manually from:
            echo   https://maven.apache.org/download.cgi
            echo Then set MAVEN_HOME to the extracted Maven folder and retry.
            goto :failed
        )
    )
    if not exist "%BOOTSTRAP_MAVEN_HOME%\bin\mvn.cmd" (
        echo ERROR: Maven could not be found at "%BOOTSTRAP_MAVEN_HOME%\bin\mvn.cmd".
        goto :failed
    )
    set "PATH=%BOOTSTRAP_MAVEN_HOME%\bin;%PATH%"
)

where node >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js was not found on PATH. Install Node.js 22.12 or newer.
    goto :failed
)

node -e "const [major, minor] = process.versions.node.split('.').map(Number); if (major < 22 || (major === 22 && minor < 12)) process.exit(1)" >nul 2>nul
if errorlevel 1 (
    echo ERROR: Node.js 22.12 or newer is required.
    goto :failed
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
    echo ERROR: npm.cmd was not found on PATH. Reinstall Node.js with npm enabled.
    goto :failed
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo ERROR: Frontend dependencies are not installed.
    echo Run this once from the frontend folder:
    echo   npm.cmd install --no-package-lock
    goto :failed
)

if not defined CLAIMIQ_LAN_HOST (
    for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=$null; foreach($config in (Get-NetIPConfiguration)){if($config.IPv4DefaultGateway -and $config.NetAdapter.Status -eq 'Up'){foreach($address in $config.IPv4Address){$candidate=$address.IPAddress;if($candidate -and -not $candidate.StartsWith('127.') -and -not $candidate.StartsWith('169.254.')){$ip=$candidate;break}}};if($ip){break}}; if($ip){Write-Output $ip}"`) do if not defined CLAIMIQ_LAN_HOST set "CLAIMIQ_LAN_HOST=%%I"
)
if not defined CLAIMIQ_LAN_HOST set "CLAIMIQ_LAN_HOST=localhost"

set "VITE_CLAIMIQ_API_URL=http://%CLAIMIQ_LAN_HOST%:8080"
set "CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,http://%CLAIMIQ_LAN_HOST%:5173"

if not exist "%FRONTEND_DIR%\.env.development.local" (
    >"%FRONTEND_DIR%\.env.development.local" echo VITE_CLAIMIQ_API_URL=http://%CLAIMIQ_LAN_HOST%:8080
    if errorlevel 1 (
        echo ERROR: Could not create the frontend API configuration file.
        goto :failed
    )
    echo Created frontend API configuration for http://%CLAIMIQ_LAN_HOST%:8080.
)

echo Using LAN host: %CLAIMIQ_LAN_HOST%
echo Starting the Spring Boot backend in a new window...
start "Claims Hub Backend" /D "%BACKEND_DIR%" cmd.exe /k ""%~f0" backend"

echo Starting the frontend in a new window...
start "ClaimIQ Frontend" /D "%FRONTEND_DIR%" cmd.exe /k "npm.cmd run dev -- --host 0.0.0.0 --port 5173 --strictPort"

echo.
echo Backend:  http://%CLAIMIQ_LAN_HOST%:8080
echo Frontend: http://%CLAIMIQ_LAN_HOST%:5173
echo Local frontend: http://localhost:5173
echo Close each app by pressing Ctrl+C in its terminal window.
exit /b 0

:backend_process
set "CLAIMS_LLM_API_KEY="
set "CLAIMS_LLM_TIMEOUT=60s"
set "JAVA_TOOL_OPTIONS=%JAVA_TOOL_OPTIONS% -Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE"
if not exist "%AI_KEY_FILE%" (
    echo WARNING: AI key file was not found at "%AI_KEY_FILE%".
    echo Starting the backend with AI disabled.
    set "CLAIMS_LLM_ENABLED=false"
) else (
    for /f "usebackq delims=" %%K in ("%AI_KEY_FILE%") do if not defined CLAIMS_LLM_API_KEY set "CLAIMS_LLM_API_KEY=%%K"
    if not defined CLAIMS_LLM_API_KEY (
        echo WARNING: AI key file is empty.
        echo Starting the backend with AI disabled.
        set "CLAIMS_LLM_ENABLED=false"
    ) else (
        set "CLAIMS_LLM_ENABLED=true"
        echo Enterprise AI is enabled for the backend process.
    )
)
if defined MAVEN_HOME if exist "%MAVEN_HOME%\bin\mvn.cmd" set "PATH=%MAVEN_HOME%\bin;%PATH%"
where mvn.cmd >nul 2>nul
if errorlevel 1 if exist "%BOOTSTRAP_MAVEN_HOME%\bin\mvn.cmd" set "PATH=%BOOTSTRAP_MAVEN_HOME%\bin;%PATH%"
where mvn.cmd >nul 2>nul
if errorlevel 1 (
    echo ERROR: Maven was not found. Run START_APPS.bat once to install or configure Maven.
    exit /b 1
)
pushd "%BACKEND_DIR%"
if errorlevel 1 (
    echo ERROR: Backend folder was not found at "%BACKEND_DIR%".
    exit /b 1
)
call mvn spring-boot:run
set "BACKEND_EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %BACKEND_EXIT_CODE%

:failed
echo.
pause
exit /b 1
