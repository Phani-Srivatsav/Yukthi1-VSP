@echo off
setlocal
cd /d "%~dp0" || goto startup_failed

set "pgdir=%~dp0node_modules\.yuktione-postgres-check"
set "pgdata=%pgdir%\recovered-demo-utf8"
set "pgctl=%pgdir%\node_modules\@embedded-postgres\windows-x64\native\bin\pg_ctl.exe"

where node.exe >NUL 2>&1
if errorlevel 1 (
    echo Node.js is missing from PATH. YuktiOne needs Node.js 22 or newer.
    goto startup_failed
)
if not exist ".env.local" (
    echo The local configuration file .env.local is missing.
    goto startup_failed
)

node.exe --env-file=.env.local -e "const {Client}=require('pg');const url=new URL(process.env.DATABASE_URL);if(url.hostname!=='127.0.0.1'||url.port!=='5432')throw Error('Expected the local demo database at 127.0.0.1:5432');const db=new Client({connectionString:url.href,connectionTimeoutMillis:3000});db.connect().then(()=>db.end()).catch(error=>{console.error(error.message);process.exitCode=error.code==='ECONNREFUSED'?2:1})"
if errorlevel 3 goto startup_failed
if errorlevel 2 goto start_database
if errorlevel 1 goto startup_failed
goto start_web

:start_database
if not exist "%pgdata%\pg_hba.conf" (
    echo The existing demo database folder was not found.
    goto startup_failed
)
if not exist "%pgctl%" (
    echo The bundled PostgreSQL launcher was not found.
    goto startup_failed
)
"%pgctl%" -D "%pgdata%" -l "%pgdir%\demo-server.log" -o "-h 127.0.0.1 -p 5432" -w -t 75 start
if errorlevel 1 (
    echo PostgreSQL could not start. See "%pgdir%\demo-server.log".
    goto startup_failed
)

:start_web
echo YuktiOne sign-in: http://127.0.0.1:3000/sign-in
curl.exe -fsS --max-time 5 -o NUL http://127.0.0.1:3000/sign-in 2>NUL
if not errorlevel 1 (
    echo YuktiOne is already running.
    exit /b 0
)
if not defined YUKTIONE_PREVIEW_BUILD if exist ".next\preview-122108\BUILD_ID" set "YUKTIONE_PREVIEW_BUILD=122108"
if defined YUKTIONE_PREVIEW_BUILD (
    echo Starting the production demo build. Keep this window open.
    call npm.cmd run start
    if errorlevel 1 goto startup_failed
    exit /b 0
)
echo Starting the development server. Keep this window open.
call npm.cmd run dev
if errorlevel 1 goto startup_failed
exit /b 0

:startup_failed
echo(
echo YuktiOne could not start. The error is shown above.
pause
exit /b 1
