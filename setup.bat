@echo off
REM ============================================
REM ConTrack - Windows Setup Script
REM ============================================

echo.
echo  ConTrack - Construction Contract Management
echo  ============================================
echo.

REM Check Node.js
echo [1/5] Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js not found. Install from https://nodejs.org
    pause
    exit /b 1
)
echo      Node.js found

REM Install backend dependencies
echo [2/5] Installing backend dependencies...
cd backend
call npm install
if errorlevel 1 (
    echo ERROR: Backend install failed
    pause
    exit /b 1
)
cd ..

REM Install frontend dependencies
echo [3/5] Installing frontend dependencies...
cd frontend
call npm install
if errorlevel 1 (
    echo ERROR: Frontend install failed
    pause
    exit /b 1
)
cd ..

REM Initialize database
echo [4/5] Initializing database...
cd backend
call node src/config/initDb.js
call node src/config/seed.js
cd ..

REM Build frontend
echo [5/5] Building frontend...
cd frontend
call node node_modules\react-scripts\bin\react-scripts.js build
cd ..

echo.
echo ============================================
echo  Setup complete!
echo ============================================
echo.
echo To start the application:
echo   Backend:  cd backend ^& npm start
echo   Frontend: cd frontend ^& npm start
echo.
echo Or use: start-app.bat
echo.
pause
