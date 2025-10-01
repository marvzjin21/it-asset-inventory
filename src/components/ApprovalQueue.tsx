'use client'

import { useState, useEffect } from 'react'
import { ApprovalDecision } from '@prisma/client'
import ApprovalStatusBadge from './ApprovalStatusBadge'

interface ApprovalStep {
  id: string
  stepOrder: number
  status: string
  approverRole?: string
  approver?: {
    id: string
    name: string
    email: string
    role: string
  }
  decision?: string
  comments?: string
  decidedAt?: string
}

interface ApprovalRequest {
  id: string
  requestType: string
  status: string
  priority: string
  description: string
  justification?: string
  requestAmount?: number
  createdAt: string
  submittedAt?: string
  requestedBy: {
    id: string
    name: string
    email: string
    role: string
  }
  asset?: {
    id: string
    assetTag: string
    name: string
    category: string
  }
}

interface PendingApproval {
  id: string
  stepOrder: number
  status: string
  approvalRequest: ApprovalRequest
}

export default function ApprovalQueue() {
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [processingStep, setProcessingStep] = useState<string | null>(null)
  const [selectedStep, setSelectedStep] = useState<PendingApproval | null>(null)
  const [comments, setComments] = useState('')

  useEffect(() => {
    fetchPendingApprovals()
  }, [])

  const fetchPendingApprovals = async () => {
    try {
      const response = await fetch('/api/approvals/pending')
      if (response.ok) {
        const result = await response.json()
        const approvalsData = result.data || result; setPendingApprovals(Array.isArray(approvalsData) ? approvalsData : [])
      }
    } catch (error) {
      console.error('Error fetching pending approvals:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApproval = async (
    stepId: string,
    decision: ApprovalDecision
  ) => {
    setProcessingStep(stepId)
    try {
      const response = await fetch(`/api/approvals/${stepId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, comments }),
      })

      if (response.ok) {
        // Refresh the list
        await fetchPendingApprovals()
        setSelectedStep(null)
        setComments('')
        alert(`Request ${decision.toLowerCase()} successfully!`)
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error processing approval:', error)
      alert('Failed to process approval')
    } finally {
      setProcessingStep(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatAmount = (amount?: number) => {
    if (!amount) return 'N/A'
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(amount)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'text-red-600 font-bold'
      case 'HIGH':
        return 'text-orange-600 font-semibold'
      case 'NORMAL':
        return 'text-blue-600'
      case 'LOW':
        return 'text-gray-600'
      default:
        return 'text-gray-600'
    }
  }

  if (loading) {
    return <div className="p-4 text-center">Loading pending approvals...</div>
  }

  if (pendingApprovals.length === 0) {
    return (
      <div className="p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Approval Queue</h2>
        <p className="text-gray-500">No pending approvals at this time.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">
          Approval Queue ({pendingApprovals.length})
        </h2>
      </div>

      <div className="grid gap-4">
        {pendingApprovals.map((approval) => (
          <div
            key={approval.id}
            className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-semibold text-lg">
                    {approval.approvalRequest.requestType.replace('_', ' ')}
                  </span>
                  <ApprovalStatusBadge
                    status={approval.approvalRequest.status as any}
                    size="sm"
                  />
                  <span
                    className={`text-sm ${getPriorityColor(
                      approval.approvalRequest.priority
                    )}`}
                  >
                    {approval.approvalRequest.priority}
                  </span>
                </div>
                <p className="text-gray-700 mb-2">
                  {approval.approvalRequest.description}
                </p>
                {approval.approvalRequest.asset && (
                  <p className="text-sm text-gray-600">
                    Asset: {approval.approvalRequest.asset.assetTag} -{' '}
                    {approval.approvalRequest.asset.name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div>
                <span className="text-gray-600">Requested by:</span>
                <p className="font-medium">
                  {approval.approvalRequest.requestedBy.name}
                </p>
              </div>
              <div>
                <span className="text-gray-600">Submitted:</span>
                <p className="font-medium">
                  {approval.approvalRequest.submittedAt
                    ? formatDate(approval.approvalRequest.submittedAt)
                    : 'N/A'}
                </p>
              </div>
              {approval.approvalRequest.requestAmount && (
                <div>
                  <span className="text-gray-600">Amount:</span>
                  <p className="font-medium">
                    {formatAmount(approval.approvalRequest.requestAmount)}
                  </p>
                </div>
              )}
              <div>
                <span className="text-gray-600">Approval Step:</span>
                <p className="font-medium">Step {approval.stepOrder}</p>
              </div>
            </div>

            {approval.approvalRequest.justification && (
              <div className="mb-4 p-3 bg-gray-50 rounded">
                <span className="text-sm text-gray-600">Justification:</span>
                <p className="text-sm mt-1">
                  {approval.approvalRequest.justification}
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setSelectedStep(approval)}
                disabled={processingStep === approval.id}
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
              >
                Approve
              </button>
              <button
                onClick={() => {
                  setSelectedStep(approval)
                  setComments('')
                }}
                disabled={processingStep === approval.id}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Approval Decision Modal */}
      {selectedStep && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-lg w-full">
            <h3 className="text-lg font-semibold mb-4">
              Confirm Decision
            </h3>
            <p className="text-gray-700 mb-4">
              {selectedStep.approvalRequest.description}
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comments (optional)
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2"
                rows={3}
                placeholder="Add any comments about your decision..."
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() =>
                  handleApproval(selectedStep.id, ApprovalDecision.APPROVE)
                }
                disabled={!!processingStep}
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
              >
                Approve
              </button>
              <button
                onClick={() =>
                  handleApproval(selectedStep.id, ApprovalDecision.REJECT)
                }
                disabled={!!processingStep}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
              >
                Reject
              </button>
              <button
                onClick={() => {
                  setSelectedStep(null)
                  setComments('')
                }}
                disabled={!!processingStep}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
