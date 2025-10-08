'use client'

import { useState, useEffect } from 'react'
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
    <div className="relative rounded-3xl border border-zinc-900 bg-zinc-950 shadow-xl">
      <div className="border-b border-zinc-900 p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
              <span className="text-lg">📋</span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Assignment Manager</h2>
              <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Track asset handovers</p>
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-5 py-2.5 text-sm font-medium text-indigo-100 transition-colors hover:border-indigo-400 hover:text-white"
          >
            <span className="text-base">➕</span>
            <span>Create Assignment</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="🔍 Search by asset, tag, or assignee..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm text-white placeholder:text-gray-500 focus:border-indigo-500 focus:outline-none"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 transition-colors hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-gray-300">
            <span className="mr-2 text-xs uppercase tracking-[0.2em] text-gray-500">
              Status
            </span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-sm text-white focus:outline-none"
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
        <table className="w-full text-sm">
          <thead className="bg-zinc-900/60">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Asset
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Assigned To
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Start Date
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Notes
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-gray-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {filteredAssignments.map((assignment) => (
              <tr key={assignment.id} className="transition-colors hover:bg-zinc-900/50">
                <td className="px-6 py-4 align-top text-sm text-white">
                  <div className="font-semibold">{assignment.asset.assetTag}</div>
                  <div className="text-xs text-gray-400">
                    {assignment.asset.name} ({assignment.asset.category})
                  </div>
                </td>
                <td className="px-6 py-4 align-top text-sm">
                  <div className="font-medium text-white">
                    {assignment.assignee.name || 'No name set'}
                  </div>
                  <div className="text-xs text-gray-400">{assignment.assignee.email}</div>
                </td>
                <td className="px-6 py-4 align-top text-sm text-gray-300">
                  <div>{new Date(assignment.startDate).toLocaleDateString()}</div>
                  {assignment.endDate && (
                    <div className="text-xs text-gray-500">
                      Returned: {new Date(assignment.endDate).toLocaleDateString()}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 align-top">
                  <span className={`inline-flex items-center rounded-md border px-3 py-1 text-xs font-semibold ${
                    assignment.status === 'ACTIVE' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' :
                    assignment.status === 'RETURNED' ? 'border-sky-500/30 bg-sky-500/10 text-sky-200' :
                    'border-gray-500/30 bg-gray-500/10 text-gray-300'
                  }`}>
                    {assignment.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">
                  {assignment.notes && (
                    <div className="mb-1">
                      <span className="text-gray-300">Assignment:</span> {assignment.notes}
                    </div>
                  )}
                  {assignment.returnNotes && (
                    <div>
                      <span className="text-gray-300">Return:</span> {assignment.returnNotes}
                    </div>
                  )}
                  {!assignment.notes && !assignment.returnNotes && <span className="text-gray-600">—</span>}
                </td>
                <td className="px-6 py-4 text-sm">
                  {assignment.status === 'ACTIVE' && (
                    <div>
                      {returningAsset === assignment.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={returnNotes}
                            onChange={(e) => setReturnNotes(e.target.value)}
                            placeholder="Return notes (optional)"
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-indigo-500 focus:outline-none"
                            rows={2}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleReturnAsset(assignment.id)}
                              className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:border-emerald-400"
                            >
                              Confirm Return
                            </button>
                            <button
                              onClick={() => {
                                setReturningAsset(null)
                                setReturnNotes('')
                              }}
                              className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-gray-300 transition-colors hover:border-indigo-500/30 hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setReturningAsset(assignment.id)}
                          className="text-indigo-300 transition-colors hover:text-indigo-200"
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
        <div className="py-12 text-center text-sm text-gray-500">
          No assignments found matching your criteria.
        </div>
      )}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
          onClick={() => setShowForm(false)}
        >
          <div
            className="relative w-full max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <AssignmentForm
              onCancel={() => setShowForm(false)}
              onSave={handleAssignmentSaved}
            />
          </div>
        </div>
      )}
    </div>
  )
}
