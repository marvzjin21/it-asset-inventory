import { prisma } from '@/lib/prisma';
import {
  ApprovalRequestType,
  ApprovalStatus,
  ApprovalStepStatus,
  ApprovalDecision,
  ApprovalPriority,
  Role,
} from '@prisma/client';
import {
  notifyApprovers,
  notifyRequestorDecision,
  notifyNextApprover,
} from '@/lib/approvalNotifications';

/**
 * Approval Workflow Configuration
 * Define approval chains and auto-approval thresholds
 */

export interface ApprovalConfig {
  requestType: ApprovalRequestType;
  autoApprovalThreshold?: number; // Auto-approve if amount <= threshold
  requiresManagerApproval: boolean;
  requiresITApproval: boolean;
  requiresAdminApproval: boolean;
  amountThresholds?: {
    manager?: number; // Require manager if amount > threshold
    it?: number; // Require IT if amount > threshold
    admin?: number; // Require admin if amount > threshold
  };
}

// Default approval configurations
export const APPROVAL_CONFIGS: Record<ApprovalRequestType, ApprovalConfig> = {
  ASSIGNMENT: {
    requestType: ApprovalRequestType.ASSIGNMENT,
    autoApprovalThreshold: 0, // All assignments need approval
    requiresManagerApproval: true,
    requiresITApproval: false,
    requiresAdminApproval: false,
  },
  REPAIR: {
    requestType: ApprovalRequestType.REPAIR,
    autoApprovalThreshold: 5000, // Auto-approve repairs under 5k PHP
    requiresManagerApproval: true,
    requiresITApproval: true,
    requiresAdminApproval: false,
    amountThresholds: {
      manager: 0, // Always require manager
      it: 5000, // Require IT if > 5k
      admin: 50000, // Require admin if > 50k
    },
  },
  DISPOSAL: {
    requestType: ApprovalRequestType.DISPOSAL,
    autoApprovalThreshold: 0, // All disposals need approval
    requiresManagerApproval: true,
    requiresITApproval: true,
    requiresAdminApproval: true, // Critical action
  },
  PURCHASE: {
    requestType: ApprovalRequestType.PURCHASE,
    autoApprovalThreshold: 10000, // Auto-approve purchases under 10k
    requiresManagerApproval: true,
    requiresITApproval: true,
    requiresAdminApproval: false,
    amountThresholds: {
      manager: 0, // Always require manager
      it: 10000, // Require IT if > 10k
      admin: 100000, // Require admin if > 100k
    },
  },
  TRANSFER: {
    requestType: ApprovalRequestType.TRANSFER,
    autoApprovalThreshold: 0, // All transfers need approval
    requiresManagerApproval: true,
    requiresITApproval: true,
    requiresAdminApproval: false,
  },
};

/**
 * Create approval request with appropriate approval steps
 */
export async function createApprovalRequest({
  requestType,
  requestedById,
  description,
  justification,
  requestAmount,
  priority = ApprovalPriority.NORMAL,
  metadata,
  // Entity IDs
  assetId,
  assignmentId,
  repairId,
  disposalId,
}: {
  requestType: ApprovalRequestType;
  requestedById: string;
  description: string;
  justification?: string;
  requestAmount?: number;
  priority?: ApprovalPriority;
  metadata?: Record<string, unknown>;
  assetId?: string;
  assignmentId?: string;
  repairId?: string;
  disposalId?: string;
}) {
  const config = APPROVAL_CONFIGS[requestType];
  const amount = requestAmount || 0;

  // Check auto-approval
  const autoApprovalThreshold = config.autoApprovalThreshold || 0;
  const autoApproved = amount <= autoApprovalThreshold && autoApprovalThreshold > 0;

  // Get requestor details for manager lookup
  const requestor = await prisma.user.findUnique({
    where: { id: requestedById },
    include: { manager: true },
  });

  // Determine required approval steps
  const approvalSteps: Array<{
    stepOrder: number;
    approverRole?: Role;
    approverId?: string;
    status: ApprovalStepStatus;
  }> = [];

  let stepOrder = 1;

  // Manager approval (if requestor has manager)
  if (
    config.requiresManagerApproval &&
    requestor?.managerId &&
    (!config.amountThresholds?.manager || amount > config.amountThresholds.manager)
  ) {
    approvalSteps.push({
      stepOrder: stepOrder++,
      approverId: requestor.managerId,
      status: autoApproved ? ApprovalStepStatus.SKIPPED : ApprovalStepStatus.PENDING,
    });
  }

  // IT Staff approval
  if (
    config.requiresITApproval &&
    (!config.amountThresholds?.it || amount > config.amountThresholds.it)
  ) {
    approvalSteps.push({
      stepOrder: stepOrder++,
      approverRole: Role.IT_STAFF,
      status: autoApproved ? ApprovalStepStatus.SKIPPED : ApprovalStepStatus.PENDING,
    });
  }

  // Admin approval
  if (
    config.requiresAdminApproval &&
    (!config.amountThresholds?.admin || amount > config.amountThresholds.admin)
  ) {
    approvalSteps.push({
      stepOrder: stepOrder++,
      approverRole: Role.ADMIN,
      status: autoApproved ? ApprovalStepStatus.SKIPPED : ApprovalStepStatus.PENDING,
    });
  }

  // Create approval request with steps
  const approvalRequest = await prisma.approvalRequest.create({
    data: {
      requestType,
      requestedById,
      description,
      justification,
      requestAmount,
      priority,
      metadata: metadata || {},
      autoApproved,
      autoApprovalReason: autoApproved
        ? `Auto-approved: amount ${amount} <= threshold ${autoApprovalThreshold}`
        : undefined,
      status: autoApproved ? ApprovalStatus.APPROVED : ApprovalStatus.PENDING,
      submittedAt: new Date(),
      completedAt: autoApproved ? new Date() : undefined,
      assetId,
      assignmentId,
      repairId,
      disposalId,
      approvalSteps: {
        create: approvalSteps,
      },
    },
    include: {
      approvalSteps: {
        include: {
          approver: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      },
      requestedBy: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  // Send notifications to approvers (skip if auto-approved)
  if (!autoApproved) {
    await notifyApprovers(approvalRequest.id, {
      requestId: approvalRequest.id,
      requestType,
      description,
      assetTag: metadata?.assetTag as string | undefined,
    }).catch((err) => {
      console.error('Failed to send approval notifications:', err);
    });
  }

  return approvalRequest;
}

/**
 * Process approval step decision
 */
export async function processApprovalStep({
  stepId,
  approverId,
  decision,
  comments,
}: {
  stepId: string;
  approverId: string;
  decision: ApprovalDecision;
  comments?: string;
}) {
  // Get approval step with request details
  const step = await prisma.approvalStep.findUnique({
    where: { id: stepId },
    include: {
      approvalRequest: {
        include: {
          approvalSteps: {
            orderBy: { stepOrder: 'asc' },
          },
        },
      },
      approver: true,
    },
  });

  if (!step) {
    throw new Error('Approval step not found');
  }

  // Verify approver authorization
  if (step.approverId && step.approverId !== approverId) {
    throw new Error('You are not authorized to approve this step');
  }

  // Check if step is for a role and approver has that role
  if (step.approverRole) {
    const approver = await prisma.user.findUnique({
      where: { id: approverId },
    });

    if (!approver) {
      throw new Error('Approver not found');
    }

    // Check role hierarchy: ADMIN can approve IT_STAFF steps
    const hasPermission =
      approver.role === step.approverRole ||
      (step.approverRole === Role.IT_STAFF && approver.role === Role.ADMIN);

    if (!hasPermission) {
      throw new Error(`You need ${step.approverRole} role to approve this step`);
    }

    // Assign approver if not yet assigned
    if (!step.approverId) {
      await prisma.approvalStep.update({
        where: { id: stepId },
        data: { approverId },
      });
    }
  }

  // Update step status
  const stepStatus =
    decision === ApprovalDecision.APPROVE
      ? ApprovalStepStatus.APPROVED
      : ApprovalStepStatus.REJECTED;

  const updatedStep = await prisma.approvalStep.update({
    where: { id: stepId },
    data: {
      status: stepStatus,
      decision,
      comments,
      decidedAt: new Date(),
    },
  });

  // Update overall approval request status
  const approvalRequest = step.approvalRequest;
  let newStatus = approvalRequest.status;

  if (decision === ApprovalDecision.REJECT) {
    // Any rejection = overall rejection
    newStatus = ApprovalStatus.REJECTED;
  } else if (decision === ApprovalDecision.APPROVE) {
    // Check if all required steps are approved
    const allSteps = approvalRequest.approvalSteps;
    const allApproved = allSteps.every(
      (s) =>
        s.status === ApprovalStepStatus.APPROVED ||
        s.status === ApprovalStepStatus.SKIPPED ||
        s.isOptional
    );

    if (allApproved) {
      newStatus = ApprovalStatus.APPROVED;
    } else {
      // Find next pending step
      const nextStep = allSteps.find((s) => s.status === ApprovalStepStatus.PENDING);
      newStatus = nextStep ? ApprovalStatus.IN_REVIEW : ApprovalStatus.APPROVED;
    }
  }

  // Update approval request
  await prisma.approvalRequest.update({
    where: { id: approvalRequest.id },
    data: {
      status: newStatus,
      completedAt:
        newStatus === ApprovalStatus.APPROVED || newStatus === ApprovalStatus.REJECTED
          ? new Date()
          : undefined,
    },
  });

  // Send notifications
  if (newStatus === ApprovalStatus.APPROVED || newStatus === ApprovalStatus.REJECTED) {
    // Notify requestor of final decision
    await notifyRequestorDecision(
      approvalRequest.id,
      newStatus,
      comments
    ).catch((err) => {
      console.error('Failed to send decision notification:', err);
    });
  } else if (decision === ApprovalDecision.APPROVE && newStatus === ApprovalStatus.IN_REVIEW) {
    // Notify next approver
    await notifyNextApprover(approvalRequest.id, step.stepOrder).catch((err) => {
      console.error('Failed to notify next approver:', err);
    });
  }

  return { step: updatedStep, newStatus };
}

/**
 * Get pending approvals for a user
 */
export async function getPendingApprovalsForUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Find all pending steps where:
  // 1. User is assigned directly, OR
  // 2. User's role matches the required role
  const pendingSteps = await prisma.approvalStep.findMany({
    where: {
      status: ApprovalStepStatus.PENDING,
      OR: [
        { approverId: userId },
        {
          approverRole: user.role,
          approverId: null, // Not yet assigned
        },
        // ADMIN can approve IT_STAFF steps
        ...(user.role === Role.ADMIN
          ? [
              {
                approverRole: Role.IT_STAFF,
                approverId: null,
              },
            ]
          : []),
      ],
    },
    include: {
      approvalRequest: {
        include: {
          requestedBy: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
            },
          },
        },
      },
    },
    orderBy: [
      { approvalRequest: { priority: 'desc' } },
      { approvalRequest: { createdAt: 'asc' } },
    ],
  });

  return pendingSteps;
}

/**
 * Get approval request history for a user
 */
export async function getApprovalHistory(userId: string, options?: { limit?: number }) {
  const approvalRequests = await prisma.approvalRequest.findMany({
    where: {
      requestedById: userId,
    },
    include: {
      approvalSteps: {
        include: {
          approver: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: { stepOrder: 'asc' },
      },
      requestedBy: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      asset: {
        select: {
          id: true,
          assetTag: true,
          name: true,
          category: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: options?.limit || 50,
  });

  return approvalRequests;
}

/**
 * Cancel approval request (only by requestor or admin)
 */
export async function cancelApprovalRequest(requestId: string, userId: string) {
  const request = await prisma.approvalRequest.findUnique({
    where: { id: requestId },
    include: {
      requestedBy: true,
    },
  });

  if (!request) {
    throw new Error('Approval request not found');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  // Only requestor or admin can cancel
  if (request.requestedById !== userId && user?.role !== Role.ADMIN) {
    throw new Error('Only the requestor or admin can cancel this request');
  }

  // Can't cancel completed requests
  if (
    request.status === ApprovalStatus.APPROVED ||
    request.status === ApprovalStatus.REJECTED
  ) {
    throw new Error('Cannot cancel a completed approval request');
  }

  const updated = await prisma.approvalRequest.update({
    where: { id: requestId },
    data: {
      status: ApprovalStatus.CANCELLED,
      completedAt: new Date(),
    },
  });

  return updated;
}

/**
 * Get approval statistics for dashboard
 */
export async function getApprovalStatistics(userId?: string) {
  const where = userId ? { requestedById: userId } : {};

  const [total, pending, approved, rejected, inReview] = await Promise.all([
    prisma.approvalRequest.count({ where }),
    prisma.approvalRequest.count({
      where: { ...where, status: ApprovalStatus.PENDING },
    }),
    prisma.approvalRequest.count({
      where: { ...where, status: ApprovalStatus.APPROVED },
    }),
    prisma.approvalRequest.count({
      where: { ...where, status: ApprovalStatus.REJECTED },
    }),
    prisma.approvalRequest.count({
      where: { ...where, status: ApprovalStatus.IN_REVIEW },
    }),
  ]);

  // Get average approval time (only for completed approvals)
  const completedRequests = await prisma.approvalRequest.findMany({
    where: {
      ...where,
      status: ApprovalStatus.APPROVED,
      completedAt: { not: null },
      submittedAt: { not: null },
    },
    select: {
      submittedAt: true,
      completedAt: true,
    },
  });

  let averageApprovalTimeHours = 0;
  if (completedRequests.length > 0) {
    const totalHours = completedRequests.reduce((sum, req) => {
      if (req.submittedAt && req.completedAt) {
        const diffMs = req.completedAt.getTime() - req.submittedAt.getTime();
        return sum + diffMs / (1000 * 60 * 60); // Convert to hours
      }
      return sum;
    }, 0);
    averageApprovalTimeHours = totalHours / completedRequests.length;
  }

  return {
    total,
    pending,
    approved,
    rejected,
    inReview,
    averageApprovalTimeHours: Math.round(averageApprovalTimeHours * 10) / 10,
  };
}

/**
 * Check if user can approve a specific step
 */
export async function canUserApproveStep(stepId: string, userId: string): Promise<boolean> {
  const step = await prisma.approvalStep.findUnique({
    where: { id: stepId },
    include: {
      approver: true,
    },
  });

  if (!step || step.status !== ApprovalStepStatus.PENDING) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return false;
  }

  // Direct assignment
  if (step.approverId === userId) {
    return true;
  }

  // Role-based approval
  if (step.approverRole) {
    return (
      user.role === step.approverRole ||
      (step.approverRole === Role.IT_STAFF && user.role === Role.ADMIN)
    );
  }

  return false;
}
