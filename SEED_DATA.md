# TenantFlow Seed Data Documentation

## Overview

A comprehensive seed script that populates the database with realistic demo data across multiple tenants, users, projects, tasks, and relationships. The seed is designed to make the product feel production-ready immediately after initialization.

## Seed Contents

### Tenants (2)

1. **ACME Corporation** (acme-corp)
   - Plan: Pro
   - 4 users with different roles
   - 4 projects with 13 tasks
   - Active development across multiple initiatives

2. **StartupIO** (startup-io)
   - Plan: Free
   - 3 core users + 1 cross-tenant user (Alice)
   - 2 projects with 7 tasks
   - MVP-focused work

### Users (7)

| Email | Name | Role | Tenants |
|-------|------|------|---------|
| alice@acme.com | Alice Johnson | OWNER (ACME), MEMBER (StartupIO) | 2 |
| bob@acme.com | Bob Smith | ADMIN (ACME) | 1 |
| carol@acme.com | Carol Williams | MEMBER (ACME) | 1 |
| david@acme.com | David Brown | VIEWER (ACME) | 1 |
| eve@startup.io | Eve Davis | OWNER (StartupIO) | 1 |
| frank@startup.io | Frank Miller | ADMIN (StartupIO) | 1 |
| grace@startup.io | Grace Taylor | MEMBER (StartupIO) | 1 |

**All passwords**: `password123`

### Memberships (8)

- **ACME Corp**: Alice (OWNER), Bob (ADMIN), Carol (MEMBER), David (VIEWER)
- **StartupIO**: Eve (OWNER), Frank (ADMIN), Grace (MEMBER), Alice (MEMBER)

**Key Feature**: Alice is a cross-tenant user, demonstrating multi-tenant support.

### Projects (6)

#### ACME Corporation

1. **Website Redesign 2024** (🎨 #FF6B6B)
   - Complete redesign of marketing website
   - 6 tasks (1 DONE, 2 IN_PROGRESS, 3 TODO)
   - Assigned to Carol (design) and Bob (development)

2. **Mobile App Development** (📱 #4ECDC4)
   - Native iOS and Android apps
   - 4 tasks (1 DONE, 1 IN_PROGRESS, 2 TODO)
   - Assigned to Carol (design) and Bob (development)

3. **Backend API Refactor** (⚙️ #45B7D1)
   - Modernize backend infrastructure
   - 3 tasks (1 IN_PROGRESS, 2 TODO)
   - Assigned to Bob

4. **Q2 Marketing Campaign** (📢 #FFA07A)
   - Launch new marketing initiatives
   - 3 tasks (1 DONE, 1 IN_PROGRESS, 1 TODO)
   - Assigned to Carol

#### StartupIO

1. **MVP Launch** (🚀 #FF6B6B)
   - Build and launch minimum viable product
   - 4 tasks (1 DONE, 2 IN_PROGRESS, 1 TODO)
   - Assigned to Eve, Frank, Grace

2. **User Onboarding Flow** (👋 #4ECDC4)
   - Design and implement onboarding
   - 3 tasks (1 DONE, 1 IN_PROGRESS, 1 TODO)
   - Assigned to Frank and Grace

### Tasks (20)

#### Task Distribution by Status

| Status | Count | Examples |
|--------|-------|----------|
| TODO | 8 | Build React components, Implement push notifications, Set up payment processing |
| IN_PROGRESS | 8 | Design landing page mockups, Set up authentication, Create dashboard UI |
| DONE | 4 | Create design system docs, Design app UI mockups, Define core features |

#### Task Distribution by Priority

| Priority | Count | Examples |
|----------|-------|----------|
| URGENT | 4 | Set up authentication system, Build user authentication, Create dashboard UI, Define core features |
| HIGH | 9 | Design landing page mockups, Implement responsive CSS, Design app UI mockups, etc. |
| MEDIUM | 5 | Build React components, Implement push notifications, Build offline sync, etc. |
| LOW | 2 | Performance optimization, Add progress tracking |

#### Task Features

- **Assignees**: Tasks assigned to relevant team members
- **Due Dates**: Realistic dates spread across March-April 2024
- **Descriptions**: Detailed descriptions for context
- **Positions**: Ordered for drag-and-drop UI
- **Versions**: Version tracking for optimistic concurrency

### Task Comments (8)

Comments on active tasks showing collaboration:

- Carol and Alice discussing landing page mockups
- Bob updating on CSS framework setup
- Bob and Alice discussing authentication implementation
- Frank and Eve coordinating on MVP authentication
- Frank updating on tutorial system progress

### Task Activities (12)

Complete audit trail showing:

- Task creation events
- Assignment changes
- Status transitions (TODO → IN_PROGRESS, TODO → DONE)
- Activity dates spread over 10 days (realistic timeline)

**Activity Types Demonstrated**:
- TASK_CREATED
- TASK_ASSIGNED
- TASK_STATUS_CHANGED

### Invitations (2)

1. **ACME Corp**: pending@acme.com (MEMBER role)
   - Expires in 7 days
   - Invited by Alice

2. **StartupIO**: contractor@startup.io (VIEWER role)
   - Expires in 14 days
   - Invited by Eve

## Demo Scenarios

### Scenario 1: ACME Corp Owner (Alice)
```
Email: alice@acme.com
Password: password123
```

**What to explore**:
- Dashboard with 4 projects and 13 tasks
- Website Redesign project with mixed task statuses
- Team members with different roles (OWNER, ADMIN, MEMBER, VIEWER)
- Comments and activity on landing page mockup task
- Pending invitation for new team member

### Scenario 2: ACME Corp Admin (Bob)
```
Email: bob@acme.com
Password: password123
```

**What to explore**:
- Assigned tasks across multiple projects
- In-progress authentication and CSS framework work
- Comments from Alice on critical tasks
- Activity timeline showing recent changes

### Scenario 3: ACME Corp Member (Carol)
```
Email: carol@acme.com
Password: password123
```

**What to explore**:
- Assigned design and marketing tasks
- Completed design system documentation
- In-progress landing page mockups
- Comments and feedback from team

### Scenario 4: ACME Corp Viewer (David)
```
Email: david@acme.com
Password: password123
```

**What to explore**:
- Read-only access to all projects and tasks
- Cannot modify or create tasks
- Can view team members and activity

### Scenario 5: StartupIO Owner (Eve)
```
Email: eve@startup.io
Password: password123
```

**What to explore**:
- MVP Launch project with urgent tasks
- Cross-tenant collaboration (Alice is also a member)
- Onboarding Flow project
- Pending contractor invitation

### Scenario 6: Cross-Tenant User (Alice in StartupIO)
```
Email: alice@acme.com
Password: password123
```

**What to explore**:
- Switch between ACME Corp (OWNER) and StartupIO (MEMBER)
- Different permissions in each tenant
- Demonstrates multi-tenant support

## Dashboard Data

The seed provides rich data for dashboard displays:

### ACME Corp Dashboard
- **4 Projects**: Website Redesign, Mobile App, API Refactor, Marketing Campaign
- **13 Tasks**: 3 DONE, 5 IN_PROGRESS, 5 TODO
- **Task Distribution**: 4 URGENT, 6 HIGH, 2 MEDIUM, 1 LOW
- **Team**: 4 members with mixed roles
- **Activity**: 9 recent activities across multiple tasks

### StartupIO Dashboard
- **2 Projects**: MVP Launch, User Onboarding Flow
- **7 Tasks**: 2 DONE, 3 IN_PROGRESS, 2 TODO
- **Task Distribution**: 3 URGENT, 3 HIGH, 1 MEDIUM
- **Team**: 3 members + 1 cross-tenant
- **Activity**: 3 recent activities

## Board View Data

### ACME Corp - Website Redesign Board
```
TODO (3 tasks)
├── Build React components library (MEDIUM, Bob)
├── Set up analytics tracking (MEDIUM, unassigned)
└── Performance optimization (LOW, unassigned)

IN_PROGRESS (2 tasks)
├── Design landing page mockups (HIGH, Carol) - 2 comments
└── Implement responsive CSS framework (HIGH, Bob)

DONE (1 task)
└── Create design system documentation (HIGH, Carol)
```

### StartupIO - MVP Launch Board
```
TODO (1 task)
└── Set up payment processing (HIGH, unassigned)

IN_PROGRESS (2 tasks)
├── Build user authentication (URGENT, Frank) - 2 comments
└── Create dashboard UI (URGENT, Grace)

DONE (1 task)
└── Define core features (URGENT, Eve)
```

## Members Page Data

### ACME Corp Members
- Alice Johnson (OWNER) - alice@acme.com
- Bob Smith (ADMIN) - bob@acme.com
- Carol Williams (MEMBER) - carol@acme.com
- David Brown (VIEWER) - david@acme.com
- Pending: pending@acme.com (MEMBER)

### StartupIO Members
- Eve Davis (OWNER) - eve@startup.io
- Frank Miller (ADMIN) - frank@startup.io
- Grace Taylor (MEMBER) - grace@startup.io
- Alice Johnson (MEMBER) - alice@acme.com (cross-tenant)
- Pending: contractor@startup.io (VIEWER)

## Running the Seed

```bash
# Install dependencies
npm install

# Run migrations
npx prisma migrate deploy

# Seed the database
npx prisma db seed

# Or with npm workspace
npm run db:seed --workspace=@tenantflow/api
```

## Seed Output

When successful, you'll see:

```
🌱 Seeding database with realistic demo data...
👥 Creating users...
🏢 Creating tenants...
👤 Creating memberships...
📁 Creating projects...
✅ Creating tasks...
💬 Creating task comments...
📊 Creating task activities...
📧 Creating invitations...

✅ Database seeded successfully!

📊 Seed Summary:
   • Tenants: 2 (ACME Corp, StartupIO)
   • Users: 7 (Alice, Bob, Carol, David, Eve, Frank, Grace)
   • Memberships: 8 (including cross-tenant)
   • Projects: 6 (4 ACME, 2 StartupIO)
   • Tasks: 20 (various statuses and priorities)
   • Comments: 8
   • Activities: 12
   • Invitations: 2

🔐 Demo Credentials:
   • Email: alice@acme.com | Password: password123 (ACME Owner)
   • Email: bob@acme.com | Password: password123 (ACME Admin)
   • Email: carol@acme.com | Password: password123 (ACME Member)
   • Email: david@acme.com | Password: password123 (ACME Viewer)
   • Email: eve@startup.io | Password: password123 (StartupIO Owner)
   • Email: frank@startup.io | Password: password123 (StartupIO Admin)
   • Email: grace@startup.io | Password: password123 (StartupIO Member)

💡 Try logging in with alice@acme.com to explore ACME Corp!
   Or eve@startup.io to explore StartupIO!
```

## Key Features Demonstrated

✅ **Multi-Tenant Isolation**: Separate data for ACME Corp and StartupIO
✅ **Cross-Tenant Users**: Alice belongs to both tenants with different roles
✅ **Role-Based Access**: OWNER, ADMIN, MEMBER, VIEWER roles with different permissions
✅ **Task Lifecycle**: Tasks in all statuses (TODO, IN_PROGRESS, DONE)
✅ **Priority Levels**: All priority levels (URGENT, HIGH, MEDIUM, LOW)
✅ **Assignments**: Tasks assigned to team members
✅ **Collaboration**: Comments showing team discussion
✅ **Audit Trail**: Activity history with timestamps
✅ **Invitations**: Pending team member invitations
✅ **Realistic Data**: Detailed descriptions, due dates, and project context

## Resetting the Database

To clear and reseed:

```bash
# Reset database (caution: deletes all data)
npx prisma migrate reset

# Or manually:
npx prisma db push --force-reset
npx prisma db seed
```

## Customizing the Seed

To modify seed data, edit `/apps/api/prisma/seed.ts`:

- Add more users in the USERS section
- Add more tenants in the TENANTS section
- Create more projects in the PROJECTS sections
- Add more tasks in the TASKS sections
- Adjust due dates, priorities, and assignments

Then run:
```bash
npx prisma db seed
```

---

**Status**: ✅ Seed data ready for demo and testing
