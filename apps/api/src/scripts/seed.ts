import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

// Helper function to extract value from nested structure
function getValue(obj: any): any {
  if (!obj) return null;
  if (typeof obj === 'object' && 'value' in obj) {
    return obj.value;
  }
  return obj;
}

// Generate a consistent ID from a string (for vendors/customers)
function generateId(prefix: string, value: string): string {
  if (!value) return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const hash = createHash('md5').update(value.toLowerCase().trim()).digest('hex').substring(0, 8);
  return `${prefix}-${hash}`;
}

interface MongoDocument {
  _id: string;
  extractedData?: {
    llmData?: {
      invoice?: {
        value?: {
          invoiceId?: { value?: string };
          invoiceDate?: { value?: string };
          invoiceNumber?: { value?: string };
        };
      };
      vendor?: {
        value?: {
          vendorName?: { value?: string };
          vendorAddress?: { value?: string };
          vendorEmail?: { value?: string };
          vendorPhone?: { value?: string };
          vendorTaxId?: { value?: string };
          vendorPartyNumber?: { value?: string };
        };
      };
      customer?: {
        value?: {
          customerName?: { value?: string };
          customerAddress?: { value?: string };
          customerEmail?: { value?: string };
        };
      };
      payment?: {
        value?: {
          dueDate?: { value?: string };
          paymentTerms?: { value?: string };
          paymentDate?: { value?: string };
          paymentAmount?: { value?: number };
          paymentMethod?: { value?: string };
        };
      };
      summary?: {
        value?: {
          invoiceTotal?: { value?: number };
          subTotal?: { value?: number };
          totalTax?: { value?: number };
          currencySymbol?: { value?: string };
          documentType?: { value?: string };
        };
      };
      lineItems?: {
        value?: {
          items?: {
            value?: Array<{
              description?: { value?: string };
              quantity?: { value?: number };
              unitPrice?: { value?: number };
              totalPrice?: { value?: number };
              srNo?: { value?: number };
            }>;
          };
        };
      };
    };
  };
  createdAt?: { $date?: string };
  metadata?: {
    uploadedAt?: string;
  };
  status?: string;
}

async function main() {
  console.log('🌱 Starting database seed...');

  // Read JSON file - try multiple possible paths
  const possiblePaths = [
    path.join(process.cwd(), '../../Analytics_Test_Data.json'), // From apps/api
    path.join(process.cwd(), '../Analytics_Test_Data.json'), // From apps/api/src
    path.join(process.cwd(), 'Analytics_Test_Data.json'), // From root
    path.join(__dirname, '../../../Analytics_Test_Data.json'), // Absolute from script location
  ];

  let jsonPath: string | null = null;
  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      jsonPath = possiblePath;
      break;
    }
  }

  if (!jsonPath) {
    throw new Error(
      `Could not find Analytics_Test_Data.json. Tried paths:\n${possiblePaths.join('\n')}`
    );
  }

  console.log(`📂 Reading JSON file from: ${jsonPath}`);
  const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as MongoDocument[];

  console.log(`📄 Found ${jsonData.length} documents to process`);

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log('🗑️  Clearing existing data...');
  await prisma.payment.deleteMany();
  await prisma.lineItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.customer.deleteMany();

  let processedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  // Process each document
  for (let i = 0; i < jsonData.length; i++) {
    const doc = jsonData[i];
    
    try {
      const llmData = doc.extractedData?.llmData;
      if (!llmData) {
        skippedCount++;
        continue;
      }

      // Extract invoice data
      const invoiceData = llmData.invoice?.value;
      const invoiceId = getValue(invoiceData?.invoiceId) || doc._id;
      const invoiceNumber = getValue(invoiceData?.invoiceNumber) || getValue(invoiceData?.invoiceId) || `INV-${doc._id.substring(0, 8)}`;
      const invoiceDateStr = getValue(invoiceData?.invoiceDate);
      
      if (!invoiceDateStr) {
        skippedCount++;
        continue;
      }

      // Extract vendor data
      const vendorData = llmData.vendor?.value;
      const vendorName = getValue(vendorData?.vendorName);
      if (!vendorName) {
        skippedCount++;
        continue;
      }
      const vendorId = generateId('VND', vendorName);
      const vendorAddress = getValue(vendorData?.vendorAddress);
      const vendorEmail = getValue(vendorData?.vendorEmail);
      const vendorPhone = getValue(vendorData?.vendorPhone);

      // Extract customer data
      const customerData = llmData.customer?.value;
      const customerName = getValue(customerData?.customerName) || 'Unknown Customer';
      const customerId = generateId('CUST', customerName);
      const customerEmail = getValue(customerData?.customerEmail);

      // Extract payment/summary data
      const paymentData = llmData.payment?.value;
      const summaryData = llmData.summary?.value;
      const dueDateStr = getValue(paymentData?.dueDate);
      const totalAmount = getValue(summaryData?.invoiceTotal) || getValue(summaryData?.subTotal) || 0;
      const currency = getValue(summaryData?.currencySymbol) || 'EUR';
      const status = doc.status === 'processed' ? 'pending' : 'pending'; // Default to pending

      // Parse dates
      let invoiceDate: Date;
      let dueDate: Date;
      try {
        invoiceDate = new Date(invoiceDateStr);
        if (isNaN(invoiceDate.getTime())) {
          // Try parsing from metadata if invoice date is invalid
          const uploadedAt = doc.metadata?.uploadedAt || doc.createdAt?.$date;
          invoiceDate = uploadedAt ? new Date(uploadedAt) : new Date();
        }
      } catch {
        invoiceDate = new Date();
      }

      try {
        if (dueDateStr) {
          dueDate = new Date(dueDateStr);
          if (isNaN(dueDate.getTime())) {
            // Default to 30 days from invoice date
            dueDate = new Date(invoiceDate);
            dueDate.setDate(dueDate.getDate() + 30);
          }
        } else {
          // Default to 30 days from invoice date
          dueDate = new Date(invoiceDate);
          dueDate.setDate(dueDate.getDate() + 30);
        }
      } catch {
        dueDate = new Date(invoiceDate);
        dueDate.setDate(dueDate.getDate() + 30);
      }

      // Upsert vendor
      const vendor = await prisma.vendor.upsert({
        where: { vendorId },
        update: {
          name: vendorName,
          email: vendorEmail || null,
          phone: vendorPhone || null,
          address: vendorAddress || null,
        },
        create: {
          vendorId,
          name: vendorName,
          email: vendorEmail || null,
          phone: vendorPhone || null,
          address: vendorAddress || null,
        },
      });

      // Upsert customer
      const customer = await prisma.customer.upsert({
        where: { customerId },
        update: {
          name: customerName,
          email: customerEmail || null,
        },
        create: {
          customerId,
          name: customerName,
          email: customerEmail || null,
        },
      });

      // Create invoice
      const invoice = await prisma.invoice.upsert({
        where: { invoiceId },
        update: {
          invoiceNumber,
          vendorId: vendor.vendorId,
          customerId: customer.customerId,
          invoiceDate,
          dueDate,
          status,
          totalAmount: Math.abs(totalAmount), // Ensure positive amount
          currency,
          category: null, // Could extract from documentType if needed
          documentUploaded: true,
          uploadDate: doc.metadata?.uploadedAt ? new Date(doc.metadata.uploadedAt) : invoiceDate,
        },
        create: {
          invoiceId,
          invoiceNumber,
          vendorId: vendor.vendorId,
          customerId: customer.customerId,
          invoiceDate,
          dueDate,
          status,
          totalAmount: Math.abs(totalAmount), // Ensure positive amount
          currency,
          category: null,
          documentUploaded: true,
          uploadDate: doc.metadata?.uploadedAt ? new Date(doc.metadata.uploadedAt) : invoiceDate,
        },
      });

      // Create line items
      const lineItemsData = llmData.lineItems?.value?.items?.value;
      if (Array.isArray(lineItemsData) && lineItemsData.length > 0) {
        for (let idx = 0; idx < lineItemsData.length; idx++) {
          const item = lineItemsData[idx];
          const description = getValue(item?.description) || `Item ${idx + 1}`;
          const quantity = getValue(item?.quantity) || 1;
          const unitPrice = getValue(item?.unitPrice) || 0;
          const amount = getValue(item?.totalPrice) || (Math.abs(unitPrice) * Math.abs(quantity));
          const lineItemId = `LI-${invoice.invoiceId}-${idx}`;

          await prisma.lineItem.upsert({
            where: { lineItemId },
            update: {
              invoiceId: invoice.invoiceId,
              description,
              quantity: Math.round(Math.abs(quantity)),
              unitPrice: Math.abs(unitPrice),
              amount: Math.abs(amount),
            },
            create: {
              lineItemId,
              invoiceId: invoice.invoiceId,
              description,
              quantity: Math.round(Math.abs(quantity)),
              unitPrice: Math.abs(unitPrice),
              amount: Math.abs(amount),
            },
          });
        }
      }

      // Create payment if payment data exists
      const paymentDateStr = getValue(paymentData?.paymentDate);
      const paymentAmount = getValue(paymentData?.paymentAmount);
      const paymentMethod = getValue(paymentData?.paymentMethod) || 'unknown';

      if (paymentDateStr && paymentAmount) {
        try {
          const paymentDate = new Date(paymentDateStr);
          if (!isNaN(paymentDate.getTime())) {
            const paymentId = `PAY-${invoice.invoiceId}`;
            await prisma.payment.upsert({
              where: { paymentId },
              update: {
                invoiceId: invoice.invoiceId,
                paymentDate,
                paymentAmount: Math.abs(paymentAmount),
                paymentMethod,
              },
              create: {
                paymentId,
                invoiceId: invoice.invoiceId,
                paymentDate,
                paymentAmount: Math.abs(paymentAmount),
                paymentMethod,
              },
            });
          }
        } catch (e) {
          // Skip payment if date is invalid
        }
      }

      processedCount++;
      if (processedCount % 10 === 0) {
        console.log(`   Processed ${processedCount}/${jsonData.length} documents...`);
      }
    } catch (error) {
      errorCount++;
      console.error(`   Error processing document ${i + 1} (${doc._id}):`, error instanceof Error ? error.message : String(error));
      // Continue processing other documents
    }
  }

  console.log('\n✅ Database seed completed!');
  console.log(`   Processed: ${processedCount}`);
  console.log(`   Skipped: ${skippedCount}`);
  console.log(`   Errors: ${errorCount}`);
  
  // Print summary
  const counts = {
    vendors: await prisma.vendor.count(),
    customers: await prisma.customer.count(),
    invoices: await prisma.invoice.count(),
    lineItems: await prisma.lineItem.count(),
    payments: await prisma.payment.count(),
  };

  console.log('\n📊 Database Summary:');
  console.log(`   Vendors: ${counts.vendors}`);
  console.log(`   Customers: ${counts.customers}`);
  console.log(`   Invoices: ${counts.invoices}`);
  console.log(`   Line Items: ${counts.lineItems}`);
  console.log(`   Payments: ${counts.payments}`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
