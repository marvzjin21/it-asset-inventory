'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import NotificationBell from './NotificationBell'

interface SidebarProps {
  user: {
    name?: string | null
    email?: string | null
    role?: string
  }
  currentView: string
  onViewChange: (view: string) => void
  canManageUsers: boolean
  isITStaff: boolean
}

export default function Sidebar({ user, currentView, onViewChange, canManageUsers, isITStaff }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', show: true },
    { id: 'assets', label: 'Assets', icon: '📦', show: true },
    { id: 'create-asset', label: 'Add Asset', icon: '➕', show: isITStaff },
    { id: 'assignments', label: 'Assignments', icon: '👤', show: true },
    { id: 'repairs', label: 'Repairs', icon: '🔧', show: true },
    { id: 'disposal', label: 'Disposal', icon: '🗑️', show: isITStaff },
    { id: 'users', label: 'Users', icon: '👥', show: canManageUsers },
  ]

  return (
    <>
      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full bg-gradient-to-b from-zinc-900 to-black border-r border-zinc-800/60 transition-all duration-300 z-50 flex flex-col ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Logo Section */}
        <div className="p-6 border-b border-zinc-800/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/50 flex-shrink-0">
                <span className="text-2xl">📦</span>
              </div>
              {!isCollapsed && (
                <div className="overflow-hidden">
                  <h1 className="text-lg font-black text-white tracking-tight truncate">IT Assets</h1>
                  <p className="text-xs text-gray-400 truncate">Management System</p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <NotificationBell />
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <div className="space-y-2">
            {navItems.filter(item => item.show).map((item) => (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
                  currentView === item.id
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-500/40'
                    : 'text-gray-400 hover:bg-zinc-800/50 hover:text-white'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <span className="text-2xl flex-shrink-0">{item.icon}</span>
                {!isCollapsed && (
                  <span className="font-semibold text-sm tracking-wide truncate">{item.label}</span>
                )}
                {currentView === item.id && !isCollapsed && (
                  <span className="ml-auto text-xs">●</span>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* User Section */}
        <div className="border-t border-zinc-800/60 p-4">
          {!isCollapsed && (
            <div className="bg-zinc-800/40 rounded-xl p-4 mb-3">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-lg font-bold text-white">
                    {user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="overflow-hidden flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user.name || 'User'}</p>
                  <p className="text-xs text-gray-400 truncate">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {user.role}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={() => signOut()}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-600/20 text-red-300 hover:bg-red-600/30 border border-red-500/30 transition-all duration-300 ${
              isCollapsed ? 'justify-center' : ''
            }`}
            title={isCollapsed ? 'Sign Out' : undefined}
          >
            <span className="text-xl">🚪</span>
            {!isCollapsed && <span className="font-semibold text-sm">Sign Out</span>}
          </button>
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white text-xs shadow-lg hover:scale-110 transition-transform duration-300"
        >
          {isCollapsed ? '→' : '←'}
        </button>
      </div>

      {/* Spacer to push content */}
      <div className={`${isCollapsed ? 'w-20' : 'w-64'} flex-shrink-0 transition-all duration-300`} />
    </>
  )
}