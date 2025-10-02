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

    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const method = searchParams.get('method')
    const reason = searchParams.get('reason')
    const disposedById = searchParams.get('disposedById')

    // Build filter conditions
    const where: Prisma.DisposalRecordWhereInput = {}
    if (method) where.method = method
    if (reason) where.reason = reason
    if (disposedById) where.disposedById = disposedById

    const [disposals, total] = await Promise.all([
      prisma.disposalRecord.findMany({
        where,
        include: {
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
              brand: true,
              model: true,
            }
          },
          disposedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          }
        },
        orderBy: { disposalDate: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.disposalRecord.count({ where })
    ])

    return NextResponse.json({
      disposals,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      }
    })
  } catch (error) {
    console.error('Error fetching disposals:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has IT_STAFF or ADMIN role
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    })

    if (!user || (user.role !== 'IT_STAFF' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 })
    }

    const body = await request.json()
    const { assetIds, method, reason, notes, requireApproval = true } = body

    // Validate that assetIds is an array
    if (!Array.isArray(assetIds) || assetIds.length === 0) {
      return NextResponse.json({ error: 'assetIds must be a non-empty array' }, { status: 400 })
    }

    // Check if all assets exist and are available (not assigned)
    const assets = await prisma.asset.findMany({
      where: {
        id: { in: assetIds }
      },
      include: {
        assignments: {
          where: { status: 'ACTIVE' }
        },
        disposalRecord: true
      }
    })

    // Validate assets
    const invalidAssets = assets.filter(asset =>
      asset.assignments.length > 0 || asset.disposalRecord !== null
    )

    if (invalidAssets.length > 0) {
      return NextResponse.json({
        error: 'Some assets cannot be disposed',
        details: invalidAssets.map(a => ({
          assetTag: a.assetTag,
          reason: a.assignments.length > 0 ? 'Asset is currently assigned' : 'Asset already disposed'
        }))
      }, { status: 400 })
    }

    if (assets.length !== assetIds.length) {
      return NextResponse.json({ error: 'Some assets not found' }, { status: 404 })
    }

    // For disposals, always require approval (critical action)
    if (requireApproval) {
      // Create approval request for first asset (disposal workflow handles one at a time)
      const firstAsset = assets[0]
      const approvalRequest = await createApprovalRequest({
        requestType: ApprovalRequestType.DISPOSAL,
        requestedById: session.user.id,
        description: `Disposal request: ${assetIds.length} asset(s) - ${method} due to ${reason}`,
        justification: notes,
        assetId: firstAsset.id,
        metadata: {
          assetIds,
          method,
          reason,
          assetTags: assets.map(a => a.assetTag).join(', '),
          count: assetIds.length,
        },
      })

      return NextResponse.json({
        message: 'Disposal request created and pending approval',
        approvalRequest,
      }, { status: 201 })
    }

    // Create disposal records and update asset status in a transaction
    const disposals = await prisma.$transaction(async (tx) => {
      const createdDisposals = []

      for (const assetId of assetIds) {
        // Create disposal record
        const disposal = await tx.disposalRecord.create({
          data: {
            method,
            reason,
            notes,
            assetId,
            disposedById: session.user.id,
          },
          include: {
            asset: {
              select: {
                id: true,
                assetTag: true,
                name: true,
                category: true,
              }
            },
            disposedBy: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        })

        // Update asset status to DISPOSED
        await tx.asset.update({
          where: { id: assetId },
          data: {
            status: 'DISPOSED',
            updatedById: session.user.id,
          }
        })

        // Create audit log
        await tx.auditLog.create({
          data: {
            action: 'DISPOSE_ASSET',
            entity: 'DisposalRecord',
            entityId: disposal.id,
            details: {
              assetTag: disposal.asset.assetTag,
              assetName: disposal.asset.name,
              method,
              reason,
            },
            userId: session.user.id,
          }
        })

        createdDisposals.push(disposal)
      }

      return createdDisposals
    })

    return NextResponse.json({
      message: `Successfully disposed ${disposals.length} asset(s)`,
      disposals
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating disposal:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}