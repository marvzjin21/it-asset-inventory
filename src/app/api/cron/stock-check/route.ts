import { NextRequest, NextResponse } from 'next/server';
import { checkLowStock } from '@/lib/stockHelpers';

// GET /api/cron/stock-check - Cron job endpoint for checking low stock levels
export async function GET(request: NextRequest) {
  try {
    // Verify the request is from an authorized source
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
      return NextResponse.json(
        { error: 'Unauthorized - Invalid cron secret' },
        { status: 401 }
      );
    }

    // Run low stock check
    const result = await checkLowStock();

    console.log('Low stock check completed:', result);

    return NextResponse.json({
      success: true,
      message: 'Low stock check completed successfully',
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (error) {
    console.error('Error in stock check cron:', error);
    return NextResponse.json(
      {
        error: 'Failed to run stock check',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
