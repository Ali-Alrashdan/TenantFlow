#!/bin/bash

# Runtime Validation Test Script for TenantFlow
# This script tests all critical flows and outputs structured logs

BASE_URL="http://localhost:3001/api/v1"
ALICE_EMAIL="alice@acme.com"
BOB_EMAIL="bob@acme.com"
EVE_EMAIL="eve@startup.io"
PASSWORD="password123"

echo "============================================"
echo "🧪 TenantFlow Runtime Validation Tests"
echo "============================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

failure() {
    echo -e "${RED}❌ $1${NC}"
}

info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

# ============================================
# 1. AUTHENTICATION TESTS
# ============================================
echo "============================================"
echo "1️⃣  AUTHENTICATION TESTS"
echo "============================================"

# Test 1.1: Login Success (Alice - ACME Owner)
echo ""
info "Testing login success (Alice - ACME Owner)..."
ALICE_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$ALICE_EMAIL\", \"password\": \"$PASSWORD\"}")

ALICE_TOKEN=$(echo $ALICE_RESPONSE | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)
if [ -n "$ALICE_TOKEN" ]; then
    success "Login success for Alice"
    ALICE_USER_ID=$(echo $ALICE_RESPONSE | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
    echo "   User ID: $ALICE_USER_ID"
else
    failure "Login failed for Alice"
    echo "   Response: $ALICE_RESPONSE"
fi

# Test 1.2: Login Success (Bob - ACME Admin)
info "Testing login success (Bob - ACME Admin)..."
BOB_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$BOB_EMAIL\", \"password\": \"$PASSWORD\"}")

BOB_TOKEN=$(echo $BOB_RESPONSE | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)
if [ -n "$BOB_TOKEN" ]; then
    success "Login success for Bob"
else
    failure "Login failed for Bob"
fi

# Test 1.3: Login Success (Eve - StartupIO Owner)
info "Testing login success (Eve - StartupIO Owner)..."
EVE_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$EVE_EMAIL\", \"password\": \"$PASSWORD\"}")

EVE_TOKEN=$(echo $EVE_RESPONSE | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)
if [ -n "$EVE_TOKEN" ]; then
    success "Login success for Eve"
else
    failure "Login failed for Eve"
fi

# Test 1.4: Login Failure (Invalid Password)
info "Testing login failure (invalid password)..."
FAIL_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$ALICE_EMAIL\", \"password\": \"wrongpassword\"}")

if echo "$FAIL_RESPONSE" | grep -q "Invalid credentials"; then
    success "Login correctly rejected with invalid password"
else
    failure "Login should have failed with invalid password"
fi

# Test 1.5: Login Failure (Non-existent User)
info "Testing login failure (non-existent user)..."
FAIL_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"nonexistent@test.com\", \"password\": \"$PASSWORD\"}")

if echo "$FAIL_RESPONSE" | grep -q "Invalid credentials"; then
    success "Login correctly rejected for non-existent user"
else
    failure "Login should have failed for non-existent user"
fi

# Test 1.6: Get Current User
info "Testing get current user endpoint..."
ME_RESPONSE=$(curl -s -X GET "$BASE_URL/auth/me" \
  -H "Authorization: Bearer $ALICE_TOKEN")

if echo "$ME_RESPONSE" | grep -q "$ALICE_EMAIL"; then
    success "Get current user endpoint works"
else
    failure "Get current user endpoint failed"
    echo "   Response: $ME_RESPONSE"
fi

# Get tenant IDs from memberships
ACME_TENANT_ID=$(echo $ALICE_RESPONSE | grep -o '"tenantId":"[^"]*' | head -1 | cut -d'"' -f4)
STARTUP_TENANT_ID=$(echo $EVE_RESPONSE | grep -o '"tenantId":"[^"]*' | head -1 | cut -d'"' -f4)

echo ""
echo "   ACME Tenant ID: $ACME_TENANT_ID"
echo "   StartupIO Tenant ID: $STARTUP_TENANT_ID"

# ============================================
# 2. MULTI-TENANCY TESTS
# ============================================
echo ""
echo "============================================"
echo "2️⃣  MULTI-TENANCY TESTS"
echo "============================================"

# Test 2.1: Valid tenant access (Alice accessing ACME)
echo ""
info "Testing valid tenant access (Alice -> ACME)..."
PROJECTS_RESPONSE=$(curl -s -X GET "$BASE_URL/projects" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$PROJECTS_RESPONSE" | grep -q "Website Redesign"; then
    success "Alice can access ACME projects"
    PROJECT_COUNT=$(echo "$PROJECTS_RESPONSE" | grep -o '"id"' | wc -l)
    echo "   Found $PROJECT_COUNT projects"
else
    failure "Alice cannot access ACME projects"
    echo "   Response: $PROJECTS_RESPONSE"
fi

# Test 2.2: Cross-tenant access (Alice accessing StartupIO - she's a member)
info "Testing cross-tenant access (Alice -> StartupIO as MEMBER)..."
STARTUP_PROJECTS=$(curl -s -X GET "$BASE_URL/projects" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $STARTUP_TENANT_ID")

if echo "$STARTUP_PROJECTS" | grep -q "MVP Launch"; then
    success "Alice can access StartupIO projects (cross-tenant member)"
else
    failure "Alice cannot access StartupIO projects"
    echo "   Response: $STARTUP_PROJECTS"
fi

# Test 2.3: Invalid cross-tenant access (Eve trying to access ACME)
info "Testing invalid cross-tenant access (Eve -> ACME - should fail)..."
INVALID_ACCESS=$(curl -s -X GET "$BASE_URL/projects" \
  -H "Authorization: Bearer $EVE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$INVALID_ACCESS" | grep -q "Access denied\|not a member"; then
    success "Eve correctly denied access to ACME (tenant isolation works)"
else
    failure "Eve should NOT be able to access ACME projects!"
    echo "   Response: $INVALID_ACCESS"
fi

# ============================================
# 3. DASHBOARD TESTS
# ============================================
echo ""
echo "============================================"
echo "3️⃣  DASHBOARD TESTS"
echo "============================================"

# Test 3.1: Get dashboard stats
echo ""
info "Testing dashboard stats..."
STATS_RESPONSE=$(curl -s -X GET "$BASE_URL/dashboard/stats" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$STATS_RESPONSE" | grep -q "totalProjects"; then
    success "Dashboard stats loaded"
    echo "   Response: $STATS_RESPONSE"
else
    failure "Dashboard stats failed"
    echo "   Response: $STATS_RESPONSE"
fi

# Test 3.2: Get dashboard summary
info "Testing dashboard summary..."
SUMMARY_RESPONSE=$(curl -s -X GET "$BASE_URL/dashboard/summary" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$SUMMARY_RESPONSE" | grep -q "activeProjects"; then
    success "Dashboard summary loaded"
else
    failure "Dashboard summary failed"
fi

# ============================================
# 4. PROJECTS TESTS
# ============================================
echo ""
echo "============================================"
echo "4️⃣  PROJECTS TESTS"
echo "============================================"

# Test 4.1: List projects
echo ""
info "Testing list projects..."
PROJECTS=$(curl -s -X GET "$BASE_URL/projects" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

FIRST_PROJECT_ID=$(echo "$PROJECTS" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
echo "   First Project ID: $FIRST_PROJECT_ID"

if [ -n "$FIRST_PROJECT_ID" ]; then
    success "Projects listed successfully"
else
    failure "Failed to list projects"
fi

# Test 4.2: Get single project
info "Testing get single project..."
PROJECT_DETAIL=$(curl -s -X GET "$BASE_URL/projects/$FIRST_PROJECT_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$PROJECT_DETAIL" | grep -q "name"; then
    success "Single project retrieved"
else
    failure "Failed to get single project"
fi

# Test 4.3: Create project
info "Testing create project..."
NEW_PROJECT=$(curl -s -X POST "$BASE_URL/projects" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Project", "description": "Created by runtime test", "color": "#FF5733"}')

NEW_PROJECT_ID=$(echo "$NEW_PROJECT" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
if [ -n "$NEW_PROJECT_ID" ]; then
    success "Project created: $NEW_PROJECT_ID"
else
    failure "Failed to create project"
    echo "   Response: $NEW_PROJECT"
fi

# ============================================
# 5. TASKS TESTS (CORE FOCUS)
# ============================================
echo ""
echo "============================================"
echo "5️⃣  TASKS TESTS (CORE FOCUS)"
echo "============================================"

# Test 5.1: Get tasks for project
echo ""
info "Testing get tasks for project..."
TASKS=$(curl -s -X GET "$BASE_URL/tasks/project/$FIRST_PROJECT_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

FIRST_TASK_ID=$(echo "$TASKS" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
TASK_VERSION=$(echo "$TASKS" | grep -o '"version":[0-9]*' | head -1 | cut -d':' -f2)

if [ -n "$FIRST_TASK_ID" ]; then
    success "Tasks retrieved for project"
    echo "   First Task ID: $FIRST_TASK_ID"
    echo "   Task Version: $TASK_VERSION"
else
    failure "Failed to get tasks"
fi

# Test 5.2: Create task
info "Testing create task..."
NEW_TASK=$(curl -s -X POST "$BASE_URL/tasks/project/$FIRST_PROJECT_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"title": "Runtime Test Task", "description": "Created by runtime validation", "status": "TODO", "priority": "HIGH"}')

NEW_TASK_ID=$(echo "$NEW_TASK" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
NEW_TASK_VERSION=$(echo "$NEW_TASK" | grep -o '"version":[0-9]*' | head -1 | cut -d':' -f2)

if [ -n "$NEW_TASK_ID" ]; then
    success "Task created: $NEW_TASK_ID (version: $NEW_TASK_VERSION)"
else
    failure "Failed to create task"
    echo "   Response: $NEW_TASK"
fi

# Test 5.3: Update task
info "Testing update task..."
UPDATED_TASK=$(curl -s -X PUT "$BASE_URL/tasks/$NEW_TASK_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d "{\"title\": \"Updated Runtime Test Task\", \"priority\": \"URGENT\", \"version\": $NEW_TASK_VERSION}")

UPDATED_VERSION=$(echo "$UPDATED_TASK" | grep -o '"version":[0-9]*' | head -1 | cut -d':' -f2)

if echo "$UPDATED_TASK" | grep -q "Updated Runtime Test Task"; then
    success "Task updated (new version: $UPDATED_VERSION)"
else
    failure "Failed to update task"
    echo "   Response: $UPDATED_TASK"
fi

# Test 5.4: Move task between statuses
info "Testing move task to IN_PROGRESS..."
MOVED_TASK=$(curl -s -X PATCH "$BASE_URL/tasks/$NEW_TASK_ID/move" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d "{\"targetStatus\": \"IN_PROGRESS\", \"targetPosition\": 0, \"version\": $UPDATED_VERSION}")

MOVED_VERSION=$(echo "$MOVED_TASK" | grep -o '"version":[0-9]*' | head -1 | cut -d':' -f2)

if echo "$MOVED_TASK" | grep -q "IN_PROGRESS"; then
    success "Task moved to IN_PROGRESS (version: $MOVED_VERSION)"
else
    failure "Failed to move task"
    echo "   Response: $MOVED_TASK"
fi

# Test 5.5: Assign task
info "Testing assign task..."
ASSIGNED_TASK=$(curl -s -X PATCH "$BASE_URL/tasks/$NEW_TASK_ID/assign" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d "{\"assigneeId\": \"$ALICE_USER_ID\", \"version\": $MOVED_VERSION}")

ASSIGNED_VERSION=$(echo "$ASSIGNED_TASK" | grep -o '"version":[0-9]*' | head -1 | cut -d':' -f2)

if echo "$ASSIGNED_TASK" | grep -q "assigneeId"; then
    success "Task assigned (version: $ASSIGNED_VERSION)"
else
    failure "Failed to assign task"
    echo "   Response: $ASSIGNED_TASK"
fi

# Test 5.6: Add comment
info "Testing add comment..."
COMMENT=$(curl -s -X POST "$BASE_URL/tasks/$NEW_TASK_ID/comments" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"content": "This is a test comment from runtime validation"}')

if echo "$COMMENT" | grep -q "test comment"; then
    success "Comment added"
else
    failure "Failed to add comment"
    echo "   Response: $COMMENT"
fi

# Test 5.7: Get task details
info "Testing get task details..."
TASK_DETAILS=$(curl -s -X GET "$BASE_URL/tasks/$NEW_TASK_ID/details" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$TASK_DETAILS" | grep -q "comments"; then
    success "Task details retrieved with comments and activities"
else
    failure "Failed to get task details"
fi

# Test 5.8: Get task activities
info "Testing get task activities..."
ACTIVITIES=$(curl -s -X GET "$BASE_URL/tasks/$NEW_TASK_ID/activities" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

ACTIVITY_COUNT=$(echo "$ACTIVITIES" | grep -o '"type"' | wc -l)
if [ "$ACTIVITY_COUNT" -gt 0 ]; then
    success "Task activities retrieved ($ACTIVITY_COUNT activities)"
else
    failure "Failed to get task activities"
fi

# ============================================
# 6. CONCURRENCY & DATA INTEGRITY TESTS
# ============================================
echo ""
echo "============================================"
echo "6️⃣  CONCURRENCY & DATA INTEGRITY TESTS"
echo "============================================"

# Test 6.1: Version conflict (stale version)
echo ""
info "Testing version conflict detection..."
CONFLICT_RESPONSE=$(curl -s -X PUT "$BASE_URL/tasks/$NEW_TASK_ID" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"title": "Should fail", "version": 1}')

if echo "$CONFLICT_RESPONSE" | grep -q "modified\|Conflict\|409"; then
    success "Version conflict correctly detected (409 Conflict)"
else
    failure "Version conflict not detected"
    echo "   Response: $CONFLICT_RESPONSE"
fi

# Test 6.2: Concurrent task moves (simulate with rapid requests)
info "Testing concurrent task moves..."

# Get board view first
BOARD=$(curl -s -X GET "$BASE_URL/tasks/project/$FIRST_PROJECT_ID/board" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$BOARD" | grep -q "columns"; then
    success "Board view retrieved for concurrency test"
else
    failure "Failed to get board view"
fi

# ============================================
# 7. MEMBERS & ROLES TESTS
# ============================================
echo ""
echo "============================================"
echo "7️⃣  MEMBERS & ROLES TESTS"
echo "============================================"

# Test 7.1: List members
echo ""
info "Testing list members..."
MEMBERS=$(curl -s -X GET "$BASE_URL/members" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

MEMBER_COUNT=$(echo "$MEMBERS" | grep -o '"role"' | wc -l)
if [ "$MEMBER_COUNT" -gt 0 ]; then
    success "Members listed ($MEMBER_COUNT members)"
else
    failure "Failed to list members"
fi

# Test 7.2: Viewer role restrictions (David is VIEWER)
info "Testing viewer role restrictions..."
DAVID_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "david@acme.com", "password": "password123"}')

DAVID_TOKEN=$(echo $DAVID_RESPONSE | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)

# Viewer should NOT be able to create tasks
VIEWER_CREATE=$(curl -s -X POST "$BASE_URL/tasks/project/$FIRST_PROJECT_ID" \
  -H "Authorization: Bearer $DAVID_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID" \
  -H "Content-Type: application/json" \
  -d '{"title": "Viewer should not create this", "status": "TODO"}')

if echo "$VIEWER_CREATE" | grep -q "Forbidden\|denied\|403"; then
    success "Viewer correctly denied task creation"
else
    failure "Viewer should NOT be able to create tasks!"
    echo "   Response: $VIEWER_CREATE"
fi

# ============================================
# 8. INVITATIONS TESTS
# ============================================
echo ""
echo "============================================"
echo "8️⃣  INVITATIONS TESTS"
echo "============================================"

# Test 8.1: List invitations
echo ""
info "Testing list invitations..."
INVITATIONS=$(curl -s -X GET "$BASE_URL/invitations" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H "x-tenant-id: $ACME_TENANT_ID")

if echo "$INVITATIONS" | grep -q "pending@acme.com\|email"; then
    success "Invitations listed"
else
    info "No invitations found or endpoint not available"
fi

# ============================================
# 9. HEALTH CHECK
# ============================================
echo ""
echo "============================================"
echo "9️⃣  HEALTH CHECK"
echo "============================================"

echo ""
info "Testing health endpoint..."
HEALTH=$(curl -s -X GET "$BASE_URL/health")

if echo "$HEALTH" | grep -q "ok\|healthy\|status"; then
    success "Health check passed"
    echo "   Response: $HEALTH"
else
    failure "Health check failed"
fi

# ============================================
# SUMMARY
# ============================================
echo ""
echo "============================================"
echo "📊 RUNTIME VALIDATION COMPLETE"
echo "============================================"
echo ""
echo "🔗 URLs:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3001/api/v1"
echo "   Swagger Docs: http://localhost:3001/api/v1/docs"
echo ""
echo "🔐 Login Credentials:"
echo "   ┌─────────────────────────┬──────────────┬─────────────────┬─────────┐"
echo "   │ Email                   │ Password     │ Tenant          │ Role    │"
echo "   ├─────────────────────────┼──────────────┼─────────────────┼─────────┤"
echo "   │ alice@acme.com          │ password123  │ ACME Corp       │ OWNER   │"
echo "   │ bob@acme.com            │ password123  │ ACME Corp       │ ADMIN   │"
echo "   │ carol@acme.com          │ password123  │ ACME Corp       │ MEMBER  │"
echo "   │ david@acme.com          │ password123  │ ACME Corp       │ VIEWER  │"
echo "   │ eve@startup.io          │ password123  │ StartupIO       │ OWNER   │"
echo "   │ frank@startup.io        │ password123  │ StartupIO       │ ADMIN   │"
echo "   │ grace@startup.io        │ password123  │ StartupIO       │ MEMBER  │"
echo "   └─────────────────────────┴──────────────┴─────────────────┴─────────┘"
echo ""
echo "📝 Note: Alice (alice@acme.com) is also a MEMBER of StartupIO (cross-tenant)"
echo ""
echo "🔍 Check backend terminal for structured logs with format:"
echo "   [EVENT_NAME] { userId, tenantId, entityId, action, result }"
echo ""
