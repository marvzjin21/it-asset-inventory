'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import DisposalForm from '@/components/DisposalForm'
import DisposalList from '@/components/DisposalList'

export default function DisposalsPage() {
  const { data: session } = useSession()
  const [showForm, setShowForm] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleSuccess = () => {
    setRefreshKey(prev => prev + 1)
  }

  const canDispose = session?.user?.role === 'IT_STAFF' || session?.user?.role === 'ADMIN'

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Asset Disposals</h1>
              <p className="mt-2 text-sm text-gray-600">
                Manage and track disposed assets. Only IT Staff and Admins can dispose assets.
              </p>
            </div>
            {canDispose && !showForm && (
              <button
                onClick={() => setShowForm(true)}
                className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
              >
                + Dispose Assets
              </button>
            )}
          </div>
        </div>

        {/* Permission Check */}
        {!canDispose && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-800">
              You don't have permission to dispose assets. Only IT Staff and Admins can perform this action.
            </p>
          </div>
        )}

        {/* Disposal Form */}
        {showForm && canDispose && (
          <div className="mb-8">
            <DisposalForm
              onCancel={() => setShowForm(false)}
              onSuccess={handleSuccess}
            />
          </div>
        )}

        {/* Disposal List */}
        <DisposalList key={refreshKey} />
      </div>
    </div>
  )
}