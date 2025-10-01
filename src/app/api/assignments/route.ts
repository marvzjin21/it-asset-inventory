import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createApprovalRequest } from '@/lib/approvalHelpers'
import { ApprovalRequestType } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only IT staff and admins can view assignments
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const status = searchParams.get('status')
    const assigneeId = searchParams.get('assigneeId')
    const assetId = searchParams.get('assetId')

    // Build filter conditions
    const where: any = {}
    if (status) where.status = status
    if (assigneeId) where.assigneeId = assigneeId
    if (assetId) where.assetId = assetId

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
              status: true
            }
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.assignment.count({ where })
    ])

    return NextResponse.json({
      assignments,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      }
    })
  } catch (error) {
    console.error('Error fetching assignments:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only IT staff and admins can create assignments
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const { assetId, assigneeId, notes, requireApproval = true } = body

    // Check if asset exists and is available
    const asset = await prisma.asset.findUnique({
      where: { id: assetId }
    })

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    }

    if (asset.status !== 'AVAILABLE') {
      return NextResponse.json({
        error: 'Asset is not available for assignment'
      }, { status: 400 })
    }

    // Check if user exists and is active
    const assignee = await prisma.user.findUnique({
      where: { id: assigneeId }
    })

    if (!assignee) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (!assignee.isActive) {
      return NextResponse.json({
        error: 'Cannot assign assets to inactive users'
      }, { status: 400 })
    }

    // If approval required, create approval request instead
    if (requireApproval) {
      const approvalRequest = await createApprovalRequest({
        requestType: ApprovalRequestType.ASSIGNMENT,
        requestedById: session.user.id,
        description: `Asset assignment request: ${asset.assetTag} - ${asset.name} to ${assignee.name}`,
        justification: notes,
        assetId,
        metadata: {
          assetId,
          assigneeId,
          assetTag: asset.assetTag,
          assetName: asset.name,
          assigneeName: assignee.name,
          assigneeEmail: assignee.email,
        },
      })

      return NextResponse.json({
        message: 'Assignment request created and pending approval',
        approvalRequest,
      }, { status: 201 })
    }

    // Direct assignment (no approval) - for admins or auto-approved cases
    const result = await prisma.$transaction(async (tx) => {
      // Create the assignment
      const assignment = await tx.assignment.create({
        data: {
          assetId,
          assigneeId,
          notes: notes || null,
          status: 'ACTIVE'
        },
        include: {
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true
            }
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      })

      // Update asset status to ASSIGNED
      await tx.asset.update({
        where: { id: assetId },
        data: { status: 'ASSIGNED' }
      })

      return assignment
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_ASSIGNMENT',
        entity: 'Assignment',
        entityId: result.id,
        details: {
          assetTag: result.asset.assetTag,
          assetName: result.asset.name,
          assigneeName: result.assignee.name,
          assigneeEmail: result.assignee.email
        },
        userId: session.user.id,
      }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Error creating assignment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}