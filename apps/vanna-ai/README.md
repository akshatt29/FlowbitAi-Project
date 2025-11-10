# Vanna AI Service

FastAPI service for natural language to SQL queries using Vanna AI and Groq.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Set environment variables:
```bash
cp .env.example .env
# Edit .env with your values
```

3. Run the service:
```bash
python main.py
# Or with uvicorn:
uvicorn main:app --reload --port 8000
```

## API Endpoints

### POST /chat
Process natural language queries and return SQL + results.

**Request:**
```json
{
  "query": "What's the total spend in the last 90 days?"
}
```

**Response:**
```json
{
  "sql": "SELECT SUM(total_amount) FROM invoices WHERE invoice_date >= NOW() - INTERVAL '90 days'",
  "data": [{"sum": 50000.00}],
  "chart": {
    "type": "bar",
    "x": "month",
    "y": "total"
  }
}
```

## Deployment

Deploy to Render, Railway, Fly.io, or DigitalOcean:

1. Set environment variables in your hosting platform
2. Install dependencies: `pip install -r requirements.txt`
3. Run: `uvicorn main:app --host 0.0.0.0 --port $PORT`

