@echo off
setlocal
pushd "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto node_error
node -e "process.exit(Number(process.versions.node.split('.')[0]) < 24 ? 1 : 0)"
if errorlevel 1 goto node_error
if not exist "dist\index.html" goto build_error
echo L'application s'ouvrira sur http://127.0.0.1:4305/connexion
start "" /b powershell.exe -NoProfile -Command "$u='http://127.0.0.1:4305'; for($i=0;$i -lt 20;$i++){try{if((Invoke-RestMethod -TimeoutSec 1 ($u+'/api/health')).version -eq 'V11'){Start-Process ($u+'/connexion');exit}}catch{}; Start-Sleep -Milliseconds 500}"
node services\api-v03\server.cjs --demo
if errorlevel 1 echo Le service a echoue. Verifiez le message ci-dessus.
goto finish
:node_error
echo Node.js 24 ou plus recent est necessaire.
goto finish
:build_error
echo Version compilee absente. Consultez le guide pour compiler le projet.
:finish
popd
pause
