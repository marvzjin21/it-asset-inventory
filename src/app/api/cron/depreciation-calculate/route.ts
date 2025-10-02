import { NextRequest, NextResponse } from 'next/server';
import { calculateAllDepreciations } from '@/lib/depreciationHelpers';

// GET /api/cron/depreciation-calculate - Cron job endpoint to calculate depreciation
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Fail fast if CRON_SECRET is not configured
    if (!cronSecret) {
      console.error('CRON_SECRET environment variable is not set');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Running scheduled depreciation calculation...');
    const result = await calculateAllDepreciations();

    console.log(
      `Depreciation calculation completed: ${result.updated} updated, ${result.failed} failed`
    );

    return NextResponse.json({
      success: true,
      message: 'Depreciation calculation completed',
      ...result,
    });
  } catch (error) {
    console.error('Error in depreciation cron job:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to calculate depreciation',
      },
      { status: 500 }
    );
  }
}
