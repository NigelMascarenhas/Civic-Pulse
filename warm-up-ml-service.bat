@echo off
REM CivicPulse ML Service Warm-up Script for Demo
REM Run this 1 hour before your demo to keep the service warm

echo ========================================
echo CivicPulse ML Service Warm-Up Script
echo ========================================
echo.

REM TODO: Replace with your actual Render URL after deployment
set ML_SERVICE_URL=YOUR-SERVICE-NAME.onrender.com

echo ML Service URL: %ML_SERVICE_URL%
echo.

if "%ML_SERVICE_URL%"=="YOUR-SERVICE-NAME.onrender.com" (
    echo [ERROR] Please update ML_SERVICE_URL in this script first!
    echo.
    echo After deploying to Render, edit this file and replace:
    echo   YOUR-SERVICE-NAME.onrender.com
    echo with your actual Render URL
    echo.
    pause
    exit /b 1
)

echo Starting warm-up cycle (6 pings over 60 minutes)...
echo This will keep your ML service awake for the demo.
echo.
echo DO NOT CLOSE THIS WINDOW!
echo.

for /L %%i in (1,1,6) do (
    echo [%%i/6] Pinging ML service at %TIME%...
    curl -s https://%ML_SERVICE_URL%/health > nul
    
    if errorlevel 1 (
        echo [WARNING] Ping failed! Service may be sleeping or URL is incorrect.
    ) else (
        echo [SUCCESS] Service is responding!
    )
    
    if %%i LSS 6 (
        echo Waiting 10 minutes until next ping...
        echo Next ping at: 
        timeout /t 600 /nobreak > nul
        echo.
    )
)

echo.
echo ========================================
echo Warm-up complete! 
echo Your ML service is ready for demo!
echo ========================================
echo.

REM Test one more time to confirm
echo Final health check...
curl https://%ML_SERVICE_URL%/health

echo.
echo You can close this window now.
pause
