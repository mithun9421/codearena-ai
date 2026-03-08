#!/bin/bash
# CodeArena AI - Development Setup Script
set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}╔═══════════════════════════════════╗${NC}"
echo -e "${BLUE}║     CodeArena AI - Dev Setup      ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════╝${NC}"

# Check dependencies
echo -e "\n${YELLOW}Checking dependencies...${NC}"

command -v node >/dev/null 2>&1 || { echo "node required but not installed"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm required. Run: npm i -g pnpm"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "docker required but not installed"; exit 1; }

echo -e "${GREEN}✓ All dependencies found${NC}"

# Copy .env
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

if [ ! -f "$ROOT_DIR/.env" ]; then
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  echo -e "${GREEN}✓ Created .env from .env.example${NC}"
  echo -e "${YELLOW}  ! Edit .env and set your JWT_SECRET and OPENAI_API_KEY${NC}"
fi

# Install packages
echo -e "\n${YELLOW}Installing packages...${NC}"
cd "$ROOT_DIR"
pnpm install
echo -e "${GREEN}✓ Packages installed${NC}"

# Build shared types
echo -e "\n${YELLOW}Building shared types...${NC}"
pnpm --filter @codearena/shared-types build
echo -e "${GREEN}✓ Shared types built${NC}"

# Start infrastructure
echo -e "\n${YELLOW}Starting PostgreSQL and Redis...${NC}"
docker-compose up -d postgres redis
sleep 5
echo -e "${GREEN}✓ Database and Redis running${NC}"

# Seed database
echo -e "\n${YELLOW}Seeding database...${NC}"
cd "$ROOT_DIR/apps/api"
ts-node src/database/seed.ts 2>/dev/null || npx ts-node src/database/seed.ts
echo -e "${GREEN}✓ Database seeded${NC}"

# Build sandbox images
echo -e "\n${YELLOW}Building sandbox Docker images...${NC}"
bash "$SCRIPT_DIR/build-sandboxes.sh"
echo -e "${GREEN}✓ Sandbox images built${NC}"

echo ""
echo -e "${GREEN}╔══════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  Setup complete! To start:           ║${NC}"
echo -e "${GREEN}║                                      ║${NC}"
echo -e "${GREEN}║  pnpm dev          (all services)    ║${NC}"
echo -e "${GREEN}║  OR individually:                    ║${NC}"
echo -e "${GREEN}║  pnpm --filter api dev               ║${NC}"
echo -e "${GREEN}║  pnpm --filter web dev               ║${NC}"
echo -e "${GREEN}║  pnpm --filter execution-worker dev  ║${NC}"
echo -e "${GREEN}║                                      ║${NC}"
echo -e "${GREEN}║  Frontend:  http://localhost:3000    ║${NC}"
echo -e "${GREEN}║  API:       http://localhost:3001    ║${NC}"
echo -e "${GREEN}║  API Docs:  http://localhost:3001/api/docs ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════╝${NC}"
