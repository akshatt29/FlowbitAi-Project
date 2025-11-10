# Analytics Dashboard with Chat AI

A production-grade full-stack web application featuring an interactive analytics dashboard and natural language query interface powered by Vanna AI and Groq.

## Architecture

This is a monorepo built with Turborepo containing:

- **Frontend** (`apps/web`): Next.js 14 with App Router, TypeScript, shadcn/ui, TailwindCSS
- **Backend** (`apps/api`): Node.js with Express, TypeScript, Prisma ORM, PostgreSQL
- **AI Service** (`apps/vanna-ai`): Python FastAPI service with Vanna AI and Groq integration

## Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- PostgreSQL 14+
- Python 3.10+
- Groq API key

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

Create a PostgreSQL database:

```bash
createdb analytics_db
```

### 3. Configure Environment Variables

Create `.env` files in each app directory:

**apps/api/.env**
```env
DATABASE_URL="postgresql://user:password@localhost:5432/analytics_db"
PORT=3001
VANNA_API_BASE_URL="http://localhost:8000"
```

**apps/web/.env.local**
```env
NEXT_PUBLIC_API_BASE=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**apps/vanna-ai/.env**
```env
DATABASE_URL="postgresql+psycopg://user:password@localhost:5432/analytics_db"
GROQ_API_KEY=your_groq_api_key_here
PORT=8000
```

### 4. Initialize Database

```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed database with sample data
npm run db:seed
```

### 5. Start Development Servers

```bash
# Start all services
npm run dev

# Or start individually:
# Terminal 1: Backend API
cd apps/api && npm run dev

# Terminal 2: Frontend
cd apps/web && npm run dev

# Terminal 3: Vanna AI
cd apps/vanna-ai && python -m uvicorn main:app --reload
```

## Project Structure

```
.
├── apps/
│   ├── web/          # Next.js frontend
│   ├── api/          # Express backend
│   └── vanna-ai/     # Python FastAPI AI service
├── packages/
│   └── shared/       # Shared TypeScript types
└── turbo.json        # Turborepo configuration
```

## Features

### Analytics Dashboard
- Overview metrics (Total Spend, Invoices Processed, Documents Uploaded, Average Invoice Value)
- Interactive charts (Invoice Trends, Vendor Spend, Category Distribution, Cash Outflow)
- Searchable and sortable invoices table

### Chat with Data
- Natural language query interface
- SQL generation with Vanna AI
- Real-time query results and visualization

## API Endpoints

- `GET /api/stats` - Overview statistics
- `GET /api/invoice-trends` - Monthly invoice trends
- `GET /api/vendors/top10` - Top 10 vendors by spend
- `GET /api/category-spend` - Spend by category
- `GET /api/cash-outflow` - Cash outflow forecast
- `GET /api/invoices` - List invoices with filters
- `POST /api/chat-with-data` - Natural language query endpoint

## Deployment

### Frontend & Backend (Vercel)
1. Connect your repository to Vercel
2. Configure environment variables
3. Deploy

### Vanna AI Service
Deploy to Render, Railway, Fly.io, or DigitalOcean:
1. Set environment variables
2. Install dependencies: `pip install -r requirements.txt`
3. Run: `uvicorn main:app --host 0.0.0.0 --port $PORT`

## License

MIT

