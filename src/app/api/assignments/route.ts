import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createApprovalRequest } from '@/lib/approvalHelpers';
import { ApprovalRequestType, Prisma } from '@prisma/client';
import { createHandler } from '@/lib/middleware';
import { createAssignmentSchema, paginationSchema } from '@/lib/validations';
import { successResponse, createdResponse, NotFoundError, BadRequestError } from '@/lib/errors';
import { z } from 'zod';

const assignmentQuerySchema = paginationSchema.extend({
  status: z.enum(['ACTIVE', 'RETURNED', 'TERMINATED']).optional(),
  assigneeId: z.string().cuid().optional(),
  assetId: z.string().cuid().optional(),
});

export const GET = createHandler(
  {
    requireAuth: true,
    allowedRoles: ['IT_STAFF', 'ADMIN'],
    querySchema: assignmentQuerySchema,
  },
  async ({ query }) => {
    const { limit = 50, offset = 0, status, assigneeId, assetId } = query;

    // Build filter conditions with proper typing
    const where: Prisma.AssignmentWhereInput = {};
    if (status) where.status = status;
    if (assigneeId) where.assigneeId = assigneeId;
    if (assetId) where.assetId = assetId;

    const [assignments, total] = await Promise.all([
      prisma.assignment.findMany({
        where,
        include: {
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
              status: true,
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
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.assignment.count({ where }),
    ]);

    return successResponse(
      {
        assignments,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      },
      'Assignments retrieved successfully'
    );
  }
);

export const POST = createHandler(
  {
    requireAuth: true,
    allowedRoles: ['IT_STAFF', 'ADMIN'],
    bodySchema: createAssignmentSchema,
  },
  async ({ body, user }) => {
    const {
      assetId,
      assigneeId,
      notes,
      description,
      justification,
      priority,
      requestType,
      ...assignmentData
    } = body;

    // Check if asset exists and is available
    const asset = await prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      throw new NotFoundError('Asset', assetId);
    }

    if (asset.status !== 'AVAILABLE') {
      throw new BadRequestError('Asset is not available for assignment', {
        currentStatus: asset.status,
      });
    }

    // Check if user exists and is active
    const assignee = await prisma.user.findUnique({
      where: { id: assigneeId },
    });

    if (!assignee) {
      throw new NotFoundError('User', assigneeId);
    }

    if (!assignee.isActive) {
      throw new BadRequestError('Cannot assign assets to inactive users');
    }

    // Create approval request
    const approvalRequest = await createApprovalRequest({
      requestType: ApprovalRequestType.ASSIGNMENT,
      requestedById: user.id,
      description,
      justification,
      priority,
      assetId,
      metadata: {
        assetId,
        assigneeId,
        assetTag: asset.assetTag,
        assetName: asset.name,
        assigneeName: assignee.name,
        assigneeEmail: assignee.email,
        notes,
      },
    });

    return createdResponse(
      {
        message: 'Assignment request created and pending approval',
        approvalRequest,
      },
      'Assignment request created successfully'
    );
  }
);