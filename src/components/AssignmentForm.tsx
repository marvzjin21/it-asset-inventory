'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import AccountabilityFormComponent from './AccountabilityFormComponent'

interface Asset {
  id: string
  assetTag: string
  name: string
  category: string
  type?: string
  brand?: string
  model?: string
  location?: string
}

interface User {
  id: string
  name?: string
  email: string
  role: string
}

interface AssignmentFormProps {
  onCancel: () => void
  onSave?: () => void
}

export default function AssignmentForm({ onCancel, onSave }: AssignmentFormProps) {
  const { data: session } = useSession()
  const [formData, setFormData] = useState({
    assetId: '',
    assigneeId: '',
    notes: '',
  })

  const [availableAssets, setAvailableAssets] = useState<Asset[]>([])
  const [activeUsers, setActiveUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loadingData, setLoadingData] = useState(true)
  const [showAccountabilityForm, setShowAccountabilityForm] = useState(false)
  const [createdAssignment, setCreatedAssignment] = useState<any>(null)

  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      const [assetsResponse, usersResponse] = await Promise.all([
        fetch('/api/assets/available'),
        fetch('/api/users/active')
      ])

      if (assetsResponse.ok && usersResponse.ok) {
        const [assets, users] = await Promise.all([
          assetsResponse.json(),
          usersResponse.json()
        ])

        setAvailableAssets(assets)
        setActiveUsers(users)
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
      const response = await fetch('/api/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (response.ok) {
        // Show accountability form after successful assignment
        setCreatedAssignment(data)
        setShowAccountabilityForm(true)
      } else {
        setError(result.error || result.data?.error || 'Failed to create assignment')
      }
    } catch (error) {
      console.error('Error creating assignment:', error)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const selectedAsset = availableAssets.find(asset => asset.id === formData.assetId)
  const selectedUser = activeUsers.find(user => user.id === formData.assigneeId)

  if (loadingData) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">Loading available assets and users...</div>
      </div>
    )
  }

  // Show accountability form after assignment creation
  if (showAccountabilityForm && createdAssignment) {
    return (
      <AccountabilityFormComponent
        formType="assignment"
        assetId={createdAssignment.asset.id}
        assetTag={createdAssignment.asset.assetTag}
        assetName={createdAssignment.asset.name}
        userId={createdAssignment.assignee.id}
        userName={createdAssignment.assignee.name || createdAssignment.assignee.email}
        onSuccess={() => {
          onSave?.()
          onCancel()
        }}
        onCancel={() => {
          // Skip accountability form
          onSave?.()
          onCancel()
        }}
      />
    )
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b">
        <h2 className="text-xl font-semibold">Assign Asset to User</h2>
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
              No available assets found. All assets are currently assigned or unavailable.
            </p>
          </div>
        )}

        {activeUsers.length === 0 && (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-700">
              No active users found. Please add users before creating assignments.
            </p>
          </div>
        )}

        <div className="space-y-6">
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500 disabled:bg-gray-100"
            >
              <option value="">Choose an available asset...</option>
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
                  {selectedAsset.type && <p><strong>Type:</strong> {selectedAsset.type}</p>}
                  {selectedAsset.brand && <p><strong>Brand:</strong> {selectedAsset.brand}</p>}
                  {selectedAsset.model && <p><strong>Model:</strong> {selectedAsset.model}</p>}
                  {selectedAsset.location && <p><strong>Location:</strong> {selectedAsset.location}</p>}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assign to User *
            </label>
            <select
              name="assigneeId"
              value={formData.assigneeId}
              onChange={handleChange}
              required
              disabled={activeUsers.length === 0}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500 disabled:bg-gray-100"
            >
              <option value="">Choose a user...</option>
              {activeUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name ? `${user.name} (${user.email})` : user.email} - {user.role}
                </option>
              ))}
            </select>

            {selectedUser && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
                <h4 className="font-medium text-green-900">User Details:</h4>
                <div className="text-sm text-green-700 mt-1">
                  <p><strong>Name:</strong> {selectedUser.name || 'Not specified'}</p>
                  <p><strong>Email:</strong> {selectedUser.email}</p>
                  <p><strong>Role:</strong> {selectedUser.role}</p>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assignment Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="Add any notes about this assignment..."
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
            disabled={loading || availableAssets.length === 0 || activeUsers.length === 0}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Creating Assignment...' : 'Assign Asset'}
          </button>
        </div>
      </form>
    </div>
  )
}