'use client';

import { useEffect, useState } from 'react';

interface DepreciationSummary {
  totalAssets: number;
  totalPurchaseValue: number;
  totalCurrentValue: number;
  totalDepreciation: number;
  depreciationPercentage: number;
  assetsNeedingReplacement: number;
}

export default function DepreciationWidget() {
  const [summary, setSummary] = useState<DepreciationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);

  const fetchSummary = async () => {
    try {
      const response = await fetch('/api/depreciation/summary');
      if (response.ok) {
        const result = await response.json();
        setSummary(data);
      }
    } catch (error) {
      console.error('Error fetching depreciation summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = async () => {
    if (calculating) return;

    setCalculating(true);
    try {
      const response = await fetch('/api/depreciation/calculate', {
        method: 'POST',
      });

      if (response.ok) {
        const result = await response.json();
        alert(
          `Depreciation calculated successfully!\n\nUpdated: ${result.updated}\nFailed: ${result.failed}`
        );
        // Refresh summary
        await fetchSummary();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error calculating depreciation:', error);
      alert('Failed to calculate depreciation');
    } finally {
      setCalculating(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Asset Depreciation</h3>
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Asset Depreciation</h3>
        <p className="text-gray-500">No data available</p>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Asset Depreciation</h3>
        <button
          onClick={handleCalculate}
          disabled={calculating}
          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {calculating ? 'Calculating...' : 'Calculate Now'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Total Assets */}
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-600">Total Assets</p>
          <p className="text-2xl font-bold text-gray-900">{summary.totalAssets}</p>
        </div>

        {/* Purchase Value */}
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-600">Purchase Value</p>
          <p className="text-2xl font-bold text-blue-600">
            {formatCurrency(summary.totalPurchaseValue)}
          </p>
        </div>

        {/* Current Value */}
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-600">Current Book Value</p>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(summary.totalCurrentValue)}
          </p>
        </div>

        {/* Total Depreciation */}
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-600">Total Depreciation</p>
          <p className="text-2xl font-bold text-red-600">
            {formatCurrency(summary.totalDepreciation)}
          </p>
        </div>
      </div>

      {/* Depreciation Percentage */}
      <div className="mt-4 border rounded-lg p-4 bg-gray-50">
        <div className="flex justify-between items-center mb-2">
          <p className="text-sm text-gray-600">Depreciation Rate</p>
          <p className="text-xl font-bold text-gray-900">
            {summary.depreciationPercentage.toFixed(2)}%
          </p>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-red-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${Math.min(summary.depreciationPercentage, 100)}%` }}
          />
        </div>
      </div>

      {/* Assets Needing Replacement */}
      {summary.assetsNeedingReplacement > 0 && (
        <div className="mt-4 border border-yellow-300 rounded-lg p-4 bg-yellow-50">
          <div className="flex items-center">
            <svg
              className="w-5 h-5 text-yellow-600 mr-2"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <p className="font-semibold text-yellow-800">
                {summary.assetsNeedingReplacement} Asset
                {summary.assetsNeedingReplacement !== 1 ? 's' : ''} Need Replacement
              </p>
              <p className="text-sm text-yellow-700">
                Assets depreciated by 80% or more
              </p>
            </div>
          </div>
          <a
            href="/api/depreciation/replacement-needed"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm text-yellow-800 hover:text-yellow-900 underline"
          >
            View Details →
          </a>
        </div>
      )}

      {/* Info */}
      <div className="mt-4 text-xs text-gray-500">
        <p>
          💡 Depreciation is calculated automatically. Click "Calculate Now" to update
          all asset values.
        </p>
      </div>
    </div>
  );
}
