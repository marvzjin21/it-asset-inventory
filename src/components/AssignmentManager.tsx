'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import AssignmentForm from './AssignmentForm'

interface Assignment {
  id: string
  startDate: string
  endDate?: string
  status: string
  notes?: string
  returnNotes?: string
  asset: {
    id: string
    assetTag: string
    name: string
    category: string
    status: string
  }
  assignee: {
    id: string
    name?: string
    email: string
  }
}

export default function AssignmentManager() {
  const { data: session } = useSession()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [returningAsset, setReturningAsset] = useState<string | null>(null)
  const [returnNotes, setReturnNotes] = useState('')

  useEffect(() => {
    fetchAssignments()
  }, [])

  const fetchAssignments = async () => {
    try {
      const response = await fetch('/api/assignments')
      if (response.ok) {
        const result = await response.json()
        // Handle paginated response
        const assignmentsData = result.data?.assignments || result.assignments || []; setAssignments(Array.isArray(assignmentsData) ? assignmentsData : [])
      }
    } catch (error) {
      console.error('Error fetching assignments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAssignmentSaved = () => {
    fetchAssignments()
    setShowForm(false)
  }

  const handleReturnAsset = async (assignmentId: string) => {
    try {
      const response = await fetch(`/api/assignments/${assignmentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'return',
          returnNotes
        }),
      })

      if (response.ok) {
        fetchAssignments()
        setReturningAsset(null)
        setReturnNotes('')
      }
    } catch (error) {
      console.error('Error returning asset:', error)
    }
  }

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = assignment.asset.assetTag.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         assignment.asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         assignment.assignee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         assignment.assignee.name?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = filterStatus === 'ALL' || assignment.status === filterStatus

    return matchesSearch && matchesStatus
  })

  if (showForm) {
    return (
      <AssignmentForm
        onCancel={() => setShowForm(false)}
        onSave={handleAssignmentSaved}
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
          <p className="text-gray-400 font-medium">Loading assignments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/60 rounded-3xl shadow-2xl">
      <div className="p-8 border-b border-zinc-800/60">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-black text-white tracking-tight">📋 Assignment Manager</h2>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-indigo-700 hover:via-indigo-600 hover:to-purple-700 font-bold transition-all duration-300 shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/70 hover:scale-105 flex items-center gap-2"
          >
            <span>✓</span>
            <span>Create Assignment</span>
          </button>
        </div>

        <div className="flex gap-4 mb-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search assignments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            />
          </div>
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            >
              <option value="ALL" className="bg-zinc-900">All Status</option>
              <option value="ACTIVE" className="bg-zinc-900">Active</option>
              <option value="RETURNED" className="bg-zinc-900">Returned</option>
              <option value="TERMINATED" className="bg-zinc-900">Terminated</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-zinc-800/40">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Asset
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Assigned To
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Start Date
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Notes
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40">
            {filteredAssignments.map((assignment) => (
              <tr key={assignment.id} className="hover:bg-zinc-800/30 transition-colors duration-200">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="font-bold text-white">
                      {assignment.asset.assetTag}
                    </div>
                    <div className="text-sm text-gray-400">
                      {assignment.asset.name} ({assignment.asset.category})
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="font-semibold text-white">
                      {assignment.assignee.name || 'No name set'}
                    </div>
                    <div className="text-sm text-gray-400">{assignment.assignee.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {new Date(assignment.startDate).toLocaleDateString()}
                  {assignment.endDate && (
                    <div className="text-xs text-gray-500">
                      Returned: {new Date(assignment.endDate).toLocaleDateString()}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                    assignment.status === 'ACTIVE' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                    assignment.status === 'RETURNED' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                    'bg-gray-500/20 text-gray-300 border border-gray-500/30'
                  }`}>
                    {assignment.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400 max-w-xs">
                  {assignment.notes && (
                    <div className="mb-1">
                      <strong className="text-gray-300">Assignment:</strong> {assignment.notes}
                    </div>
                  )}
                  {assignment.returnNotes && (
                    <div>
                      <strong className="text-gray-300">Return:</strong> {assignment.returnNotes}
                    </div>
                  )}
                  {!assignment.notes && !assignment.returnNotes && <span className="text-gray-600">-</span>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {assignment.status === 'ACTIVE' && (
                    <div>
                      {returningAsset === assignment.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={returnNotes}
                            onChange={(e) => setReturnNotes(e.target.value)}
                            placeholder="Return notes (optional)"
                            className="w-full px-3 py-2 text-sm bg-zinc-800/50 border border-zinc-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            rows={2}
                          />
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleReturnAsset(assignment.id)}
                              className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 font-semibold transition-all"
                            >
                              Confirm Return
                            </button>
                            <button
                              onClick={() => {
                                setReturningAsset(null)
                                setReturnNotes('')
                              }}
                              className="text-sm bg-zinc-700 text-white px-3 py-1.5 rounded-lg hover:bg-zinc-600 font-semibold transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setReturningAsset(assignment.id)}
                          className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors"
                        >
                          Return Asset
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredAssignments.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 font-medium">No assignments found matching your criteria.</p>
        </div>
      )}
    </div>
  )
}