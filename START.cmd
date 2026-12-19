@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if exist ".venv\Scripts\python.exe" if exist "web\node_modules\next\dist\bin\next" goto local
if exist "MaterialStore.bat" goto installer
set "PATH=%LOCALAPPDATA%\MaterialStore\node-v24.24.0-win-x64;%PATH%"
cd /d "%LOCALAPPDATA%\MaterialStore\app" || goto missing
if not exist ".venv\Scripts\python.exe" goto missing
:local
".venv\Scripts\python.exe" launch.py
pause
exit /b
:installer
MaterialStore.bat
exit /b
:missing
echo Please download and run MaterialStore.bat
pause
exit /b 1
