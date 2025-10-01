'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import UserForm from './UserForm'

interface User {
  id: string
  email: string
  name?: string
  employeeId?: string
  department?: string
  role: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  manager?: {
    id: string
    name?: string
    email: string
  }
  _count: {
    createdAssets: number
    assignments: number
  }
}

export default function UserManagement() {
  const { data: session } = useSession()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRole, setFilterRole] = useState('ALL')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [filterDepartment, setFilterDepartment] = useState('ALL')

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const result = await response.json()
        // Handle paginated response
        const usersData = result.data?.users || result.users || []; setUsers(Array.isArray(usersData) ? usersData : [])
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUserSaved = () => {
    fetchUsers()
    setShowForm(false)
    setEditingUser(null)
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setShowForm(true)
  }

  const handleDeactivateUser = async (userId: string) => {
    if (!confirm('Are you sure you want to deactivate this user?')) {
      return
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchUsers()
      }
    } catch (error) {
      console.error('Error deactivating user:', error)
    }
  }

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.employeeId?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRole = filterRole === 'ALL' || user.role === filterRole
    const matchesStatus = filterStatus === 'ALL' ||
                         (filterStatus === 'ACTIVE' && user.isActive) ||
                         (filterStatus === 'INACTIVE' && !user.isActive)
    const matchesDepartment = filterDepartment === 'ALL' || user.department === filterDepartment

    return matchesSearch && matchesRole && matchesStatus && matchesDepartment
  })

  if (showForm) {
    return (
      <UserForm
        user={editingUser}
        onCancel={() => {
          setShowForm(false)
          setEditingUser(null)
        }}
        onSave={handleUserSaved}
      />
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <svg className="animate-spin h-10 w-10 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-400 font-medium">Loading users...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/60 rounded-3xl shadow-2xl">
      <div className="p-8 border-b border-zinc-800/60">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-black text-white tracking-tight">👥 User Management</h2>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-indigo-700 hover:via-indigo-600 hover:to-purple-700 font-bold transition-all duration-300 shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/70 hover:scale-105 flex items-center gap-2"
          >
            <span>+</span>
            <span>Add User</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            />
          </div>
          <div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            >
              <option value="ALL" className="bg-zinc-900">All Roles</option>
              <option value="USER" className="bg-zinc-900">User</option>
              <option value="IT_STAFF" className="bg-zinc-900">IT Staff</option>
              <option value="ADMIN" className="bg-zinc-900">Admin</option>
            </select>
          </div>
          <div>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            >
              <option value="ALL" className="bg-zinc-900">All Departments</option>
              <option value="IT" className="bg-zinc-900">IT</option>
              <option value="FINANCE" className="bg-zinc-900">Finance</option>
              <option value="HR" className="bg-zinc-900">HR</option>
              <option value="OPERATIONS" className="bg-zinc-900">Operations</option>
            </select>
          </div>
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            >
              <option value="ALL" className="bg-zinc-900">All Status</option>
              <option value="ACTIVE" className="bg-zinc-900">Active</option>
              <option value="INACTIVE" className="bg-zinc-900">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-zinc-800/40">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Employee Details
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Department
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Manager
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Assignments
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-zinc-800/30 transition-colors duration-200">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="font-bold text-white">
                      {user.name || 'No name set'}
                    </div>
                    <div className="text-sm text-gray-400">{user.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-white">
                    {user.employeeId ? (
                      <span className="font-medium">ID: {user.employeeId}</span>
                    ) : (
                      <span className="text-gray-500">No ID set</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {user.department ? (
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                      user.department === 'IT' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                      user.department === 'FINANCE' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                      user.department === 'HR' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                      'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                    }`}>
                      {user.department}
                    </span>
                  ) : (
                    <span className="text-gray-500">No department</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-white">
                    {user.manager ? (
                      <div>
                        <div className="font-semibold">{user.manager.name || 'No name'}</div>
                        <div className="text-xs text-gray-400">{user.manager.email}</div>
                      </div>
                    ) : (
                      <span className="text-gray-500">No manager</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                    user.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                    user.role === 'IT_STAFF' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                    'bg-green-500/20 text-green-300 border border-green-500/30'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                    user.isActive ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                  {user._count.assignments}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEditUser(user)}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors"
                    >
                      Edit
                    </button>
                    {user.isActive && user.id !== session?.user?.id && (
                      <button
                        onClick={() => handleDeactivateUser(user.id)}
                        className="text-red-400 hover:text-red-300 font-semibold transition-colors"
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 font-medium">No users found matching your criteria.</p>
        </div>
      )}
    </div>
  )
}