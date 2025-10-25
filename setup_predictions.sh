#!/bin/bash

# Quick Start Script for Python sklearn Prediction Integration
# This script helps you get started with ML predictions quickly

set -e  # Exit on error

echo "================================================"
echo "  Python sklearn Prediction - Quick Start"
echo "================================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Python is installed
echo -e "${YELLOW}Checking Python installation...${NC}"
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}Error: Python 3 is not installed.${NC}"
    echo "Please install Python 3.8 or higher and try again."
    exit 1
fi

PYTHON_VERSION=$(python3 --version)
echo -e "${GREEN}✓ Found: $PYTHON_VERSION${NC}"
echo ""

# Check if pip is installed
echo -e "${YELLOW}Checking pip installation...${NC}"
if ! command -v pip3 &> /dev/null; then
    echo -e "${RED}Error: pip3 is not installed.${NC}"
    echo "Please install pip and try again."
    exit 1
fi
echo -e "${GREEN}✓ pip is installed${NC}"
echo ""

# Install Python dependencies
echo -e "${YELLOW}Installing Python dependencies...${NC}"
pip3 install -r requirements.txt
echo -e "${GREEN}✓ Python dependencies installed${NC}"
echo ""

# Check if Node.js is installed
echo -e "${YELLOW}Checking Node.js installation...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js is installed${NC}"
echo ""

# Install npm dependencies (if not already installed)
echo -e "${YELLOW}Checking npm dependencies...${NC}"
if [ ! -d "node_modules" ]; then
    echo "Installing npm dependencies..."
    npm install
fi
echo -e "${GREEN}✓ npm dependencies ready${NC}"
echo ""

echo "================================================"
echo -e "${GREEN}  Setup Complete!${NC}"
echo "================================================"
echo ""
echo "To start using ML predictions, run these commands in separate terminals:"
echo ""
echo -e "${YELLOW}Terminal 1 - Python Prediction Server:${NC}"
echo "  npm run predict-server"
echo "  (or: python server/predictionServer.py)"
echo ""
echo -e "${YELLOW}Terminal 2 - Vite Dev Server:${NC}"
echo "  npm run dev"
echo ""
echo -e "${YELLOW}Terminal 3 - Mock Data Server (optional):${NC}"
echo "  npm run mock-server"
echo ""
echo "Then open your browser and follow the guide in:"
echo "  PYTHON_SKLEARN_GUIDE.md"
echo ""
echo -e "${GREEN}Happy predicting! 🚀${NC}"
