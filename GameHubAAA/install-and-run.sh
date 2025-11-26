#!/bin/bash

# ============================================
# Nexus Gaming OS - Auto Install & Run Script
# ============================================

echo ""
echo "╔════════════════════════════════════════╗"
echo "║  NEXUS GAMING OS - Setup & Launch     ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Check if Node.js is installed
echo "[1/3] Checking Node.js installation..."

if ! command -v node &> /dev/null; then
    echo ""
    echo "❌ Node.js is NOT installed!"
    echo ""
    echo "Please install Node.js from: https://nodejs.org"
    echo "Or use Homebrew (Mac): brew install node"
    echo "Or use apt (Linux): sudo apt install nodejs npm"
    echo ""
    echo "Then run this script again."
    echo ""
    exit 1
fi

NODE_VERSION=$(node --version)
echo "✓ Node.js found: $NODE_VERSION"
echo ""

# Install dependencies
echo "[2/3] Installing dependencies (npm install)..."
echo "This may take 2-5 minutes on first run..."
echo ""

npm install

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ npm install failed!"
    exit 1
fi

echo ""
echo "✓ Dependencies installed successfully!"
echo ""

# Run dev server
echo "[3/3] Starting development server..."
echo ""
echo "╔════════════════════════════════════════╗"
echo "║  Server starting... Open your browser  ║"
echo "║  and go to: http://localhost:5173     ║"
echo "╚════════════════════════════════════════╝"
echo ""

npm run dev
