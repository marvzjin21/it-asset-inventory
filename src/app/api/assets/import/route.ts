import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { importAssets, ImportAssetRow } from '@/lib/importHelpers';

// POST /api/assets/import - Import assets from JSON data
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only IT_STAFF and ADMIN can import assets
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json();
    const assets: ImportAssetRow[] = body.assets;

    if (!assets || !Array.isArray(assets) || assets.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request. Expected an array of assets.' },
        { status: 400 }
      );
    }

    if (assets.length > 1000) {
      return NextResponse.json(
        { error: 'Maximum 1000 assets per import' },
        { status: 400 }
      );
    }

    // Import assets
    const result = await importAssets(assets, session.user.id);

    return NextResponse.json({
      success: true,
      message: `Import completed. ${result.successful} successful, ${result.failed} failed.`,
      summary: {
        total: result.total,
        successful: result.successful,
        failed: result.failed,
      },
      results: result.results,
    });
  } catch (error) {
    console.error('Error importing assets:', error);
    return NextResponse.json(
      { error: 'Failed to import assets' },
      { status: 500 }
    );
  }
}
