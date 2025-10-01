import { NextRequest, NextResponse } from 'next/server';
import { checkWarrantyExpirations } from '@/lib/warrantyHelpers';

// GET /api/cron/warranty-check - Cron job endpoint for checking warranty expirations
// This endpoint should be called by a cron service (e.g., Vercel Cron, GitHub Actions, external cron)
export async function GET(request: NextRequest) {
  try {
    // Verify the request is from an authorized source
    // In production, you should verify this using a secret token
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET || 'your-secret-key-change-this';

    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid cron secret' },
        { status: 401 }
      );
    }

    // Run warranty expiration check (30 days threshold)
    const result = await checkWarrantyExpirations(30);

    console.log('Warranty check completed:', result);

    return NextResponse.json({
      success: true,
      message: 'Warranty check completed successfully',
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (error) {
    console.error('Error in warranty check cron:', error);
    return NextResponse.json(
      {
        error: 'Failed to run warranty check',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
