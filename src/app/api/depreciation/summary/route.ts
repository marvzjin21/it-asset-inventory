import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getDepreciationSummary } from '@/lib/depreciationHelpers';

// GET /api/depreciation/summary - Get depreciation summary statistics
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const summary = await getDepreciationSummary();

    return NextResponse.json(summary);
  } catch (error) {
    console.error('Error fetching depreciation summary:', error);
    return NextResponse.json(
      { error: 'Failed to fetch depreciation summary' },
      { status: 500 }
    );
  }
}
