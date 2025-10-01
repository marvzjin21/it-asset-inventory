'use client';

import { useEffect, useState } from 'react';

interface Asset {
  id: string;
  assetTag: string;
  name: string;
  purchasePrice: number;
  currentBookValue: number;
  depreciationPercentage: number;
  yearsOld: number;
}

export default function DepreciationReport() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [threshold, setThreshold] = useState(0.8);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/depreciation/replacement-needed?threshold=${threshold}`
      );
      if (response.ok) {
        const result = await response.json();
        // API returns {data: {assets: []}, message: ...}
        const assetsData = result.data?.assets || result.assets || [];
        setAssets(Array.isArray(assetsData) ? assetsData : []);
      }
    } catch (error) {
      console.error('Error fetching assets needing replacement:', error);
      setAssets([]); // Ensure assets is always an array
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [threshold]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Depreciation Report</h2>
          <p className="text-gray-600">Assets needing replacement consideration</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Threshold:</label>
          <select
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="px-3 py-2 border rounded"
          >
            <option value="0.5">50%</option>
            <option value="0.6">60%</option>
            <option value="0.7">70%</option>
            <option value="0.8">80%</option>
            <option value="0.9">90%</option>
            <option value="1.0">100%</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Loading...</p>
        </div>
      ) : assets.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">
            No assets found with depreciation above {(threshold * 100).toFixed(0)}%
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Asset Tag
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Age (Years)
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Purchase Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Depreciation
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {assets.map((asset) => (
                <tr key={asset.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {asset.assetTag}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {asset.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {asset.yearsOld.toFixed(1)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(asset.purchasePrice)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(asset.currentBookValue)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span
                        className={`text-sm font-semibold ${
                          asset.depreciationPercentage >= 0.9
                            ? 'text-red-600'
                            : asset.depreciationPercentage >= 0.7
                            ? 'text-orange-600'
                            : 'text-yellow-600'
                        }`}
                      >
                        {(asset.depreciationPercentage * 100).toFixed(1)}%
                      </span>
                      <div className="ml-2 w-20 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            asset.depreciationPercentage >= 0.9
                              ? 'bg-red-600'
                              : asset.depreciationPercentage >= 0.7
                              ? 'bg-orange-600'
                              : 'bg-yellow-600'
                          }`}
                          style={{
                            width: `${Math.min(asset.depreciationPercentage * 100, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        asset.depreciationPercentage >= 0.95
                          ? 'bg-red-100 text-red-800'
                          : asset.depreciationPercentage >= 0.8
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {asset.depreciationPercentage >= 0.95
                        ? 'Replace Now'
                        : asset.depreciationPercentage >= 0.8
                        ? 'Plan Replacement'
                        : 'Monitor'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Summary */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Summary</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-blue-700">Total Assets</p>
                <p className="text-2xl font-bold text-blue-900">{assets.length}</p>
              </div>
              <div>
                <p className="text-blue-700">Total Purchase Value</p>
                <p className="text-2xl font-bold text-blue-900">
                  {formatCurrency(
                    assets.reduce((sum, a) => sum + a.purchasePrice, 0)
                  )}
                </p>
              </div>
              <div>
                <p className="text-blue-700">Total Current Value</p>
                <p className="text-2xl font-bold text-blue-900">
                  {formatCurrency(
                    assets.reduce((sum, a) => sum + a.currentBookValue, 0)
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
