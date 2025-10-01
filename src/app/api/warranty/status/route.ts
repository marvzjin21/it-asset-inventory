import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getExpiredWarranties, getExpiringWarranties } from '@/lib/warrantyHelpers';

// GET /api/warranty/status - Get warranty status summary
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    const [expired, expiring] = await Promise.all([
      getExpiredWarranties(),
      getExpiringWarranties(days),
    ]);

    return NextResponse.json({
      expired: {
        count: expired.length,
        assets: expired,
      },
      expiring: {
        count: expiring.length,
        days,
        assets: expiring,
      },
    });
  } catch (error) {
    console.error('Error fetching warranty status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch warranty status' },
      { status: 500 }
    );
  }
}
