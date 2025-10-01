import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getStockLevels, getLowStockCategories, checkLowStock } from '@/lib/stockHelpers';

// GET /api/stock - Get stock levels for all categories
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const filter = searchParams.get('filter'); // 'low', 'critical', 'all'

    const stockLevels = await getStockLevels();

    let filteredLevels = stockLevels;
    if (filter === 'low') {
      filteredLevels = stockLevels.filter((s) => s.status === 'LOW' || s.status === 'CRITICAL');
    } else if (filter === 'critical') {
      filteredLevels = stockLevels.filter(
        (s) => s.status === 'CRITICAL' || s.status === 'OUT_OF_STOCK'
      );
    }

    return NextResponse.json({
      stockLevels: filteredLevels,
      summary: {
        total: stockLevels.length,
        good: stockLevels.filter((s) => s.status === 'GOOD').length,
        low: stockLevels.filter((s) => s.status === 'LOW').length,
        critical: stockLevels.filter((s) => s.status === 'CRITICAL').length,
        outOfStock: stockLevels.filter((s) => s.status === 'OUT_OF_STOCK').length,
      },
    });
  } catch (error) {
    console.error('Error fetching stock levels:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stock levels' },
      { status: 500 }
    );
  }
}

// POST /api/stock - Manually trigger low stock check
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only IT_STAFF and ADMIN can trigger stock checks
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const customThresholds = body.thresholds;

    const result = await checkLowStock(customThresholds);

    return NextResponse.json({
      success: true,
      message: 'Low stock check completed successfully',
      ...result,
    });
  } catch (error) {
    console.error('Error checking low stock:', error);
    return NextResponse.json(
      { error: 'Failed to check low stock' },
      { status: 500 }
    );
  }
}
