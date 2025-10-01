'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

interface Assignment {
  id: string;
  endDate: string | null;
  asset: {
    id: string;
    assetTag: string;
    name: string;
    category: string;
  };
  assignee: {
    id: string;
    name: string | null;
    email: string;
  };
}

interface AssignmentStatus {
  expiring: {
    count: number;
    days: number;
    assignments: Assignment[];
  };
  overdue: {
    count: number;
    assignments: Assignment[];
  };
}

export default function AssignmentExpirationWidget() {
  const { data: session } = useSession();
  const [status, setStatus] = useState<AssignmentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/assignments/check?days=7');
      if (response.ok) {
        const result = await response.json();
        setStatus(data);
      }
    } catch (error) {
      console.error('Error fetching assignment status:', error);
    } finally {
      setLoading(false);
    }
  };

  const triggerCheck = async () => {
    setChecking(true);
    try {
      const response = await fetch('/api/assignments/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ daysThreshold: 7 }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(
          `Assignment check completed!\nAssignments checked: ${result.data?.assignmentsChecked || result.assignmentsChecked}\nNotifications created: ${result.data?.notificationsCreated || result.notificationsCreated}`
        );
        fetchStatus();
      } else {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error triggering assignment check:', error);
      alert('Failed to trigger assignment check');
    } finally {
      setChecking(false);
    }
  };

  const getDaysUntilExpiry = (endDate: string) => {
    const today = new Date();
    const expiry = new Date(endDate);
    const diff = expiry.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const getDaysOverdue = (endDate: string) => {
    const today = new Date();
    const expiry = new Date(endDate);
    const diff = today.getTime() - expiry.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-4">Assignment Status</h3>
        <div className="text-center text-gray-400 py-8">Loading assignment information...</div>
      </div>
    );
  }

  if (!status) {
    return null;
  }

  const isAuthorized = ['IT_STAFF', 'ADMIN'].includes(session?.user?.role || '');

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-white">Assignment Status</h3>
        {isAuthorized && (
          <button
            onClick={triggerCheck}
            disabled={checking}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {checking ? 'Checking...' : 'Check Now'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Expiring Soon */}
        <div className="bg-yellow-900/30 border border-yellow-600 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-400 text-sm">Expiring (7d)</p>
              <p className="text-3xl font-bold text-yellow-200">{status.expiring.count}</p>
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

        {/* Overdue */}
        <div className="bg-red-900/30 border border-red-600 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-400 text-sm">Overdue</p>
              <p className="text-3xl font-bold text-red-200">{status.overdue.count}</p>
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
      </div>

      {/* Assignment Lists */}
      <div className="space-y-4">
        {/* Overdue Assignments */}
        {status.overdue.count > 0 && (
          <div>
            <h4 className="text-sm font-medium text-red-400 mb-2">Overdue Assignments</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {status.overdue.assignments.slice(0, 5).map((assignment) => {
                const daysOverdue = assignment.endDate ? getDaysOverdue(assignment.endDate) : 0;
                return (
                  <div
                    key={assignment.id}
                    className="bg-gray-900 border border-red-700 rounded p-3 text-sm"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-white">
                          {assignment.asset.name} ({assignment.asset.assetTag})
                        </p>
                        <p className="text-gray-400 text-xs mt-1">
                          Assignee: {assignment.assignee.name || assignment.assignee.email}
                        </p>
                      </div>
                      <span className="px-2 py-1 bg-red-600 text-white text-xs rounded">
                        {daysOverdue}d overdue
                      </span>
                    </div>
                  </div>
                );
              })}
              {status.overdue.count > 5 && (
                <p className="text-center text-gray-500 text-xs">
                  + {status.overdue.count - 5} more overdue
                </p>
              )}
            </div>
          </div>
        )}

        {/* Expiring Soon */}
        {status.expiring.count > 0 && (
          <div>
            <h4 className="text-sm font-medium text-yellow-400 mb-2">Expiring Within 7 Days</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {status.expiring.assignments.slice(0, 5).map((assignment) => {
                const daysLeft = assignment.endDate ? getDaysUntilExpiry(assignment.endDate) : 0;
                return (
                  <div
                    key={assignment.id}
                    className="bg-gray-900 border border-yellow-700 rounded p-3 text-sm"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-white">
                          {assignment.asset.name} ({assignment.asset.assetTag})
                        </p>
                        <p className="text-gray-400 text-xs mt-1">
                          Assignee: {assignment.assignee.name || assignment.assignee.email}
                        </p>
                      </div>
                      <span className="px-2 py-1 bg-yellow-600 text-white text-xs rounded">
                        {daysLeft}d left
                      </span>
                    </div>
                  </div>
                );
              })}
              {status.expiring.count > 5 && (
                <p className="text-center text-gray-500 text-xs">
                  + {status.expiring.count - 5} more expiring soon
                </p>
              )}
            </div>
          </div>
        )}

        {/* No Issues */}
        {status.expiring.count === 0 && status.overdue.count === 0 && (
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
            <p className="text-gray-400">All assignments are in good standing!</p>
          </div>
        )}
      </div>
    </div>
  );
}
