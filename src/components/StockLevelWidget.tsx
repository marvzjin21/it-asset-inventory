'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

interface StockLevel {
  category: string;
  available: number;
  total: number;
  assigned: number;
  threshold: number;
  status: 'GOOD' | 'LOW' | 'CRITICAL' | 'OUT_OF_STOCK';
}

interface StockData {
  stockLevels: StockLevel[];
  summary: {
    total: number;
    good: number;
    low: number;
    critical: number;
    outOfStock: number;
  };
}

export default function StockLevelWidget() {
  const { data: session } = useSession();
  const [stockData, setStockData] = useState<StockData | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [filter, setFilter] = useState<'all' | 'low' | 'critical'>('all');

  useEffect(() => {
    fetchStockLevels();
  }, [filter]);

  const fetchStockLevels = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/stock?filter=${filter}`);
      if (response.ok) {
        const result = await response.json();
        const stockData = result.data || result; setStockData(stockData);
      }
    } catch (error) {
      console.error('Error fetching stock levels:', error);
    } finally {
      setLoading(false);
    }
  };

  const triggerStockCheck = async () => {
    setChecking(true);
    try {
      const response = await fetch('/api/stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        alert(
          `Stock check completed!\nLow stock categories: ${result.data?.lowStockCategories || result.lowStockCategories?.length || 0}\nNotifications created: ${result.data?.notificationsCreated || result.notificationsCreated}`
        );
        fetchStockLevels();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error triggering stock check:', error);
      alert('Failed to trigger stock check');
    } finally {
      setChecking(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'GOOD':
        return 'border-green-600 bg-green-900/30';
      case 'LOW':
        return 'border-yellow-600 bg-yellow-900/30';
      case 'CRITICAL':
        return 'border-orange-600 bg-orange-900/30';
      case 'OUT_OF_STOCK':
        return 'border-red-600 bg-red-900/30';
      default:
        return 'border-gray-600 bg-gray-900/30';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'GOOD':
        return 'bg-green-600 text-white';
      case 'LOW':
        return 'bg-yellow-600 text-white';
      case 'CRITICAL':
        return 'bg-orange-600 text-white';
      case 'OUT_OF_STOCK':
        return 'bg-red-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-4">Stock Levels</h3>
        <div className="text-center text-gray-400 py-8">Loading stock information...</div>
      </div>
    );
  }

  if (!stockData) {
    return null;
  }

  const isAuthorized = ['IT_STAFF', 'ADMIN'].includes(session?.user?.role || '');

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-white">Stock Levels</h3>
        {isAuthorized && (
          <button
            onClick={triggerStockCheck}
            disabled={checking}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {checking ? 'Checking...' : 'Check Now'}
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-4 gap-2 mb-6">
        <div className="bg-green-900/30 border border-green-600 rounded p-3">
          <p className="text-green-400 text-xs">Good</p>
          <p className="text-2xl font-bold text-green-200">{stockData.summary.good}</p>
        </div>
        <div className="bg-yellow-900/30 border border-yellow-600 rounded p-3">
          <p className="text-yellow-400 text-xs">Low</p>
          <p className="text-2xl font-bold text-yellow-200">{stockData.summary.low}</p>
        </div>
        <div className="bg-orange-900/30 border border-orange-600 rounded p-3">
          <p className="text-orange-400 text-xs">Critical</p>
          <p className="text-2xl font-bold text-orange-200">{stockData.summary.critical}</p>
        </div>
        <div className="bg-red-900/30 border border-red-600 rounded p-3">
          <p className="text-red-400 text-xs">Out</p>
          <p className="text-2xl font-bold text-red-200">{stockData.summary.outOfStock}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1 rounded text-sm ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('low')}
          className={`px-3 py-1 rounded text-sm ${
            filter === 'low'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          Low/Critical
        </button>
        <button
          onClick={() => setFilter('critical')}
          className={`px-3 py-1 rounded text-sm ${
            filter === 'critical'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          Critical/Out
        </button>
      </div>

      {/* Stock Levels List */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {stockData.stockLevels.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400">No stock issues found!</p>
          </div>
        ) : (
          stockData.stockLevels.map((stock) => (
            <div
              key={stock.category}
              className={`border rounded-lg p-4 ${getStatusColor(stock.status)}`}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h4 className="font-medium text-white">{stock.category}</h4>
                  <div className="flex gap-4 mt-2 text-sm">
                    <div>
                      <p className="text-gray-400 text-xs">Available</p>
                      <p className="text-white font-medium">{stock.available}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Assigned</p>
                      <p className="text-white font-medium">{stock.assigned}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Total</p>
                      <p className="text-white font-medium">{stock.total}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Threshold</p>
                      <p className="text-white font-medium">{stock.threshold}</p>
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(stock.status)}`}>
                  {stock.status.replace('_', ' ')}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-3">
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      stock.status === 'GOOD'
                        ? 'bg-green-500'
                        : stock.status === 'LOW'
                        ? 'bg-yellow-500'
                        : stock.status === 'CRITICAL'
                        ? 'bg-orange-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min((stock.available / stock.threshold) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {stock.available} / {stock.threshold} (
                  {Math.round((stock.available / stock.threshold) * 100)}%)
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
