@echo off
echo ========================================
echo CivicPulse ML Service Deployment to Railway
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
echo Step 3: Deploy ML service to Railway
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
echo Get your ML service URL with: railway domain
echo.
pause
