import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Stats {
  totalSpend: number;
  totalInvoices: number;
  documentsUploaded: number;
  averageInvoiceValue: number;
}

export interface InvoiceTrend {
  month: string;
  invoiceCount: number;
  totalSpend: number;
}

export interface VendorSpend {
  vendorId: string;
  vendorName: string;
  totalSpend: number;
}

export interface CategorySpend {
  category: string;
  total: number;
}

export interface CashOutflow {
  week: string;
  expectedOutflow: number;
}

export interface Invoice {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  vendor: string;
  vendorId: string;
  invoiceDate: string;
  dueDate: string;
  amount: number;
  status: string;
  category: string | null;
}

export interface InvoicesResponse {
  data: Invoice[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ChatResponse {
  sql: string;
  data: Record<string, unknown>[];
  chart?: {
    type: string;
    data: Record<string, unknown>;
  };
}

export const apiClient = {
  getStats: async (): Promise<Stats> => {
    const { data } = await api.get('/api/stats');
    return data;
  },

  getInvoiceTrends: async (): Promise<InvoiceTrend[]> => {
    const { data } = await api.get('/api/invoice-trends');
    return data;
  },

  getTopVendors: async (): Promise<VendorSpend[]> => {
    const { data } = await api.get('/api/vendors/top10');
    return data;
  },

  getCategorySpend: async (): Promise<CategorySpend[]> => {
    const { data } = await api.get('/api/category-spend');
    return data;
  },

  getCashOutflow: async (startDate?: string, endDate?: string): Promise<CashOutflow[]> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const { data } = await api.get(`/api/cash-outflow?${params.toString()}`);
    return data;
  },

  getInvoices: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<InvoicesResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('sortOrder', params.sortOrder);
    
    const { data } = await api.get(`/api/invoices?${queryParams.toString()}`);
    return data;
  },

  chatWithData: async (query: string): Promise<ChatResponse> => {
    const { data } = await api.post('/api/chat-with-data', { query });
    return data;
  },
};

