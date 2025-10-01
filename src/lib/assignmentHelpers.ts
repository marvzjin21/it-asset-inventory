import { prisma } from './prisma';
import { notifyAssignmentExpiring } from './notificationHelpers';

/**
 * Check for assignments expiring soon and create notifications
 * @param daysThreshold Number of days before expiration to trigger notification (default: 7)
 */
export async function checkAssignmentExpirations(daysThreshold: number = 7) {
  const today = new Date();
  const thresholdDate = new Date();
  thresholdDate.setDate(today.getDate() + daysThreshold);

  try {
    // Find active assignments with end dates within the threshold
    const expiringAssignments = await prisma.assignment.findMany({
      where: {
        status: 'ACTIVE',
        endDate: {
          gte: today,
          lte: thresholdDate,
        },
      },
      include: {
        asset: {
          select: {
            id: true,
            assetTag: true,
            name: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            managerId: true,
            manager: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    const notifications = [];

    for (const assignment of expiringAssignments) {
      if (!assignment.endDate) continue;

      const daysUntilExpiry = Math.ceil(
        (new Date(assignment.endDate).getTime() - today.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      // Check if notification already exists (avoid duplicates)
      const existingNotification = await prisma.notification.findFirst({
        where: {
          userId: assignment.assigneeId,
          relatedEntity: 'assignment',
          relatedEntityId: assignment.id,
          type: 'ASSIGNMENT_EXPIRING',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Within last 7 days
          },
        },
      });

      if (!existingNotification) {
        // Notify assignee
        await notifyAssignmentExpiring(
          assignment.id,
          assignment.assigneeId,
          assignment.asset.name,
          daysUntilExpiry
        );

        notifications.push({
          assignmentId: assignment.id,
          assigneeName: assignment.assignee.name,
          assetName: assignment.asset.name,
          daysUntilExpiry,
        });

        // Also notify manager if exists
        if (assignment.assignee.managerId && assignment.assignee.manager) {
          const managerNotificationExists = await prisma.notification.findFirst({
            where: {
              userId: assignment.assignee.managerId,
              relatedEntity: 'assignment',
              relatedEntityId: assignment.id,
              type: 'ASSIGNMENT_EXPIRING',
              createdAt: {
                gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              },
            },
          });

          if (!managerNotificationExists) {
            await prisma.notification.create({
              data: {
                userId: assignment.assignee.managerId,
                type: 'ASSIGNMENT_EXPIRING',
                title: 'Team Assignment Expiring',
                message: `Assignment for ${assignment.assignee.name} (${assignment.asset.name}) expires in ${daysUntilExpiry} day(s).`,
                priority: daysUntilExpiry <= 3 ? 'HIGH' : 'NORMAL',
                relatedEntity: 'assignment',
                relatedEntityId: assignment.id,
                metadata: {
                  assigneeName: assignment.assignee.name,
                  assetName: assignment.asset.name,
                  daysUntilExpiry,
                },
              },
            });
          }
        }
      }
    }

    return {
      success: true,
      assignmentsChecked: expiringAssignments.length,
      notificationsCreated: notifications.length,
      notifications,
    };
  } catch (error) {
    console.error('Error checking assignment expirations:', error);
    throw error;
  }
}

/**
 * Get assignments expiring soon
 */
export async function getExpiringAssignments(days: number = 7) {
  const today = new Date();
  const thresholdDate = new Date();
  thresholdDate.setDate(today.getDate() + days);

  return await prisma.assignment.findMany({
    where: {
      status: 'ACTIVE',
      endDate: {
        gte: today,
        lte: thresholdDate,
      },
    },
    include: {
      asset: {
        select: {
          id: true,
          assetTag: true,
          name: true,
          category: true,
        },
      },
      assignee: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      endDate: 'asc',
    },
  });
}

/**
 * Get overdue assignments (past end date but still active)
 */
export async function getOverdueAssignments() {
  const today = new Date();

  return await prisma.assignment.findMany({
    where: {
      status: 'ACTIVE',
      endDate: {
        lt: today,
      },
    },
    include: {
      asset: {
        select: {
          id: true,
          assetTag: true,
          name: true,
          category: true,
        },
      },
      assignee: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      endDate: 'asc',
    },
  });
}
