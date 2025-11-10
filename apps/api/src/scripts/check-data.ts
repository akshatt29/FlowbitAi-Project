import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('📊 Checking Database Data...\n');

  // Get counts
  const counts = {
    vendors: await prisma.vendor.count(),
    customers: await prisma.customer.count(),
    invoices: await prisma.invoice.count(),
    lineItems: await prisma.lineItem.count(),
    payments: await prisma.payment.count(),
  };

  console.log('Database Records:');
  console.log(`  ✅ Vendors: ${counts.vendors}`);
  console.log(`  ✅ Customers: ${counts.customers}`);
  console.log(`  ✅ Invoices: ${counts.invoices}`);
  console.log(`  ✅ Line Items: ${counts.lineItems}`);
  console.log(`  ✅ Payments: ${counts.payments}`);

  // Get sample invoice
  const sampleInvoice = await prisma.invoice.findFirst({
    include: {
      vendor: true,
      customer: true,
      lineItems: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (sampleInvoice) {
    console.log('\n📄 Sample Invoice:');
    console.log(`  Invoice ID: ${sampleInvoice.invoiceId}`);
    console.log(`  Invoice Number: ${sampleInvoice.invoiceNumber}`);
    console.log(`  Vendor: ${sampleInvoice.vendor.name}`);
    console.log(`  Customer: ${sampleInvoice.customer.name}`);
    console.log(`  Amount: ${sampleInvoice.totalAmount.toString()} ${sampleInvoice.currency}`);
    console.log(`  Date: ${sampleInvoice.invoiceDate.toISOString().split('T')[0]}`);
    console.log(`  Status: ${sampleInvoice.status}`);
    console.log(`  Line Items: ${sampleInvoice.lineItems.length}`);
    
    if (sampleInvoice.lineItems.length > 0) {
      console.log('\n  Line Items:');
      sampleInvoice.lineItems.slice(0, 3).forEach((item, idx) => {
        console.log(`    ${idx + 1}. ${item.description} - Qty: ${item.quantity}, Price: ${item.unitPrice.toString()}`);
      });
    }
  }

  // Get sample vendors
  const vendors = await prisma.vendor.findMany({
    take: 5,
    include: {
      _count: {
        select: { invoices: true },
      },
    },
  });

  console.log('\n🏢 Sample Vendors:');
  vendors.forEach((v) => {
    console.log(`  - ${v.name} (${v._count.invoices} invoices)`);
  });

  // Check JSON file
  const jsonPath = path.join(process.cwd(), '../../Analytics_Test_Data.json');
  if (fs.existsSync(jsonPath)) {
    const jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    console.log('\n📁 JSON File:');
    console.log(`  Total documents: ${jsonData.length}`);
    
    if (jsonData[0] && jsonData[0].extractedData?.llmData) {
      const llm = jsonData[0].extractedData.llmData;
      console.log(`  Sample vendor: ${llm.vendor?.value?.vendorName?.value || 'N/A'}`);
      console.log(`  Sample invoice ID: ${llm.invoice?.value?.invoiceId?.value || 'N/A'}`);
    }
  }

  console.log('\n✅ Data check complete!');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

