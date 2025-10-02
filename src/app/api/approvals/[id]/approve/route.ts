import { createHandler } from '@/lib/middleware';
import { idParamSchema, approvalDecisionSchema } from '@/lib/validations';
import { processApprovalStep, canUserApproveStep } from '@/lib/approvalHelpers';
import { AuthorizationError } from '@/lib/errors';
import { NextResponse } from 'next/server';

/**
 * POST /api/approvals/[id]/approve
 * Approve or reject an approval step
 */
export const POST = createHandler(
  {
    requireAuth: true,
    paramsSchema: idParamSchema,
    bodySchema: approvalDecisionSchema,
    rateLimit: 'mutation',
  },
  async ({ params, body, user }) => {
    const stepId = params.id;
    const { decision, comments } = body;

    // Check if user can approve this step
    const canApprove = await canUserApproveStep(stepId, user.id);
    if (!canApprove) {
      throw new AuthorizationError('You are not authorized to approve this step');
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
  }
);
