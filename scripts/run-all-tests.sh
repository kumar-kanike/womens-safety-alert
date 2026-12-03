#!/bin/bash
# Complete Test Suite Runner for Women Safety Alert System
# Run: chmod +x scripts/run-all-tests.sh && ./scripts/run-all-tests.sh

set -e

echo "🧪 Women Safety Alert System - Complete Test Suite"
echo "=================================================="

ROOT_DIR="/home/k-kumaar/ai_projects/women-safety"
cd "$ROOT_DIR"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Results tracking
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

run_test() {
    local name="$1"
    local cmd="$2"
    echo -e "\n${YELLOW}Running: $name${NC}"
    echo "Command: $cmd"

    if eval "$cmd"; then
        echo -e "${GREEN}✅ PASSED: $name${NC}"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}❌ FAILED: $name${NC}"
        ((FAILED_TESTS++))
    fi
    ((TOTAL_TESTS++))
}

# Check if servers are running
echo "Checking if backend is running..."
if ! curl -s http://localhost:5000/api/health > /dev/null; then
    echo -e "${YELLOW}Backend not running. Starting...${NC}"
    cd "$ROOT_DIR"
    npm run server &
    BACKEND_PID=$!
    sleep 5
fi

echo "Checking if frontend is running..."
if ! curl -s http://localhost:5175 > /dev/null; then
    echo -e "${YELLOW}Frontend not running. Starting...${NC}"
    cd "$ROOT_DIR"
    npm run dev &
    FRONTEND_PID=$!
    sleep 10
fi

# 1. Frontend Unit Tests
run_test "Frontend Unit Tests" "cd $ROOT_DIR && npx vitest run --config vitest.config.js"

# 2. Backend Unit Tests
run_test "Backend Unit Tests" "cd $ROOT_DIR/server && npx vitest run --config vitest.config.js"

# 3. E2E Tests (requires Playwright)
run_test "E2E Tests - Chromium" "cd $ROOT_DIR && npx playwright test --project=chromium"

# 4. Security Tests
run_test "Security Tests" "cd $ROOT_DIR && node scripts/security-test.js"

# 5. Load Test (optional - requires k6)
if command -v k6 &> /dev/null; then
    run_test "Load Test (k6)" "cd $ROOT_DIR && k6 run scripts/load-test.js"
else
    echo -e "\n${YELLOW}Skipping Load Test (k6 not installed)${NC}"
fi

# 6. Compatibility Tests
run_test "Cross-browser Compatibility Tests" "cd $ROOT_DIR && npx playwright test --config scripts/compatibility-test.js"

# 7. Security Audit
run_test "NPM Security Audit" "cd $ROOT_DIR && npm audit --audit-level=high"

# Summary
echo -e "\n=================================================="
echo -e "🧪 Test Suite Complete"
echo -e "=================================================="
echo -e "Total Tests Run: $TOTAL_TESTS"
echo -e "${GREEN}Passed: $PASSED_TESTS${NC}"
echo -e "${RED}Failed: $FAILED_TESTS${NC}"

if [ $FAILED_TESTS -gt 0 ]; then
    echo -e "${RED}Some tests failed!${NC}"
    exit 1
else
    echo -e "${GREEN}All tests passed! 🎉${NC}"
    exit 0
fi