'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import DisposalForm from './DisposalForm'
import DisposalList from './DisposalList'

export default function DisposalManager() {
  const { data: session } = useSession()
  const [showForm, setShowForm] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleSuccess = () => {
    setRefreshKey(prev => prev + 1)
    setShowForm(false)
  }

  const canDispose = session?.user?.role === 'IT_STAFF' || session?.user?.role === 'ADMIN'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Asset Disposals</h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage and track disposed assets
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

      {/* Permission Check */}
      {!canDispose && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-sm text-yellow-800">
            You don't have permission to dispose assets. Only IT Staff and Admins can perform this action.
          </p>
        </div>
      )}

      {/* Disposal Form */}
      {showForm && canDispose && (
        <div className="mb-6">
          <DisposalForm
            onCancel={() => setShowForm(false)}
            onSuccess={handleSuccess}
          />
        </div>
      )}

      {/* Disposal List */}
      <DisposalList key={refreshKey} />
    </div>
  )
}