import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createApprovalRequest } from '@/lib/approvalHelpers'
import { ApprovalRequestType, Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only IT staff and admins can view repairs
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const assetId = searchParams.get('assetId')
    const assignedToId = searchParams.get('assignedToId')

    // Build filter conditions
    const where: Prisma.RepairWhereInput = {}
    if (status) where.status = status
    if (priority) where.priority = priority
    if (assetId) where.assetId = assetId
    if (assignedToId) where.assignedToId = assignedToId

    const [repairs, total] = await Promise.all([
      prisma.repair.findMany({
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
          reportedBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          assignedTo: {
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
      prisma.repair.count({ where })
    ])

    return NextResponse.json({
      repairs,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      }
    })
  } catch (error) {
    console.error('Error fetching repairs:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only IT staff and admins can create repairs
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const {
      assetId,
      issueDescription,
      repairType,
      priority,
      vendor,
      estimatedCost,
      estimatedCompletion,
      assignedToId,
      notes,
      requireApproval = false // Repairs can optionally require approval for high costs
    } = body

    if (!assetId || !issueDescription || !repairType) {
      return NextResponse.json({
        error: 'Asset, issue description, and repair type are required'
      }, { status: 400 })
    }

    // Verify asset exists
    const asset = await prisma.asset.findUnique({
      where: { id: assetId },
      select: {
        id: true,
        assetTag: true,
        name: true,
        status: true
      }
    })

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    }

    // Verify assigned user exists if provided
    if (assignedToId) {
      const assignedUser = await prisma.user.findUnique({
        where: { id: assignedToId },
        select: { id: true, name: true, email: true, isActive: true }
      })

      if (!assignedUser) {
        return NextResponse.json({ error: 'Assigned user not found' }, { status: 404 })
      }

      if (!assignedUser.isActive) {
        return NextResponse.json({
          error: 'Cannot assign repair to inactive user'
        }, { status: 400 })
      }
    }

    const cost = estimatedCost ? parseFloat(estimatedCost) : 0

    // If approval required or cost exceeds threshold, create approval request
    if (requireApproval || cost > 5000) {
      const approvalRequest = await createApprovalRequest({
        requestType: ApprovalRequestType.REPAIR,
        requestedById: session.user.id,
        description: `Repair request: ${asset.assetTag} - ${issueDescription}`,
        justification: notes,
        requestAmount: cost,
        assetId,
        metadata: {
          assetId,
          assetTag: asset.assetTag,
          assetName: asset.name,
          issueDescription,
          repairType,
          priority: priority || 'MEDIUM',
          vendor,
          estimatedCost: cost,
          estimatedCompletion,
          assignedToId,
        },
      })

      return NextResponse.json({
        message: 'Repair request created and pending approval',
        approvalRequest,
      }, { status: 201 })
    }

    // Direct repair creation (no approval needed for low-cost repairs)
    const result = await prisma.$transaction(async (tx) => {
      // Create repair
      const repair = await tx.repair.create({
        data: {
          assetId,
          issueDescription,
          repairType,
          priority: priority || 'MEDIUM',
          vendor: vendor || null,
          estimatedCost: cost || null,
          estimatedCompletion: estimatedCompletion ? new Date(estimatedCompletion) : null,
          reportedById: session.user.id,
          assignedToId: assignedToId || null,
          notes: notes || null,
          status: assignedToId ? 'IN_PROGRESS' : 'PENDING'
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
          reportedBy: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      })

      // Update asset status to IN_REPAIR
      await tx.asset.update({
        where: { id: assetId },
        data: { status: 'IN_REPAIR' }
      })

      return repair
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_REPAIR',
        entity: 'Repair',
        entityId: result.id,
        details: {
          assetTag: result.asset.assetTag,
          assetName: result.asset.name,
          issueDescription: result.issueDescription,
          repairType: result.repairType,
          priority: result.priority,
          vendor: result.vendor,
          assignedTo: result.assignedTo?.name
        },
        userId: session.user.id,
      }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Error creating repair:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}