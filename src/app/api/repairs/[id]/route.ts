import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notifyRepairStatusUpdate } from '@/lib/notificationHelpers'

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

    // Only IT staff and admins can update repairs
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const {
      status,
      vendor,
      estimatedCost,
      actualCost,
      estimatedCompletion,
      completionDate,
      assignedToId,
      repairNotes,
      notes,
      warranty
    } = body

    // Find the repair
    const existingRepair = await prisma.repair.findUnique({
      where: { id },
      include: {
        asset: true
      }
    })

    if (!existingRepair) {
      return NextResponse.json({ error: 'Repair not found' }, { status: 404 })
    }

    // Verify assigned user exists if provided
    if (assignedToId) {
      const assignedUser = await prisma.user.findUnique({
        where: { id: assignedToId },
        select: { id: true, isActive: true }
      })

      if (!assignedUser || !assignedUser.isActive) {
        return NextResponse.json({
          error: 'Invalid assigned user'
        }, { status: 400 })
      }
    }

    // Update repair and potentially asset status in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update repair
      const updatedRepair = await tx.repair.update({
        where: { id },
        data: {
          status: status || existingRepair.status,
          vendor: vendor !== undefined ? vendor : existingRepair.vendor,
          estimatedCost: estimatedCost !== undefined ? (estimatedCost ? parseFloat(estimatedCost) : null) : existingRepair.estimatedCost,
          actualCost: actualCost !== undefined ? (actualCost ? parseFloat(actualCost) : null) : existingRepair.actualCost,
          estimatedCompletion: estimatedCompletion !== undefined ? (estimatedCompletion ? new Date(estimatedCompletion) : null) : existingRepair.estimatedCompletion,
          completionDate: completionDate !== undefined ? (completionDate ? new Date(completionDate) : null) : existingRepair.completionDate,
          assignedToId: assignedToId !== undefined ? assignedToId : existingRepair.assignedToId,
          repairNotes: repairNotes !== undefined ? repairNotes : existingRepair.repairNotes,
          notes: notes !== undefined ? notes : existingRepair.notes,
          warranty: warranty !== undefined ? warranty : existingRepair.warranty,
          updatedAt: new Date()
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

      // Update asset status based on repair status
      if (status === 'COMPLETED') {
        // If repair is completed, set asset back to AVAILABLE
        await tx.asset.update({
          where: { id: existingRepair.assetId },
          data: { status: 'AVAILABLE' }
        })
      } else if (status === 'CANCELLED') {
        // If repair is cancelled, check if asset should go back to previous status
        // For now, set to AVAILABLE, but could be enhanced to track previous status
        await tx.asset.update({
          where: { id: existingRepair.assetId },
          data: { status: 'AVAILABLE' }
        })
      }
      // For other statuses (PENDING, IN_PROGRESS, WAITING_PARTS, WAITING_APPROVAL), keep asset as IN_REPAIR

      return updatedRepair
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE_REPAIR',
        entity: 'Repair',
        entityId: result.id,
        details: {
          assetTag: result.asset.assetTag,
          assetName: result.asset.name,
          oldStatus: existingRepair.status,
          newStatus: result.status,
          assignedTo: result.assignedTo?.name,
          actualCost: result.actualCost,
          completionDate: result.completionDate
        },
        userId: session.user.id,
      }
    })

    // Send notification if status changed
    if (status && status !== existingRepair.status) {
      try {
        await notifyRepairStatusUpdate(
          result.id,
          result.status,
          result.reportedBy.id,
          result.asset.name
        )
      } catch (notifError) {
        console.error('Error sending notification:', notifError)
        // Don't fail the request if notification fails
      }
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error updating repair:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params;
    const user = session.user as { id: string; role: string };

    // Only IT staff and admins can delete repairs
    if (!['IT_STAFF', 'ADMIN'].includes(user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Find the repair
    const repair = await prisma.repair.findUnique({
      where: { id },
      include: { asset: true }
    })

    if (!repair) {
      return NextResponse.json({ error: 'Repair not found' }, { status: 404 })
    }

    // Delete repair and update asset status in a transaction
    await prisma.$transaction(async (tx) => {
      // Delete the repair
      await tx.repair.delete({
        where: { id }
      })

      // Update asset status back to AVAILABLE if it was IN_REPAIR
      if (repair.asset.status === 'IN_REPAIR') {
        await tx.asset.update({
          where: { id: repair.assetId },
          data: { status: 'AVAILABLE' }
        })
      }
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        action: 'DELETE_REPAIR',
        entity: 'Repair',
        entityId: repair.id,
        details: {
          assetTag: repair.asset.assetTag,
          assetName: repair.asset.name,
          issueDescription: repair.issueDescription
        },
        userId: session.user.id,
      }
    })

    return NextResponse.json({ message: 'Repair deleted successfully' })
  } catch (error) {
    console.error('Error deleting repair:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}