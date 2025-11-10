# Setup Guide

This guide will help you set up the Analytics Dashboard application locally.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18+ and npm/yarn/pnpm
- **PostgreSQL** 14+ (or access to a managed PostgreSQL database)
- **Python** 3.10+ and pip
- **Groq API Key** ([Get one here](https://console.groq.com/))

## Step-by-Step Setup

### 1. Clone and Install Dependencies

```bash
# Install root dependencies
npm install

# Install dependencies for each app
cd apps/api && npm install && cd ../..
cd apps/web && npm install && cd ../..
cd apps/vanna-ai && pip install -r requirements.txt && cd ../..
```

### 2. Set Up PostgreSQL Database

#### Option A: Local PostgreSQL

```bash
# Create database
createdb analytics_db

# Or using psql
psql -U postgres
CREATE DATABASE analytics_db;
\q
```

#### Option B: Managed PostgreSQL

Use a service like Supabase, Neon, or Railway and get your connection string.

### 3. Configure Environment Variables

#### Backend API (apps/api/.env)

```bash
cd apps/api
cp .env.example .env
# Edit .env with your values
```

Required variables:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/analytics_db
PORT=3001
VANNA_API_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
```

#### Frontend (apps/web/.env.local)

```bash
cd apps/web
cp .env.local.example .env.local
# Edit .env.local with your values
```

Required variables:
```env
NEXT_PUBLIC_API_BASE=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

#### Vanna AI Service (apps/vanna-ai/.env)

```bash
cd apps/vanna-ai
cp env.example .env
# Edit .env with your values
```

Required variables:
```env
DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/analytics_db
GROQ_API_KEY=your_groq_api_key_here
PORT=8000
```

### 4. Initialize Database

```bash
# Generate Prisma client
cd apps/api
npm run db:generate

# Run migrations to create tables
npm run db:migrate

# Seed database with sample data
npm run db:seed
```

### 5. Start Development Servers

#### Option A: Using Turborepo (Recommended)

```bash
# From root directory
npm run dev
```

This will start all services concurrently.

#### Option B: Manual Start (3 Terminals)

**Terminal 1 - Backend API:**
```bash
cd apps/api
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd apps/web
npm run dev
```

**Terminal 3 - Vanna AI Service:**
```bash
cd apps/vanna-ai
python -m uvicorn main:app --reload --port 8000
```

### 6. Verify Installation

1. **Backend API**: http://localhost:3001/health
   - Should return: `{"status":"ok","timestamp":"..."}`

2. **Frontend**: http://localhost:3000
   - Should show the dashboard

3. **Vanna AI Service**: http://localhost:8000/health
   - Should return: `{"status":"ok","service":"vanna-ai"}`

## Troubleshooting

### Database Connection Issues

- Verify PostgreSQL is running: `pg_isready`
- Check DATABASE_URL format matches your setup
- Ensure database exists: `psql -l | grep analytics_db`

### Port Already in Use

- Change PORT in `.env` files
- Kill process using port: `lsof -ti:3001 | xargs kill` (macOS/Linux)

### Prisma Migration Issues

```bash
cd apps/api
# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Or create new migration
npx prisma migrate dev --name init
```

### Vanna AI Service Not Starting

- Verify Python version: `python --version` (should be 3.10+)
- Check all dependencies installed: `pip list | grep -E "fastapi|groq|psycopg2"`
- Verify GROQ_API_KEY is set correctly

### Frontend Not Loading Data

- Check browser console for errors
- Verify NEXT_PUBLIC_API_BASE points to correct backend URL
- Check backend API is running and accessible

## Next Steps

Once everything is running:

1. Explore the dashboard at http://localhost:3000
2. Try the "Chat with Data" feature
3. Review the API endpoints in `apps/api/src/index.ts`
4. Check the deployment guide in `DEPLOYMENT.md`

## Common Commands

```bash
# Start all services
npm run dev

# Build all services
npm run build

# Run database migrations
cd apps/api && npm run db:migrate

# Seed database
cd apps/api && npm run db:seed

# Generate Prisma client
cd apps/api && npm run db:generate

# Lint code
npm run lint
```

