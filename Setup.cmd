@echo off
setlocal
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Course Studio needs Node.js 20 or newer. Install Node.js, then reopen Setup.cmd.
  pause
  popd
  exit /b 1
)
node.exe scripts\setup.mjs
set "result=%ERRORLEVEL%"
popd
pause
exit /b %result%
