'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, Stats, InvoiceTrend, VendorSpend, CategorySpend, CashOutflow, Invoice } from '@/lib/api';
import { InvoiceTrendChart } from './charts/invoice-trend-chart';
import { VendorSpendChart } from './charts/vendor-spend-chart';
import { CategorySpendChart } from './charts/category-spend-chart';
import { CashOutflowChart } from './charts/cash-outflow-chart';
import { InvoicesTable } from './invoices-table';

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [trends, setTrends] = useState<InvoiceTrend[]>([]);
  const [topVendors, setTopVendors] = useState<VendorSpend[]>([]);
  const [categorySpend, setCategorySpend] = useState<CategorySpend[]>([]);
  const [cashOutflow, setCashOutflow] = useState<CashOutflow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, trendsData, vendorsData, categoryData, outflowData] = await Promise.all([
        apiClient.getStats(),
        apiClient.getInvoiceTrends(),
        apiClient.getTopVendors(),
        apiClient.getCategorySpend(),
        apiClient.getCashOutflow(),
      ]);

      setStats(statsData);
      setTrends(trendsData);
      setTopVendors(vendorsData);
      setCategorySpend(categoryData);
      setCashOutflow(outflowData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">Loading dashboard data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spend (YTD)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats ? formatCurrency(Number(stats.totalSpend)) : '$0'}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Invoices Processed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.totalInvoices || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Documents Uploaded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.documentsUploaded || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Invoice Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats ? formatCurrency(Number(stats.averageInvoiceValue)) : '$0'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Invoice Volume + Value Trend</CardTitle>
            <CardDescription>Monthly invoice count and spend</CardDescription>
          </CardHeader>
          <CardContent>
            <InvoiceTrendChart data={trends} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Spend by Category</CardTitle>
            <CardDescription>Distribution of spending by category</CardDescription>
          </CardHeader>
          <CardContent>
            <CategorySpendChart data={categorySpend} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Spend by Vendor (Top 10)</CardTitle>
            <CardDescription>Top vendors by total spend</CardDescription>
          </CardHeader>
          <CardContent>
            <VendorSpendChart data={topVendors} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Cash Outflow Forecast</CardTitle>
            <CardDescription>Expected cash outflow by week</CardDescription>
          </CardHeader>
          <CardContent>
            <CashOutflowChart data={cashOutflow} />
          </CardContent>
        </Card>
      </div>

      {/* Invoices Table */}
      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Searchable and sortable invoice list</CardDescription>
        </CardHeader>
        <CardContent>
          <InvoicesTable />
        </CardContent>
      </Card>
    </div>
  );
}

