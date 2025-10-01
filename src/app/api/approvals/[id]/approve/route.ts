import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { processApprovalStep, canUserApproveStep } from '@/lib/approvalHelpers';
import { ApprovalDecision } from '@prisma/client';

/**
 * POST /api/approvals/[id]/approve
 * Approve or reject an approval step
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: stepId } = await params;
    const user = session.user as { id: string; role: string };
    const body = await request.json();

    const { decision, comments } = body;

    // Validate decision
    if (!Object.values(ApprovalDecision).includes(decision)) {
      return NextResponse.json({ error: 'Invalid decision' }, { status: 400 });
    }

    // Check if user can approve this step
    const canApprove = await canUserApproveStep(stepId, user.id);
    if (!canApprove) {
      return NextResponse.json(
        { error: 'You are not authorized to approve this step' },
        { status: 403 }
      );
    }

    // Process the approval step
    const result = await processApprovalStep({
      stepId,
      approverId: user.id,
      decision,
      comments,
    });

    return NextResponse.json({
      step: result.step,
      approvalStatus: result.newStatus,
      message: `Approval ${decision.toLowerCase()} processed successfully`,
    });
  } catch (error) {
    console.error('Error processing approval:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to process approval';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
