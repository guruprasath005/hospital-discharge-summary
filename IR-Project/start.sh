#!/bin/bash
# Document Search Engine - Start Script
# Starts backend and frontend. Run from project root.

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}Document Search Engine${NC}"
echo "======================="

# Check backend
if [ ! -d "backend" ]; then
  echo -e "${RED}Error: backend/ not found${NC}"
  exit 1
fi

# Check frontend
if [ ! -d "frontend" ]; then
  echo -e "${RED}Error: frontend/ not found${NC}"
  exit 1
fi

# Start backend in background
echo -e "\n${GREEN}[1/2] Starting backend...${NC}"
cd backend
if [ -d "venv" ]; then
  source venv/bin/activate
elif [ -d "../venv" ]; then
  source ../venv/bin/activate
else
  echo -e "${YELLOW}No venv found. Create: cd backend && python -m venv venv && pip install -r requirements.txt${NC}"
  exit 1
fi
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
cd "$ROOT"

# Wait for backend to be ready
sleep 3
if ! kill -0 $BACKEND_PID 2>/dev/null; then
  echo -e "${RED}Backend failed to start. Check logs.${NC}"
  exit 1
fi

echo -e "${GREEN}Backend running at http://localhost:8000${NC}"
echo -e "API docs: http://localhost:8000/docs\n"

# Start frontend
echo -e "${GREEN}[2/2] Starting frontend...${NC}"
cd frontend
if [ ! -d "node_modules" ]; then
  echo "Installing frontend dependencies..."
  npm install
fi
echo -e "${GREEN}Frontend at http://localhost:5173${NC}"
echo -e "\nPress Ctrl+C to stop both servers\n"

# Trap Ctrl+C to kill backend
cleanup() {
  echo -e "\n${YELLOW}Stopping...${NC}"
  kill $BACKEND_PID 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM

npm run dev

# If frontend exits, kill backend
kill $BACKEND_PID 2>/dev/null || true
