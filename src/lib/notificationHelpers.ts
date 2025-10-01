import { prisma } from './prisma'

export type NotificationType =
  | 'WARRANTY_EXPIRING'
  | 'MAINTENANCE_DUE'
  | 'REPAIR_STATUS_UPDATE'
  | 'ASSIGNMENT_EXPIRING'
  | 'ASSET_RETURNED'
  | 'LOW_STOCK'
  | 'APPROVAL_REQUIRED'
  | 'SYSTEM_ALERT'

export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'

interface CreateNotificationParams {
  userId: string
  type: NotificationType
  title: string
  message: string
  priority?: NotificationPriority
  relatedEntity?: string
  relatedEntityId?: string
  metadata?: any
}

/**
 * Create a notification for a user
 */
export async function createNotification(params: CreateNotificationParams) {
  try {
    return await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        priority: params.priority || 'NORMAL',
        relatedEntity: params.relatedEntity,
        relatedEntityId: params.relatedEntityId,
        metadata: params.metadata
      }
    })
  } catch (error) {
    console.error('Error creating notification:', error)
    throw error
  }
}

/**
 * Create notifications for multiple users
 */
export async function createBulkNotifications(
  userIds: string[],
  params: Omit<CreateNotificationParams, 'userId'>
) {
  try {
    const notifications = userIds.map(userId => ({
      userId,
      type: params.type,
      title: params.title,
      message: params.message,
      priority: params.priority || 'NORMAL',
      relatedEntity: params.relatedEntity,
      relatedEntityId: params.relatedEntityId,
      metadata: params.metadata
    }))

    return await prisma.notification.createMany({
      data: notifications
    })
  } catch (error) {
    console.error('Error creating bulk notifications:', error)
    throw error
  }
}

/**
 * Send repair status update notification
 */
export async function notifyRepairStatusUpdate(
  repairId: string,
  status: string,
  userId: string,
  assetName: string
) {
  const statusMessages: Record<string, { title: string; message: string; priority: NotificationPriority }> = {
    IN_PROGRESS: {
      title: 'Repair Started',
      message: `Repair for ${assetName} is now in progress.`,
      priority: 'NORMAL'
    },
    WAITING_PARTS: {
      title: 'Repair Waiting for Parts',
      message: `Repair for ${assetName} is waiting for parts to arrive.`,
      priority: 'NORMAL'
    },
    WAITING_APPROVAL: {
      title: 'Repair Needs Approval',
      message: `Repair for ${assetName} requires your approval to proceed.`,
      priority: 'HIGH'
    },
    COMPLETED: {
      title: 'Repair Completed',
      message: `Repair for ${assetName} has been completed successfully!`,
      priority: 'NORMAL'
    },
    CANCELLED: {
      title: 'Repair Cancelled',
      message: `Repair for ${assetName} has been cancelled.`,
      priority: 'LOW'
    }
  }

  const statusInfo = statusMessages[status] || {
    title: 'Repair Status Updated',
    message: `Repair status for ${assetName} has been updated to ${status}.`,
    priority: 'NORMAL' as NotificationPriority
  }

  return createNotification({
    userId,
    type: 'REPAIR_STATUS_UPDATE',
    title: statusInfo.title,
    message: statusInfo.message,
    priority: statusInfo.priority,
    relatedEntity: 'repair',
    relatedEntityId: repairId,
    metadata: { assetName, status }
  })
}

/**
 * Send assignment expiring notification
 */
export async function notifyAssignmentExpiring(
  assignmentId: string,
  userId: string,
  assetName: string,
  daysUntilExpiry: number
) {
  return createNotification({
    userId,
    type: 'ASSIGNMENT_EXPIRING',
    title: 'Assignment Expiring Soon',
    message: `Your assignment for ${assetName} will expire in ${daysUntilExpiry} day(s). Please prepare to return the asset.`,
    priority: daysUntilExpiry <= 3 ? 'HIGH' : 'NORMAL',
    relatedEntity: 'assignment',
    relatedEntityId: assignmentId,
    metadata: { assetName, daysUntilExpiry }
  })
}

/**
 * Send asset returned notification
 */
export async function notifyAssetReturned(
  assetId: string,
  assigneeId: string,
  managerId: string,
  assetName: string,
  assigneeName: string
) {
  // Notify the manager
  return createNotification({
    userId: managerId,
    type: 'ASSET_RETURNED',
    title: 'Asset Returned',
    message: `${assigneeName} has returned ${assetName}.`,
    priority: 'NORMAL',
    relatedEntity: 'asset',
    relatedEntityId: assetId,
    metadata: { assetName, assigneeName }
  })
}

/**
 * Send approval required notification to IT staff/admins
 */
export async function notifyApprovalRequired(
  entityType: string,
  entityId: string,
  title: string,
  message: string
) {
  // Get all IT staff and admins
  const staff = await prisma.user.findMany({
    where: {
      role: {
        in: ['IT_STAFF', 'ADMIN']
      },
      isActive: true
    },
    select: { id: true }
  })

  if (staff.length === 0) return

  return createBulkNotifications(
    staff.map(s => s.id),
    {
      type: 'APPROVAL_REQUIRED',
      title,
      message,
      priority: 'HIGH',
      relatedEntity: entityType,
      relatedEntityId: entityId
    }
  )
}

/**
 * Send system alert to all users or specific roles
 */
export async function notifySystemAlert(
  title: string,
  message: string,
  priority: NotificationPriority = 'NORMAL',
  roles?: string[]
) {
  const users = await prisma.user.findMany({
    where: {
      ...(roles && roles.length > 0 && { role: { in: roles as any[] } }),
      isActive: true
    },
    select: { id: true }
  })

  if (users.length === 0) return

  return createBulkNotifications(
    users.map(u => u.id),
    {
      type: 'SYSTEM_ALERT',
      title,
      message,
      priority
    }
  )
}

/**
 * Send low stock alert for asset category
 */
export async function notifyLowStock(
  category: string,
  availableCount: number,
  threshold: number
) {
  // Get all IT staff and admins
  const staff = await prisma.user.findMany({
    where: {
      role: {
        in: ['IT_STAFF', 'ADMIN']
      },
      isActive: true
    },
    select: { id: true }
  })

  if (staff.length === 0) return

  return createBulkNotifications(
    staff.map(s => s.id),
    {
      type: 'LOW_STOCK',
      title: `Low Stock Alert: ${category}`,
      message: `Only ${availableCount} ${category} asset(s) available. Consider ordering more (threshold: ${threshold}).`,
      priority: availableCount === 0 ? 'URGENT' : availableCount <= threshold / 2 ? 'HIGH' : 'NORMAL',
      relatedEntity: 'asset',
      metadata: { category, availableCount, threshold }
    }
  )
}

/**
 * Send maintenance due notification
 */
export async function notifyMaintenanceDue(
  assetId: string,
  assetName: string,
  assetTag: string,
  maintenanceType: string,
  userId: string,
  dueDate?: Date
) {
  return createNotification({
    userId,
    type: 'MAINTENANCE_DUE',
    title: 'Maintenance Due',
    message: `${maintenanceType} maintenance is due for ${assetName} (${assetTag})${dueDate ? ' on ' + dueDate.toLocaleDateString() : ''}.`,
    priority: 'NORMAL',
    relatedEntity: 'asset',
    relatedEntityId: assetId,
    metadata: { assetName, assetTag, maintenanceType, dueDate }
  })
}