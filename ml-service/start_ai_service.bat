@echo off
echo ========================================
echo Starting CivicPulse AI Service
echo ========================================
echo.

REM Check if virtual environment exists
if not exist "venv\" (
    echo Creating virtual environment...
    python -m venv venv
    echo.
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate
echo.

REM Check if dependencies are installed
python -c "import transformers" 2>nul
if errorlevel 1 (
    echo Installing dependencies...
    echo This will take 5-10 minutes on first run
    pip install -r requirements.txt
    echo.
)

REM Start the AI service
echo Starting AI service on http://localhost:8000
echo Press Ctrl+C to stop
echo.
python main.py

pause

