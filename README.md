# TenantFlow - Multi-Tenant Workspace Collaboration Platform

A full-stack monorepo for a multi-tenant workspace collaboration platform with real-time updates, task management, and project tracking.

## Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: NestJS, TypeScript, Prisma ORM, JWT Authentication
- **Database**: PostgreSQL
- **Cache**: Redis
- **Real-time**: WebSockets (Socket.io ready)
- **Containerization**: Docker & Docker Compose
- **Monorepo**: Turborepo with workspaces

## Project Structure

```
TenantFlow/
├── apps/
│   ├── web/                    # Next.js frontend (App Router)
│   │   ├── src/
│   │   │   ├── app/           # App Router pages and layouts
│   │   │   ├── components/    # React components
│   │   │   ├── styles/        # Global styles
│   │   │   └── utils/         # Utilities and API clients
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── next.config.js
│   │   ├── tailwind.config.js
│   │   ├── .env.example
│   │   └── Dockerfile
│   └── api/                    # NestJS backend
│       ├── src/
│       │   ├── main.ts
│       │   ├── app.module.ts
│       │   ├── prisma/        # Prisma service
│       │   ├── auth/          # Authentication (JWT)
│       │   ├── workspace/     # Workspace management
│       │   ├── project/       # Project management
│       │   ├── task/          # Task management
│       │   └── dashboard/     # Dashboard stats
│       ├── prisma/
│       │   ├── schema.prisma  # Database schema
│       │   └── seed.ts        # Database seeding
│       ├── package.json
│       ├── tsconfig.json
│       ├── .env.example
│       └── Dockerfile
├── packages/
│   └── shared/                 # Shared types and utilities
│       ├── src/
│       │   ├── types/
│       │   │   ├── auth.ts
│       │   │   ├── workspace.ts
│       │   │   ├── project.ts
│       │   │   ├── task.ts
│       │   │   ├── user.ts
│       │   │   └── api.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
├── package.json               # Root workspace config
├── turbo.json                 # Turborepo pipeline
├── tsconfig.json              # Root TypeScript config
├── docker-compose.yml         # Docker Compose configuration
├── .gitignore
└── README.md
```

## Quick Start

### Prerequisites

- Docker & Docker Compose installed
- Node.js 18+ (for local development without Docker)

### One-Command Startup (Recommended)

```bash
npm run docker:start
```

This single command will:
1. Build and start all Docker containers
2. Wait for services to be healthy
3. Run database migrations
4. Seed the database with demo data

**Access the application:**
| Service   | URL                     |
|-----------|-------------------------|
| Frontend  | http://localhost:3000   |
| API       | http://localhost:3001   |
| PostgreSQL| localhost:5433          |
| Redis     | localhost:6380          |

**Default login:**
- Email: `alice@acme.com`
- Password: `password123`

### Docker Commands

```bash
# Start everything (builds, migrates, seeds)
npm run docker:start

# Start containers only (no setup)
npm run docker:up

# Stop all services
npm run docker:down

# View logs
npm run docker:logs

# Re-seed database
npm run docker:seed

# Run migrations
npm run docker:migrate

# Reset everything (removes volumes)
npm run docker:reset

# Shell into containers
npm run docker:shell:api
npm run docker:shell:web
```

### Local Development (Without Docker)

#### 1. Start Infrastructure

```bash
# Start only PostgreSQL and Redis
docker compose up postgres redis -d
```

#### 2. Backend Setup

```bash
cd apps/api
cp .env.example .env
npm install
npx prisma migrate deploy
npx prisma generate
npm run seed
npm run dev
```

#### 3. Frontend Setup

```bash
cd apps/web
cp .env.example .env.local
npm install
npm run dev
```

## Environment Variables

### Backend (apps/api/.env)

```
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://tenantflow:tenantflow_password@localhost:5432/tenantflow_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=3600
REFRESH_TOKEN_SECRET=your-super-secret-refresh-token-key-change-in-production
REFRESH_TOKEN_EXPIRATION=604800
FRONTEND_URL=http://localhost:3000
```

### Frontend (apps/web/.env.local)

```
NEXT_PUBLIC_API_URL=http://localhost:3001
NODE_ENV=development
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login and get tokens

### Workspaces
- `GET /api/workspaces` - List user's workspaces (protected)
- `GET /api/workspaces/:id` - Get workspace details (protected)

### Projects
- `GET /api/projects` - List workspace projects (protected)
- `GET /api/projects/:id` - Get project details (protected)

### Tasks
- `GET /api/tasks/project/:projectId` - List project tasks (protected)
- `GET /api/tasks/:id` - Get task details (protected)

### Dashboard
- `GET /api/dashboard/stats` - Get workspace statistics (protected)

## Database Schema

### Tenants
- id (String, Primary Key)
- name (String, Unique)
- slug (String, Unique)
- createdAt (DateTime)
- updatedAt (DateTime)

### Users
- id (String, Primary Key)
- email (String, Unique)
- password (String)
- firstName (String, Optional)
- lastName (String, Optional)
- role (Enum: ADMIN, MANAGER, USER)
- tenantId (String, Foreign Key)
- createdAt (DateTime)
- updatedAt (DateTime)

### Properties
- id (String, Primary Key)
- name (String)
- address (String)
- city (String)
- state (String)
- zipCode (String)
- tenantId (String, Foreign Key)
- createdAt (DateTime)
- updatedAt (DateTime)

## Development

### Available Scripts

**Root workspace:**
```bash
npm run dev          # Start all apps in development mode
npm run build        # Build all apps
npm run lint         # Lint all apps
npm run test         # Run tests
npm run test:watch   # Run tests in watch mode
npm run seed         # Seed database with demo data
npm run db:migrate   # Run database migrations
npm run db:studio    # Open Prisma Studio
npm run docker:up    # Start Docker Compose
npm run docker:down  # Stop Docker Compose
```

**Individual workspace:**
```bash
npm run dev --workspace=tenantflow-web
npm run build --workspace=@tenantflow/api
```

### Running Tests

```bash
npm run test
```

### Building for Production

```bash
npm run build
```

Then run with:
```bash
npm run start:prod --workspace=@tenantflow/api
npm run start --workspace=tenantflow-web
```

## Docker Architecture

### Services

| Service  | Container Name      | Port (Host:Container) | Description            |
|----------|--------------------|-----------------------|------------------------|
| postgres | tenantflow-postgres | 5433:5432            | PostgreSQL 15 database |
| redis    | tenantflow-redis    | 6380:6379            | Redis 7 cache          |
| api      | tenantflow-api      | 3001:3001            | NestJS backend         |
| web      | tenantflow-web      | 3000:3000            | Next.js frontend       |

### Volume Mounts (Hot Reloading)

- `apps/api/src` → `/app/src` (API source code)
- `apps/api/prisma` → `/app/prisma` (Prisma schema)
- `apps/web/src` → `/app/src` (Web source code)
- `packages/shared` → `/app/node_modules/@shared` (Shared types)

### Networks

All services communicate via `tenantflow-network` bridge network.

### Persistent Volumes

- `postgres_data` - Database files
- `redis_data` - Redis persistence

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL container is healthy: `docker compose ps`
- Check DATABASE_URL in apps/api/.env
- Run migrations: `npm run docker:migrate`
- View database: `npx prisma studio` (from apps/api)

### Redis Connection Issues
- Verify Redis container is running: `docker compose ps`
- Check REDIS_URL in apps/api/.env

### Port Already in Use
- PostgreSQL uses 5433 (not 5432) to avoid conflicts
- Redis uses 6380 (not 6379) to avoid conflicts
- Change ports in docker-compose.yml if needed

### Container Build Issues
```bash
# Rebuild without cache
docker compose build --no-cache

# Remove all containers and volumes, start fresh
npm run docker:reset
```

### Hot Reload Not Working
- Ensure WATCHPACK_POLLING=true is set for web container
- Check volume mounts are correct in docker-compose.yml
- Restart containers: `docker compose restart api web`

## Architecture

### Frontend (Next.js App Router)
- Server and client components
- Stitch AI design system integration
- Tailwind CSS styling
- Lucide React icons
- Axios for API calls
- JWT token management

### Backend (NestJS)
- Modular architecture
- JWT authentication with Passport
- Prisma ORM for database access
- Redis caching
- CORS enabled for frontend
- Global validation pipes

### Shared Types
- Centralized TypeScript interfaces
- Used by both frontend and backend
- Ensures type safety across monorepo

### Database (PostgreSQL)
- Multi-tenant support via Workspace model
- Cascading deletes for data integrity
- Indexes on foreign keys for performance
- Seed data for demo purposes

## License

Proprietary - All rights reserved
