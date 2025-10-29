#!/bin/bash
# Start Vite dev server
VITE_DEV_SERVER_URL=http://localhost:5173 npx vite --host 0.0.0.0 &
VITE_PID=$!

# Wait for Vite to start
sleep 5

# Start Electron pointing to dev server
export VITE_DEV_SERVER_URL=http://localhost:5173
npx electron dist-electron/main.js

# Cleanup
kill $VITE_PID
