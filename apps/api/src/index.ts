import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;
const VANNA_API_BASE_URL = process.env.VANNA_API_BASE_URL || 'http://localhost:8000';

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// GET /api/stats - Overview statistics
app.get('/api/stats', async (req, res) => {
  try {
    // Get data from the last 2 years to include 2024 sample data
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const yearStart = new Date(twoYearsAgo.getFullYear(), 0, 1);

    const [totalSpend, invoiceCount, documentCount, avgInvoice] = await Promise.all([
      // Total Spend YTD (last 2 years)
      prisma.invoice.aggregate({
        where: {
          invoiceDate: {
            gte: yearStart
          }
        },
        _sum: {
          totalAmount: true
        }
      }),
      // Total Invoices Processed
      prisma.invoice.count({
        where: {
          invoiceDate: {
            gte: yearStart
          }
        }
      }),
      // Documents Uploaded
      prisma.invoice.count({
        where: {
          documentUploaded: true,
          invoiceDate: {
            gte: yearStart
          }
        }
      }),
      // Average Invoice Value
      prisma.invoice.aggregate({
        where: {
          invoiceDate: {
            gte: yearStart
          }
        },
        _avg: {
          totalAmount: true
        }
      })
    ]);

    res.json({
      totalSpend: totalSpend._sum.totalAmount || 0,
      totalInvoices: invoiceCount,
      documentsUploaded: documentCount,
      averageInvoiceValue: avgInvoice._avg.totalAmount || 0
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// GET /api/invoice-trends - Monthly invoice trends
app.get('/api/invoice-trends', async (req, res) => {
  try {
    // Get data from the last 2 years to include 2024 sample data
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const yearStart = new Date(twoYearsAgo.getFullYear(), 0, 1);

    const invoices = await prisma.invoice.findMany({
      where: {
        invoiceDate: {
          gte: yearStart
        }
      },
      select: {
        invoiceDate: true,
        totalAmount: true
      },
      orderBy: {
        invoiceDate: 'asc'
      }
    });

    // Group by month
    const monthlyData: Record<string, { count: number; total: number }> = {};
    
    invoices.forEach(invoice => {
      const month = invoice.invoiceDate.toISOString().substring(0, 7); // YYYY-MM
      if (!monthlyData[month]) {
        monthlyData[month] = { count: 0, total: 0 };
      }
      monthlyData[month].count++;
      monthlyData[month].total += Number(invoice.totalAmount);
    });

    const trends = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      invoiceCount: data.count,
      totalSpend: data.total
    }));

    res.json(trends);
  } catch (error) {
    console.error('Error fetching invoice trends:', error);
    res.status(500).json({ error: 'Failed to fetch invoice trends' });
  }
});

// GET /api/vendors/top10 - Top 10 vendors by spend
app.get('/api/vendors/top10', async (req, res) => {
  try {
    const vendors = await prisma.vendor.findMany({
      include: {
        invoices: {
          select: {
            totalAmount: true
          }
        }
      }
    });

    const vendorSpend = vendors.map(vendor => ({
      vendorId: vendor.vendorId,
      vendorName: vendor.name,
      totalSpend: vendor.invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0)
    }));

    vendorSpend.sort((a, b) => b.totalSpend - a.totalSpend);

    res.json(vendorSpend.slice(0, 10));
  } catch (error) {
    console.error('Error fetching top vendors:', error);
    res.status(500).json({ error: 'Failed to fetch top vendors' });
  }
});

// GET /api/category-spend - Spend by category
app.get('/api/category-spend', async (req, res) => {
  try {
    const invoices = await prisma.invoice.findMany({
      where: {
        category: {
          not: null
        }
      },
      select: {
        category: true,
        totalAmount: true
      }
    });

    const categorySpend: Record<string, number> = {};
    
    invoices.forEach(invoice => {
      const category = invoice.category || 'Uncategorized';
      categorySpend[category] = (categorySpend[category] || 0) + Number(invoice.totalAmount);
    });

    const result = Object.entries(categorySpend).map(([category, total]) => ({
      category,
      total
    }));

    res.json(result);
  } catch (error) {
    console.error('Error fetching category spend:', error);
    res.status(500).json({ error: 'Failed to fetch category spend' });
  }
});

// GET /api/cash-outflow - Cash outflow forecast
app.get('/api/cash-outflow', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate as string) : new Date();
    const end = endDate ? new Date(endDate as string) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days from now

    const invoices = await prisma.invoice.findMany({
      where: {
        status: {
          in: ['pending', 'overdue']
        },
        dueDate: {
          gte: start,
          lte: end
        }
      },
      select: {
        dueDate: true,
        totalAmount: true
      },
      orderBy: {
        dueDate: 'asc'
      }
    });

    // Group by week
    const weeklyData: Record<string, number> = {};
    
    invoices.forEach(invoice => {
      const week = getWeekKey(invoice.dueDate);
      weeklyData[week] = (weeklyData[week] || 0) + Number(invoice.totalAmount);
    });

    const result = Object.entries(weeklyData).map(([week, total]) => ({
      week,
      expectedOutflow: total
    }));

    res.json(result);
  } catch (error) {
    console.error('Error fetching cash outflow:', error);
    res.status(500).json({ error: 'Failed to fetch cash outflow' });
  }
});

// GET /api/invoices - List invoices with filters
app.get('/api/invoices', async (req, res) => {
  try {
    const { 
      page = '1', 
      limit = '50', 
      search, 
      status, 
      vendorId,
      sortBy = 'invoiceDate',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const where: {
      OR?: Array<{
        invoiceNumber?: { contains: string; mode: 'insensitive' };
        vendor?: { name: { contains: string; mode: 'insensitive' } };
      }>;
      status?: string;
      vendorId?: string;
    } = {};

    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search as string, mode: 'insensitive' } },
        { vendor: { name: { contains: search as string, mode: 'insensitive' } } }
      ];
    }

    if (status && typeof status === 'string') {
      where.status = status;
    }

    if (vendorId && typeof vendorId === 'string') {
      where.vendorId = vendorId;
    }

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          vendor: {
            select: {
              name: true,
              vendorId: true
            }
          }
        },
        orderBy: {
          [sortBy as string]: sortOrder as 'asc' | 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.invoice.count({ where })
    ]);

    const result = invoices.map(invoice => ({
      id: invoice.id,
      invoiceId: invoice.invoiceId,
      invoiceNumber: invoice.invoiceNumber,
      vendor: invoice.vendor.name,
      vendorId: invoice.vendor.vendorId,
      invoiceDate: invoice.invoiceDate.toISOString().split('T')[0],
      dueDate: invoice.dueDate.toISOString().split('T')[0],
      amount: Number(invoice.totalAmount),
      status: invoice.status,
      category: invoice.category
    }));

    res.json({
      data: result,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

// GET /api/vendors - List all vendors
app.get('/api/vendors', async (req, res) => {
  try {
    const vendors = await prisma.vendor.findMany({
      include: {
        _count: {
          select: { invoices: true }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    res.json(vendors.map(v => ({
      id: v.id,
      vendorId: v.vendorId,
      name: v.name,
      email: v.email,
      phone: v.phone,
      address: v.address,
      invoiceCount: v._count.invoices
    })));
  } catch (error) {
    console.error('Error fetching vendors:', error);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

// GET /api/vendors/:vendorId - Get vendor details
app.get('/api/vendors/:vendorId', async (req, res) => {
  try {
    const { vendorId } = req.params;
    const vendor = await prisma.vendor.findUnique({
      where: { vendorId },
      include: {
        invoices: {
          select: {
            invoiceId: true,
            invoiceNumber: true,
            invoiceDate: true,
            totalAmount: true,
            status: true
          },
          orderBy: {
            invoiceDate: 'desc'
          }
        }
      }
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    res.json(vendor);
  } catch (error) {
    console.error('Error fetching vendor:', error);
    res.status(500).json({ error: 'Failed to fetch vendor' });
  }
});

// GET /api/customers - List all customers
app.get('/api/customers', async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        _count: {
          select: { invoices: true }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    res.json(customers.map(c => ({
      id: c.id,
      customerId: c.customerId,
      name: c.name,
      email: c.email,
      invoiceCount: c._count.invoices
    })));
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

// GET /api/customers/:customerId - Get customer details
app.get('/api/customers/:customerId', async (req, res) => {
  try {
    const { customerId } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { customerId },
      include: {
        invoices: {
          select: {
            invoiceId: true,
            invoiceNumber: true,
            invoiceDate: true,
            totalAmount: true,
            status: true
          },
          orderBy: {
            invoiceDate: 'desc'
          }
        }
      }
    });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    res.json(customer);
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ error: 'Failed to fetch customer' });
  }
});

// GET /api/invoices/:invoiceId - Get full invoice details with relationships
app.get('/api/invoices/:invoiceId', async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const invoice = await prisma.invoice.findUnique({
      where: { invoiceId },
      include: {
        vendor: true,
        customer: true,
        lineItems: {
          orderBy: {
            createdAt: 'asc'
          }
        },
        payments: {
          orderBy: {
            paymentDate: 'asc'
          }
        }
      }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({
      id: invoice.id,
      invoiceId: invoice.invoiceId,
      invoiceNumber: invoice.invoiceNumber,
      vendor: invoice.vendor,
      customer: invoice.customer,
      invoiceDate: invoice.invoiceDate.toISOString().split('T')[0],
      dueDate: invoice.dueDate.toISOString().split('T')[0],
      status: invoice.status,
      totalAmount: Number(invoice.totalAmount),
      currency: invoice.currency,
      category: invoice.category,
      documentUploaded: invoice.documentUploaded,
      uploadDate: invoice.uploadDate?.toISOString().split('T')[0] || null,
      lineItems: invoice.lineItems.map(li => ({
        id: li.id,
        lineItemId: li.lineItemId,
        description: li.description,
        quantity: li.quantity,
        unitPrice: Number(li.unitPrice),
        amount: Number(li.amount)
      })),
      payments: invoice.payments.map(p => ({
        id: p.id,
        paymentId: p.paymentId,
        paymentDate: p.paymentDate.toISOString().split('T')[0],
        paymentAmount: Number(p.paymentAmount),
        paymentMethod: p.paymentMethod
      }))
    });
  } catch (error) {
    console.error('Error fetching invoice:', error);
    res.status(500).json({ error: 'Failed to fetch invoice' });
  }
});

// GET /api/invoices/:invoiceId/line-items - Get line items for an invoice
app.get('/api/invoices/:invoiceId/line-items', async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const lineItems = await prisma.lineItem.findMany({
      where: { invoiceId },
      orderBy: {
        createdAt: 'asc'
      }
    });

    res.json(lineItems.map(li => ({
      id: li.id,
      lineItemId: li.lineItemId,
      invoiceId: li.invoiceId,
      description: li.description,
      quantity: li.quantity,
      unitPrice: Number(li.unitPrice),
      amount: Number(li.amount)
    })));
  } catch (error) {
    console.error('Error fetching line items:', error);
    res.status(500).json({ error: 'Failed to fetch line items' });
  }
});

// GET /api/invoices/:invoiceId/payments - Get payments for an invoice
app.get('/api/invoices/:invoiceId/payments', async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const payments = await prisma.payment.findMany({
      where: { invoiceId },
      orderBy: {
        paymentDate: 'asc'
      }
    });

    res.json(payments.map(p => ({
      id: p.id,
      paymentId: p.paymentId,
      invoiceId: p.invoiceId,
      paymentDate: p.paymentDate.toISOString().split('T')[0],
      paymentAmount: Number(p.paymentAmount),
      paymentMethod: p.paymentMethod
    })));
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// GET /api/line-items - Get all line items (with pagination)
app.get('/api/line-items', async (req, res) => {
  try {
    const { 
      page = '1', 
      limit = '100',
      invoiceId
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const where: { invoiceId?: string } = {};
    if (invoiceId && typeof invoiceId === 'string') {
      where.invoiceId = invoiceId;
    }

    const [lineItems, total] = await Promise.all([
      prisma.lineItem.findMany({
        where,
        include: {
          invoice: {
            select: {
              invoiceNumber: true,
              invoiceDate: true,
              vendor: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.lineItem.count({ where })
    ]);

    res.json({
      data: lineItems.map(li => ({
        id: li.id,
        lineItemId: li.lineItemId,
        invoiceId: li.invoiceId,
        invoiceNumber: li.invoice.invoiceNumber,
        invoiceDate: li.invoice.invoiceDate.toISOString().split('T')[0],
        vendorName: li.invoice.vendor.name,
        description: li.description,
        quantity: li.quantity,
        unitPrice: Number(li.unitPrice),
        amount: Number(li.amount)
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching line items:', error);
    res.status(500).json({ error: 'Failed to fetch line items' });
  }
});

// GET /api/payments - Get all payments (with pagination)
app.get('/api/payments', async (req, res) => {
  try {
    const { 
      page = '1', 
      limit = '100',
      invoiceId,
      startDate,
      endDate
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const where: {
      invoiceId?: string;
      paymentDate?: {
        gte?: Date;
        lte?: Date;
      };
    } = {};

    if (invoiceId && typeof invoiceId === 'string') {
      where.invoiceId = invoiceId;
    }

    if (startDate || endDate) {
      where.paymentDate = {};
      if (startDate) {
        where.paymentDate.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.paymentDate.lte = new Date(endDate as string);
      }
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          invoice: {
            select: {
              invoiceNumber: true,
              invoiceDate: true,
              vendor: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: {
          paymentDate: 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.payment.count({ where })
    ]);

    res.json({
      data: payments.map(p => ({
        id: p.id,
        paymentId: p.paymentId,
        invoiceId: p.invoiceId,
        invoiceNumber: p.invoice.invoiceNumber,
        invoiceDate: p.invoice.invoiceDate.toISOString().split('T')[0],
        vendorName: p.invoice.vendor.name,
        paymentDate: p.paymentDate.toISOString().split('T')[0],
        paymentAmount: Number(p.paymentAmount),
        paymentMethod: p.paymentMethod
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// POST /api/chat-with-data - Forward to Vanna AI
app.post('/api/chat-with-data', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Forward request to Vanna AI service
    const response = await axios.post(`${VANNA_API_BASE_URL}/chat`, {
      query
    }, {
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    res.json(response.data);
  } catch (error: unknown) {
    console.error('Error forwarding to Vanna AI:', error);
    
    if (axios.isAxiosError(error)) {
      if (error.response) {
        res.status(error.response.status).json({ 
          error: 'Vanna AI service error',
          message: error.response.data 
        });
      } else if (error.code === 'ECONNREFUSED') {
        res.status(503).json({ 
          error: 'Vanna AI service unavailable',
          message: 'Could not connect to Vanna AI service. Please ensure it is running.'
        });
      } else {
        res.status(500).json({ 
          error: 'Failed to process query',
          message: error.message 
        });
      }
    } else {
      res.status(500).json({ 
        error: 'Failed to process query',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
});

// Helper function to get week key
function getWeekKey(date: Date): string {
  const d = new Date(date);
  const year = d.getFullYear();
  const week = getWeekNumber(d);
  return `${year}-W${week.toString().padStart(2, '0')}`;
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

app.listen(PORT, () => {
  console.log(`🚀 API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

