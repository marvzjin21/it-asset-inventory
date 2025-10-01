'use client'

import { useState, useEffect } from 'react'
import ApprovalStatusBadge from './ApprovalStatusBadge'
import { ApprovalStatus } from '@prisma/client'

interface ApprovalStep {
  id: string
  stepOrder: number
  status: string
  approverRole?: string
  approver?: {
    id: string
    name: string
    role: string
  }
  decision?: string
  comments?: string
  decidedAt?: string
}

interface ApprovalRequest {
  id: string
  requestType: string
  status: ApprovalStatus
  priority: string
  description: string
  requestAmount?: number
  createdAt: string
  submittedAt?: string
  completedAt?: string
  autoApproved: boolean
  approvalSteps: ApprovalStep[]
  asset?: {
    assetTag: string
    name: string
  }
}

export default function ApprovalHistory() {
  const [requests, setRequests] = useState<ApprovalRequest[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHistory()
  }, [])

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/approvals?limit=20')
      if (response.ok) {
        const result = await response.json()
        setRequests(data)
      }
    } catch (error) {
      console.error('Error fetching approval history:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleString()
  }

  const formatAmount = (amount?: number) => {
    if (!amount) return null
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount)
  }

  if (loading) {
    return <div className="p-4 text-center">Loading approval history...</div>
  }

  if (requests.length === 0) {
    return (
      <div className="p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Approval History</h2>
        <p className="text-gray-500">No approval requests found.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Approval History</h2>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Request
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Submitted
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Completed
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {requests.map((request) => (
              <tr key={request.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div>
                    <div className="font-medium text-gray-900">
                      {request.requestType.replace('_', ' ')}
                    </div>
                    <div className="text-sm text-gray-500">
                      {request.description}
                    </div>
                    {request.asset && (
                      <div className="text-xs text-gray-400 mt-1">
                        {request.asset.assetTag} - {request.asset.name}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <ApprovalStatusBadge status={request.status} size="sm" />
                  {request.autoApproved && (
                    <span className="ml-2 text-xs text-gray-500">
                      (Auto)
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {formatAmount(request.requestAmount) || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatDate(request.submittedAt)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatDate(request.completedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
