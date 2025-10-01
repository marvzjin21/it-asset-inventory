'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface DashboardStatsProps {
  onNavigate: (view: 'assets' | 'assignments' | 'repairs' | 'disposal' | 'users') => void
}

interface DashboardStatsData {
  assets: {
    total: number
    available: number
    assigned: number
    inRepair: number
    disposed: number
    utilizationRate: number
  }
  users: {
    total: number
    active: number
  }
  assignments: {
    active: number
  }
  disposals: {
    total: number
  }
  breakdown: {
    assetsByCategory: {
      category: string
      count: number
    }[]
  }
  recent: {
    assignments: {
      id: string
      assetTag: string
      assetName: string
      assigneeName: string
      assigneeEmail: string
      createdAt: string
    }[]
    disposals: {
      id: string
      assetTag: string
      assetName: string
      category: string
      method: string
      reason: string
      disposedByName: string
      disposalDate: string
    }[]
  }
}

export default function DashboardStats({ onNavigate }: DashboardStatsProps) {
  const { data: session } = useSession()
  const [stats, setStats] = useState<DashboardStatsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/dashboard/stats')
      if (response.ok) {
        const result = await response.json()
        // API returns {data: stats, message: ...}
        setStats(result.data)
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 rounded-xl p-6 animate-pulse">
            <div className="h-4 bg-zinc-800 rounded w-3/4 mb-2"></div>
            <div className="h-8 bg-zinc-800 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 rounded-xl p-6 mb-8">
        <p className="text-gray-400">Unable to load dashboard statistics.</p>
      </div>
    )
  }

  const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    gradient = 'from-indigo-600 to-indigo-500',
    onClick
  }: {
    title: string
    value: string | number
    subtitle?: string
    icon: string
    gradient?: string
    onClick?: () => void
  }) => {
    return (
      <button
        onClick={onClick}
        className="w-full bg-gradient-to-br from-zinc-900/90 to-zinc-900/50 backdrop-blur-sm border border-zinc-800/60 rounded-2xl p-7 hover:border-zinc-700/80 transition-all duration-300 group hover:shadow-2xl hover:shadow-indigo-500/10 hover:scale-[1.02] cursor-pointer text-left"
      >
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-2">
            <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{title}</p>
            <p className="text-4xl font-black text-white tracking-tight">{value}</p>
            {subtitle && <p className="text-xs text-gray-500 font-medium pt-1">{subtitle}</p>}
          </div>
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-2xl group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
            <span className="text-3xl">{icon}</span>
          </div>
        </div>
      </button>
    )
  }

  return (
    <div className="space-y-8">
      {/* Main Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7">
        <StatCard
          title="Total Assets"
          value={stats.assets.total}
          subtitle="All assets in system"
          icon="📦"
          gradient="from-indigo-600 to-indigo-500"
          onClick={() => onNavigate('assets')}
        />
        <StatCard
          title="Available Assets"
          value={stats.assets.available}
          subtitle="Ready for assignment"
          icon="✅"
          gradient="from-emerald-600 to-emerald-500"
          onClick={() => onNavigate('assets')}
        />
        <StatCard
          title="Assigned Assets"
          value={stats.assets.assigned}
          subtitle={`${stats.assets.utilizationRate}% utilization`}
          icon="👤"
          gradient="from-violet-600 to-violet-500"
          onClick={() => onNavigate('assignments')}
        />
        <StatCard
          title="Total Users"
          value={stats.users.total}
          subtitle={`${stats.users.active} active`}
          icon="👥"
          gradient="from-slate-600 to-slate-500"
          onClick={() => onNavigate('users')}
        />
      </div>

      {/* Secondary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-7">
        <StatCard
          title="Active Assignments"
          value={stats.assignments.active}
          subtitle="Currently assigned"
          icon="📋"
          gradient="from-blue-600 to-cyan-500"
          onClick={() => onNavigate('assignments')}
        />
        <StatCard
          title="In Repair"
          value={stats.assets.inRepair}
          subtitle="Assets being repaired"
          icon="🔧"
          gradient="from-amber-600 to-orange-500"
          onClick={() => onNavigate('repairs')}
        />
        <StatCard
          title="Disposed Assets"
          value={stats.assets.disposed}
          subtitle="End of lifecycle"
          icon="🗑️"
          gradient="from-rose-600 to-pink-500"
          onClick={() => onNavigate('disposal')}
        />
        <StatCard
          title="Total Disposals"
          value={stats.disposals.total}
          subtitle="Disposal records"
          icon="📝"
          gradient="from-gray-600 to-gray-500"
          onClick={() => onNavigate('disposal')}
        />
      </div>

      {/* Breakdown and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
        {/* Assets by Category */}
        <div className="bg-gradient-to-br from-zinc-900/90 to-zinc-900/50 backdrop-blur-sm border border-zinc-800/60 rounded-2xl p-7 hover:border-zinc-700/80 transition-all">
          <h3 className="text-xl font-bold text-white mb-7 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center">
              <span className="text-2xl">📊</span>
            </div>
            <span>Assets by Category</span>
          </h3>
          <div className="space-y-5">
            {stats.breakdown.assetsByCategory.map((item) => (
              <div key={item.category} className="group">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-gray-300 group-hover:text-white transition-colors uppercase tracking-wide">{item.category}</span>
                  <span className="text-sm font-black text-white px-3 py-1 bg-zinc-800/60 rounded-lg">{item.count}</span>
                </div>
                <div className="h-2.5 w-full bg-zinc-800/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full transition-all duration-700 shadow-lg"
                    style={{ width: `${(item.count / stats.assets.total) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Assignments */}
        <div className="bg-gradient-to-br from-zinc-900/90 to-zinc-900/50 backdrop-blur-sm border border-zinc-800/60 rounded-2xl p-7 hover:border-zinc-700/80 transition-all">
          <h3 className="text-xl font-bold text-white mb-7 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center">
              <span className="text-2xl">🔔</span>
            </div>
            <span>Recent Assignments</span>
          </h3>
          <div className="space-y-3">
            {stats.recent.assignments.map((assignment) => (
              <div key={assignment.id} className="border-l-4 border-blue-500 pl-4 py-3 bg-zinc-800/30 hover:bg-zinc-800/50 rounded-r-lg transition-all group">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
                      {assignment.assetTag}
                    </p>
                    <p className="text-xs text-gray-400 font-medium">
                      {assignment.assetName}
                    </p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <span>→</span>
                      <span className="font-semibold">{assignment.assigneeName}</span>
                    </p>
                  </div>
                  <span className="text-xs text-gray-500 font-semibold bg-zinc-800/50 px-2 py-1 rounded-md">
                    {new Date(assignment.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            ))}
            {stats.recent.assignments.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-8">No recent assignments</p>
            )}
          </div>
        </div>

        {/* Recent Disposals */}
        <div className="bg-gradient-to-br from-zinc-900/90 to-zinc-900/50 backdrop-blur-sm border border-zinc-800/60 rounded-2xl p-7 hover:border-zinc-700/80 transition-all">
          <h3 className="text-xl font-bold text-white mb-7 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-pink-600 flex items-center justify-center">
              <span className="text-2xl">🗑️</span>
            </div>
            <span>Recent Disposals</span>
          </h3>
          <div className="space-y-3">
            {stats.recent.disposals.map((disposal) => (
              <div key={disposal.id} className="border-l-4 border-rose-500 pl-4 py-3 bg-zinc-800/30 hover:bg-zinc-800/50 rounded-r-lg transition-all group">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white group-hover:text-rose-400 transition-colors">
                      {disposal.assetTag}
                    </p>
                    <p className="text-xs text-gray-400 font-medium">
                      {disposal.assetName}
                    </p>
                    <p className="text-xs text-rose-400 font-semibold uppercase tracking-wide">
                      {disposal.method.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <span className="text-xs text-gray-500 font-semibold bg-zinc-800/50 px-2 py-1 rounded-md">
                    {new Date(disposal.disposalDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </div>
            ))}
            {stats.recent.disposals.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-8">No recent disposals</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}