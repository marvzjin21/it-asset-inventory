import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params;
    const user_session = session.user as { id: string; role: string };

    // Only admins can view user details
    if (user_session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            asset: {
              select: { id: true, assetTag: true, name: true }
            }
          }
        },
        createdAssets: {
          select: { id: true, assetTag: true, name: true }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params;
    const user_session = session.user as { id: string; role: string };

    // Only admins can update users
    if (user_session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const { name, employeeId, department, role, managerId, isActive } = body

    // Validate employeeId uniqueness if provided and changed
    if (employeeId) {
      const existingEmployee = await prisma.user.findFirst({
        where: {
          employeeId,
          NOT: { id }
        }
      })

      if (existingEmployee) {
        return NextResponse.json({ error: 'Employee ID already exists' }, { status: 400 })
      }
    }

    // Validate manager exists if provided
    if (managerId) {
      if (managerId === id) {
        return NextResponse.json({ error: 'User cannot be their own manager' }, { status: 400 })
      }

      const manager = await prisma.user.findUnique({
        where: { id: managerId }
      })

      if (!manager) {
        return NextResponse.json({ error: 'Manager not found' }, { status: 400 })
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        name,
        employeeId: employeeId || null,
        department: department || null,
        role,
        managerId: managerId || null,
        isActive,
        updatedAt: new Date()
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
        updatedAt: true
      }
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE_USER',
        entity: 'User',
        entityId: user.id,
        details: {
          email: user.email,
          name: user.name,
          employeeId: user.employeeId,
          department: user.department,
          role: user.role,
          managerId: managerId,
          isActive: user.isActive
        },
        userId: session.user.id,
      }
    })

    return NextResponse.json(user)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only admins can delete users
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Check if user has active assignments
    const userWithAssignments = await prisma.user.findUnique({
      where: { id },
      include: {
        assignments: {
          where: { status: 'ACTIVE' }
        }
      }
    })

    if (!userWithAssignments) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (userWithAssignments.assignments.length > 0) {
      return NextResponse.json({
        error: 'Cannot delete user with active asset assignments'
      }, { status: 400 })
    }

    // Instead of deleting, deactivate the user to preserve audit trail
    const user = await prisma.user.update({
      where: { id },
      data: {
        isActive: false,
        updatedAt: new Date()
      }
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'DEACTIVATE_USER',
        entity: 'User',
        entityId: user.id,
        details: { email: user.email, name: user.name },
        userId: session.user.id,
      }
    })

    return NextResponse.json({ message: 'User deactivated successfully' })
  } catch (error) {
    console.error('Error deactivating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}