import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createApprovalRequest, getApprovalHistory } from '@/lib/approvalHelpers';
import { ApprovalRequestType, ApprovalPriority } from '@prisma/client';

/**
 * GET /api/approvals
 * Get approval history for the authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit')
      ? parseInt(searchParams.get('limit')!)
      : undefined;

    const approvals = await getApprovalHistory(user.id, { limit });

    return NextResponse.json(approvals);
  } catch (error) {
    console.error('Error fetching approvals:', error);
    return NextResponse.json(
      { error: 'Failed to fetch approvals' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/approvals
 * Create a new approval request
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };
    const body = await request.json();

    const {
      requestType,
      description,
      justification,
      requestAmount,
      priority,
      metadata,
      assetId,
      assignmentId,
      repairId,
      disposalId,
    } = body;

    // Validate request type
    if (!Object.values(ApprovalRequestType).includes(requestType)) {
      return NextResponse.json(
        { error: 'Invalid request type' },
        { status: 400 }
      );
    }

    // Validate priority if provided
    if (priority && !Object.values(ApprovalPriority).includes(priority)) {
      return NextResponse.json({ error: 'Invalid priority' }, { status: 400 });
    }

    // Create approval request
    const approvalRequest = await createApprovalRequest({
      requestType,
      requestedById: user.id,
      description,
      justification,
      requestAmount: requestAmount ? parseFloat(requestAmount) : undefined,
      priority,
      metadata,
      assetId,
      assignmentId,
      repairId,
      disposalId,
    });

    return NextResponse.json(approvalRequest, { status: 201 });
  } catch (error) {
    console.error('Error creating approval request:', error);
    return NextResponse.json(
      { error: 'Failed to create approval request' },
      { status: 500 }
    );
  }
}
