@echo off
echo =========================================
echo   Election System - Stopping...
echo =========================================

echo.
echo  Stopping Backend (port 5000)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5000 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   Killed process %%a
)

echo  Stopping Frontend (port 5173)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   Killed process %%a
)

echo  Stopping Frontend (port 5174)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5174 ^| findstr LISTENING') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   Killed process %%a
)

echo.
echo =========================================
echo   All servers stopped.
echo =========================================
pause
