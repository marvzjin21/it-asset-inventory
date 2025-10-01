'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface DisposalFormProps {
  onCancel: () => void
  onSuccess?: () => void
}

interface Asset {
  id: string
  assetTag: string
  name: string
  category: string
  brand?: string
  model?: string
  status: string
}

export default function DisposalForm({ onCancel, onSuccess }: DisposalFormProps) {
  const { data: session } = useSession()
  const [availableAssets, setAvailableAssets] = useState<Asset[]>([])
  const [selectedAssets, setSelectedAssets] = useState<string[]>([])
  const [formData, setFormData] = useState({
    method: 'RECYCLED',
    reason: 'OBSOLETE',
    notes: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAvailableAssets()
  }, [])

  const fetchAvailableAssets = async () => {
    try {
      const response = await fetch('/api/assets')
      if (response.ok) {
        const assets = await response.json()
        // Filter only AVAILABLE assets (not assigned, in repair, or disposed)
        const disposableAssets = assets.filter((asset: Asset) => asset.status === 'AVAILABLE')
        setAvailableAssets(disposableAssets)
      }
    } catch (error) {
      console.error('Error fetching assets:', error)
    }
  }

  const handleAssetToggle = (assetId: string) => {
    setSelectedAssets(prev =>
      prev.includes(assetId)
        ? prev.filter(id => id !== assetId)
        : [...prev, assetId]
    )
  }

  const handleSelectAll = () => {
    if (selectedAssets.length === availableAssets.length) {
      setSelectedAssets([])
    } else {
      setSelectedAssets(availableAssets.map(a => a.id))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (selectedAssets.length === 0) {
      setError('Please select at least one asset to dispose')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/disposals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          assetIds: selectedAssets,
          ...formData,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        onSuccess?.()
        onCancel()
      } else {
        setError(result.error || result.data?.error || 'Failed to dispose assets')
      }
    } catch (error) {
      console.error('Error disposing assets:', error)
      setError('An error occurred while disposing assets')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b">
        <h2 className="text-xl font-semibold">Dispose Assets</h2>
        <p className="text-sm text-gray-600 mt-1">
          Select one or multiple assets to dispose. Only available assets can be disposed.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Asset Selection */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-medium text-gray-700">
              Select Assets to Dispose *
            </label>
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {selectedAssets.length === availableAssets.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          <div className="border border-gray-300 rounded-md max-h-80 overflow-y-auto">
            {availableAssets.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No available assets to dispose
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {availableAssets.map(asset => (
                  <label
                    key={asset.id}
                    className="flex items-center p-3 hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedAssets.includes(asset.id)}
                      onChange={() => handleAssetToggle(asset.id)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <div className="ml-3 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">{asset.assetTag}</span>
                        <span className="text-xs text-gray-500 uppercase">{asset.category}</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {asset.name}
                        {(asset.brand || asset.model) && (
                          <span className="text-gray-500">
                            {' '}• {[asset.brand, asset.model].filter(Boolean).join(' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {selectedAssets.length > 0 && (
            <p className="mt-2 text-sm text-gray-600">
              {selectedAssets.length} asset(s) selected
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Disposal Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Disposal Method *
            </label>
            <select
              name="method"
              value={formData.method}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="SOLD">Sold</option>
              <option value="DONATED">Donated</option>
              <option value="RECYCLED">Recycled</option>
              <option value="DESTROYED">Destroyed</option>
              <option value="TRANSFERRED">Transferred</option>
            </select>
          </div>

          {/* Disposal Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Disposal Reason *
            </label>
            <select
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="END_OF_LIFE">End of Life</option>
              <option value="DAMAGED_BEYOND_REPAIR">Damaged Beyond Repair</option>
              <option value="OBSOLETE">Obsolete</option>
              <option value="SECURITY_RISK">Security Risk</option>
              <option value="POLICY_VIOLATION">Policy Violation</option>
            </select>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notes
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            rows={4}
            placeholder="Additional information about the disposal..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
          />
        </div>

        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || selectedAssets.length === 0}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : `Dispose ${selectedAssets.length} Asset(s)`}
          </button>
        </div>
      </form>
    </div>
  )
}