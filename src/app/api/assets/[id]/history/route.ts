import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

interface TimelineEvent {
  id: string
  type: string
  timestamp: Date
  icon: string
  title: string
  description: string
  metadata?: Record<string, unknown>
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: assetId } = await params

    // Get asset with all related history
    const asset = await prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        createdBy: {
          select: { name: true, email: true }
        },
        updatedBy: {
          select: { name: true, email: true }
        },
        assignments: {
          include: {
            assignee: {
              select: { name: true, email: true, department: true }
            }
          },
          orderBy: { startDate: 'desc' }
        },
        repairs: {
          include: {
            reportedBy: {
              select: { name: true, email: true }
            },
            assignedTo: {
              select: { name: true, email: true }
            }
          },
          orderBy: { startDate: 'desc' }
        },
        disposalRecord: {
          include: {
            disposedBy: {
              select: { name: true, email: true }
            }
          }
        }
      }
    })

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    }

    // Build timeline events from all history
    const timelineEvents: TimelineEvent[] = []

    // Asset creation event
    timelineEvents.push({
      id: `created-${asset.id}`,
      type: 'CREATED',
      timestamp: asset.createdAt,
      icon: '✨',
      title: 'Asset Created',
      description: `Asset ${asset.assetTag} was added to the system`,
      user: asset.createdBy,
      details: {
        assetTag: asset.assetTag,
        name: asset.name,
        category: asset.category,
        condition: asset.condition,
        status: asset.status
      }
    })

    // Assignment events
    asset.assignments.forEach(assignment => {
      timelineEvents.push({
        id: `assignment-start-${assignment.id}`,
        type: 'ASSIGNMENT_START',
        timestamp: assignment.startDate,
        icon: '👤',
        title: 'Asset Assigned',
        description: `Assigned to ${assignment.assignee.name || assignment.assignee.email}`,
        user: assignment.assignee,
        details: {
          status: assignment.status,
          notes: assignment.notes,
          department: assignment.assignee.department
        }
      })

      if (assignment.endDate) {
        timelineEvents.push({
          id: `assignment-end-${assignment.id}`,
          type: 'ASSIGNMENT_END',
          timestamp: assignment.endDate,
          icon: '↩️',
          title: 'Asset Returned',
          description: `Returned by ${assignment.assignee.name || assignment.assignee.email}`,
          user: assignment.assignee,
          details: {
            returnNotes: assignment.returnNotes,
            status: assignment.status
          }
        })
      }
    })

    // Repair events
    asset.repairs.forEach(repair => {
      timelineEvents.push({
        id: `repair-start-${repair.id}`,
        type: 'REPAIR_START',
        timestamp: repair.startDate,
        icon: '🔧',
        title: 'Repair Started',
        description: repair.issueDescription,
        user: repair.reportedBy,
        details: {
          repairType: repair.repairType,
          priority: repair.priority,
          vendor: repair.vendor,
          estimatedCost: repair.estimatedCost,
          status: repair.status
        }
      })

      if (repair.completionDate) {
        timelineEvents.push({
          id: `repair-end-${repair.id}`,
          type: 'REPAIR_END',
          timestamp: repair.completionDate,
          icon: '✅',
          title: 'Repair Completed',
          description: `Repair completed${repair.actualCost ? ` - Cost: $${repair.actualCost}` : ''}`,
          user: repair.assignedTo || repair.reportedBy,
          details: {
            actualCost: repair.actualCost,
            repairNotes: repair.repairNotes,
            status: repair.status
          }
        })
      }
    })

    // Disposal event
    if (asset.disposalRecord) {
      timelineEvents.push({
        id: `disposal-${asset.disposalRecord.id}`,
        type: 'DISPOSAL',
        timestamp: asset.disposalRecord.disposalDate,
        icon: '🗑️',
        title: 'Asset Disposed',
        description: `Disposed via ${asset.disposalRecord.method}`,
        user: asset.disposalRecord.disposedBy,
        details: {
          method: asset.disposalRecord.method,
          reason: asset.disposalRecord.reason,
          notes: asset.disposalRecord.notes
        }
      })
    }

    // Sort timeline by timestamp (newest first)
    timelineEvents.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )

    return NextResponse.json({
      asset: {
        id: asset.id,
        assetTag: asset.assetTag,
        name: asset.name,
        category: asset.category,
        status: asset.status,
        condition: asset.condition,
        location: asset.location,
        purchaseDate: asset.purchaseDate,
        purchasePrice: asset.purchasePrice,
        currency: asset.currency
      },
      timeline: timelineEvents,
      stats: {
        totalAssignments: asset.assignments.length,
        activeAssignments: asset.assignments.filter(a => a.status === 'ACTIVE').length,
        totalRepairs: asset.repairs.length,
        totalRepairCost: asset.repairs.reduce((sum, r) => sum + (r.actualCost || 0), 0),
        isDisposed: !!asset.disposalRecord
      }
    })
  } catch (error) {
    console.error('Error fetching asset history:', error)
    return NextResponse.json(
      { error: 'Failed to fetch asset history' },
      { status: 500 }
    )
  }
}