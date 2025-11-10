from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from dotenv import load_dotenv
import vanna as vn
from groq import Groq
import psycopg2
from psycopg2.extras import RealDictCursor
import json

load_dotenv()

app = FastAPI(title="Vanna AI Service", version="1.0.0")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
DATABASE_URL = os.getenv("DATABASE_URL")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL environment variable is not set")
if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY environment variable is not set")

# Initialize Groq client
groq_client = Groq(api_key=GROQ_API_KEY)

# Initialize Vanna with Groq
# Note: Vanna may need additional setup depending on version
# For now, we'll use Groq directly for SQL generation
try:
    vn.set_api_key('groq', GROQ_API_KEY)
    vn.set_model('groq')
except Exception as e:
    print(f"⚠️  Warning: Vanna initialization failed: {e}")
    print("Will use Groq directly for SQL generation")

# Database connection helper
def get_db_connection():
    """Create a PostgreSQL connection"""
    # Convert postgresql+psycopg:// to postgresql:// if needed
    db_url = DATABASE_URL.replace('postgresql+psycopg://', 'postgresql://')
    # Parse connection string
    try:
        return psycopg2.connect(db_url)
    except Exception:
        # Try parsing as URL if direct connection fails
        from urllib.parse import urlparse
        parsed = urlparse(db_url)
        return psycopg2.connect(
            host=parsed.hostname,
            port=parsed.port or 5432,
            database=parsed.path[1:] if parsed.path else 'analytics_db',  # Remove leading /
            user=parsed.username,
            password=parsed.password
        )

def execute_sql(sql: str):
    """Execute SQL query and return results as list of dicts"""
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql)
            results = cur.fetchall()
            return [dict(row) for row in results]
    finally:
        conn.close()

# Request/Response models
class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    sql: str
    data: list
    chart: dict = None

# Initialize Vanna with database schema
def initialize_vanna():
    """Initialize Vanna with database schema information"""
    try:
        conn = get_db_connection()
        with conn.cursor() as cur:
            # Get table information
            cur.execute("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                ORDER BY table_name;
            """)
            tables = [row[0] for row in cur.fetchall()]
            
            # Get column information for each table
            for table in tables:
                cur.execute(f"""
                    SELECT column_name, data_type 
                    FROM information_schema.columns 
                    WHERE table_name = '{table}'
                    ORDER BY ordinal_position;
                """)
                columns = cur.fetchall()
                
                # Create DDL for Vanna
                ddl = f"CREATE TABLE {table} (\n"
                ddl += ",\n".join([f"  {col[0]} {col[1]}" for col in columns])
                ddl += "\n);"
                
                # Add to Vanna's training data
                vn.train(ddl=ddl)
            
            conn.close()
            print(f"✅ Initialized Vanna with {len(tables)} tables")
    except Exception as e:
        print(f"⚠️  Warning: Could not initialize Vanna schema: {e}")
        print("Vanna will still work but may have limited context")

# Initialize on startup
@app.on_event("startup")
async def startup_event():
    initialize_vanna()

@app.get("/")
async def root():
    return {
        "service": "vanna-ai",
        "status": "running",
        "endpoints": {
            "health": "GET /health",
            "chat": "POST /chat"
        },
        "description": "Vanna AI service for natural language to SQL queries"
    }

@app.get("/health")
async def health():
    return {"status": "ok", "service": "vanna-ai"}

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Process natural language query and return SQL + results
    """
    try:
        query = request.query.strip()
        
        if not query:
            raise HTTPException(status_code=400, detail="Query cannot be empty")
        
        # Generate SQL using Vanna
        try:
            sql = vn.generate_sql(query)
        except Exception as e:
            # Fallback: Use Groq directly to generate SQL
            print(f"Vanna SQL generation failed, using Groq fallback: {e}")
            sql = generate_sql_with_groq(query)
        
        if not sql:
            raise HTTPException(status_code=500, detail="Failed to generate SQL")
        
        # Execute SQL
        try:
            results = execute_sql(sql)
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"SQL execution failed: {str(e)}. Generated SQL: {sql}"
            )
        
        # Determine if results should be charted
        chart = None
        if results and len(results) > 0:
            chart = suggest_chart_type(results)
        
        return ChatResponse(
            sql=sql,
            data=results,
            chart=chart
        )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in chat endpoint: {e}")
        raise HTTPException(status_code=500, detail=str(e))

def generate_sql_with_groq(query: str) -> str:
    """Fallback SQL generation using Groq directly"""
    
    # Get database schema context
    schema_context = get_schema_context()
    
    prompt = f"""You are a SQL expert. Given the following database schema, generate a PostgreSQL query for this question: "{query}"

Database Schema:
{schema_context}

Rules:
- Only return the SQL query, no explanations
- Use proper PostgreSQL syntax
- Use table and column names exactly as shown in the schema
- Return only valid SQL that can be executed directly
- Do not include markdown code blocks

Question: {query}

SQL Query:"""

    try:
        response = groq_client.chat.completions.create(
            model="llama3-70b-8192",
            messages=[
                {"role": "system", "content": "You are a SQL expert. Generate only valid PostgreSQL SQL queries. Do not include markdown code blocks or explanations."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.1,
            max_tokens=500
        )
        
        sql = response.choices[0].message.content.strip()
        
        # Clean up SQL (remove markdown code blocks if present)
        if sql.startswith("```"):
            parts = sql.split("```")
            if len(parts) > 1:
                sql = parts[1]
                if sql.startswith("sql"):
                    sql = sql[3:]
            sql = sql.strip()
        
        # Remove any trailing semicolons and extra whitespace
        sql = sql.rstrip(';').strip()
        
        return sql
    except Exception as e:
        print(f"Groq SQL generation error: {e}")
        raise

def get_schema_context() -> str:
    """Get database schema as context string"""
    try:
        conn = get_db_connection()
        with conn.cursor() as cur:
            context = []
            
            # Get all tables
            cur.execute("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                ORDER BY table_name;
            """)
            tables = [row[0] for row in cur.fetchall()]
            
            for table in tables:
                cur.execute(f"""
                    SELECT column_name, data_type, is_nullable
                    FROM information_schema.columns 
                    WHERE table_name = '{table}'
                    ORDER BY ordinal_position;
                """)
                columns = cur.fetchall()
                
                context.append(f"Table: {table}")
                for col_name, col_type, nullable in columns:
                    context.append(f"  - {col_name} ({col_type}){' NULL' if nullable == 'YES' else ' NOT NULL'}")
                context.append("")
            
            conn.close()
            return "\n".join(context)
    except Exception as e:
        print(f"Error getting schema context: {e}")
        return ""

def suggest_chart_type(results: list) -> dict:
    """Suggest chart type based on result structure"""
    if not results or len(results) < 2:
        return None
    
    # Simple heuristics for chart type
    keys = list(results[0].keys())
    
    # If 2 columns, could be bar/line
    if len(keys) == 2:
        # Check if second column is numeric
        try:
            float(str(results[0][keys[1]]))
            return {
                "type": "bar",
                "x": keys[0],
                "y": keys[1]
            }
        except:
            pass
    
    # If multiple numeric columns, suggest line chart
    numeric_cols = []
    for key in keys:
        try:
            float(str(results[0][key]))
            numeric_cols.append(key)
        except:
            pass
    
    if len(numeric_cols) >= 2:
        return {
            "type": "line",
            "x": keys[0] if keys[0] not in numeric_cols else None,
            "y": numeric_cols
        }
    
    return None

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)

