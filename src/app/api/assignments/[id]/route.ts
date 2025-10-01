import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params;

    // Only IT staff and admins can update assignments
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const { action, returnNotes } = body

    if (action === 'return') {
      // Find the assignment
      const assignment = await prisma.assignment.findUnique({
        where: { id },
        include: {
          asset: true,
          assignee: true
        }
      })

      if (!assignment) {
        return NextResponse.json({ error: 'Assignment not found' }, { status: 404 })
      }

      if (assignment.status !== 'ACTIVE') {
        return NextResponse.json({
          error: 'Assignment is not active'
        }, { status: 400 })
      }

      // Return asset and update assignment in a transaction
      const result = await prisma.$transaction(async (tx) => {
        // Update assignment status
        const updatedAssignment = await tx.assignment.update({
          where: { id },
          data: {
            status: 'RETURNED',
            endDate: new Date(),
            returnNotes: returnNotes || null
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

        // Update asset status back to AVAILABLE
        await tx.asset.update({
          where: { id: assignment.assetId },
          data: { status: 'AVAILABLE' }
        })

        return updatedAssignment
      })

      // Log the action
      await prisma.auditLog.create({
        data: {
          action: 'RETURN_ASSIGNMENT',
          entity: 'Assignment',
          entityId: result.id,
          details: {
            assetTag: result.asset.assetTag,
            assetName: result.asset.name,
            assigneeName: result.assignee.name,
            assigneeEmail: result.assignee.email,
            returnNotes: returnNotes
          },
          userId: session.user.id,
        }
      })

      return NextResponse.json(result)
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Error updating assignment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}