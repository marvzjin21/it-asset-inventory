'use client'

import { useState, useEffect } from 'react'

interface TimelineEvent {
  id: string
  type: string
  timestamp: string
  icon: string
  title: string
  description: string
  user: {
    name?: string
    email: string
  }
  details: any
}

interface AssetHistoryProps {
  assetId: string
  onClose: () => void
}

export default function AssetHistory({ assetId, onClose }: AssetHistoryProps) {
  const [loading, setLoading] = useState(true)
  const [asset, setAsset] = useState<any>(null)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    fetchHistory()
  }, [assetId])

  const fetchHistory = async () => {
    try {
      const response = await fetch(`/api/assets/${assetId}/history`)
      if (response.ok) {
        const result = await response.json()
        setAsset(data.asset)
        setTimeline(data.timeline)
        setStats(data.stats)
      }
    } catch (error) {
      console.error('Error fetching asset history:', error)
    } finally {
      setLoading(false)
    }
  }

  const getEventColor = (type: string) => {
    switch (type) {
      case 'CREATED': return 'from-indigo-600 to-purple-600'
      case 'ASSIGNMENT_START': return 'from-blue-600 to-cyan-600'
      case 'ASSIGNMENT_END': return 'from-green-600 to-emerald-600'
      case 'REPAIR_START': return 'from-orange-600 to-amber-600'
      case 'REPAIR_END': return 'from-green-600 to-teal-600'
      case 'DISPOSAL': return 'from-red-600 to-pink-600'
      default: return 'from-gray-600 to-gray-500'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-zinc-900/95 border border-zinc-800/60 rounded-3xl p-12 shadow-2xl">
          <div className="text-center space-y-4">
            <svg className="animate-spin h-12 w-12 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-gray-400 font-medium text-lg">Loading asset history...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-6 overflow-y-auto">
      <div className="bg-zinc-900/95 border border-zinc-800/60 rounded-3xl shadow-2xl max-w-4xl w-full my-8">
        {/* Header */}
        <div className="p-8 border-b border-zinc-800/60">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-3xl font-black text-white mb-2">📜 Asset History</h2>
              <div className="space-y-1">
                <p className="text-2xl font-bold text-indigo-400">{asset?.assetTag}</p>
                <p className="text-lg text-gray-300">{asset?.name}</p>
                <p className="text-sm text-gray-500">{asset?.category} • {asset?.status}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-zinc-800/50 rounded-lg"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-zinc-800/40 rounded-xl p-4 border border-zinc-700/50">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Assignments</p>
              <p className="text-2xl font-bold text-white">{stats?.totalAssignments || 0}</p>
            </div>
            <div className="bg-zinc-800/40 rounded-xl p-4 border border-zinc-700/50">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Repairs</p>
              <p className="text-2xl font-bold text-white">{stats?.totalRepairs || 0}</p>
            </div>
            <div className="bg-zinc-800/40 rounded-xl p-4 border border-zinc-700/50">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Repair Cost</p>
              <p className="text-2xl font-bold text-white">${stats?.totalRepairCost?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="bg-zinc-800/40 rounded-xl p-4 border border-zinc-700/50">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">Status</p>
              <p className="text-2xl font-bold text-white">{stats?.isDisposed ? '🗑️' : '✅'}</p>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="p-8 max-h-[60vh] overflow-y-auto">
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-indigo-500 via-purple-500 to-pink-500"></div>

            {/* Timeline events */}
            <div className="space-y-6">
              {timeline.map((event, index) => (
                <div key={event.id} className="relative pl-20 group">
                  {/* Icon */}
                  <div className={`absolute left-0 w-16 h-16 rounded-2xl bg-gradient-to-br ${getEventColor(event.type)} flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-300 border-4 border-zinc-900`}>
                    <span className="text-3xl">{event.icon}</span>
                  </div>

                  {/* Event card */}
                  <div className="bg-zinc-800/40 border border-zinc-700/50 rounded-xl p-5 hover:bg-zinc-800/60 hover:border-zinc-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/10">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-white mb-1">{event.title}</h3>
                        <p className="text-gray-300">{event.description}</p>
                      </div>
                      <span className="text-xs text-gray-500 whitespace-nowrap ml-4">
                        {formatDate(event.timestamp)}
                      </span>
                    </div>

                    {/* User info */}
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-sm text-gray-400">By:</span>
                      <span className="text-sm font-semibold text-indigo-400">
                        {event.user?.name || event.user?.email}
                      </span>
                    </div>

                    {/* Event details */}
                    {Object.keys(event.details).length > 0 && (
                      <div className="mt-3 pt-3 border-t border-zinc-700/50">
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(event.details).map(([key, value]) => {
                            if (!value) return null
                            return (
                              <div key={key} className="text-sm">
                                <span className="text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}: </span>
                                <span className="text-gray-300 font-medium">{String(value)}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {timeline.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No history available for this asset</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-800/60">
          <button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-indigo-700 hover:to-purple-700 font-bold transition-all duration-300 shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:scale-105"
          >
            Close History
          </button>
        </div>
      </div>
    </div>
  )
}