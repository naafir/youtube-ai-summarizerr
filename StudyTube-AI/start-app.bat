@echo off
echo Starting StudyTube AI...
echo.
echo Starting Backend Server on port 5000...
start "Backend" cmd /k "cd %~dp0backend && node server.cjs"
timeout /t 2 /nobreak > nul
echo.
echo Starting Frontend on port 3000...
start "Frontend" cmd /k "cd %~dp0frontend-react && npm start"
echo.
echo Both servers are starting!
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo IMPORTANT: Make sure you have a valid OpenAI API key in backend/.env
pause