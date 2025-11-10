'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { apiClient, ChatResponse } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function ChatWithData() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ query: string; response: ChatResponse }>>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const result = await apiClient.chatWithData(query);
      setResponse(result);
      setHistory(prev => [...prev, { query, response: result }]);
      setQuery('');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to process query');
      console.error('Chat error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatSQL = (sql: string) => {
    // Simple SQL formatting
    return sql
      .replace(/\bSELECT\b/gi, '\nSELECT')
      .replace(/\bFROM\b/gi, '\nFROM')
      .replace(/\bWHERE\b/gi, '\nWHERE')
      .replace(/\bJOIN\b/gi, '\nJOIN')
      .replace(/\bGROUP BY\b/gi, '\nGROUP BY')
      .replace(/\bORDER BY\b/gi, '\nORDER BY')
      .trim();
  };

  const renderTable = (data: Record<string, unknown>[]) => {
    if (!data || data.length === 0) return null;

    const columns = Object.keys(data[0]);

    return (
      <div className="mt-4 rounded-md border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col}>{col}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, idx) => (
              <TableRow key={idx}>
                {columns.map((col) => (
                  <TableCell key={col}>
                    {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Chat with Data</CardTitle>
          <CardDescription>
            Ask natural language questions about your invoice and vendor data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g., What's the total spend in the last 90 days?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={loading}
                className="flex-1"
              />
              <Button type="submit" disabled={loading || !query.trim()}>
                {loading ? 'Processing...' : 'Ask'}
              </Button>
            </div>
          </form>

          {error && (
            <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {response && (
            <div className="mt-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold mb-2">Generated SQL:</h3>
                <pre className="p-4 bg-muted rounded-md overflow-auto text-sm">
                  <code>{formatSQL(response.sql)}</code>
                </pre>
              </div>

              {response.data && response.data.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">Results:</h3>
                  {renderTable(response.data)}
                </div>
              )}

              {response.data && response.data.length === 0 && (
                <div className="mt-4 p-4 bg-muted rounded-md">
                  <p className="text-sm text-muted-foreground">No results found</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Query History</CardTitle>
            <CardDescription>Previous queries and their results</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {history.slice().reverse().map((item, idx) => (
                <div key={idx} className="border-b pb-6 last:border-0 last:pb-0">
                  <div className="mb-2">
                    <p className="text-sm font-medium">Query:</p>
                    <p className="text-sm text-muted-foreground">{item.query}</p>
                  </div>
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">SQL:</p>
                    <pre className="p-3 bg-muted rounded-md overflow-auto text-xs">
                      <code>{formatSQL(item.response.sql)}</code>
                    </pre>
                  </div>
                  {item.response.data && item.response.data.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium mb-2">Results ({item.response.data.length} rows):</p>
                      {renderTable(item.response.data.slice(0, 5))}
                      {item.response.data.length > 5 && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Showing first 5 of {item.response.data.length} rows
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

