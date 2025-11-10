# Database Scripts

## Seed Script

The seed script (`seed.ts`) loads data from `Analytics_Test_Data.json` into the PostgreSQL database.

### Usage

```bash
npm run db:seed
```

### What it does

1. Reads `Analytics_Test_Data.json` from the project root
2. Clears existing data (optional - can be commented out)
3. Creates/updates vendors
4. Creates/updates customers
5. Creates/updates invoices
6. Creates line items for each invoice
7. Creates payments for each invoice

### Data Structure

The script expects JSON data with the following structure:

```json
{
  "invoice_id": "INV-2024-001",
  "invoice_number": "INV-2024-001",
  "vendor": {
    "vendor_id": "VND-001",
    "vendor_name": "Tech Solutions Inc.",
    ...
  },
  "customer": {
    "customer_id": "CUST-001",
    ...
  },
  "invoice_date": "2024-01-15",
  "line_items": [...],
  "payments": [...]
}
```

### Notes

- The script uses `upsert` operations, so it's safe to run multiple times
- Existing data will be updated if invoice IDs match
- To clear data before seeding, uncomment the deletion lines at the top of the script

