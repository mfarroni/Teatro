#!/bin/bash
echo "Starting backend and frontend servers..."
npm run dev:backend &
npm run dev:frontend &
wait
