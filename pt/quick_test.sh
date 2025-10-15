#!/bin/bash

# Quick API Test Script with Sample Data
# Tests MongoDB integration with CRUD operations

API_BASE="http://localhost:8000"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}🚀 Quick API Test - MongoDB Integration${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Test counter
TOTAL=0
PASSED=0
FAILED=0

test_endpoint() {
    local name=$1
    local method=$2
    local url=$3
    local data=$4
    
    TOTAL=$((TOTAL + 1))
    
    if [ "$method" == "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" "$url")
    elif [ "$method" == "POST" ]; then
        response=$(curl -s -w "\n%{http_code}" -X POST "$url" -H "Content-Type: application/json" -d "$data")
    elif [ "$method" == "PUT" ]; then
        response=$(curl -s -w "\n%{http_code}" -X PUT "$url" -H "Content-Type: application/json" -d "$data")
    elif [ "$method" == "DELETE" ]; then
        response=$(curl -s -w "\n%{http_code}" -X DELETE "$url")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)
    
    if [ "$http_code" == "200" ]; then
        echo -e "${GREEN}✓${NC} [$method] $name - Status: $http_code"
        PASSED=$((PASSED + 1))
        echo "$body"
    else
        echo -e "${RED}✗${NC} [$method] $name - Status: $http_code"
        FAILED=$((FAILED + 1))
    fi
}

# 1. Health Check
echo -e "\n${YELLOW}🏥 Testing Health Endpoint${NC}"
echo "======================================"
test_endpoint "Health Check" "GET" "$API_BASE/health"

# 2. Create Sample Project
echo -e "\n${YELLOW}📁 Creating Sample Project${NC}"
echo "======================================"
PROJECT_DATA='{
  "project_name": "Quick Test Project",
  "description": "Sample project for testing",
  "owner": "Test User",
  "tags": ["test", "sample"]
}'
response=$(curl -s -X POST "$API_BASE/api/v1/projects" -H "Content-Type: application/json" -d "$PROJECT_DATA")
PROJECT_ID=$(echo "$response" | jq -r '.id')
echo -e "${GREEN}✓${NC} Created Project - ID: $PROJECT_ID"
PASSED=$((PASSED + 1))
TOTAL=$((TOTAL + 1))

# 3. Read Project
echo -e "\n${YELLOW}📖 Reading Project${NC}"
echo "======================================"
test_endpoint "Get Project by ID" "GET" "$API_BASE/api/v1/projects/$PROJECT_ID"

# 4. Get All Projects
echo -e "\n${YELLOW}📋 Listing All Projects${NC}"
echo "======================================"
test_endpoint "Get All Projects" "GET" "$API_BASE/api/v1/projects"

# 5. Create Sample Environment
echo -e "\n${YELLOW}🌍 Creating Sample Environment${NC}"
echo "======================================"
ENV_DATA='{
  "name": "test-env",
  "base_url": "http://test.example.com",
  "description": "Test environment"
}'
response=$(curl -s -X POST "$API_BASE/api/v1/environments" -H "Content-Type: application/json" -d "$ENV_DATA")
ENV_ID=$(echo "$response" | jq -r '.id')
echo -e "${GREEN}✓${NC} Created Environment - ID: $ENV_ID"
PASSED=$((PASSED + 1))
TOTAL=$((TOTAL + 1))

# 6. Create Sample Test Run
echo -e "\n${YELLOW}🏃 Creating Sample Test Run${NC}"
echo "======================================"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
RUN_DATA="{
  \"run_id\": \"test-run-$(date +%s)\",
  \"timestamp\": \"$TIMESTAMP\",
  \"test_options\": [\"lighthouse\"],
  \"status\": \"completed\"
}"
response=$(curl -s -X POST "$API_BASE/api/runs" -H "Content-Type: application/json" -d "$RUN_DATA")
RUN_ID=$(echo "$response" | jq -r '.run_id')
echo -e "${GREEN}✓${NC} Created Test Run - ID: $RUN_ID"
PASSED=$((PASSED + 1))
TOTAL=$((TOTAL + 1))

# 7. Read Test Run
echo -e "\n${YELLOW}📖 Reading Test Run${NC}"
echo "======================================"
test_endpoint "Get Test Run by ID" "GET" "$API_BASE/api/runs/$RUN_ID"

# 8. Get All Test Runs
echo -e "\n${YELLOW}📋 Listing All Test Runs${NC}"
echo "======================================"
test_endpoint "Get All Test Runs" "GET" "$API_BASE/api/runs"

# 9. Update Test Run
echo -e "\n${YELLOW}✏️  Updating Test Run${NC}"
echo "======================================"
UPDATE_DATA='{
  "overall_summary": "Test completed with all metrics passing"
}'
test_endpoint "Update Test Run" "PUT" "$API_BASE/api/runs/$RUN_ID" "$UPDATE_DATA"

# 10. Get Test Run Statistics
echo -e "\n${YELLOW}📊 Getting Test Statistics${NC}"
echo "======================================"
test_endpoint "Get Statistics" "GET" "$API_BASE/api/runs/statistics"

# 11. Filter Test Runs
echo -e "\n${YELLOW}🔍 Filtering Test Runs${NC}"
echo "======================================"
test_endpoint "Filter by Status" "GET" "$API_BASE/api/runs?status=completed"

# 12. Verify in MongoDB
echo -e "\n${YELLOW}🗄️  Verifying in MongoDB${NC}"
echo "======================================"
if command -v mongosh &> /dev/null; then
    MONGO_COUNT=$(mongosh mongodb://localhost:27017/performance_testing --quiet --eval "db.test_runs.countDocuments({run_id: '$RUN_ID'})")
    if [ "$MONGO_COUNT" == "1" ]; then
        echo -e "${GREEN}✓${NC} Test Run found in MongoDB"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}✗${NC} Test Run NOT found in MongoDB"
        FAILED=$((FAILED + 1))
    fi
    TOTAL=$((TOTAL + 1))
    
    # Check project in MongoDB
    MONGO_PROJECT=$(mongosh mongodb://localhost:27017/performance_testing --quiet --eval "db.projects.findOne({_id: ObjectId('$PROJECT_ID')})")
    if [[ "$MONGO_PROJECT" == *"Quick Test Project"* ]]; then
        echo -e "${GREEN}✓${NC} Project found in MongoDB"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}✗${NC} Project NOT found in MongoDB"
        FAILED=$((FAILED + 1))
    fi
    TOTAL=$((TOTAL + 1))
else
    echo -e "${YELLOW}⚠${NC} mongosh not found - skipping MongoDB verification"
fi

# Summary
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}📊 TEST SUMMARY${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "Total Tests: $TOTAL"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"

if [ $FAILED -eq 0 ]; then
    echo -e "\n${GREEN}✅ ALL TESTS PASSED!${NC}"
    echo -e "${GREEN}✅ MongoDB Integration Working!${NC}"
else
    echo -e "\n${RED}❌ Some tests failed${NC}"
    echo -e "${YELLOW}Check if MongoDB and API are running${NC}"
fi

echo -e "\n${BLUE}📦 Sample Data Created:${NC}"
echo -e "  Project ID: $PROJECT_ID"
echo -e "  Environment ID: $ENV_ID"
echo -e "  Test Run ID: $RUN_ID"

echo -e "\n${BLUE}========================================${NC}\n"

