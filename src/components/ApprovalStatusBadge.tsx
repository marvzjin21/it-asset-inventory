'use client'

import { ApprovalStatus } from '@prisma/client'

interface ApprovalStatusBadgeProps {
  status: ApprovalStatus
  size?: 'sm' | 'md' | 'lg'
}

const statusConfig: Record<
  ApprovalStatus,
  { label: string; color: string; bgColor: string }
> = {
  DRAFT: {
    label: 'Draft',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
  },
  PENDING: {
    label: 'Pending',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  IN_REVIEW: {
    label: 'In Review',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  APPROVED: {
    label: 'Approved',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
  REJECTED: {
    label: 'Rejected',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'text-gray-700',
    bgColor: 'bg-gray-200',
  },
  EXPIRED: {
    label: 'Expired',
    color: 'text-orange-700',
    bgColor: 'bg-orange-100',
  },
}

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
}

export default function ApprovalStatusBadge({
  status,
  size = 'md',
}: ApprovalStatusBadgeProps) {
  const config = statusConfig[status]

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${config.color} ${config.bgColor} ${sizeClasses[size]}`}
    >
      {config.label}
    </span>
  )
}
