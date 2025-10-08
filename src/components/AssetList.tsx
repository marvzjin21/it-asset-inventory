'use client'

import { useState, useEffect, Fragment } from 'react'
import { useSession } from 'next-auth/react'
import AssetHistory from './AssetHistory'
import AssetDocuments from './AssetDocuments'
import * as XLSX from 'xlsx'
import QRCode from 'qrcode'

interface Asset {
  id: string
  assetTag: string
  name: string
  category: string
  type: string
  brand?: string
  model?: string
  condition: string
  status: string
  location?: string
  purchaseDate?: string
  purchasePrice?: number
  currency?: string
  serialNumber?: string
  description?: string
  assignments?: Array<{
    id: string
    status: string
    assignee: {
      name?: string
      email: string
      department?: string
    }
  }>
}

export default function AssetList() {
  const { data: session } = useSession()
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [filterCategory, setFilterCategory] = useState('ALL')
  const [filterCondition, setFilterCondition] = useState('ALL')
  const [filterLocation, setFilterLocation] = useState('ALL')
  const [sortField, setSortField] = useState<'assetTag' | 'name' | 'category' | 'status' | 'purchaseDate'>('assetTag')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
  const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set())
  const [showBulkActions, setShowBulkActions] = useState(false)
  const [bulkAction, setBulkAction] = useState('')
  const [viewingDocumentsFor, setViewingDocumentsFor] = useState<string | null>(null)
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null)

  useEffect(() => {
    fetchAssets()
  }, [])

  const fetchAssets = async () => {
    try {
      const response = await fetch('/api/assets')
      if (response.ok) {
        const result = await response.json()
        // API returns {data: {assets: [], pagination: {}}, message: ...}
        const assetsData = result.data?.assets || result.assets || []
        setAssets(Array.isArray(assetsData) ? assetsData : [])
      }
    } catch (error) {
      console.error('Error fetching assets:', error)
      setAssets([]) // Ensure assets is always an array
    } finally {
      setLoading(false)
    }
  }

  // Get unique values for filters
  const uniqueCategories = [...new Set(assets.map(a => a.category))].sort()
  const uniqueConditions = [...new Set(assets.map(a => a.condition))].sort()
  const uniqueLocations = [...new Set(assets.map(a => a.location).filter(Boolean))].sort()

  // Enhanced filtering and sorting
  const filteredAssets = assets
    .filter(asset => {
      // Multi-field global search
      const matchesSearch = !searchTerm ||
        asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.assetTag.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.brand?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.serialNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.description?.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus = filterStatus === 'ALL' || asset.status === filterStatus
      const matchesCategory = filterCategory === 'ALL' || asset.category === filterCategory
      const matchesCondition = filterCondition === 'ALL' || asset.condition === filterCondition
      const matchesLocation = filterLocation === 'ALL' || asset.location === filterLocation

      return matchesSearch && matchesStatus && matchesCategory && matchesCondition && matchesLocation
    })
    .sort((a, b) => {
      let aValue: any = a[sortField]
      let bValue: any = b[sortField]

      // Handle null/undefined values
      if (!aValue) aValue = ''
      if (!bValue) bValue = ''

      // Convert to comparable values
      if (sortField === 'purchaseDate') {
        aValue = aValue ? new Date(aValue).getTime() : 0
        bValue = bValue ? new Date(bValue).getTime() : 0
      } else {
        aValue = String(aValue).toLowerCase()
        bValue = String(bValue).toLowerCase()
      }

      if (aValue === bValue) {
        return 0
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1
      }

      return aValue < bValue ? 1 : -1
    })

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const resetFilters = () => {
    setSearchTerm('')
    setFilterStatus('ALL')
    setFilterCategory('ALL')
    setFilterCondition('ALL')
    setFilterLocation('ALL')
  }

  const activeFiltersCount = [
    filterStatus !== 'ALL',
    filterCategory !== 'ALL',
    filterCondition !== 'ALL',
    filterLocation !== 'ALL'
  ].filter(Boolean).length

  const exportToExcel = () => {
    const exportData = filteredAssets.map(asset => ({
      'Asset Tag': asset.assetTag,
      'Name': asset.name,
      'Description': asset.description || '',
      'Category': asset.category,
      'Type': asset.type,
      'Brand': asset.brand || '',
      'Model': asset.model || '',
      'Serial Number': asset.serialNumber || '',
      'Condition': asset.condition,
      'Status': asset.status,
      'Location': asset.location || '',
      'Purchase Date': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : '',
      'Purchase Price': asset.purchasePrice || '',
      'Currency': asset.currency || ''
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Assets')

    // Auto-size columns
    const maxWidth = 30
    const colWidths = Object.keys(exportData[0] || {}).map(key => ({
      wch: Math.min(maxWidth, Math.max(key.length, 10))
    }))
    ws['!cols'] = colWidths

    XLSX.writeFile(wb, `IT-Assets-${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  const exportToCSV = () => {
    const exportData = filteredAssets.map(asset => ({
      'Asset Tag': asset.assetTag,
      'Name': asset.name,
      'Description': asset.description || '',
      'Category': asset.category,
      'Type': asset.type,
      'Brand': asset.brand || '',
      'Model': asset.model || '',
      'Serial Number': asset.serialNumber || '',
      'Condition': asset.condition,
      'Status': asset.status,
      'Location': asset.location || '',
      'Purchase Date': asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : '',
      'Purchase Price': asset.purchasePrice || '',
      'Currency': asset.currency || ''
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const csv = XLSX.utils.sheet_to_csv(ws)

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `IT-Assets-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  const generateQRCode = async (asset: Asset) => {
    try {
      // Find active assignment
      const activeAssignment = asset.assignments?.find(a => a.status === 'ACTIVE')

      let assetInfo = `Asset Tag: ${asset.assetTag}\nName: ${asset.name}\nCategory: ${asset.category}\nStatus: ${asset.status}`

      if (activeAssignment) {
        assetInfo += `\n\nAssigned To:\n${activeAssignment.assignee.name || 'No Name'}\n${activeAssignment.assignee.email}`
        if (activeAssignment.assignee.department) {
          assetInfo += `\nDepartment: ${activeAssignment.assignee.department}`
        }
      } else {
        assetInfo += `\n\nAssigned To: Not Assigned`
      }

      assetInfo += `\n\nLocation: ${asset.location || 'N/A'}`

      const qrDataURL = await QRCode.toDataURL(assetInfo, {
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })

      // Create download link
      const link = document.createElement('a')
      link.href = qrDataURL
      link.download = `QR-${asset.assetTag}.png`
      link.click()
    } catch (error) {
      console.error('Error generating QR code:', error)
      alert('Failed to generate QR code')
    }
  }

  const printQRCode = async (asset: Asset) => {
    try {
      // Find active assignment
      const activeAssignment = asset.assignments?.find(a => a.status === 'ACTIVE')

      let assetInfo = `Asset Tag: ${asset.assetTag}\nName: ${asset.name}\nCategory: ${asset.category}\nStatus: ${asset.status}`

      if (activeAssignment) {
        assetInfo += `\n\nAssigned To:\n${activeAssignment.assignee.name || 'No Name'}\n${activeAssignment.assignee.email}`
        if (activeAssignment.assignee.department) {
          assetInfo += `\nDepartment: ${activeAssignment.assignee.department}`
        }
      } else {
        assetInfo += `\n\nAssigned To: Not Assigned`
      }

      assetInfo += `\n\nLocation: ${asset.location || 'N/A'}`

      const qrDataURL = await QRCode.toDataURL(assetInfo, {
        width: 400,
        margin: 2
      })

      // Open print window with QR code
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        const assignedToHTML = activeAssignment
          ? `<p><strong>Assigned To:</strong> ${activeAssignment.assignee.name || 'No Name'}</p>
             <p style="font-size: 11px;">${activeAssignment.assignee.email}</p>
             ${activeAssignment.assignee.department ? `<p style="font-size: 11px;">${activeAssignment.assignee.department}</p>` : ''}`
          : `<p style="color: #666;"><strong>Status:</strong> Not Assigned</p>`

        printWindow.document.write(`
          <html>
            <head>
              <title>QR Code - ${asset.assetTag}</title>
              <style>
                body {
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  font-family: Arial, sans-serif;
                  padding: 20px;
                }
                .qr-container {
                  text-align: center;
                  border: 2px solid #000;
                  padding: 20px;
                  margin: 20px;
                  max-width: 400px;
                }
                h2 { margin: 10px 0; font-size: 24px; }
                p { margin: 5px 0; }
                img { margin: 20px 0; }
                .assignment-box {
                  background: #f5f5f5;
                  padding: 10px;
                  margin: 10px 0;
                  border-radius: 5px;
                }
              </style>
            </head>
            <body>
              <div class="qr-container">
                <h2>${asset.assetTag}</h2>
                <p><strong>${asset.name}</strong></p>
                <p>${asset.category} - ${asset.status}</p>
                <img src="${qrDataURL}" alt="QR Code"/>
                <div class="assignment-box">
                  ${assignedToHTML}
                </div>
                <p style="font-size: 12px; color: #666;">Scan QR code for complete asset details</p>
              </div>
            </body>
          </html>
        `)
        printWindow.document.close()
        setTimeout(() => {
          printWindow.print()
        }, 250)
      }
    } catch (error) {
      console.error('Error printing QR code:', error)
      alert('Failed to print QR code')
    }
  }

  // Bulk operation handlers
  const toggleSelectAll = () => {
    if (selectedAssets.size === filteredAssets.length) {
      setSelectedAssets(new Set())
    } else {
      setSelectedAssets(new Set(filteredAssets.map(a => a.id)))
    }
  }

  const toggleSelectAsset = (assetId: string) => {
    const newSelected = new Set(selectedAssets)
    if (newSelected.has(assetId)) {
      newSelected.delete(assetId)
    } else {
      newSelected.add(assetId)
    }
    setSelectedAssets(newSelected)
  }

  const handleBulkDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${selectedAssets.size} asset(s)? This action cannot be undone.`)) {
      return
    }

    try {
      const deletePromises = Array.from(selectedAssets).map(id =>
        fetch(`/api/assets/${id}`, { method: 'DELETE' })
      )
      await Promise.all(deletePromises)
      alert(`Successfully deleted ${selectedAssets.size} asset(s)`)
      setSelectedAssets(new Set())
      fetchAssets()
    } catch (error) {
      console.error('Error deleting assets:', error)
      alert('Failed to delete some assets')
    }
  }

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (!confirm(`Update ${selectedAssets.size} asset(s) to status: ${newStatus}?`)) {
      return
    }

    try {
      const updatePromises = Array.from(selectedAssets).map(id =>
        fetch(`/api/assets/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        })
      )
      await Promise.all(updatePromises)
      alert(`Successfully updated ${selectedAssets.size} asset(s)`)
      setSelectedAssets(new Set())
      setBulkAction('')
      fetchAssets()
    } catch (error) {
      console.error('Error updating assets:', error)
      alert('Failed to update some assets')
    }
  }

  const handleBulkExport = () => {
    const selectedAssetsList = assets.filter(a => selectedAssets.has(a.id))

    const exportData = selectedAssetsList.map(asset => ({
      'Asset Tag': asset.assetTag,
      'Name': asset.name,
      'Category': asset.category,
      'Type': asset.type,
      'Brand': asset.brand || '',
      'Model': asset.model || '',
      'Serial Number': asset.serialNumber || '',
      'Status': asset.status,
      'Condition': asset.condition,
      'Location': asset.location || '',
      'Purchase Date': asset.purchaseDate || '',
      'Purchase Price': asset.purchasePrice || '',
      'Currency': asset.currency || '',
      'Description': asset.description || ''
    }))

    const worksheet = XLSX.utils.json_to_sheet(exportData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Selected Assets')
    XLSX.writeFile(workbook, `selected_assets_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  if (loading) {
    return <div className="text-center py-8">Loading assets...</div>
  }

  return (
    <div className="space-y-8">
      {/* Asset History Modal */}
      {selectedAssetId && (
        <AssetHistory
          assetId={selectedAssetId}
          onClose={() => setSelectedAssetId(null)}
        />
      )}

      {/* Asset Documents Modal */}
      {viewingDocumentsFor && (
        <AssetDocuments
          assetId={viewingDocumentsFor}
          onClose={() => setViewingDocumentsFor(null)}
        />
      )}

      {/* Assets Table */}
      <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/60 rounded-3xl shadow-2xl">
        <div className="p-8 border-b border-zinc-800/60">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-black text-white tracking-tight">📦 IT Assets</h2>
            <div className="flex gap-3">
              <button
                onClick={exportToCSV}
                disabled={filteredAssets.length === 0}
                className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-5 py-2.5 rounded-xl hover:from-green-700 hover:to-emerald-700 font-semibold transition-all duration-300 shadow-xl shadow-green-500/30 hover:shadow-green-500/50 hover:scale-105 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <span>📄</span>
                <span>Export CSV</span>
              </button>
              <button
                onClick={exportToExcel}
                disabled={filteredAssets.length === 0}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-5 py-2.5 rounded-xl hover:from-blue-700 hover:to-cyan-700 font-semibold transition-all duration-300 shadow-xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <span>📊</span>
                <span>Export Excel</span>
              </button>
            </div>
          </div>

          {/* Bulk Actions Toolbar */}
          {selectedAssets.size > 0 && (
            <div className="mb-6 p-4 bg-gradient-to-r from-indigo-600/20 to-violet-600/20 border border-indigo-500/30 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-white font-semibold">
                  {selectedAssets.size} asset{selectedAssets.size > 1 ? 's' : ''} selected
                </span>
                <button
                  onClick={() => setSelectedAssets(new Set())}
                  className="text-sm text-gray-400 hover:text-white transition-colors"
                >
                  Clear selection
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBulkExport}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-300 flex items-center gap-2"
                >
                  <span>📥</span>
                  <span>Export Selected</span>
                </button>
                <select
                  value={bulkAction}
                  onChange={(e) => setBulkAction(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Update Status...</option>
                  <option value="AVAILABLE">Set to Available</option>
                  <option value="ASSIGNED">Set to Assigned</option>
                  <option value="IN_REPAIR">Set to In Repair</option>
                  <option value="DISPOSED">Set to Disposed</option>
                </select>
                {bulkAction && (
                  <button
                    onClick={() => handleBulkStatusUpdate(bulkAction)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-300"
                  >
                    Apply
                  </button>
                )}
                <button
                  onClick={handleBulkDelete}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-300 flex items-center gap-2"
                >
                  <span>🗑️</span>
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}

        {/* Search and Quick Filters */}
        <div className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="🔍 Search by tag, name, brand, model, serial number, location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-5 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`px-5 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
                showAdvancedFilters
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl'
                  : 'bg-zinc-800/50 text-gray-300 hover:bg-zinc-700/80 hover:text-white'
              }`}
            >
              <span>🎛️</span>
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="bg-indigo-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </button>
            {(searchTerm || activeFiltersCount > 0) && (
              <button
                onClick={resetFilters}
                className="px-5 py-3 bg-red-600/20 text-red-300 border border-red-500/30 rounded-xl hover:bg-red-600/30 font-semibold transition-all duration-300"
              >
                Reset
              </button>
            )}
          </div>

          {/* Advanced Filters Panel */}
          {showAdvancedFilters && (
            <div className="bg-zinc-800/40 border border-zinc-700/50 rounded-xl p-6 space-y-4 animate-slideDown">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">🎯</span>
                <h3 className="text-lg font-bold text-white">Advanced Filters</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Status</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="ALL" className="bg-zinc-900">All Status</option>
                    <option value="AVAILABLE" className="bg-zinc-900">Available</option>
                    <option value="ASSIGNED" className="bg-zinc-900">Assigned</option>
                    <option value="IN_REPAIR" className="bg-zinc-900">In Repair</option>
                    <option value="DISPOSED" className="bg-zinc-900">Disposed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Category</label>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="ALL" className="bg-zinc-900">All Categories</option>
                    {uniqueCategories.map(cat => (
                      <option key={cat} value={cat} className="bg-zinc-900">{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Condition</label>
                  <select
                    value={filterCondition}
                    onChange={(e) => setFilterCondition(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="ALL" className="bg-zinc-900">All Conditions</option>
                    {uniqueConditions.map(cond => (
                      <option key={cond} value={cond} className="bg-zinc-900">{cond}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Location</label>
                  <select
                    value={filterLocation}
                    onChange={(e) => setFilterLocation(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="ALL" className="bg-zinc-900">All Locations</option>
                    {uniqueLocations.map(loc => (
                      <option key={loc} value={loc} className="bg-zinc-900">{loc}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-700/50">
                <p className="text-sm text-gray-400">
                  Showing <span className="font-bold text-white">{filteredAssets.length}</span> of <span className="font-bold text-white">{assets.length}</span> assets
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-zinc-800/40">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                <input
                  type="checkbox"
                  checked={selectedAssets.size === filteredAssets.length && filteredAssets.length > 0}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 text-indigo-600 bg-zinc-700 border-zinc-600 rounded focus:ring-indigo-500 focus:ring-2 cursor-pointer"
                />
              </th>
              <th
                onClick={() => handleSort('assetTag')}
                className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-zinc-700/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Asset Tag
                  {sortField === 'assetTag' && (
                    <span className="text-indigo-400">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                  )}
                </div>
              </th>
              <th
                onClick={() => handleSort('name')}
                className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-zinc-700/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Name
                  {sortField === 'name' && (
                    <span className="text-indigo-400">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                  )}
                </div>
              </th>
              <th
                onClick={() => handleSort('category')}
                className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-zinc-700/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Category
                  {sortField === 'category' && (
                    <span className="text-indigo-400">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                  )}
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Brand/Model
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Condition
              </th>
              <th
                onClick={() => handleSort('status')}
                className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-zinc-700/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Status
                  {sortField === 'status' && (
                    <span className="text-indigo-400">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                  )}
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-300 uppercase tracking-wider">
                Location
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40">
            {filteredAssets.map((asset) => (
              <Fragment key={asset.id}>
                <tr
                  onClick={() => setExpandedAssetId(expandedAssetId === asset.id ? null : asset.id)}
                  className="hover:bg-zinc-800/30 transition-colors duration-200 cursor-pointer"
                >
                  <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedAssets.has(asset.id)}
                      onChange={() => toggleSelectAsset(asset.id)}
                      className="w-4 h-4 text-indigo-600 bg-zinc-700 border-zinc-600 rounded focus:ring-indigo-500 focus:ring-2 cursor-pointer"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-bold text-white">
                    <div className="flex items-center gap-2">
                      <span className={`transition-transform duration-200 ${expandedAssetId === asset.id ? 'rotate-90' : ''}`}>
                        ▶
                      </span>
                      {asset.assetTag}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-white">
                    {asset.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-400">
                    {asset.category}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-400">
                    {[asset.brand, asset.model].filter(Boolean).join(' ') || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                      asset.condition === 'NEW' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                      asset.condition === 'EXCELLENT' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                      asset.condition === 'GOOD' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                      asset.condition === 'FAIR' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                      'bg-red-500/20 text-red-300 border border-red-500/30'
                    }`}>
                      {asset.condition}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                      asset.status === 'AVAILABLE' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                      asset.status === 'ASSIGNED' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                      asset.status === 'IN_REPAIR' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                      'bg-gray-500/20 text-gray-300 border border-gray-500/30'
                    }`}>
                      {asset.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-400">
                    {asset.location || '-'}
                  </td>
                </tr>

                {/* Expanded Details Panel */}
                {expandedAssetId === asset.id && (
                  <tr className="bg-gradient-to-r from-zinc-800/80 to-zinc-900/80 border-t-2 border-indigo-500/30">
                    <td colSpan={8} className="px-6 py-8">
                      <div className="space-y-6">
                        {/* Header with close button */}
                        <div className="flex items-center justify-between pb-4 border-b border-zinc-700/50">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl">📦</span>
                            <div>
                              <h3 className="text-xl font-bold text-white">{asset.name}</h3>
                              <p className="text-sm text-gray-400">{asset.assetTag}</p>
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setExpandedAssetId(null)
                            }}
                            className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg font-semibold transition-all duration-200 flex items-center gap-2"
                          >
                            <span>✕</span>
                            <span>Close</span>
                          </button>
                        </div>

                        {/* Asset Details Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Category</div>
                            <div className="text-white font-semibold">{asset.category}</div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Type</div>
                            <div className="text-white font-semibold">{asset.type}</div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Brand/Model</div>
                            <div className="text-white font-semibold">
                              {[asset.brand, asset.model].filter(Boolean).join(' ') || '-'}
                            </div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Serial Number</div>
                            <div className="text-white font-semibold">{asset.serialNumber || '-'}</div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Location</div>
                            <div className="text-white font-semibold">{asset.location || '-'}</div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Condition</div>
                            <div>
                              <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                                asset.condition === 'NEW' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                                asset.condition === 'EXCELLENT' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                                asset.condition === 'GOOD' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                                asset.condition === 'FAIR' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                                'bg-red-500/20 text-red-300 border border-red-500/30'
                              }`}>
                                {asset.condition}
                              </span>
                            </div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Purchase Date</div>
                            <div className="text-white font-semibold">
                              {asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : '-'}
                            </div>
                          </div>
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-1">Purchase Price</div>
                            <div className="text-white font-semibold">
                              {asset.purchasePrice ? `${asset.currency || ''} ${asset.purchasePrice.toLocaleString()}` : '-'}
                            </div>
                          </div>
                        </div>

                        {/* Description */}
                        {asset.description && (
                          <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700/50">
                            <div className="text-xs text-gray-400 mb-2">Description</div>
                            <div className="text-white text-sm">{asset.description}</div>
                          </div>
                        )}

                        {/* Assignment Info */}
                        {asset.assignments && asset.assignments.find(a => a.status === 'ACTIVE') && (
                          <div className="bg-blue-600/10 border border-blue-500/20 rounded-lg p-4">
                            <div className="flex items-center gap-2 text-blue-300">
                              <span className="text-lg">👤</span>
                              <div className="flex-1">
                                <div className="font-semibold text-sm">Currently Assigned To:</div>
                                <div className="text-sm text-white mt-1">
                                  {asset.assignments.find(a => a.status === 'ACTIVE')?.assignee.name || 'No Name'}
                                  <span className="text-gray-400 ml-2">
                                    ({asset.assignments.find(a => a.status === 'ACTIVE')?.assignee.email})
                                  </span>
                                  {asset.assignments.find(a => a.status === 'ACTIVE')?.assignee.department && (
                                    <span className="text-gray-400 ml-2">
                                      - {asset.assignments.find(a => a.status === 'ACTIVE')?.assignee.department}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-zinc-700/50">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setViewingDocumentsFor(asset.id)
                            }}
                            className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-green-600/20 to-emerald-600/20 border border-green-500/30 rounded-xl hover:from-green-600/30 hover:to-emerald-600/30 transition-all duration-300 group"
                          >
                            <span className="text-2xl group-hover:scale-110 transition-transform">📁</span>
                            <div className="text-left">
                              <div className="text-white font-semibold text-sm">Documents</div>
                              <div className="text-gray-400 text-xs">View files & photos</div>
                            </div>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedAssetId(asset.id)
                            }}
                            className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 border border-cyan-500/30 rounded-xl hover:from-cyan-600/30 hover:to-blue-600/30 transition-all duration-300 group"
                          >
                            <span className="text-2xl group-hover:scale-110 transition-transform">📜</span>
                            <div className="text-left">
                              <div className="text-white font-semibold text-sm">History</div>
                              <div className="text-gray-400 text-xs">View timeline</div>
                            </div>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              generateQRCode(asset)
                            }}
                            className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 border border-indigo-500/30 rounded-xl hover:from-indigo-600/30 hover:to-purple-600/30 transition-all duration-300 group"
                          >
                            <span className="text-2xl group-hover:scale-110 transition-transform">📱</span>
                            <div className="text-left">
                              <div className="text-white font-semibold text-sm">QR Code</div>
                              <div className="text-gray-400 text-xs">Download code</div>
                            </div>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              printQRCode(asset)
                            }}
                            className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-xl hover:from-purple-600/30 hover:to-pink-600/30 transition-all duration-300 group"
                          >
                            <span className="text-2xl group-hover:scale-110 transition-transform">🖨️</span>
                            <div className="text-left">
                              <div className="text-white font-semibold text-sm">Print QR</div>
                              <div className="text-gray-400 text-xs">Print label</div>
                            </div>
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

        {filteredAssets.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 font-medium">No assets found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  )
}
