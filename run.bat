@echo off
echo =========================================
echo   Election System - Starting...
echo =========================================

echo.
echo  Starting Backend (port 5000)...
cd backend
start "VoteSystem-Backend" /B node server.js
cd ..

timeout /t 2 /nobreak >nul

echo.
echo  Starting Frontend (Vite dev server)...
cd frontend
start "VoteSystem-Frontend" /B npm run dev
cd ..

echo.
echo =========================================
echo   Both servers are running!
echo   Backend:  http://localhost:5000
echo   Frontend: http://localhost:5173
echo   Run stop.bat to stop both servers
echo =========================================
echo.
echo Press Ctrl+C or close this window, then run stop.bat to shut down.
pause >nul
