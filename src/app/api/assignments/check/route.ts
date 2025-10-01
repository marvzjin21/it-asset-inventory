import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { checkAssignmentExpirations, getExpiringAssignments, getOverdueAssignments } from '@/lib/assignmentHelpers';

// POST /api/assignments/check - Manually trigger assignment expiration check
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only IT_STAFF and ADMIN can trigger assignment checks
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const daysThreshold = body.daysThreshold || 7;

    const result = await checkAssignmentExpirations(daysThreshold);

    return NextResponse.json({
      success: true,
      message: 'Assignment expiration check completed successfully',
      ...result,
    });
  } catch (error) {
    console.error('Error checking assignment expirations:', error);
    return NextResponse.json(
      { error: 'Failed to check assignment expirations' },
      { status: 500 }
    );
  }
}

// GET /api/assignments/check - Get assignment expiration status
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '7');

    const [expiring, overdue] = await Promise.all([
      getExpiringAssignments(days),
      getOverdueAssignments(),
    ]);

    return NextResponse.json({
      expiring: {
        count: expiring.length,
        days,
        assignments: expiring,
      },
      overdue: {
        count: overdue.length,
        assignments: overdue,
      },
    });
  } catch (error) {
    console.error('Error fetching assignment status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assignment status' },
      { status: 500 }
    );
  }
}
