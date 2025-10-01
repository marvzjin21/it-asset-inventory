'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import RepairForm from './RepairForm'

interface Repair {
  id: string
  issueDescription: string
  repairType: string
  priority: string
  vendor?: string
  estimatedCost?: number
  actualCost?: number
  startDate: string
  estimatedCompletion?: string
  completionDate?: string
  status: string
  warranty?: string
  notes?: string
  repairNotes?: string
  asset: {
    id: string
    assetTag: string
    name: string
    category: string
    status: string
  }
  reportedBy: {
    id: string
    name?: string
    email: string
  }
  assignedTo?: {
    id: string
    name?: string
    email: string
  }
}

export default function RepairManager() {
  const { data: session } = useSession()
  const [repairs, setRepairs] = useState<Repair[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [filterPriority, setFilterPriority] = useState('ALL')
  const [updatingRepair, setUpdatingRepair] = useState<string | null>(null)

  useEffect(() => {
    fetchRepairs()
  }, [])

  const fetchRepairs = async () => {
    try {
      const response = await fetch('/api/repairs')
      if (response.ok) {
        const result = await response.json()
        // Handle paginated response
        const repairsData = result.data?.repairs || result.repairs || []; setRepairs(Array.isArray(repairsData) ? repairsData : [])
      }
    } catch (error) {
      console.error('Error fetching repairs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRepairSaved = () => {
    fetchRepairs()
    setShowForm(false)
  }

  const handleStatusUpdate = async (repairId: string, newStatus: string) => {
    setUpdatingRepair(repairId)
    try {
      const response = await fetch(`/api/repairs/${repairId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          ...(newStatus === 'COMPLETED' && { completionDate: new Date().toISOString() })
        }),
      })

      if (response.ok) {
        fetchRepairs()
      }
    } catch (error) {
      console.error('Error updating repair status:', error)
    } finally {
      setUpdatingRepair(null)
    }
  }

  const handleCostUpdate = async (repairId: string, actualCost: string) => {
    try {
      const response = await fetch(`/api/repairs/${repairId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actualCost: actualCost ? parseFloat(actualCost) : null
        }),
      })

      if (response.ok) {
        fetchRepairs()
      }
    } catch (error) {
      console.error('Error updating repair cost:', error)
    }
  }

  const filteredRepairs = repairs.filter(repair => {
    const matchesSearch = repair.asset.assetTag.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         repair.asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         repair.issueDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         repair.vendor?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = filterStatus === 'ALL' || repair.status === filterStatus
    const matchesPriority = filterPriority === 'ALL' || repair.priority === filterPriority

    return matchesSearch && matchesStatus && matchesPriority
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
      case 'IN_PROGRESS': return 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
      case 'WAITING_PARTS': return 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
      case 'WAITING_APPROVAL': return 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
      case 'COMPLETED': return 'bg-green-500/20 text-green-300 border border-green-500/30'
      case 'CANCELLED': return 'bg-red-500/20 text-red-300 border border-red-500/30'
      default: return 'bg-gray-500/20 text-gray-300 border border-gray-500/30'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'bg-green-500/20 text-green-300 border border-green-500/30'
      case 'MEDIUM': return 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
      case 'HIGH': return 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
      case 'URGENT': return 'bg-red-500/20 text-red-300 border border-red-500/30'
      default: return 'bg-gray-500/20 text-gray-300 border border-gray-500/30'
    }
  }

  if (showForm) {
    return (
      <RepairForm
        onCancel={() => setShowForm(false)}
        onSave={handleRepairSaved}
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
          <p className="text-gray-400 font-medium">Loading repairs...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/60 rounded-3xl shadow-2xl">
      <div className="p-8 border-b border-zinc-800/60">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-black text-white tracking-tight">🔧 Repair Management</h2>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-indigo-700 hover:via-indigo-600 hover:to-purple-700 font-bold transition-all duration-300 shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/70 hover:scale-105 flex items-center gap-2"
          >
            <span>+</span>
            <span>Create Repair Request</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <input
              type="text"
              placeholder="Search repairs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            />
          </div>
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            >
              <option value="ALL" className="bg-zinc-900">All Status</option>
              <option value="PENDING" className="bg-zinc-900">Pending</option>
              <option value="IN_PROGRESS" className="bg-zinc-900">In Progress</option>
              <option value="WAITING_PARTS" className="bg-zinc-900">Waiting Parts</option>
              <option value="WAITING_APPROVAL" className="bg-zinc-900">Waiting Approval</option>
              <option value="COMPLETED" className="bg-zinc-900">Completed</option>
              <option value="CANCELLED" className="bg-zinc-900">Cancelled</option>
            </select>
          </div>
          <div>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
            >
              <option value="ALL" className="bg-zinc-900">All Priorities</option>
              <option value="LOW" className="bg-zinc-900">Low</option>
              <option value="MEDIUM" className="bg-zinc-900">Medium</option>
              <option value="HIGH" className="bg-zinc-900">High</option>
              <option value="URGENT" className="bg-zinc-900">Urgent</option>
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
                Issue
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Type & Priority
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Assigned To
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Cost
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Dates
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40">
            {filteredRepairs.map((repair) => (
              <tr key={repair.id} className="hover:bg-zinc-800/30 transition-colors duration-200">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="font-bold text-white">
                      {repair.asset.assetTag}
                    </div>
                    <div className="text-sm text-gray-400">
                      {repair.asset.name} ({repair.asset.category})
                    </div>
                    {repair.vendor && (
                      <div className="text-xs text-gray-500">
                        Vendor: {repair.vendor}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-white max-w-xs">
                    {repair.issueDescription}
                  </div>
                  {repair.notes && (
                    <div className="text-xs text-gray-400 mt-1">
                      Notes: {repair.notes}
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="mb-1">
                    <span className="inline-flex px-3 py-1 text-xs font-bold rounded-full bg-zinc-700/50 text-gray-300 border border-zinc-600/30">
                      {repair.repairType.replace('_', ' ')}
                    </span>
                  </div>
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${getPriorityColor(repair.priority)}`}>
                    {repair.priority}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(repair.status)}`}>
                    {repair.status.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {repair.assignedTo ? (
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {repair.assignedTo.name || 'No name'}
                      </div>
                      <div className="text-xs text-gray-400">{repair.assignedTo.email}</div>
                    </div>
                  ) : (
                    <span className="text-gray-500 text-sm">Unassigned</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <div>
                    {repair.estimatedCost && (
                      <div className="text-gray-400">
                        Est: ${repair.estimatedCost.toFixed(2)}
                      </div>
                    )}
                    {repair.actualCost ? (
                      <div className="text-white font-medium">
                        Actual: ${repair.actualCost.toFixed(2)}
                      </div>
                    ) : repair.status !== 'PENDING' && (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Actual cost"
                        className="w-24 px-3 py-2 text-xs bg-zinc-800/50 border border-zinc-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        onBlur={(e) => {
                          if (e.target.value) {
                            handleCostUpdate(repair.id, e.target.value)
                          }
                        }}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            const target = e.target as HTMLInputElement
                            if (target.value) {
                              handleCostUpdate(repair.id, target.value)
                            }
                          }
                        }}
                      />
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  <div>
                    <div>Started: {new Date(repair.startDate).toLocaleDateString()}</div>
                    {repair.estimatedCompletion && (
                      <div>Est. Complete: {new Date(repair.estimatedCompletion).toLocaleDateString()}</div>
                    )}
                    {repair.completionDate && (
                      <div className="text-green-400">
                        Completed: {new Date(repair.completionDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {repair.status !== 'COMPLETED' && repair.status !== 'CANCELLED' && (
                    <div className="space-y-1">
                      {repair.status === 'PENDING' && (
                        <button
                          onClick={() => handleStatusUpdate(repair.id, 'IN_PROGRESS')}
                          disabled={updatingRepair === repair.id}
                          className="text-indigo-400 hover:text-indigo-300 text-xs block font-semibold transition-colors"
                        >
                          Start Repair
                        </button>
                      )}
                      {repair.status === 'IN_PROGRESS' && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(repair.id, 'WAITING_PARTS')}
                            disabled={updatingRepair === repair.id}
                            className="text-orange-400 hover:text-orange-300 text-xs block font-semibold transition-colors"
                          >
                            Wait for Parts
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(repair.id, 'COMPLETED')}
                            disabled={updatingRepair === repair.id}
                            className="text-green-400 hover:text-green-300 text-xs block font-semibold transition-colors"
                          >
                            Complete
                          </button>
                        </>
                      )}
                      {(repair.status === 'WAITING_PARTS' || repair.status === 'WAITING_APPROVAL') && (
                        <button
                          onClick={() => handleStatusUpdate(repair.id, 'IN_PROGRESS')}
                          disabled={updatingRepair === repair.id}
                          className="text-indigo-400 hover:text-indigo-300 text-xs block font-semibold transition-colors"
                        >
                          Resume
                        </button>
                      )}
                      <button
                        onClick={() => handleStatusUpdate(repair.id, 'CANCELLED')}
                        disabled={updatingRepair === repair.id}
                        className="text-red-400 hover:text-red-300 text-xs block font-semibold transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredRepairs.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 font-medium">No repairs found matching your criteria.</p>
        </div>
      )}
    </div>
  )
}