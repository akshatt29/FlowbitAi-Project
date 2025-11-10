# Setup Instructions - Quick Guide

## ⚠️ Required: Environment Variables

Before running the application, you need to create `.env` files with your configuration.

### 1. Create `apps/api/.env`

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/analytics_db
PORT=3001
VANNA_API_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
```

**Important:** Replace `postgres:postgres` with your actual PostgreSQL username and password.

### 2. Create `apps/web/.env.local`

```env
NEXT_PUBLIC_API_BASE=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Create `apps/vanna-ai/.env`

```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/analytics_db
GROQ_API_KEY=your_groq_api_key_here
PORT=8000
```

**Important:** 
- Replace `postgres:postgres` with your actual PostgreSQL credentials
- Get a Groq API key from https://console.groq.com/ and replace `your_groq_api_key_here`

## 2. Set Up PostgreSQL Database

Make sure PostgreSQL is installed and running, then create the database:

```bash
createdb analytics_db
```

Or using psql:
```bash
psql -U postgres
CREATE DATABASE analytics_db;
\q
```

## 3. Run Database Migrations

```bash
cd apps/api
npm run db:migrate
npm run db:seed
```

## 4. Start All Services

### Option A: Using Turborepo (from root)

```bash
npm run dev
```

### Option B: Manual (3 separate terminals)

**Terminal 1 - Backend:**
```bash
cd apps/api
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd apps/web
npm run dev
```

**Terminal 3 - Vanna AI:**
```bash
cd apps/vanna-ai
python -m uvicorn main:app --reload --port 8000
```

## 5. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/health
- Vanna AI: http://localhost:8000/health

## Troubleshooting

### Database Connection Error
- Verify PostgreSQL is running: `pg_isready` (Linux/Mac) or check Services (Windows)
- Check your DATABASE_URL format matches: `postgresql://user:password@host:port/database`
- Ensure the database exists: `psql -l | grep analytics_db`

### Port Already in Use
- Change PORT in `.env` files
- Kill the process using the port (Windows): `netstat -ano | findstr :3001` then `taskkill /PID <pid> /F`

### Prisma Migration Issues
```bash
cd apps/api
npx prisma migrate reset  # WARNING: deletes all data
npx prisma migrate dev
```

### Vanna AI Service Issues
- Verify Python 3.10+ is installed: `python --version`
- Install dependencies: `pip install -r requirements.txt`
- Check GROQ_API_KEY is valid

