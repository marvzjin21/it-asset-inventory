import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAssetsNeedingReplacement } from '@/lib/depreciationHelpers';

// GET /api/depreciation/replacement-needed - Get assets that need replacement
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const threshold = parseFloat(searchParams.get('threshold') || '0.8');

    const assets = await getAssetsNeedingReplacement(threshold);

    return NextResponse.json({
      threshold,
      count: assets.length,
      assets,
    });
  } catch (error) {
    console.error('Error fetching assets needing replacement:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assets needing replacement' },
      { status: 500 }
    );
  }
}
