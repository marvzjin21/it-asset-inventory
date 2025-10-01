import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getApprovalStatistics } from '@/lib/approvalHelpers';
import { Role } from '@prisma/client';

/**
 * GET /api/approvals/statistics
 * Get approval statistics
 * - Regular users: their own statistics
 * - IT_STAFF/ADMIN: system-wide statistics
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };

    // If IT_STAFF or ADMIN, can see system-wide stats
    const userId =
      user.role === Role.IT_STAFF || user.role === Role.ADMIN
        ? undefined
        : user.id;

    const statistics = await getApprovalStatistics(userId);

    return NextResponse.json(statistics);
  } catch (error) {
    console.error('Error fetching approval statistics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch approval statistics' },
      { status: 500 }
    );
  }
}
