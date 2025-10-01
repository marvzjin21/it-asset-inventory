import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHandler } from '@/lib/middleware';
import { updateAssetSchema, idParamSchema } from '@/lib/validations';
import { successResponse, NotFoundError, noContentResponse } from '@/lib/errors';

export const GET = createHandler(
  {
    requireAuth: true,
    paramsSchema: idParamSchema,
  },
  async ({ params }) => {
    const asset = await prisma.asset.findUnique({
      where: { id: params.id },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        updatedBy: {
          select: { id: true, name: true, email: true },
        },
        assignments: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
    });

    if (!asset) {
      throw new NotFoundError('Asset', params.id);
    }

    return successResponse(asset, 'Asset retrieved successfully');
  }
);

export const PUT = createHandler(
  {
    requireAuth: true,
    bodySchema: updateAssetSchema,
    paramsSchema: idParamSchema,
  },
  async ({ body, params, user }) => {
    // Remove assetTag from body to prevent overriding the existing one
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { assetTag, ...updateData } = body as typeof body & { assetTag?: string };

    const asset = await prisma.asset.update({
      where: { id: params.id },
      data: {
        ...updateData,
        updatedById: user.id,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        updatedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE_ASSET',
        entity: 'Asset',
        entityId: asset.id,
        details: { assetTag: asset.assetTag, name: asset.name },
        userId: user.id,
      },
    });

    return successResponse(asset, 'Asset updated successfully');
  }
);

export const DELETE = createHandler(
  {
    requireAuth: true,
    allowedRoles: ['IT_STAFF', 'ADMIN'],
    paramsSchema: idParamSchema,
  },
  async ({ params, user }) => {
    // Check if asset exists
    const asset = await prisma.asset.findUnique({
      where: { id: params.id },
    });

    if (!asset) {
      throw new NotFoundError('Asset', params.id);
    }

    // Delete asset
    await prisma.asset.delete({
      where: { id: params.id },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'DELETE_ASSET',
        entity: 'Asset',
        entityId: asset.id,
        details: { assetTag: asset.assetTag, name: asset.name },
        userId: user.id,
      },
    });

    return noContentResponse();
  }
);