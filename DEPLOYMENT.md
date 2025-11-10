# Production Deployment Guide

This guide covers deploying the Analytics Dashboard application to production.

## Architecture Overview

```
┌─────────────────┐
│   Frontend      │  Next.js (Vercel)
│   (apps/web)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Backend API   │  Express.js (Vercel)
│   (apps/api)    │
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌────────┐ ┌──────────┐
│PostgreSQL│ │Vanna AI │  Python FastAPI
│ Database │ │ Service │  (Render/Railway/etc)
└─────────┘ └──────────┘
```

## Prerequisites

- Vercel account (for frontend + backend)
- PostgreSQL database (Vercel Postgres, Supabase, Neon, or self-hosted)
- Groq API key
- Render/Railway/Fly.io account (for Vanna AI service)

## Step 1: Deploy PostgreSQL Database

### Option A: Vercel Postgres (Recommended)

1. Go to your Vercel project dashboard
2. Navigate to Storage → Create Database → Postgres
3. Copy the connection string

### Option B: Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings → Database
3. Copy the connection string (use the URI format)

### Option C: Neon

1. Create a project at [neon.tech](https://neon.tech)
2. Copy the connection string from the dashboard

## Step 2: Deploy Backend API (Vercel)

1. **Connect Repository to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your Git repository
   - Select the root directory

2. **Configure Build Settings**
   - Framework Preset: Other
   - Root Directory: `apps/api`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

3. **Set Environment Variables**
   ```
   DATABASE_URL=postgresql://user:pass@host:5432/dbname
   PORT=3001
   FRONTEND_URL=https://your-frontend.vercel.app
   VANNA_API_BASE_URL=https://your-vanna-service.onrender.com
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait for build to complete
   - Copy the deployment URL (e.g., `https://api-your-project.vercel.app`)

## Step 3: Deploy Frontend (Vercel)

1. **Create New Vercel Project**
   - Click "New Project" again
   - Import the same repository
   - Select root directory: `apps/web`

2. **Configure Build Settings**
   - Framework Preset: Next.js
   - Root Directory: `apps/web`
   - Build Command: `npm run build` (auto-detected)
   - Output Directory: `.next` (auto-detected)

3. **Set Environment Variables**
   ```
   NEXT_PUBLIC_API_BASE=https://api-your-project.vercel.app
   NEXT_PUBLIC_APP_URL=https://your-frontend.vercel.app
   ```

4. **Deploy**
   - Click "Deploy"
   - Your frontend will be live at the Vercel URL

## Step 4: Deploy Vanna AI Service

### Option A: Render (Recommended)

1. **Create New Web Service**
   - Go to [render.com](https://render.com)
   - Click "New +" → "Web Service"
   - Connect your Git repository

2. **Configure Service**
   - Name: `analytics-vanna-ai`
   - Root Directory: `apps/vanna-ai`
   - Environment: Python 3
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

3. **Set Environment Variables**
   ```
   DATABASE_URL=postgresql+psycopg://user:pass@host:5432/dbname
   GROQ_API_KEY=your_groq_api_key
   PORT=8000
   ```

4. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment
   - Copy the service URL (e.g., `https://analytics-vanna-ai.onrender.com`)

### Option B: Railway

1. Go to [railway.app](https://railway.app)
2. Click "New Project" → "Deploy from GitHub"
3. Select your repository
4. Add a new service → Select `apps/vanna-ai` directory
5. Set environment variables (same as Render)
6. Railway will auto-detect Python and deploy

### Option C: Fly.io

1. Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
2. Login: `fly auth login`
3. Initialize: `cd apps/vanna-ai && fly launch`
4. Set secrets:
   ```bash
   fly secrets set DATABASE_URL="postgresql+psycopg://..."
   fly secrets set GROQ_API_KEY="your_key"
   ```
5. Deploy: `fly deploy`

## Step 5: Database Migration & Seeding

### Run Migrations

You can run migrations using Vercel's CLI or a one-time script:

```bash
# Install Vercel CLI
npm i -g vercel

# Set DATABASE_URL
export DATABASE_URL="your_production_db_url"

# Run migrations
cd apps/api
npx prisma migrate deploy
npx prisma generate

# Seed database (optional)
npm run db:seed
```

### Alternative: Use Prisma Studio

1. Set `DATABASE_URL` in your local `.env`
2. Run `npx prisma studio`
3. Manually verify tables are created

## Step 6: Update Environment Variables

After all services are deployed, update environment variables:

### Backend API (Vercel)
- Update `VANNA_API_BASE_URL` to your Vanna AI service URL
- Update `FRONTEND_URL` to your frontend URL

### Frontend (Vercel)
- Update `NEXT_PUBLIC_API_BASE` to your backend API URL

### Vanna AI (Render/Railway/etc)
- Ensure `DATABASE_URL` points to production database
- Verify `GROQ_API_KEY` is set

## Step 7: Configure CORS

CORS is already configured in:
- **Backend API** (`apps/api/src/index.ts`): Allows all origins in dev, should be restricted in production
- **Vanna AI** (`apps/vanna-ai/main.py`): Allows all origins

For production, update CORS to only allow your frontend domain:

**Backend API:**
```typescript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'https://your-frontend.vercel.app',
  credentials: true
}));
```

**Vanna AI:**
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## Step 8: Verify Deployment

1. **Check Backend API**
   ```bash
   curl https://api-your-project.vercel.app/health
   # Should return: {"status":"ok","timestamp":"..."}
   ```

2. **Check Vanna AI**
   ```bash
   curl https://your-vanna-service.onrender.com/health
   # Should return: {"status":"ok","service":"vanna-ai"}
   ```

3. **Check Frontend**
   - Visit your Vercel frontend URL
   - Verify dashboard loads with data
   - Test "Chat with Data" feature

## Environment Variables Summary

### Backend API (Vercel)
```
DATABASE_URL=postgresql://...
PORT=3001
FRONTEND_URL=https://your-frontend.vercel.app
VANNA_API_BASE_URL=https://your-vanna-service.onrender.com
```

### Frontend (Vercel)
```
NEXT_PUBLIC_API_BASE=https://api-your-project.vercel.app
NEXT_PUBLIC_APP_URL=https://your-frontend.vercel.app
```

### Vanna AI (Render/Railway/Fly.io)
```
DATABASE_URL=postgresql+psycopg://...
GROQ_API_KEY=your_groq_api_key
PORT=8000
```

## Troubleshooting

### Database Connection Issues
- Verify `DATABASE_URL` format is correct
- Check if database allows connections from your deployment platform
- For Vercel Postgres, use the connection string from the dashboard

### CORS Errors
- Ensure `FRONTEND_URL` in backend matches your frontend domain
- Check Vanna AI CORS settings allow your frontend domain

### Vanna AI Not Responding
- Verify `GROQ_API_KEY` is set correctly
- Check Vanna AI service logs for errors
- Ensure database connection is working

### Build Failures
- Check Node.js version (should be 18+)
- Verify all dependencies are in `package.json`
- Check build logs for specific errors

## Monitoring

### Vercel
- View deployment logs in Vercel dashboard
- Monitor function execution times
- Check error rates

### Render/Railway
- View service logs in dashboard
- Monitor uptime and response times
- Set up alerts for downtime

## Cost Estimation

- **Vercel**: Free tier includes 100GB bandwidth, 100 serverless function executions/day
- **PostgreSQL**: 
  - Vercel Postgres: Free tier (256MB storage)
  - Supabase: Free tier (500MB storage)
  - Neon: Free tier (0.5GB storage)
- **Render**: Free tier (spins down after 15min inactivity)
- **Groq API**: Pay-as-you-go, very affordable

## Security Best Practices

1. **Never commit `.env` files** - Use environment variables in deployment platforms
2. **Use HTTPS** - All services should use HTTPS in production
3. **Restrict CORS** - Only allow your frontend domain
4. **Database Security** - Use connection pooling, enable SSL
5. **API Keys** - Rotate keys regularly, use secrets management

## Next Steps

- Set up monitoring and alerts
- Configure custom domains
- Set up CI/CD pipelines
- Add error tracking (Sentry, etc.)
- Implement rate limiting
- Add authentication if needed
