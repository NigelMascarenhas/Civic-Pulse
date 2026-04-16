#!/bin/bash

echo "========================================"
echo "Starting CivicPulse AI Service"
echo "========================================"
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    echo ""
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate
echo ""

# Check if dependencies are installed
python -c "import transformers" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "Installing dependencies..."
    echo "This will take 5-10 minutes on first run"
    pip install -r requirements.txt
    echo ""
fi

# Start the AI service
echo "Starting AI service on http://localhost:8000"
echo "Press Ctrl+C to stop"
echo ""
python main.py

