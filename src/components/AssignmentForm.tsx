'use client'

import { useState, useEffect } from 'react'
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
        const [assetsJson, usersJson] = await Promise.all([
          assetsResponse.json(),
          usersResponse.json()
        ])

        const assetsData = assetsJson.data?.assets || assetsJson.assets || assetsJson
        const usersData = usersJson.data?.users || usersJson.users || usersJson

        setAvailableAssets(Array.isArray(assetsData) ? assetsData : [])
        setActiveUsers(Array.isArray(usersData) ? usersData : [])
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
        const assignment =
          result.data ||
          result.assignment ||
          result

        setCreatedAssignment(assignment)
        setShowAccountabilityForm(true)
      } else {
        const message =
          result.error ||
          result.message ||
          result.data?.error ||
          'Failed to create assignment'
        setError(message)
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

  const DetailItem = ({
    label,
    value,
    variant = 'indigo',
  }: {
    label: string
    value: string
    variant?: 'indigo' | 'emerald'
  }) => {
    const palette =
      variant === 'emerald'
        ? {
            label: 'text-emerald-200/70',
            value: 'text-white',
          }
        : {
            label: 'text-indigo-200/70',
            value: 'text-white',
          }

    return (
      <div>
        <dt className={`text-xs ${palette.label}`}>{label}</dt>
        <dd className={`text-sm font-medium ${palette.value}`}>{value || '—'}</dd>
      </div>
    )
  }

  if (loadingData) {
    return (
      <div className="rounded-2xl border border-zinc-900 bg-zinc-950 p-8">
        <div className="flex items-center justify-center space-x-3 text-sm text-gray-400">
          <svg className="h-5 w-5 animate-spin text-indigo-400" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span>Loading available assets and users…</span>
        </div>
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
    <div className="rounded-2xl border border-zinc-900 bg-zinc-950 p-8 shadow-2xl">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
            <span className="text-lg">🔗</span>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Assign Asset</h2>
            <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Create a new handover</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-xs text-gray-400 transition-colors hover:border-indigo-500/40 hover:text-white"
        >
          Close
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {availableAssets.length === 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            No available assets found. All assets are currently assigned or unavailable.
          </div>
        )}

        {activeUsers.length === 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            No active users found. Please add users before creating assignments.
          </div>
        )}

        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-500">
                Select Asset *
              </label>
              <span className="text-xs text-gray-500">
                {availableAssets.length} available
              </span>
            </div>
            <select
              name="assetId"
              value={formData.assetId}
              onChange={handleChange}
              required
              disabled={availableAssets.length === 0}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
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
              <div className="mt-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-sm text-indigo-100">
                <div className="text-xs uppercase tracking-[0.2em] text-indigo-200/80">
                  Asset Details
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-2">
                  <DetailItem label="Tag" value={selectedAsset.assetTag} />
                  <DetailItem label="Category" value={selectedAsset.category} />
                  <DetailItem label="Name" value={selectedAsset.name} />
                  {selectedAsset.type && <DetailItem label="Type" value={selectedAsset.type} />}
                  {selectedAsset.brand && <DetailItem label="Brand" value={selectedAsset.brand} />}
                  {selectedAsset.model && <DetailItem label="Model" value={selectedAsset.model} />}
                  {selectedAsset.location && <DetailItem label="Location" value={selectedAsset.location} />}
                </dl>
              </div>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-500">
                Assign to User *
              </label>
              <span className="text-xs text-gray-500">
                {activeUsers.length} active users
              </span>
            </div>
            <select
              name="assigneeId"
              value={formData.assigneeId}
              onChange={handleChange}
              required
              disabled={activeUsers.length === 0}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Choose a user...</option>
              {activeUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name ? `${user.name} (${user.email})` : user.email} - {user.role}
                </option>
              ))}
            </select>

            {selectedUser && (
              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                <div className="text-xs uppercase tracking-[0.2em] text-emerald-200/80">
                  User Details
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-2">
                  <DetailItem variant="emerald" label="Name" value={selectedUser.name || 'Not specified'} />
                  <DetailItem variant="emerald" label="Email" value={selectedUser.email} />
                  <DetailItem variant="emerald" label="Role" value={selectedUser.role} />
                </dl>
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.3em] text-gray-500">
              Assignment Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:border-indigo-500 focus:outline-none"
              placeholder="Add any notes about this assignment..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:border-indigo-500/30 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || availableAssets.length === 0 || activeUsers.length === 0}
            className="inline-flex items-center rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-100 transition-colors hover:border-indigo-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? 'Creating…' : 'Assign Asset'}
          </button>
        </div>
      </form>
    </div>
  )
}
