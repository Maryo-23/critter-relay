#!/bin/bash
# Quick deploy script for Render.com
# Usage: bash render-deploy.sh

echo "=== Critter Combat TCG Relay Server ==="
echo "This server handles WebSocket signaling for P2P multiplayer."
echo ""
echo "To deploy:"
echo "1. Go to https://dashboard.render.com"
echo "2. Sign up / Log in"
echo "3. Click 'New +' → 'Web Service'"
echo "4. Choose 'Deploy from public Git repository'"
echo "5. Enter this repo URL (create one first with these files)"
echo "6. Set Build Command: npm install"
echo "7. Set Start Command: node server.js"
echo "8. Click 'Create Web Service'"
echo "9. Copy the URL (wss://your-app.onrender.com)"
echo "10. Give that URL to update P2P_RELAY_URL in index.html"
