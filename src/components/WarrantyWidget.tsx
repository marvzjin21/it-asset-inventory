'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

interface WarrantyAsset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  warrantyExpiration: string;
  createdBy: {
    name: string | null;
    email: string;
  };
}

interface WarrantyStatus {
  expired: {
    count: number;
    assets: WarrantyAsset[];
  };
  expiring: {
    count: number;
    days: number;
    assets: WarrantyAsset[];
  };
}

export default function WarrantyWidget() {
  const { data: session } = useSession();
  const [warrantyStatus, setWarrantyStatus] = useState<WarrantyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetchWarrantyStatus();
  }, []);

  const fetchWarrantyStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/warranty/status?days=30');
      if (response.ok) {
        const result = await response.json();
        setWarrantyStatus(data);
      }
    } catch (error) {
      console.error('Error fetching warranty status:', error);
    } finally {
      setLoading(false);
    }
  };

  const triggerWarrantyCheck = async () => {
    setChecking(true);
    try {
      const response = await fetch('/api/warranty/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ daysThreshold: 30 }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(
          `Warranty check completed!\nAssets checked: ${result.data?.assetsChecked || result.assetsChecked}\nNotifications created: ${result.data?.notificationsCreated || result.notificationsCreated}`
        );
        // Refresh warranty status after check
        fetchWarrantyStatus();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error triggering warranty check:', error);
      alert('Failed to trigger warranty check');
    } finally {
      setChecking(false);
    }
  };

  const getDaysUntilExpiration = (expirationDate: string) => {
    const today = new Date();
    const expiration = new Date(expirationDate);
    const diff = expiration.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-4">Warranty Status</h3>
        <div className="text-center text-gray-400 py-8">Loading warranty information...</div>
      </div>
    );
  }

  if (!warrantyStatus) {
    return null;
  }

  const isAuthorized = ['IT_STAFF', 'ADMIN'].includes(session?.user?.role || '');

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-white">Warranty Status</h3>
        {isAuthorized && (
          <button
            onClick={triggerWarrantyCheck}
            disabled={checking}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {checking ? 'Checking...' : 'Check Now'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Expired Warranties */}
        <div className="bg-red-900/30 border border-red-600 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-400 text-sm">Expired</p>
              <p className="text-3xl font-bold text-red-200">{warrantyStatus.expired.count}</p>
            </div>
            <svg
              className="w-12 h-12 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        </div>

        {/* Expiring Soon */}
        <div className="bg-yellow-900/30 border border-yellow-600 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-400 text-sm">Expiring (30d)</p>
              <p className="text-3xl font-bold text-yellow-200">{warrantyStatus.expiring.count}</p>
            </div>
            <svg
              className="w-12 h-12 text-yellow-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Asset Lists */}
      <div className="space-y-4">
        {/* Expired Assets */}
        {warrantyStatus.expired.count > 0 && (
          <div>
            <h4 className="text-sm font-medium text-red-400 mb-2">Expired Warranties</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {warrantyStatus.expired.assets.slice(0, 5).map((asset) => (
                <div
                  key={asset.id}
                  className="bg-gray-900 border border-red-700 rounded p-3 text-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-white">
                        {asset.name} ({asset.assetTag})
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        Expired: {new Date(asset.warrantyExpiration).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="px-2 py-1 bg-red-600 text-white text-xs rounded">
                      EXPIRED
                    </span>
                  </div>
                </div>
              ))}
              {warrantyStatus.expired.count > 5 && (
                <p className="text-center text-gray-500 text-xs">
                  + {warrantyStatus.expired.count - 5} more expired
                </p>
              )}
            </div>
          </div>
        )}

        {/* Expiring Soon Assets */}
        {warrantyStatus.expiring.count > 0 && (
          <div>
            <h4 className="text-sm font-medium text-yellow-400 mb-2">Expiring Within 30 Days</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {warrantyStatus.expiring.assets.slice(0, 5).map((asset) => {
                const daysLeft = getDaysUntilExpiration(asset.warrantyExpiration);
                return (
                  <div
                    key={asset.id}
                    className="bg-gray-900 border border-yellow-700 rounded p-3 text-sm"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-white">
                          {asset.name} ({asset.assetTag})
                        </p>
                        <p className="text-gray-400 text-xs mt-1">
                          Expires: {new Date(asset.warrantyExpiration).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="px-2 py-1 bg-yellow-600 text-white text-xs rounded">
                        {daysLeft}d left
                      </span>
                    </div>
                  </div>
                );
              })}
              {warrantyStatus.expiring.count > 5 && (
                <p className="text-center text-gray-500 text-xs">
                  + {warrantyStatus.expiring.count - 5} more expiring soon
                </p>
              )}
            </div>
          </div>
        )}

        {/* No Issues */}
        {warrantyStatus.expired.count === 0 && warrantyStatus.expiring.count === 0 && (
          <div className="text-center py-8">
            <svg
              className="w-16 h-16 text-green-500 mx-auto mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-gray-400">All warranties are in good standing!</p>
          </div>
        )}
      </div>
    </div>
  );
}
