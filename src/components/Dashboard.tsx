'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import Sidebar from './Sidebar'
import DashboardStats from './DashboardStats'
import AssetList from './AssetList'
import AssetForm from './AssetForm'
import AssignmentManager from './AssignmentManager'
import DisposalManager from './DisposalManager'
import UserManagement from './UserManagement'
import RepairManager from './RepairManager'
import { isAdmin, isITStaff } from '@/lib/auth'

type ViewType = 'dashboard' | 'assets' | 'assignments' | 'repairs' | 'disposal' | 'users' | 'create-asset'

export default function Dashboard() {
  const { data: session } = useSession()
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [refreshKey, setRefreshKey] = useState(0)

  if (!session?.user) {
    return <div>Loading...</div>
  }

  const userRole = session.user.role || 'USER'

  const handleAssetSaved = () => {
    setRefreshKey(prev => prev + 1)
    setCurrentView('assets')
  }

  const handleNavigateToView = (view: ViewType) => {
    setCurrentView(view)
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <DashboardStats onNavigate={handleNavigateToView} />
      case 'assets':
        return <AssetList key={refreshKey} />
      case 'create-asset':
        return <AssetForm onCancel={() => setCurrentView('assets')} onSave={handleAssetSaved} />
      case 'assignments':
        return <AssignmentManager />
      case 'repairs':
        return <RepairManager />
      case 'disposal':
        return <DisposalManager />
      case 'users':
        return isAdmin(userRole) ? <UserManagement /> : <div>Access denied</div>
      default:
        return <DashboardStats onNavigate={handleNavigateToView} />
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar Navigation */}
      <Sidebar
        user={session.user}
        currentView={currentView}
        onViewChange={setCurrentView}
        canManageUsers={isAdmin(userRole)}
        isITStaff={isITStaff(userRole)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-h-screen">
        <div className="container mx-auto px-6 py-8">
          {renderView()}
        </div>
      </div>
    </div>
  )
}