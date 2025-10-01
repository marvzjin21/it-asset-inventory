import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateNextAssetTag } from '@/lib/assetHelpers';
import { createHandler } from '@/lib/middleware';
import { createAssetSchema, assetQuerySchema } from '@/lib/validations';
import { successResponse, createdResponse } from '@/lib/errors';
import { Prisma } from '@prisma/client';

export const GET = createHandler(
  {
    requireAuth: true,
    querySchema: assetQuerySchema,
    rateLimit: 'query',
  },
  async ({ query }) => {
    const { limit = 50, offset = 0, status, category, condition, search } = query;

    // Build filter conditions with proper typing
    const where: Prisma.AssetWhereInput = {};

    if (status) where.status = status;
    if (category) where.category = category;
    if (condition) where.condition = condition;

    if (search) {
      where.OR = [
        { assetTag: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
        { model: { contains: search, mode: 'insensitive' } },
        { serialNumber: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        include: {
          createdBy: {
            select: { id: true, name: true, email: true },
          },
          updatedBy: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.asset.count({ where }),
    ]);

    return successResponse(
      {
        assets,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      },
      'Assets retrieved successfully'
    );
  }
);

export const POST = createHandler(
  {
    requireAuth: true,
    bodySchema: createAssetSchema,
    rateLimit: 'mutation',
  },
  async ({ body, user }) => {
    // Generate the next asset tag automatically
    const assetTag = await generateNextAssetTag();

    const asset = await prisma.asset.create({
      data: {
        ...body,
        assetTag,
        createdById: user.id,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_ASSET',
        entity: 'Asset',
        entityId: asset.id,
        details: { assetTag: asset.assetTag, name: asset.name },
        userId: user.id,
      },
    });

    return createdResponse(asset, 'Asset created successfully');
  }
);