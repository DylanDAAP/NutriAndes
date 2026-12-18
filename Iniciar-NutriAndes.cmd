@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" goto instalar
if not exist "frontend\dist\index.html" goto instalar
if not exist "modelos\local.joblib" goto instalar
echo Abra http://127.0.0.1:8010 cuando el servidor este listo.
echo Use Ctrl+C para detener.
".venv\Scripts\python.exe" -m uvicorn backend.web:app --host 127.0.0.1 --port 8010
if errorlevel 1 pause
exit /b
:instalar
echo Complete la instalacion indicada en README.md
pause
