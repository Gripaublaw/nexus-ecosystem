#!/bin/bash

# Ruta base del projecte
BASE_DIR="$HOME/dev/Projectes_OCD/PROVA-AGENT"

echo "🧹 Netejant ports i processos antics..."
sudo fuser -k 8000/tcp 3000/tcp 5173/tcp 2>/dev/null
pkill -f deno 2>/dev/null

echo "🚀 Engegant l'API..."
cd "$BASE_DIR/api-server" && deno task dev > /tmp/api.log 2>&1 &

echo "🚀 Engegant el Dashboard Nexus..."
cd "$BASE_DIR/dashboard" && deno task dev > /tmp/nexus.log 2>&1 &

echo "🚀 Engegant el Dashboard Viatges..."
cd "$BASE_DIR/dashboard-viatges" && deno task dev > /tmp/viatges.log 2>&1 &

echo "✅ Tots els servidors engegats!"
echo "📍 API: http://localhost:8000"
echo "📍 Nexus: http://localhost:5173"
echo "📍 Viatges: http://localhost:3000"
