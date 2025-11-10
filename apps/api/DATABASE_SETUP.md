# Database Setup Guide

This guide will help you set up the PostgreSQL database and ingest data from `Analytics_Test_Data.json`.

## Prerequisites

- PostgreSQL installed and running (version 12 or higher)
- Node.js and npm installed
- Access to the project root directory

## Step 1: Install Dependencies

```bash
cd apps/api
npm install
```

## Step 2: Configure Database Connection

Create a `.env` file in the `apps/api` directory (if it doesn't exist) with the following:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/analytics_db?schema=public"
PORT=3001
FRONTEND_URL=http://localhost:3000
VANNA_API_BASE_URL=http://localhost:8000
```

Replace:
- `username` with your PostgreSQL username
- `password` with your PostgreSQL password
- `localhost:5432` with your PostgreSQL host and port if different
- `analytics_db` with your desired database name

## Step 3: Create the Database

If the database doesn't exist, create it:

```bash
# Using psql
psql -U postgres
CREATE DATABASE analytics_db;
\q

# Or using createdb command
createdb -U postgres analytics_db
```

## Step 4: Run Database Migrations

This will create all the necessary tables, indexes, and foreign key constraints:

```bash
cd apps/api
npm run db:migrate
```

This command will:
- Create the `vendors` table
- Create the `customers` table
- Create the `invoices` table
- Create the `line_items` table
- Create the `payments` table
- Set up all indexes for performance
- Establish foreign key relationships for referential integrity

## Step 5: Generate Prisma Client

After migrations, generate the Prisma Client:

```bash
npm run db:generate
```

## Step 6: Seed the Database

Ingest data from `Analytics_Test_Data.json`:

```bash
npm run db:seed
```

This script will:
1. Read the JSON file from the project root
2. Clear existing data (optional - you can comment out the deletion lines in `seed.ts` if you want to keep existing data)
3. Create/update vendors
4. Create/update customers
5. Create/update invoices
6. Create/update line items
7. Create/update payments

You should see output like:
```
🌱 Starting database seed...
📂 Reading JSON file from: /path/to/Analytics_Test_Data.json
📄 Found 10 invoices to process
🗑️  Clearing existing data...
✅ Database seed completed successfully!

📊 Database Summary:
   Vendors: 5
   Customers: 1
   Invoices: 10
   Line Items: 15
   Payments: 8
```

## Database Schema Overview

### Tables

1. **vendors** - Vendor information
   - Primary Key: `id` (UUID)
   - Unique: `vendor_id`
   - Fields: name, email, phone, address

2. **customers** - Customer information
   - Primary Key: `id` (UUID)
   - Unique: `customer_id`
   - Fields: name, email

3. **invoices** - Invoice records
   - Primary Key: `id` (UUID)
   - Unique: `invoice_id`
   - Foreign Keys: `vendor_id` → vendors, `customer_id` → customers
   - Fields: invoice_number, invoice_date, due_date, status, total_amount, currency, category, etc.

4. **line_items** - Invoice line items
   - Primary Key: `id` (UUID)
   - Unique: `line_item_id`
   - Foreign Key: `invoice_id` → invoices (CASCADE delete)
   - Fields: description, quantity, unit_price, amount

5. **payments** - Payment records
   - Primary Key: `id` (UUID)
   - Unique: `payment_id`
   - Foreign Key: `invoice_id` → invoices (CASCADE delete)
   - Fields: payment_date, payment_amount, payment_method

### Referential Integrity

- Invoices must reference valid vendors and customers
- Line items and payments are automatically deleted when their parent invoice is deleted (CASCADE)
- All foreign keys use RESTRICT on parent deletion to prevent orphaned invoices

### Indexes

The following indexes are created for optimal query performance:
- `vendors.vendor_id` (unique)
- `customers.customer_id` (unique)
- `invoices.invoice_id` (unique)
- `invoices.vendor_id`
- `invoices.customer_id`
- `invoices.invoice_date`
- `invoices.status`
- `invoices.category`
- `line_items.line_item_id` (unique)
- `line_items.invoice_id`
- `payments.payment_id` (unique)
- `payments.invoice_id`
- `payments.payment_date`

## API Endpoints

Once the database is set up, the following API endpoints are available:

### Dashboard Endpoints
- `GET /api/stats` - Overview statistics
- `GET /api/invoice-trends` - Monthly invoice trends
- `GET /api/vendors/top10` - Top 10 vendors by spend
- `GET /api/category-spend` - Spend by category
- `GET /api/cash-outflow` - Cash outflow forecast
- `GET /api/invoices` - List invoices with filters

### Data Access Endpoints (for Vanna AI and general use)
- `GET /api/vendors` - List all vendors
- `GET /api/vendors/:vendorId` - Get vendor details
- `GET /api/customers` - List all customers
- `GET /api/customers/:customerId` - Get customer details
- `GET /api/invoices/:invoiceId` - Get full invoice details with relationships
- `GET /api/invoices/:invoiceId/line-items` - Get line items for an invoice
- `GET /api/invoices/:invoiceId/payments` - Get payments for an invoice
- `GET /api/line-items` - Get all line items (with pagination)
- `GET /api/payments` - Get all payments (with pagination)

### Vanna AI Endpoint
- `POST /api/chat-with-data` - Forward queries to Vanna AI service

## Troubleshooting

### Database Connection Issues

If you encounter connection errors:
1. Verify PostgreSQL is running: `pg_isready` or check service status
2. Check your `DATABASE_URL` in `.env` file
3. Ensure the database exists: `psql -U postgres -l`
4. Verify user permissions: `psql -U postgres -d analytics_db`

### Seed Script Issues

If the seed script can't find the JSON file:
- Ensure `Analytics_Test_Data.json` is in the project root directory
- The script tries multiple paths automatically
- Check the console output for the path it's using

### Migration Issues

If migrations fail:
- Ensure the database is empty or use `prisma migrate reset` to reset
- Check for existing tables that might conflict
- Verify Prisma schema matches your database version

## Resetting the Database

To completely reset the database and re-seed:

```bash
cd apps/api
npx prisma migrate reset
npm run db:seed
```

**Warning**: This will delete all data in the database!

## Verifying Data

You can verify the data was ingested correctly:

```bash
# Using psql
psql -U postgres -d analytics_db

# Check table counts
SELECT 
  (SELECT COUNT(*) FROM vendors) as vendors,
  (SELECT COUNT(*) FROM customers) as customers,
  (SELECT COUNT(*) FROM invoices) as invoices,
  (SELECT COUNT(*) FROM line_items) as line_items,
  (SELECT COUNT(*) FROM payments) as payments;

# Check a sample invoice with relationships
SELECT 
  i.invoice_number,
  v.vendor_name,
  c.customer_name,
  i.total_amount,
  i.status
FROM invoices i
JOIN vendors v ON i.vendor_id = v.vendor_id
JOIN customers c ON i.customer_id = c.customer_id
LIMIT 5;
```

## Next Steps

After setting up the database:
1. Start the API server: `npm run dev`
2. Test the endpoints using the API documentation above
3. Connect your frontend dashboard to the API
4. Configure Vanna AI to use the API endpoints for data access

