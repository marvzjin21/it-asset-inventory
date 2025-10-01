'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'

interface AssetFormProps {
  asset?: any
  onCancel: () => void
  onSave?: () => void
}

export default function AssetForm({ asset, onCancel, onSave }: AssetFormProps) {
  const { data: session } = useSession()
  const [formData, setFormData] = useState({
    name: asset?.name || '',
    description: asset?.description || '',
    category: asset?.category || 'COMPUTER',
    type: asset?.type || '',
    brand: asset?.brand || '',
    model: asset?.model || '',
    serialNumber: asset?.serialNumber || '',
    condition: asset?.condition || 'NEW',
    status: asset?.status || 'AVAILABLE',
    location: asset?.location || '',
    purchaseDate: asset?.purchaseDate ? new Date(asset.purchaseDate).toISOString().split('T')[0] : '',
    purchasePrice: asset?.purchasePrice || '',
    currency: asset?.currency || 'PHP',
    warranty: asset?.warranty || '',
    notes: asset?.notes || '',
  })

  const [loading, setLoading] = useState(false)
  const [displayPrice, setDisplayPrice] = useState(
    asset?.purchasePrice ? asset.purchasePrice.toLocaleString() : ''
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const url = asset ? `/api/assets/${asset.id}` : '/api/assets'
      const method = asset ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          purchaseDate: formData.purchaseDate ? new Date(formData.purchaseDate) : null,
          purchasePrice: formData.purchasePrice ? parseFloat(formData.purchasePrice) : null,
        }),
      })

      if (response.ok) {
        onSave?.()
        onCancel()
      } else {
        console.error('Failed to save asset')
      }
    } catch (error) {
      console.error('Error saving asset:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, '') // Remove existing commas

    // Only allow numbers and decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setFormData(prev => ({
        ...prev,
        purchasePrice: value
      }))

      // Format with commas for display
      if (value) {
        const parts = value.split('.')
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
        setDisplayPrice(parts.join('.'))
      } else {
        setDisplayPrice('')
      }
    }
  }

  return (
    <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 rounded-xl shadow-2xl">
      <div className="p-6 border-b border-zinc-800/50">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <span className="text-3xl">{asset ? '✏️' : '➕'}</span>
          {asset ? 'Edit Asset' : 'Add New Asset'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {asset && (
          <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg backdrop-blur-sm">
            <p className="text-sm text-blue-400">
              <strong className="text-blue-300">Asset Tag:</strong> {asset.assetTag}
            </p>
          </div>
        )}

        {!asset && (
          <div className="mb-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg backdrop-blur-sm">
            <p className="text-sm text-green-400">
              <strong className="text-green-300">Asset Tag:</strong> Will be automatically generated (AT-0001, AT-0002, etc.)
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Asset Name *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Category *
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            >
              <option value="COMPUTER">Computer</option>
              <option value="LAPTOP">Laptop</option>
              <option value="MONITOR">Monitor</option>
              <option value="PRINTER">Printer</option>
              <option value="PHONE">Phone</option>
              <option value="TABLET">Tablet</option>
              <option value="ACCESSORY">Accessory</option>
              <option value="NETWORK">Network</option>
              <option value="SERVER">Server</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Type
            </label>
            <input
              type="text"
              name="type"
              list="type-options"
              value={formData.type}
              onChange={handleChange}
              placeholder="Select or type custom value"
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
            <datalist id="type-options">
              <option value="Desktop" />
              <option value="Laptop" />
              <option value="All-in-One" />
              <option value="Workstation" />
              <option value="LED Monitor" />
              <option value="LCD Monitor" />
              <option value="Laser Printer" />
              <option value="Inkjet Printer" />
              <option value="Smartphone" />
              <option value="Feature Phone" />
              <option value="Router" />
              <option value="Switch" />
              <option value="Access Point" />
              <option value="Keyboard" />
              <option value="Mouse" />
              <option value="Headset" />
              <option value="Webcam" />
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Brand
            </label>
            <input
              type="text"
              name="brand"
              list="brand-options"
              value={formData.brand}
              onChange={handleChange}
              placeholder="Select or type custom value"
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
            <datalist id="brand-options">
              <option value="Dell" />
              <option value="HP" />
              <option value="Lenovo" />
              <option value="Apple" />
              <option value="Asus" />
              <option value="Acer" />
              <option value="Microsoft" />
              <option value="Samsung" />
              <option value="LG" />
              <option value="Canon" />
              <option value="Epson" />
              <option value="Brother" />
              <option value="Cisco" />
              <option value="TP-Link" />
              <option value="Netgear" />
              <option value="Logitech" />
              <option value="Razer" />
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Model
            </label>
            <input
              type="text"
              name="model"
              list="model-options"
              value={formData.model}
              onChange={handleChange}
              placeholder="Select or type custom value"
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
            <datalist id="model-options">
              <option value="OptiPlex 7090" />
              <option value="Latitude 5420" />
              <option value="Vostro 3510" />
              <option value="EliteBook 840" />
              <option value="ProBook 450" />
              <option value="ThinkPad T14" />
              <option value="ThinkCentre M70q" />
              <option value="MacBook Pro" />
              <option value="MacBook Air" />
              <option value="iMac" />
              <option value="VivoBook 15" />
              <option value="ROG Strix" />
              <option value="Aspire 5" />
            </datalist>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Serial Number
            </label>
            <input
              type="text"
              name="serialNumber"
              value={formData.serialNumber}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Condition *
            </label>
            <select
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            >
              <option value="NEW">New</option>
              <option value="EXCELLENT">Excellent</option>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
              <option value="POOR">Poor</option>
              <option value="DAMAGED">Damaged</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Location
            </label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Purchase Date
            </label>
            <input
              type="date"
              name="purchaseDate"
              value={formData.purchaseDate}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Purchase Price
            </label>
            <div className="flex gap-2">
              <select
                name="currency"
                value={formData.currency}
                onChange={handleChange}
                className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white"
              >
                <option value="PHP">₱ PHP</option>
                <option value="USD">$ USD</option>
              </select>
              <input
                type="text"
                name="purchasePrice"
                value={displayPrice}
                onChange={handlePriceChange}
                placeholder="0.00"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Warranty
            </label>
            <input
              type="text"
              name="warranty"
              value={formData.warranty}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Notes
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            rows={3}
            className="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500 transition-all"
          />
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 text-white font-semibold bg-zinc-800/60 border border-zinc-700/60 rounded-xl hover:bg-zinc-700/80 hover:scale-105 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 text-white font-bold rounded-xl hover:from-indigo-700 hover:via-indigo-600 hover:to-indigo-700 shadow-2xl shadow-indigo-500/40 hover:shadow-indigo-500/60 hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Saving...' : asset ? '✓ Update Asset' : '✓ Create Asset'}
          </button>
        </div>
      </form>
    </div>
  )
}