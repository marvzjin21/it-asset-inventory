'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface Asset {
  id: string
  assetTag: string
  name: string
  category: string
  type?: string
  brand?: string
  model?: string
  status: string
  location?: string
}

interface User {
  id: string
  name?: string
  email: string
  role: string
}

interface RepairFormProps {
  onCancel: () => void
  onSave?: () => void
}

export default function RepairForm({ onCancel, onSave }: RepairFormProps) {
  const { data: session } = useSession()
  const [formData, setFormData] = useState({
    assetId: '',
    issueDescription: '',
    repairType: 'HARDWARE',
    priority: 'MEDIUM',
    vendor: '',
    estimatedCost: '',
    estimatedCompletion: '',
    assignedToId: '',
    notes: '',
  })

  const [availableAssets, setAvailableAssets] = useState<Asset[]>([])
  const [technicianUsers, setTechnicianUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loadingData, setLoadingData] = useState(true)

  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      const [assetsResponse, usersResponse] = await Promise.all([
        fetch('/api/assets/repairable'),
        fetch('/api/users/managers') // Reuse this for IT staff/admins
      ])

      if (assetsResponse.ok && usersResponse.ok) {
        const [assets, users] = await Promise.all([
          assetsResponse.json(),
          usersResponse.json()
        ])

        setAvailableAssets(assets)
        setTechnicianUsers(users)
      }
    } catch (error) {
      console.error('Error fetching dropdown data:', error)
      setError('Failed to load assets and users')
    } finally {
      setLoadingData(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/repairs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          estimatedCost: formData.estimatedCost ? parseFloat(formData.estimatedCost) : null,
          estimatedCompletion: formData.estimatedCompletion || null,
          assignedToId: formData.assignedToId || null
        }),
      })

      const result = await response.json()

      if (response.ok) {
        onSave?.()
        onCancel()
      } else {
        setError(result.error || result.data?.error || 'Failed to create repair request')
      }
    } catch (error) {
      console.error('Error creating repair:', error)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const selectedAsset = availableAssets.find(asset => asset.id === formData.assetId)
  const selectedTechnician = technicianUsers.find(user => user.id === formData.assignedToId)

  if (loadingData) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">Loading available assets and technicians...</div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b">
        <h2 className="text-xl font-semibold">Create Repair Request</h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {availableAssets.length === 0 && (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-700">
              No assets available for repair. All assets may be disposed or already in repair.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Asset *
            </label>
            <select
              name="assetId"
              value={formData.assetId}
              onChange={handleChange}
              required
              disabled={availableAssets.length === 0}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="">Choose an asset...</option>
              {availableAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.assetTag} - {asset.name} ({asset.category})
                  {asset.brand && ` - ${asset.brand}`}
                  {asset.model && ` ${asset.model}`}
                </option>
              ))}
            </select>

            {selectedAsset && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <h4 className="font-medium text-blue-900">Asset Details:</h4>
                <div className="text-sm text-blue-700 mt-1">
                  <p><strong>Tag:</strong> {selectedAsset.assetTag}</p>
                  <p><strong>Name:</strong> {selectedAsset.name}</p>
                  <p><strong>Category:</strong> {selectedAsset.category}</p>
                  <p><strong>Status:</strong> {selectedAsset.status}</p>
                  {selectedAsset.brand && <p><strong>Brand:</strong> {selectedAsset.brand}</p>}
                  {selectedAsset.model && <p><strong>Model:</strong> {selectedAsset.model}</p>}
                  {selectedAsset.location && <p><strong>Location:</strong> {selectedAsset.location}</p>}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Issue Description *
            </label>
            <textarea
              name="issueDescription"
              value={formData.issueDescription}
              onChange={handleChange}
              required
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="Describe the issue or repair needed..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Repair Type *
            </label>
            <select
              name="repairType"
              value={formData.repairType}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="HARDWARE">Hardware</option>
              <option value="SOFTWARE">Software</option>
              <option value="PREVENTIVE_MAINTENANCE">Preventive Maintenance</option>
              <option value="CALIBRATION">Calibration</option>
              <option value="CLEANING">Cleaning</option>
              <option value="UPGRADE">Upgrade</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Priority *
            </label>
            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vendor/Repair Company
            </label>
            <input
              type="text"
              name="vendor"
              value={formData.vendor}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="External vendor or repair company"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estimated Cost
            </label>
            <input
              type="number"
              name="estimatedCost"
              value={formData.estimatedCost}
              onChange={handleChange}
              step="0.01"
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estimated Completion Date
            </label>
            <input
              type="date"
              name="estimatedCompletion"
              value={formData.estimatedCompletion}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assign Technician
            </label>
            <select
              name="assignedToId"
              value={formData.assignedToId}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
            >
              <option value="">No assignment (Pending)</option>
              {technicianUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name ? `${user.name} (${user.email})` : user.email} - {user.role}
                </option>
              ))}
            </select>

            {selectedTechnician && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
                <h4 className="font-medium text-green-900">Assigned Technician:</h4>
                <div className="text-sm text-green-700 mt-1">
                  <p><strong>Name:</strong> {selectedTechnician.name || 'Not specified'}</p>
                  <p><strong>Email:</strong> {selectedTechnician.email}</p>
                  <p><strong>Role:</strong> {selectedTechnician.role}</p>
                </div>
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="Any additional notes or special instructions..."
            />
          </div>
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
            disabled={loading || availableAssets.length === 0}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Creating Repair Request...' : 'Create Repair Request'}
          </button>
        </div>
      </form>
    </div>
  )
}