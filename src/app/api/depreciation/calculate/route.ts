import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { calculateAllDepreciations } from '@/lib/depreciationHelpers';

// POST /api/depreciation/calculate - Calculate depreciation for all assets
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id: string; role: string } | undefined;

    if (!user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only IT staff and admins can trigger depreciation calculation
    if (!['IT_STAFF', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const result = await calculateAllDepreciations();

    return NextResponse.json({
      message: 'Depreciation calculation completed',
      ...result,
    });
  } catch (error) {
    console.error('Error calculating depreciation:', error);
    return NextResponse.json(
      { error: 'Failed to calculate depreciation' },
      { status: 500 }
    );
  }
}
