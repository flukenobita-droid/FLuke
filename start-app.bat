@echo off
REM ============================================
REM ConTrack - Start Application
REM ============================================

echo Starting ConTrack...

REM Start backend
echo Starting backend server on port 5000...
start "ConTrack Backend" cmd /c "cd backend && node src/server.js"

REM Wait for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend
echo Starting frontend on port 3000...
start "ConTrack Frontend" cmd /c "cd frontend && node node_modules\react-scripts\bin\react-scripts.js start"

REM Wait and open browser
timeout /t 15 /nobreak >nul
start http://localhost:3000

echo.
echo ConTrack is running!
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:5000
echo   Health:   http://localhost:5000/api/health
echo.
echo Press any key to stop all servers...
pause >nul

REM Kill processes
taskkill /FI "WINDOWTITLE eq ConTrack Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq ConTrack Frontend*" /F >nul 2>&1
echo Servers stopped.
