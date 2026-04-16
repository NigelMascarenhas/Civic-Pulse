@echo off
echo ========================================
echo CivicPulse Backend Deployment to Railway
echo ========================================
echo.

echo Step 1: Login to Railway (browser will open)
railway login
if %errorlevel% neq 0 (
    echo ERROR: Login failed. Please try again.
    pause
    exit /b 1
)

echo.
echo Step 2: Initialize Railway project
railway init
if %errorlevel% neq 0 (
    echo ERROR: Initialization failed.
    pause
    exit /b 1
)

echo.
echo Step 3: Deploy backend to Railway
railway up
if %errorlevel% neq 0 (
    echo ERROR: Deployment failed.
    pause
    exit /b 1
)

echo.
echo ========================================
echo Deployment Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Set environment variables (see RAILWAY_ENV_VARS.txt)
echo 2. Get your backend URL with: railway domain
echo.
pause
