# API Endpoints Reference

This document describes all available API endpoints for the Analytics Dashboard and Vanna AI integration.

Base URL: `http://localhost:3001` (or your configured PORT)

## Dashboard Endpoints

### GET /api/stats
Get overview statistics for the dashboard.

**Response:**
```json
{
  "totalSpend": 125000.50,
  "totalInvoices": 150,
  "documentsUploaded": 145,
  "averageInvoiceValue": 833.34
}
```

### GET /api/invoice-trends
Get monthly invoice trends for charting.

**Response:**
```json
[
  {
    "month": "2024-01",
    "invoiceCount": 25,
    "totalSpend": 50000.00
  },
  {
    "month": "2024-02",
    "invoiceCount": 30,
    "totalSpend": 75000.00
  }
]
```

### GET /api/vendors/top10
Get top 10 vendors by total spend.

**Response:**
```json
[
  {
    "vendorId": "VND-001",
    "vendorName": "Tech Solutions Inc.",
    "totalSpend": 50000.00
  }
]
```

### GET /api/category-spend
Get total spend grouped by category.

**Response:**
```json
[
  {
    "category": "Software",
    "total": 50000.00
  },
  {
    "category": "Office Supplies",
    "total": 15000.00
  }
]
```

### GET /api/cash-outflow
Get cash outflow forecast for pending/overdue invoices.

**Query Parameters:**
- `startDate` (optional): Start date (ISO format)
- `endDate` (optional): End date (ISO format, defaults to 90 days from now)

**Response:**
```json
[
  {
    "week": "2024-10-W01",
    "expectedOutflow": 25000.00
  }
]
```

### GET /api/invoices
List invoices with filtering and pagination.

**Query Parameters:**
- `page` (default: 1): Page number
- `limit` (default: 50): Items per page
- `search` (optional): Search in invoice number or vendor name
- `status` (optional): Filter by status (paid, pending, overdue)
- `vendorId` (optional): Filter by vendor ID
- `sortBy` (default: invoiceDate): Field to sort by
- `sortOrder` (default: desc): Sort order (asc/desc)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "invoiceId": "INV-2024-001",
      "invoiceNumber": "INV-2024-001",
      "vendor": "Tech Solutions Inc.",
      "vendorId": "VND-001",
      "invoiceDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "amount": 12500.00,
      "status": "paid",
      "category": "Software"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "totalPages": 3
  }
}
```

## Data Access Endpoints

### GET /api/vendors
List all vendors.

**Response:**
```json
[
  {
    "id": "uuid",
    "vendorId": "VND-001",
    "name": "Tech Solutions Inc.",
    "email": "contact@techsolutions.com",
    "phone": "+1-555-0101",
    "address": "123 Tech Street, San Francisco, CA 94105",
    "invoiceCount": 25
  }
]
```

### GET /api/vendors/:vendorId
Get detailed vendor information with associated invoices.

**Response:**
```json
{
  "id": "uuid",
  "vendorId": "VND-001",
  "name": "Tech Solutions Inc.",
  "email": "contact@techsolutions.com",
  "phone": "+1-555-0101",
  "address": "123 Tech Street, San Francisco, CA 94105",
  "invoices": [
    {
      "invoiceId": "INV-2024-001",
      "invoiceNumber": "INV-2024-001",
      "invoiceDate": "2024-01-15T00:00:00.000Z",
      "totalAmount": 12500.00,
      "status": "paid"
    }
  ]
}
```

### GET /api/customers
List all customers.

**Response:**
```json
[
  {
    "id": "uuid",
    "customerId": "CUST-001",
    "name": "Acme Corporation",
    "email": "procurement@acme.com",
    "invoiceCount": 150
  }
]
```

### GET /api/customers/:customerId
Get detailed customer information with associated invoices.

**Response:**
```json
{
  "id": "uuid",
  "customerId": "CUST-001",
  "name": "Acme Corporation",
  "email": "procurement@acme.com",
  "invoices": [
    {
      "invoiceId": "INV-2024-001",
      "invoiceNumber": "INV-2024-001",
      "invoiceDate": "2024-01-15T00:00:00.000Z",
      "totalAmount": 12500.00,
      "status": "paid"
    }
  ]
}
```

### GET /api/invoices/:invoiceId
Get full invoice details with all relationships (vendor, customer, line items, payments).

**Response:**
```json
{
  "id": "uuid",
  "invoiceId": "INV-2024-001",
  "invoiceNumber": "INV-2024-001",
  "vendor": {
    "id": "uuid",
    "vendorId": "VND-001",
    "name": "Tech Solutions Inc.",
    "email": "contact@techsolutions.com",
    "phone": "+1-555-0101",
    "address": "123 Tech Street, San Francisco, CA 94105"
  },
  "customer": {
    "id": "uuid",
    "customerId": "CUST-001",
    "name": "Acme Corporation",
    "email": "procurement@acme.com"
  },
  "invoiceDate": "2024-01-15",
  "dueDate": "2024-02-15",
  "status": "paid",
  "totalAmount": 12500.00,
  "currency": "USD",
  "category": "Software",
  "documentUploaded": true,
  "uploadDate": "2024-01-10",
  "lineItems": [
    {
      "id": "uuid",
      "lineItemId": "LI-001",
      "description": "Enterprise License - Annual",
      "quantity": 1,
      "unitPrice": 10000.00,
      "amount": 10000.00
    }
  ],
  "payments": [
    {
      "id": "uuid",
      "paymentId": "PAY-001",
      "paymentDate": "2024-01-20",
      "paymentAmount": 12500.00,
      "paymentMethod": "wire_transfer"
    }
  ]
}
```

### GET /api/invoices/:invoiceId/line-items
Get line items for a specific invoice.

**Response:**
```json
[
  {
    "id": "uuid",
    "lineItemId": "LI-001",
    "invoiceId": "INV-2024-001",
    "description": "Enterprise License - Annual",
    "quantity": 1,
    "unitPrice": 10000.00,
    "amount": 10000.00
  }
]
```

### GET /api/invoices/:invoiceId/payments
Get payments for a specific invoice.

**Response:**
```json
[
  {
    "id": "uuid",
    "paymentId": "PAY-001",
    "invoiceId": "INV-2024-001",
    "paymentDate": "2024-01-20",
    "paymentAmount": 12500.00,
    "paymentMethod": "wire_transfer"
  }
]
```

### GET /api/line-items
Get all line items with pagination and filtering.

**Query Parameters:**
- `page` (default: 1): Page number
- `limit` (default: 100): Items per page
- `invoiceId` (optional): Filter by invoice ID

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "lineItemId": "LI-001",
      "invoiceId": "INV-2024-001",
      "invoiceNumber": "INV-2024-001",
      "invoiceDate": "2024-01-15",
      "vendorName": "Tech Solutions Inc.",
      "description": "Enterprise License - Annual",
      "quantity": 1,
      "unitPrice": 10000.00,
      "amount": 10000.00
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 100,
    "total": 150,
    "totalPages": 2
  }
}
```

### GET /api/payments
Get all payments with pagination and filtering.

**Query Parameters:**
- `page` (default: 1): Page number
- `limit` (default: 100): Items per page
- `invoiceId` (optional): Filter by invoice ID
- `startDate` (optional): Filter payments from this date (ISO format)
- `endDate` (optional): Filter payments until this date (ISO format)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "paymentId": "PAY-001",
      "invoiceId": "INV-2024-001",
      "invoiceNumber": "INV-2024-001",
      "invoiceDate": "2024-01-15",
      "vendorName": "Tech Solutions Inc.",
      "paymentDate": "2024-01-20",
      "paymentAmount": 12500.00,
      "paymentMethod": "wire_transfer"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 100,
    "total": 80,
    "totalPages": 1
  }
}
```

## Vanna AI Integration

### POST /api/chat-with-data
Forward natural language queries to the Vanna AI service.

**Request Body:**
```json
{
  "query": "What is the total spend for Software category?"
}
```

**Response:**
Returns the response from Vanna AI service (varies based on Vanna AI implementation).

## Health Check

### GET /health
Check if the API server is running.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Error Responses

All endpoints may return error responses in the following format:

```json
{
  "error": "Error message description"
}
```

Common HTTP status codes:
- `400` - Bad Request (invalid parameters)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error (server-side error)
- `503` - Service Unavailable (Vanna AI service unavailable)

## Notes for Vanna AI Integration

Vanna AI can use any of the data access endpoints to query the database. The following endpoints are particularly useful:

1. **GET /api/invoices** - For querying invoice data with filters
2. **GET /api/vendors** - For vendor-related queries
3. **GET /api/customers** - For customer-related queries
4. **GET /api/line-items** - For detailed line item analysis
5. **GET /api/payments** - For payment analysis
6. **GET /api/invoices/:invoiceId** - For complete invoice details

All endpoints support standard HTTP methods and return JSON responses, making them easy to integrate with Vanna AI's data access layer.

