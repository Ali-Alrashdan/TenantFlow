# TenantFlow Database Schema Design

## Overview

A production-grade multi-tenant collaboration platform schema with strict tenant isolation, comprehensive task management, and activity tracking.

## Core Principles

1. **Multi-Tenant Isolation**: Every data entity belongs to a tenant; queries must filter by `tenantId`
2. **Role-Based Access Control**: Four membership roles (OWNER, ADMIN, MEMBER, VIEWER) control permissions
3. **Audit Trail**: Complete activity history for compliance and debugging
4. **Performance**: Strategic indexes on frequently queried fields
5. **Data Integrity**: Cascading deletes, foreign key constraints, unique constraints

## Models

### Tenant
The top-level organization container.

```prisma
model Tenant {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique
  logo      String?
  plan      String   @default("free")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Key Features:**
- Unique slug for URL-friendly identification
- Plan tracking (free, pro, enterprise) for feature gating
- Logo for branding
- Timestamps for audit

**Indexes:**
- `slug` (unique, for lookups)

---

### User
Global user account across all tenants.

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  password      String
  firstName     String
  lastName      String
  avatar        String?
  emailVerified Boolean  @default(false)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

**Key Features:**
- Email is globally unique (one account per email)
- Password stored hashed (bcrypt)
- Email verification flag for onboarding
- Avatar for UI display
- Timestamps for audit

**Indexes:**
- `email` (unique, for authentication)

---

### Membership
User-Tenant relationship with role-based access control.

```prisma
model Membership {
  id        String           @id @default(cuid())
  userId    String
  tenantId  String
  role      MembershipRole   @default(MEMBER)
  joinedAt  DateTime         @default(now())
  updatedAt DateTime         @updatedAt
}

enum MembershipRole {
  OWNER    // Full control, can delete tenant
  ADMIN    // Manage members, projects, settings
  MEMBER   // Create/edit tasks, comment
  VIEWER   // Read-only access
}
```

**Key Features:**
- Unique constraint on (userId, tenantId) - user can only have one role per tenant
- Role-based permissions determine API access
- joinedAt tracks when user joined
- updatedAt tracks role changes

**Indexes:**
- `(userId, tenantId)` (unique)
- `tenantId` (for listing members)
- `userId` (for listing user's tenants)

---

### Project
Organizational container for tasks within a tenant.

```prisma
model Project {
  id          String   @id @default(cuid())
  tenantId    String
  name        String
  description String?
  icon        String?
  color       String?
  status      String   @default("active")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

**Key Features:**
- Belongs to exactly one tenant (tenant isolation)
- Icon and color for visual identification
- Status for archiving (active/archived)
- Timestamps for audit

**Indexes:**
- `tenantId` (for listing projects)
- `status` (for filtering active projects)

---

### Task
Individual work item with full lifecycle tracking.

```prisma
model Task {
  id          String       @id @default(cuid())
  tenantId    String
  projectId   String
  title       String
  description String?
  status      TaskStatus   @default(TODO)
  priority    TaskPriority @default(MEDIUM)
  assigneeId  String?
  dueDate     DateTime?
  position    Int          @default(0)
  version     Int          @default(1)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}
```

**Key Features:**
- Tenant isolation via `tenantId`
- Project association for organization
- Status for workflow (TODO → IN_PROGRESS → DONE)
- Priority for sorting and filtering
- Optional assignee (can be unassigned)
- Position for custom ordering (drag-and-drop)
- Version for optimistic concurrency control
- Timestamps for audit

**Indexes:**
- `(tenantId, id)` (unique, for tenant isolation)
- `tenantId` (for tenant queries)
- `projectId` (for project queries)
- `assigneeId` (for user's tasks)
- `status` (for filtering by status)
- `priority` (for sorting by priority)
- `dueDate` (for overdue queries)

---

### TaskComment
Comments on tasks for collaboration.

```prisma
model TaskComment {
  id        String   @id @default(cuid())
  taskId    String
  userId    String
  content   String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Key Features:**
- Belongs to a task
- Author is the user who commented
- Content is the comment text
- Timestamps for audit

**Indexes:**
- `taskId` (for loading comments)
- `userId` (for user's comments)

---

### TaskActivity
Complete audit trail of all task changes.

```prisma
model TaskActivity {
  id        String       @id @default(cuid())
  tenantId  String
  taskId    String
  userId    String
  type      ActivityType
  oldValue  String?
  newValue  String?
  metadata  String?
  createdAt DateTime     @default(now())
}

enum ActivityType {
  TASK_CREATED
  TASK_UPDATED
  TASK_STATUS_CHANGED
  TASK_ASSIGNED
  TASK_COMMENTED
  TASK_DELETED
  PROJECT_CREATED
  PROJECT_UPDATED
  MEMBER_ADDED
  MEMBER_REMOVED
}
```

**Key Features:**
- Tenant isolation for compliance
- Complete change history (oldValue → newValue)
- Activity type for filtering
- Metadata for additional context (JSON)
- Immutable (no updatedAt)
- Append-only for audit integrity

**Indexes:**
- `tenantId` (for tenant audit logs)
- `taskId` (for task history)
- `userId` (for user activity)
- `type` (for filtering activity types)
- `createdAt` (for timeline queries)

---

### Invitation
Pending membership invitations.

```prisma
model Invitation {
  id        String   @id @default(cuid())
  tenantId  String
  email     String
  role      MembershipRole @default(MEMBER)
  token     String   @unique
  expiresAt DateTime
  acceptedAt DateTime?
  createdAt DateTime @default(now())
  invitedById String
}
```

**Key Features:**
- Email-based invitation (user doesn't need to exist yet)
- Unique token for secure acceptance link
- Expiration for security
- acceptedAt tracks when invitation was accepted
- invitedById tracks who sent the invitation
- Role pre-assigned at invitation time

**Indexes:**
- `token` (unique, for lookup)
- `(tenantId, email)` (unique, prevent duplicate invites)
- `tenantId` (for listing invitations)
- `email` (for checking if user is invited)
- `expiresAt` (for cleanup queries)

---

## Relationships

```
Tenant
├── User (many-to-many via Membership)
├── Membership (one-to-many)
├── Project (one-to-many)
├── TaskActivity (one-to-many)
└── Invitation (one-to-many)

User
├── Membership (one-to-many)
├── Task (one-to-many, as assignee)
├── TaskComment (one-to-many)
├── TaskActivity (one-to-many)
└── Invitation (one-to-many, as invitedBy)

Project
└── Task (one-to-many)

Task
├── TaskComment (one-to-many)
└── TaskActivity (one-to-many)
```

---

## Tenant Isolation Strategy

Every query must include a tenant filter:

```typescript
// ✅ Correct - tenant isolated
const tasks = await prisma.task.findMany({
  where: {
    tenantId: currentUser.tenantId,
    projectId: projectId,
  },
})

// ❌ Wrong - no tenant filter
const tasks = await prisma.task.findMany({
  where: { projectId: projectId },
})
```

**Implementation Pattern:**
1. Get current user's tenantId from JWT token
2. Include `tenantId` in all WHERE clauses
3. Use middleware to enforce this automatically
4. Add database-level RLS (Row Level Security) for extra protection

---

## Indexes Strategy

### Query Performance Indexes

| Model | Index | Purpose |
|-------|-------|---------|
| Tenant | slug | URL lookups |
| User | email | Authentication |
| Membership | (userId, tenantId) | Unique constraint |
| Membership | tenantId | List members |
| Membership | userId | List user's tenants |
| Project | tenantId | List tenant projects |
| Project | status | Filter active projects |
| Task | tenantId | Tenant isolation |
| Task | projectId | List project tasks |
| Task | assigneeId | User's assigned tasks |
| Task | status | Filter by status |
| Task | priority | Sort by priority |
| Task | dueDate | Overdue queries |
| TaskComment | taskId | Load comments |
| TaskComment | userId | User's comments |
| TaskActivity | tenantId | Audit logs |
| TaskActivity | taskId | Task history |
| TaskActivity | userId | User activity |
| TaskActivity | type | Filter activity types |
| TaskActivity | createdAt | Timeline queries |
| Invitation | token | Lookup by token |
| Invitation | (tenantId, email) | Prevent duplicates |
| Invitation | tenantId | List invitations |
| Invitation | email | Check if invited |
| Invitation | expiresAt | Cleanup queries |

---

## Cascading Deletes

- **User deleted**: Cascade to Membership, Task (as assignee), TaskComment, TaskActivity, Invitation
- **Tenant deleted**: Cascade to all related data
- **Project deleted**: Cascade to Task, TaskActivity
- **Task deleted**: Cascade to TaskComment, TaskActivity

---

## Unique Constraints

| Model | Constraint | Purpose |
|-------|-----------|---------|
| Tenant | slug | URL-friendly identification |
| User | email | One account per email |
| Membership | (userId, tenantId) | One role per user per tenant |
| Task | (tenantId, id) | Tenant isolation |
| Invitation | token | Secure acceptance link |
| Invitation | (tenantId, email) | Prevent duplicate invites |

---

## Timestamps

All models include:
- `createdAt`: When the record was created (immutable)
- `updatedAt`: When the record was last modified (auto-updated)

Exception: `TaskActivity` is immutable (append-only), so no `updatedAt`.

---

## Enums

### MembershipRole
- **OWNER**: Full control, can delete tenant, manage billing
- **ADMIN**: Manage members, projects, settings
- **MEMBER**: Create/edit tasks, comment, view all
- **VIEWER**: Read-only access

### TaskStatus
- **TODO**: Not started
- **IN_PROGRESS**: Currently being worked on
- **DONE**: Completed

### TaskPriority
- **LOW**: Can wait
- **MEDIUM**: Normal priority (default)
- **HIGH**: Important, should be done soon
- **URGENT**: Critical, needs immediate attention

### ActivityType
- **TASK_CREATED**: New task created
- **TASK_UPDATED**: Task details changed
- **TASK_STATUS_CHANGED**: Status changed
- **TASK_ASSIGNED**: Assignee changed
- **TASK_COMMENTED**: Comment added
- **TASK_DELETED**: Task deleted
- **PROJECT_CREATED**: New project created
- **PROJECT_UPDATED**: Project details changed
- **MEMBER_ADDED**: Member joined/invited
- **MEMBER_REMOVED**: Member removed

---

## Migration Strategy

1. **Initial Migration** (`0_init`): Creates all tables, indexes, and constraints
2. **Future Migrations**: Use `prisma migrate dev` for schema changes
3. **Production**: Use `prisma migrate deploy` for safe deployments

---

## Scalability Considerations

### Current Capacity
- Handles millions of tasks per tenant
- Efficient queries with proper indexes
- Tenant isolation prevents cross-tenant data leaks

### Future Optimizations
- **Partitioning**: Partition tasks by tenantId for very large tenants
- **Caching**: Redis for frequently accessed data (user's tasks, projects)
- **Read Replicas**: Separate read-only database for analytics
- **Archiving**: Move old tasks to archive table for performance
- **Soft Deletes**: Keep deleted records for recovery (add `deletedAt` field)

---

## Security

1. **Tenant Isolation**: Every query filters by tenantId
2. **Role-Based Access**: Membership role determines permissions
3. **Audit Trail**: All changes logged in TaskActivity
4. **Password Hashing**: Use bcrypt for password storage
5. **Token Security**: Invitation tokens are cryptographically secure
6. **Database-Level RLS**: PostgreSQL Row Level Security for extra protection

---

## Example Queries

### List user's tenants
```typescript
const tenants = await prisma.membership.findMany({
  where: { userId: currentUser.id },
  include: { tenant: true },
})
```

### List tenant members
```typescript
const members = await prisma.membership.findMany({
  where: { tenantId: tenantId },
  include: { user: true },
})
```

### List project tasks with assignee
```typescript
const tasks = await prisma.task.findMany({
  where: {
    tenantId: tenantId,
    projectId: projectId,
  },
  include: { assignee: true },
  orderBy: { position: 'asc' },
})
```

### Get task with comments and activity
```typescript
const task = await prisma.task.findUnique({
  where: { id: taskId },
  include: {
    assignee: true,
    comments: {
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    },
    activities: {
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    },
  },
})
```

### List task activity timeline
```typescript
const activities = await prisma.taskActivity.findMany({
  where: {
    tenantId: tenantId,
    taskId: taskId,
  },
  include: { user: true },
  orderBy: { createdAt: 'desc' },
})
```

### Find pending invitations
```typescript
const invitations = await prisma.invitation.findMany({
  where: {
    tenantId: tenantId,
    expiresAt: { gt: new Date() },
    acceptedAt: null,
  },
})
```

---

## Summary

This schema provides:
- ✅ Strict multi-tenant isolation
- ✅ Role-based access control
- ✅ Complete audit trail
- ✅ Optimized query performance
- ✅ Data integrity with constraints
- ✅ Scalability for growth
- ✅ Security best practices
