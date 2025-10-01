'use client'

import { useState, useEffect } from 'react'

interface Disposal {
  id: string
  method: string
  reason: string
  disposalDate: string
  notes?: string
  asset: {
    assetTag: string
    name: string
    category: string
    brand?: string
    model?: string
  }
  disposedBy: {
    name: string
    email: string
  }
}

export default function DisposalList() {
  const [disposals, setDisposals] = useState<Disposal[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchDisposals()
  }, [])

  const fetchDisposals = async () => {
    try {
      const response = await fetch('/api/disposals')
      if (response.ok) {
        const result = await response.json()
        // API returns {data: ..., message: ...}
        const disposalsData = result.data?.disposals || result.disposals || result.data || []
        setDisposals(Array.isArray(disposalsData) ? disposalsData : [])
      }
    } catch (error) {
      console.error('Error fetching disposals:', error)
      setDisposals([])
    } finally {
      setLoading(false)
    }
  }

  const filteredDisposals = disposals.filter(disposal =>
    disposal.asset.assetTag.toLowerCase().includes(searchTerm.toLowerCase()) ||
    disposal.asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    disposal.method.toLowerCase().includes(searchTerm.toLowerCase()) ||
    disposal.reason.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatMethod = (method: string) => {
    return method.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
  }

  const formatReason = (reason: string) => {
    return reason.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      SOLD: 'bg-green-500/20 text-green-300 border border-green-500/30',
      DONATED: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
      RECYCLED: 'bg-teal-500/20 text-teal-300 border border-teal-500/30',
      DESTROYED: 'bg-red-500/20 text-red-300 border border-red-500/30',
      TRANSFERRED: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
    }
    return colors[method] || 'bg-gray-500/20 text-gray-300 border border-gray-500/30'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center space-y-4">
          <svg className="animate-spin h-10 w-10 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-400 font-medium">Loading disposal records...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div>
        <input
          type="text"
          placeholder="Search by asset tag, name, method, or reason..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
        />
      </div>

      {/* Stats Summary */}
      <div className="bg-zinc-800/40 p-4 rounded-xl border border-zinc-700/50">
        <p className="text-sm text-gray-300">
          Total Disposed Assets: <span className="font-semibold text-white">{disposals.length}</span>
          {searchTerm && (
            <span className="ml-4">
              Filtered Results: <span className="font-semibold text-white">{filteredDisposals.length}</span>
            </span>
          )}
        </p>
      </div>

      {/* Disposal Records Table */}
      <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/60 rounded-3xl shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-800/40">
            <thead className="bg-zinc-800/40">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Asset
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Method
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Reason
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Disposed By
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {filteredDisposals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <p className="font-medium">{searchTerm ? 'No disposal records found matching your search' : 'No disposal records yet'}</p>
                  </td>
                </tr>
              ) : (
                filteredDisposals.map((disposal) => (
                  <tr key={disposal.id} className="hover:bg-zinc-800/30 transition-colors duration-200">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-white">
                        {disposal.asset.assetTag}
                      </div>
                      <div className="text-sm text-gray-400">
                        {disposal.asset.name}
                      </div>
                      {(disposal.asset.brand || disposal.asset.model) && (
                        <div className="text-xs text-gray-500">
                          {[disposal.asset.brand, disposal.asset.model].filter(Boolean).join(' ')}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-white">
                        {disposal.asset.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full ${getMethodColor(disposal.method)}`}>
                        {formatMethod(disposal.method)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                      {formatReason(disposal.reason)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {formatDate(disposal.disposalDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-white">{disposal.disposedBy.name}</div>
                      <div className="text-xs text-gray-400">{disposal.disposedBy.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400 max-w-xs truncate">
                      {disposal.notes || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}