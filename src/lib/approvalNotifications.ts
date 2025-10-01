import { prisma } from '@/lib/prisma';
import { NotificationType, NotificationPriority } from '@prisma/client';

/**
 * Create notifications for approval workflow events
 */

interface ApprovalNotificationData {
  requestId: string;
  requestType: string;
  description: string;
  assetTag?: string;
}

/**
 * Notify approvers when a new approval request is created
 */
export async function notifyApprovers(
  approvalRequestId: string,
  notificationData: ApprovalNotificationData
) {
  const approvalRequest = await prisma.approvalRequest.findUnique({
    where: { id: approvalRequestId },
    include: {
      approvalSteps: {
        where: { status: 'PENDING' },
        orderBy: { stepOrder: 'asc' },
        include: {
          approver: true,
        },
      },
      requestedBy: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!approvalRequest) {
    return;
  }

  // Notify first pending approver(s)
  const firstStep = approvalRequest.approvalSteps[0];
  if (!firstStep) {
    return;
  }

  // If approver is assigned directly
  if (firstStep.approverId) {
    await prisma.notification.create({
      data: {
        userId: firstStep.approverId,
        type: NotificationType.APPROVAL_REQUIRED,
        priority: NotificationPriority.HIGH,
        title: 'New Approval Request',
        message: `${approvalRequest.requestedBy.name} submitted a ${notificationData.requestType} request: ${notificationData.description}`,
        relatedEntity: 'approval_request',
        relatedEntityId: approvalRequestId,
        metadata: {
          requestType: notificationData.requestType,
          assetTag: notificationData.assetTag,
        },
      },
    });
  } else if (firstStep.approverRole) {
    // Notify all users with the required role
    const approvers = await prisma.user.findMany({
      where: {
        role: firstStep.approverRole,
        isActive: true,
      },
    });

    const notifications = approvers.map((approver) => ({
      userId: approver.id,
      type: NotificationType.APPROVAL_REQUIRED,
      priority: NotificationPriority.HIGH,
      title: 'New Approval Request',
      message: `${approvalRequest.requestedBy.name} submitted a ${notificationData.requestType} request: ${notificationData.description}`,
      relatedEntity: 'approval_request',
      relatedEntityId: approvalRequestId,
      metadata: {
        requestType: notificationData.requestType,
        assetTag: notificationData.assetTag,
      },
    }));

    await prisma.notification.createMany({
      data: notifications,
    });
  }
}

/**
 * Notify requestor when approval is completed (approved or rejected)
 */
export async function notifyRequestorDecision(
  approvalRequestId: string,
  decision: 'APPROVED' | 'REJECTED',
  comments?: string
) {
  const approvalRequest = await prisma.approvalRequest.findUnique({
    where: { id: approvalRequestId },
    select: {
      requestedById: true,
      requestType: true,
      description: true,
    },
  });

  if (!approvalRequest) {
    return;
  }

  const isApproved = decision === 'APPROVED';

  await prisma.notification.create({
    data: {
      userId: approvalRequest.requestedById,
      type: NotificationType.APPROVAL_REQUIRED, // Using existing type
      priority: isApproved
        ? NotificationPriority.NORMAL
        : NotificationPriority.HIGH,
      title: `Request ${decision.toLowerCase()}`,
      message: `Your ${approvalRequest.requestType} request has been ${decision.toLowerCase()}.${
        comments ? ` Comment: ${comments}` : ''
      }`,
      relatedEntity: 'approval_request',
      relatedEntityId: approvalRequestId,
      metadata: {
        decision,
        comments,
      },
    },
  });
}

/**
 * Notify next approver when current step is approved
 */
export async function notifyNextApprover(
  approvalRequestId: string,
  currentStepOrder: number
) {
  const approvalRequest = await prisma.approvalRequest.findUnique({
    where: { id: approvalRequestId },
    include: {
      approvalSteps: {
        where: {
          stepOrder: currentStepOrder + 1,
        },
        include: {
          approver: true,
        },
      },
      requestedBy: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!approvalRequest || approvalRequest.approvalSteps.length === 0) {
    return;
  }

  const nextStep = approvalRequest.approvalSteps[0];

  if (nextStep.approverId) {
    await prisma.notification.create({
      data: {
        userId: nextStep.approverId,
        type: NotificationType.APPROVAL_REQUIRED,
        priority: NotificationPriority.HIGH,
        title: 'Approval Request - Your Turn',
        message: `A ${approvalRequest.requestType} request from ${approvalRequest.requestedBy.name} is now awaiting your approval.`,
        relatedEntity: 'approval_request',
        relatedEntityId: approvalRequestId,
      },
    });
  } else if (nextStep.approverRole) {
    // Notify all users with the required role
    const approvers = await prisma.user.findMany({
      where: {
        role: nextStep.approverRole,
        isActive: true,
      },
    });

    const notifications = approvers.map((approver) => ({
      userId: approver.id,
      type: NotificationType.APPROVAL_REQUIRED,
      priority: NotificationPriority.HIGH,
      title: 'Approval Request - Your Turn',
      message: `A ${approvalRequest.requestType} request from ${approvalRequest.requestedBy.name} is now awaiting your approval.`,
      relatedEntity: 'approval_request',
      relatedEntityId: approvalRequestId,
      metadata: {},
    }));

    await prisma.notification.createMany({
      data: notifications,
    });
  }
}

/**
 * Send reminder for pending approvals (can be called by cron job)
 */
export async function sendApprovalReminders() {
  // Find approval steps pending for more than 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const pendingSteps = await prisma.approvalStep.findMany({
    where: {
      status: 'PENDING',
      createdAt: {
        lte: oneDayAgo,
      },
    },
    include: {
      approvalRequest: {
        include: {
          requestedBy: {
            select: {
              name: true,
            },
          },
        },
      },
      approver: true,
    },
  });

  for (const step of pendingSteps) {
    if (step.approverId) {
      // Check if reminder was already sent
      const existingReminder = await prisma.notification.findFirst({
        where: {
          userId: step.approverId,
          relatedEntity: 'approval_request',
          relatedEntityId: step.approvalRequest.id,
          message: {
            contains: 'Reminder',
          },
          createdAt: {
            gte: oneDayAgo,
          },
        },
      });

      if (!existingReminder) {
        await prisma.notification.create({
          data: {
            userId: step.approverId,
            type: NotificationType.APPROVAL_REQUIRED,
            priority: NotificationPriority.HIGH,
            title: 'Reminder: Pending Approval',
            message: `Reminder: You have a pending ${step.approvalRequest.requestType} approval from ${step.approvalRequest.requestedBy.name}.`,
            relatedEntity: 'approval_request',
            relatedEntityId: step.approvalRequest.id,
          },
        });
      }
    }
  }

  return pendingSteps.length;
}
