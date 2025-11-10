# Quick Start Guide

Get up and running in 5 minutes!

## Prerequisites Check

```bash
node --version    # Should be 18+
python --version  # Should be 3.10+
psql --version    # Should be 14+
```

## 1. Install Dependencies

```bash
npm install
cd apps/api && npm install && cd ../..
cd apps/web && npm install && cd ../..
cd apps/vanna-ai && pip install -r requirements.txt && cd ../..
```

## 2. Create Database

```bash
createdb analytics_db
```

## 3. Set Environment Variables

**apps/api/.env:**
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/analytics_db
PORT=3001
VANNA_API_BASE_URL=http://localhost:8000
```

**apps/web/.env.local:**
```env
NEXT_PUBLIC_API_BASE=http://localhost:3001
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**apps/vanna-ai/.env:**
```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/analytics_db
GROQ_API_KEY=your_groq_api_key_here
PORT=8000
```

## 4. Initialize Database

```bash
cd apps/api
npm run db:generate
npm run db:migrate
npm run db:seed
cd ../..
```

## 5. Start Services

**Terminal 1 - Backend:**
```bash
cd apps/api && npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd apps/web && npm run dev
```

**Terminal 3 - Vanna AI:**
```bash
cd apps/vanna-ai && python -m uvicorn main:app --reload --port 8000
```

## 6. Open Browser

Navigate to: http://localhost:3000

## Troubleshooting

**Database connection error?**
- Check PostgreSQL is running: `pg_isready`
- Verify DATABASE_URL format

**Port already in use?**
- Change PORT in .env files
- Kill process: `lsof -ti:3001 | xargs kill`

**Vanna AI not working?**
- Verify GROQ_API_KEY is set
- Check service logs: `cd apps/vanna-ai && python main.py`

## Next Steps

- Explore the dashboard
- Try "Chat with Data" feature
- Review `SETUP.md` for detailed instructions
- Check `DEPLOYMENT.md` for production deployment

