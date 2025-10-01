import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { checkWarrantyExpirations } from '@/lib/warrantyHelpers';

// POST /api/warranty/check - Manually trigger warranty expiration check
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only IT_STAFF and ADMIN can trigger warranty checks
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const daysThreshold = body.daysThreshold || 30;

    const result = await checkWarrantyExpirations(daysThreshold);

    return NextResponse.json({
      success: true,
      message: 'Warranty check completed successfully',
      ...result,
    });
  } catch (error) {
    console.error('Error checking warranties:', error);
    return NextResponse.json(
      { error: 'Failed to check warranties' },
      { status: 500 }
    );
  }
}
