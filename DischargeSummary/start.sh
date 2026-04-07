#!/bin/bash

# ── Colours ───────────────────────────────────────────────────────────────────
BOLD='\033[1m'
CYAN='\033[36m'
GREEN='\033[32m'
YELLOW='\033[33m'
RED='\033[31m'
GREY='\033[90m'
RESET='\033[0m'

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
LOG_DIR="$ROOT/.logs"
mkdir -p "$LOG_DIR"

# ── PIDs ──────────────────────────────────────────────────────────────────────
OLLAMA_PID=""
BACKEND_PID=""
FRONTEND_PID=""

# ── Cleanup — kills everything on Ctrl+C ──────────────────────────────────────
cleanup() {
  echo ""
  echo -e "${YELLOW}  Shutting down...${RESET}"

  [ -n "$FRONTEND_PID" ] && kill "$FRONTEND_PID" 2>/dev/null && echo -e "${GREY}  ✓ Frontend stopped${RESET}"
  [ -n "$BACKEND_PID"  ] && kill "$BACKEND_PID"  2>/dev/null && echo -e "${GREY}  ✓ Backend stopped${RESET}"

  # Only kill ollama if we started it
  if [ -n "$OLLAMA_PID" ]; then
    kill "$OLLAMA_PID" 2>/dev/null
    echo -e "${GREY}  ✓ Ollama stopped${RESET}"
  fi

  echo -e "${RED}${BOLD}  All services stopped.${RESET}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# ── Header ────────────────────────────────────────────────────────────────────
clear
echo -e "${BOLD}${CYAN}╔══════════════════════════════════════════════════╗${RESET}"
echo -e "${BOLD}${CYAN}║     Discharge Summary System — Dev Startup       ║${RESET}"
echo -e "${BOLD}${CYAN}╚══════════════════════════════════════════════════╝${RESET}"
echo ""

# ── 1. Ollama ─────────────────────────────────────────────────────────────────
echo -e "${BOLD}  [1/3] Ollama${RESET}"

if pgrep -x "ollama" > /dev/null; then
  echo -e "${GREEN}  ✓ Already running${RESET}"
else
  /opt/homebrew/bin/ollama serve > "$LOG_DIR/ollama.log" 2>&1 &
  OLLAMA_PID=$!
  # Wait for it to be ready
  for i in {1..10}; do
    sleep 1
    if curl -s http://localhost:11434 > /dev/null 2>&1; then
      echo -e "${GREEN}  ✓ Started (PID $OLLAMA_PID)${RESET}"
      break
    fi
    if [ "$i" -eq 10 ]; then
      echo -e "${YELLOW}  ⚠ Ollama may still be starting — check .logs/ollama.log${RESET}"
    fi
  done
fi

# ── 2. Backend ────────────────────────────────────────────────────────────────
echo -e "${BOLD}  [2/3] Backend (port 3001)${RESET}"

cd "$BACKEND" || { echo -e "${RED}  ✗ backend/ folder not found${RESET}"; cleanup; }

node --watch server.js > "$LOG_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
sleep 2

if kill -0 "$BACKEND_PID" 2>/dev/null; then
  echo -e "${GREEN}  ✓ Started (PID $BACKEND_PID)${RESET}"
else
  echo -e "${RED}  ✗ Backend failed to start — check .logs/backend.log${RESET}"
  cleanup
fi

# ── 3. Frontend ───────────────────────────────────────────────────────────────
echo -e "${BOLD}  [3/3] Frontend (port 5173)${RESET}"

cd "$FRONTEND" || { echo -e "${RED}  ✗ frontend/ folder not found${RESET}"; cleanup; }

npm run dev > "$LOG_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!
sleep 2

if kill -0 "$FRONTEND_PID" 2>/dev/null; then
  echo -e "${GREEN}  ✓ Started (PID $FRONTEND_PID)${RESET}"
else
  echo -e "${RED}  ✗ Frontend failed to start — check .logs/frontend.log${RESET}"
  cleanup
fi

# ── Ready ─────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}  ✓ All services running${RESET}"
echo ""
echo -e "${GREY}  ┌─────────────────────────────────────────┐${RESET}"
echo -e "${GREY}  │${RESET}  Frontend  →  ${CYAN}http://localhost:5173${RESET}"
echo -e "${GREY}  │${RESET}  Backend   →  ${CYAN}http://localhost:3001${RESET}"
echo -e "${GREY}  │${RESET}  Ollama    →  ${CYAN}http://localhost:11434${RESET}"
echo -e "${GREY}  │${RESET}  Logs      →  ${GREY}.logs/{backend,frontend,ollama}.log${RESET}"
echo -e "${GREY}  └─────────────────────────────────────────┘${RESET}"
echo ""
echo -e "${YELLOW}  Press Ctrl+C to stop all services${RESET}"
echo ""

# ── Tail backend log live ─────────────────────────────────────────────────────
tail -f "$LOG_DIR/backend.log" &
TAIL_PID=$!

# Keep script alive
wait "$BACKEND_PID"
kill "$TAIL_PID" 2>/dev/null
cleanup
