'use client'

import { signOut } from 'next-auth/react'
import { User } from 'next-auth'

interface NavbarProps {
  user: User & { role?: string }
  currentView: string
  onViewChange: (view: any) => void
  canManageUsers: boolean
  isITStaff: boolean
}

export default function Navbar({ user, currentView, onViewChange, canManageUsers, isITStaff }: NavbarProps) {
  const NavButton = ({ view, label, icon }: { view: string; label: string; icon: string }) => (
    <button
      onClick={() => onViewChange(view)}
      className={`px-5 py-2.5 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2.5 text-sm ${
        currentView === view
          ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-xl shadow-indigo-500/40 scale-105'
          : 'bg-zinc-800/60 text-gray-300 hover:bg-zinc-700/80 hover:text-white hover:scale-105 border border-zinc-700/40 hover:border-zinc-600/60'
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span className="tracking-wide">{label}</span>
    </button>
  )

  const getRoleBadge = (role: string) => {
    const badges = {
      ADMIN: 'bg-gradient-to-r from-red-500 to-pink-500 shadow-lg shadow-red-500/30',
      IT_STAFF: 'bg-gradient-to-r from-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30',
      USER: 'bg-gradient-to-r from-gray-600 to-gray-500 shadow-lg shadow-gray-500/20'
    }
    return badges[role as keyof typeof badges] || badges.USER
  }

  return (
    <nav className="bg-zinc-900/80 backdrop-blur-2xl border-b border-zinc-800/60 sticky top-0 z-50 shadow-2xl">
      <div className="container mx-auto px-8">
        <div className="flex justify-between items-center py-5">
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/40 transform hover:scale-110 transition-transform">
                <span className="text-white text-2xl">📦</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent tracking-tight">
                  IT Asset Inventory
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">Asset Management System</p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <NavButton view="assets" label="Assets" icon="📦" />
              {isITStaff && (
                <>
                  <NavButton view="create-asset" label="Add Asset" icon="➕" />
                  <NavButton view="assignments" label="Assignments" icon="📋" />
                  <NavButton view="repairs" label="Repairs" icon="🔧" />
                  <NavButton view="disposal" label="Disposal" icon="🗑️" />
                </>
              )}
              {canManageUsers && (
                <NavButton view="users" label="Users" icon="👥" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right bg-zinc-800/40 px-5 py-3 rounded-xl border border-zinc-700/40">
              <p className="text-sm text-white font-semibold tracking-wide">
                {user.name || user.email}
              </p>
              <span className={`inline-block text-xs px-3 py-1 rounded-full font-bold text-white mt-1.5 ${getRoleBadge(user.role || 'USER')}`}>
                {user.role || 'USER'}
              </span>
            </div>
            <button
              onClick={() => signOut()}
              className="bg-gradient-to-r from-red-600 via-red-500 to-rose-500 text-white px-6 py-3 rounded-xl hover:from-red-700 hover:via-red-600 hover:to-rose-600 font-bold transition-all duration-300 shadow-xl shadow-red-500/40 hover:shadow-2xl hover:shadow-red-500/60 hover:scale-105"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}