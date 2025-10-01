import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { cancelApprovalRequest } from '@/lib/approvalHelpers';

/**
 * GET /api/approvals/[id]
 * Get specific approval request details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const user = session.user as { id: string; role: string };

    const approvalRequest = await prisma.approvalRequest.findUnique({
      where: { id },
      include: {
        approvalSteps: {
          include: {
            approver: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
              },
            },
          },
          orderBy: { stepOrder: 'asc' },
        },
        requestedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        asset: {
          select: {
            id: true,
            assetTag: true,
            name: true,
            category: true,
          },
        },
        assignment: true,
        repair: true,
        disposal: true,
      },
    });

    if (!approvalRequest) {
      return NextResponse.json(
        { error: 'Approval request not found' },
        { status: 404 }
      );
    }

    // Check if user has access (requestor, approver, or admin)
    const isRequestor = approvalRequest.requestedById === user.id;
    const isApprover = approvalRequest.approvalSteps.some(
      (step) => step.approverId === user.id
    );
    const isAdmin = user.role === 'ADMIN';

    if (!isRequestor && !isApprover && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(approvalRequest);
  } catch (error) {
    console.error('Error fetching approval request:', error);
    return NextResponse.json(
      { error: 'Failed to fetch approval request' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/approvals/[id]
 * Cancel an approval request
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const user = session.user as { id: string; role: string };

    const cancelledRequest = await cancelApprovalRequest(id, user.id);

    return NextResponse.json(cancelledRequest);
  } catch (error) {
    console.error('Error cancelling approval request:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to cancel approval request';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
