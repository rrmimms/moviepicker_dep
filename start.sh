#!/bin/bash

# Function to kill processes on script exit
cleanup() {
    echo ""
    echo "Stopping servers..."
    if [ -n "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null
    fi
    if [ -n "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null
    fi
    exit
}

# Trap SIGINT (Ctrl+C)
trap cleanup SIGINT

# Start Backend
echo "🎥 Starting Movie Picker Backend..."
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

# Start Frontend
echo "🍿 Starting Movie Picker Frontend..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo "✅ App is running!"
echo "   Backend API: http://127.0.0.1:8000"
echo "   Frontend UI: http://localhost:5173"
echo "   (Press Ctrl+C to stop)"

# Wait for both processes
wait
