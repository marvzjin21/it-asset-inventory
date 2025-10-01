import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createHandler } from '@/lib/middleware';
import { createUserSchema, userQuerySchema } from '@/lib/validations';
import { successResponse, createdResponse, ConflictError, BadRequestError } from '@/lib/errors';
import { Prisma } from '@prisma/client';

export const GET = createHandler(
  {
    requireAuth: true,
    allowedRoles: ['ADMIN'],
    querySchema: userQuerySchema,
  },
  async ({ query }) => {
    const { role, department, isActive, search } = query;

    // Build filter conditions with proper typing
    const where: Prisma.UserWhereInput = {};
    if (role) where.role = role;
    if (department) where.department = department;
    if (isActive !== undefined) where.isActive = isActive;

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { employeeId: { contains: search, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        employeeId: true,
        department: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            createdAssets: true,
            assignments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse({ users }, 'Users retrieved successfully');
  }
);

export const POST = createHandler(
  {
    requireAuth: true,
    allowedRoles: ['ADMIN'],
    bodySchema: createUserSchema,
  },
  async ({ body, user: currentUser }) => {
    const { email, employeeId, managerId, ...userData } = body;

    // Validate employeeId uniqueness if provided
    if (employeeId) {
      const existingEmployee = await prisma.user.findUnique({
        where: { employeeId },
      });

      if (existingEmployee) {
        throw new ConflictError('Employee ID already exists');
      }
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Validate manager exists if provided
    if (managerId) {
      const manager = await prisma.user.findUnique({
        where: { id: managerId },
      });

      if (!manager) {
        throw new BadRequestError('Manager not found');
      }
    }

    const newUser = await prisma.user.create({
      data: {
        email,
        employeeId,
        managerId,
        ...userData,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        employeeId: true,
        department: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_USER',
        entity: 'User',
        entityId: newUser.id,
        details: {
          email: newUser.email,
          name: newUser.name,
          employeeId: newUser.employeeId,
          department: newUser.department,
          role: newUser.role,
          managerId,
        },
        userId: currentUser.id,
      },
    });

    return createdResponse(newUser, 'User created successfully');
  }
);