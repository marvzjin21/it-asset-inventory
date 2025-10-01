'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface User {
  id: string
  email: string
  name?: string
  employeeId?: string
  department?: string
  role: string
  isActive: boolean
  managerId?: string
}

interface UserFormProps {
  user?: User
  onCancel: () => void
  onSave?: () => void
}

export default function UserForm({ user, onCancel, onSave }: UserFormProps) {
  const { data: session } = useSession()
  const [formData, setFormData] = useState({
    email: user?.email || '',
    name: user?.name || '',
    employeeId: user?.employeeId || '',
    department: user?.department || '',
    role: user?.role || 'USER',
    managerId: user?.managerId || '',
    isActive: user?.isActive !== undefined ? user.isActive : true,
  })

  const [availableManagers, setAvailableManagers] = useState<User[]>([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAvailableManagers()
  }, [])

  const fetchAvailableManagers = async () => {
    try {
      const response = await fetch('/api/users/managers')
      if (response.ok) {
        const managers = await response.json()
        setAvailableManagers(managers)
      }
    } catch (error) {
      console.error('Error fetching managers:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const url = user ? `/api/users/${user.id}` : '/api/users'
      const method = user ? 'PUT' : 'POST'

      // For editing, don't send email (can't be changed)
      const submitData = user ? {
        name: formData.name,
        employeeId: formData.employeeId || null,
        department: formData.department || null,
        role: formData.role,
        managerId: formData.managerId || null,
        isActive: formData.isActive
      } : {
        ...formData,
        employeeId: formData.employeeId || null,
        department: formData.department || null,
        managerId: formData.managerId || null
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      })

      const result = await response.json()

      if (response.ok) {
        onSave?.()
        onCancel()
      } else {
        setError(result.error || result.data?.error || 'Failed to save user')
      }
    } catch (error) {
      console.error('Error saving user:', error)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b">
        <h2 className="text-xl font-semibold">
          {user ? 'Edit User' : 'Add New User'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={!!user} // Can't change email for existing users
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                user ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              placeholder="user@company.com"
            />
            {user && (
              <p className="text-xs text-gray-500 mt-1">
                Email cannot be changed for existing users
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Employee ID
            </label>
            <input
              type="text"
              name="employeeId"
              value={formData.employeeId}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              placeholder="EMP001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Department
            </label>
            <select
              name="department"
              value={formData.department}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
            >
              <option value="">Select Department</option>
              <option value="IT">IT</option>
              <option value="FINANCE">Finance</option>
              <option value="HR">HR</option>
              <option value="OPERATIONS">Operations</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Manager
            </label>
            <select
              name="managerId"
              value={formData.managerId}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
            >
              <option value="">No Manager</option>
              {availableManagers
                .filter(manager => manager.id !== user?.id) // Can't be own manager
                .map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.name || manager.email} ({manager.department || 'No Dept'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role *
            </label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
            >
              <option value="USER">User</option>
              <option value="IT_STAFF">IT Staff</option>
              <option value="ADMIN">Administrator</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              <strong>User:</strong> View assigned assets only<br/>
              <strong>IT Staff:</strong> Manage assets and assignments<br/>
              <strong>Admin:</strong> Full system access including user management
            </p>
          </div>

          {user && (
            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Active User
                </span>
              </label>
              <p className="text-xs text-gray-500 mt-1">
                Inactive users cannot sign in to the system
              </p>
            </div>
          )}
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
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Saving...' : user ? 'Update User' : 'Create User'}
          </button>
        </div>
      </form>
    </div>
  )
}