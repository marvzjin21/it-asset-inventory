import { NextRequest, NextResponse } from 'next/server';
import { checkAssignmentExpirations } from '@/lib/assignmentHelpers';

// GET /api/cron/assignment-check - Cron job endpoint for checking assignment expirations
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

    // Run assignment expiration check (7 days threshold)
    const result = await checkAssignmentExpirations(7);

    console.log('Assignment expiration check completed:', result);

    return NextResponse.json({
      success: true,
      message: 'Assignment expiration check completed successfully',
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (error) {
    console.error('Error in assignment check cron:', error);
    return NextResponse.json(
      {
        error: 'Failed to run assignment check',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
