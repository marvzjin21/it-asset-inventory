import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get all statistics in parallel for better performance
    const [
      totalAssets,
      availableAssets,
      assignedAssets,
      inRepairAssets,
      disposedAssets,
      totalUsers,
      activeUsers,
      activeAssignments,
      assetsByCategory,
      recentAssignments,
      totalDisposals,
      recentDisposals
    ] = await Promise.all([
      // Total assets count
      prisma.asset.count(),

      // Available assets count
      prisma.asset.count({
        where: { status: 'AVAILABLE' }
      }),

      // Assigned assets count
      prisma.asset.count({
        where: { status: 'ASSIGNED' }
      }),

      // In repair assets count
      prisma.asset.count({
        where: { status: 'IN_REPAIR' }
      }),

      // Disposed assets count
      prisma.asset.count({
        where: { status: 'DISPOSED' }
      }),

      // Total users count
      prisma.user.count(),

      // Active users count
      prisma.user.count({
        where: { isActive: true }
      }),

      // Active assignments count
      prisma.assignment.count({
        where: { status: 'ACTIVE' }
      }),

      // Assets by category breakdown
      prisma.asset.groupBy({
        by: ['category'],
        _count: {
          category: true
        },
        orderBy: {
          _count: {
            category: 'desc'
          }
        }
      }),

      // Recent assignments (last 5)
      prisma.assignment.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          asset: {
            select: {
              assetTag: true,
              name: true
            }
          },
          assignee: {
            select: {
              name: true,
              email: true
            }
          }
        }
      }),

      // Total disposal records count
      prisma.disposalRecord.count(),

      // Recent disposals (last 5)
      prisma.disposalRecord.findMany({
        take: 5,
        orderBy: { disposalDate: 'desc' },
        include: {
          asset: {
            select: {
              assetTag: true,
              name: true,
              category: true
            }
          },
          disposedBy: {
            select: {
              name: true,
              email: true
            }
          }
        }
      })
    ])

    // Calculate utilization rate
    const utilizationRate = totalAssets > 0 ? Math.round((assignedAssets / totalAssets) * 100) : 0

    const stats = {
      assets: {
        total: totalAssets,
        available: availableAssets,
        assigned: assignedAssets,
        inRepair: inRepairAssets,
        disposed: disposedAssets,
        utilizationRate
      },
      users: {
        total: totalUsers,
        active: activeUsers
      },
      assignments: {
        active: activeAssignments
      },
      disposals: {
        total: totalDisposals
      },
      breakdown: {
        assetsByCategory: assetsByCategory.map(item => ({
          category: item.category,
          count: item._count.category
        }))
      },
      recent: {
        assignments: recentAssignments.map(assignment => ({
          id: assignment.id,
          assetTag: assignment.asset.assetTag,
          assetName: assignment.asset.name,
          assigneeName: assignment.assignee.name || assignment.assignee.email,
          assigneeEmail: assignment.assignee.email,
          createdAt: assignment.createdAt
        })),
        disposals: recentDisposals.map(disposal => ({
          id: disposal.id,
          assetTag: disposal.asset.assetTag,
          assetName: disposal.asset.name,
          category: disposal.asset.category,
          method: disposal.method,
          reason: disposal.reason,
          disposedByName: disposal.disposedBy.name || disposal.disposedBy.email,
          disposalDate: disposal.disposalDate
        }))
      }
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}