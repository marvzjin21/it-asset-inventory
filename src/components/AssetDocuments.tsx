'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'

interface Document {
  id: string
  fileName: string
  originalName: string
  fileType: string
  fileSize: number
  filePath: string
  mimeType: string
  description?: string
  uploadedAt: string
  uploadedBy: {
    name?: string
    email: string
  }
}

interface AssetDocumentsProps {
  assetId: string
  onClose: () => void
}

export default function AssetDocuments({ assetId, onClose }: AssetDocumentsProps) {
  const { data: session } = useSession()
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileType, setFileType] = useState('PHOTO')
  const [description, setDescription] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [viewingImage, setViewingImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isITStaff = ['IT_STAFF', 'ADMIN'].includes(session?.user?.role || '')

  useEffect(() => {
    fetchDocuments()
  }, [assetId])

  const fetchDocuments = async () => {
    try {
      const response = await fetch(`/api/assets/${assetId}/documents`)
      if (response.ok) {
        const result = await response.json()
        const documentsData = result.data || result; setDocuments(Array.isArray(documentsData) ? documentsData : [])
      }
    } catch (error) {
      console.error('Error fetching documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string)
        }
        reader.readAsDataURL(file)
      } else {
        setPreviewUrl(null)
      }
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('fileType', fileType)
      if (description) formData.append('description', description)

      const response = await fetch(`/api/assets/${assetId}/documents`, {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        alert('Document uploaded successfully!')
        setSelectedFile(null)
        setPreviewUrl(null)
        setDescription('')
        setFileType('PHOTO')
        if (fileInputRef.current) fileInputRef.current.value = ''
        fetchDocuments()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload document')
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      alert('Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return

    try {
      const response = await fetch(`/api/assets/${assetId}/documents/${docId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        alert('Document deleted successfully!')
        fetchDocuments()
      } else {
        alert('Failed to delete document')
      }
    } catch (error) {
      console.error('Error deleting document:', error)
      alert('Failed to delete document')
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const getFileIcon = (mimeType: string, fileType: string) => {
    if (mimeType.startsWith('image/')) return '🖼️'
    if (mimeType === 'application/pdf') return '📄'
    if (fileType === 'RECEIPT') return '🧾'
    if (fileType === 'WARRANTY') return '📜'
    if (fileType === 'MANUAL') return '📖'
    if (fileType === 'CERTIFICATE') return '🏆'
    return '📎'
  }

  const photos = documents.filter(d => d.fileType === 'PHOTO')
  const otherDocs = documents.filter(d => d.fileType !== 'PHOTO')

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-zinc-900 rounded-3xl border border-zinc-800 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600/20 to-violet-600/20 border-b border-zinc-800 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-black text-white">📁 Asset Documents & Photos</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Upload Section */}
          {isITStaff && (
            <div className="bg-zinc-800/40 border border-zinc-700/50 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">📤 Upload New Document</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Select File</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileSelect}
                    className="w-full px-4 py-2 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Max 10MB. Images and PDFs only.</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">Document Type</label>
                  <select
                    value={fileType}
                    onChange={(e) => setFileType(e.target.value)}
                    className="w-full px-4 py-2 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="PHOTO">Photo</option>
                    <option value="RECEIPT">Purchase Receipt</option>
                    <option value="WARRANTY">Warranty Document</option>
                    <option value="MANUAL">Manual/Guide</option>
                    <option value="CERTIFICATE">Certificate</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-semibold text-gray-300 mb-2">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description..."
                  className="w-full px-4 py-2 bg-zinc-700/50 border border-zinc-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {previewUrl && (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-gray-300 mb-2">Preview:</p>
                  <img src={previewUrl} alt="Preview" className="max-w-xs rounded-lg border border-zinc-700" />
                </div>
              )}

              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="mt-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {uploading ? '⏳ Uploading...' : '📤 Upload Document'}
              </button>
            </div>
          )}

          {/* Photo Gallery */}
          {photos.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-white mb-4">🖼️ Photos ({photos.length})</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {photos.map((doc) => (
                  <div key={doc.id} className="relative group">
                    <div
                      onClick={() => setViewingImage(doc.filePath)}
                      className="aspect-square bg-zinc-800 rounded-xl overflow-hidden cursor-pointer border-2 border-zinc-700 hover:border-indigo-500 transition-all duration-300"
                    >
                      <img
                        src={doc.filePath}
                        alt={doc.originalName}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-all duration-300 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="flex gap-2">
                        <a
                          href={doc.filePath}
                          download={doc.originalName}
                          className="bg-green-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors"
                          onClick={(e) => e.stopPropagation()}
                        >
                          💾
                        </a>
                        {isITStaff && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(doc.id)
                            }}
                            className="bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                    {doc.description && (
                      <p className="text-xs text-gray-400 mt-1 truncate" title={doc.description}>
                        {doc.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Other Documents */}
          {otherDocs.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-white mb-4">📄 Documents ({otherDocs.length})</h3>
              <div className="space-y-2">
                {otherDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-zinc-800/40 border border-zinc-700/50 rounded-xl p-4 hover:bg-zinc-800/60 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <span className="text-3xl flex-shrink-0">{getFileIcon(doc.mimeType, doc.fileType)}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">{doc.originalName}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {doc.fileType} • {formatFileSize(doc.fileSize)} • Uploaded by {doc.uploadedBy.name || doc.uploadedBy.email}
                          </p>
                          {doc.description && (
                            <p className="text-xs text-gray-500 mt-1">{doc.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <a
                          href={doc.filePath}
                          download={doc.originalName}
                          className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-700 transition-colors"
                        >
                          💾 Download
                        </a>
                        {isITStaff && (
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-700 transition-colors"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && documents.length === 0 && (
            <div className="text-center py-12">
              <span className="text-6xl block mb-4">📭</span>
              <p className="text-gray-400 font-medium">No documents uploaded yet</p>
              {isITStaff && <p className="text-sm text-gray-500 mt-2">Upload photos, receipts, warranties and more!</p>}
            </div>
          )}
        </div>
      </div>

      {/* Image Viewer Modal */}
      {viewingImage && (
        <div
          className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4"
          onClick={() => setViewingImage(null)}
        >
          <img
            src={viewingImage}
            alt="Full size"
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={() => setViewingImage(null)}
            className="absolute top-4 right-4 text-white text-4xl hover:text-gray-300 transition-colors"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}