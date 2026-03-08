#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SANDBOX_DIR="$SCRIPT_DIR/../docker/sandbox"

echo "Building CodeArena sandbox images..."

docker build -t codearena-sandbox-python:latest -f "$SANDBOX_DIR/Dockerfile.python" "$SANDBOX_DIR"
echo "✓ Python sandbox built"

docker build -t codearena-sandbox-node:latest -f "$SANDBOX_DIR/Dockerfile.node" "$SANDBOX_DIR"
echo "✓ Node.js sandbox built"

docker build -t codearena-sandbox-java:latest -f "$SANDBOX_DIR/Dockerfile.java" "$SANDBOX_DIR"
echo "✓ Java sandbox built"

docker build -t codearena-sandbox-c:latest -f "$SANDBOX_DIR/Dockerfile.c" "$SANDBOX_DIR"
echo "✓ C sandbox built"

docker build -t codearena-sandbox-cpp:latest -f "$SANDBOX_DIR/Dockerfile.cpp" "$SANDBOX_DIR"
echo "✓ C++ sandbox built"

echo ""
echo "All sandbox images built successfully!"
docker images | grep codearena-sandbox
