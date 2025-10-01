import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { updateAssetDepreciation, calculateDepreciation } from '@/lib/depreciationHelpers';
import { prisma } from '@/lib/prisma';

// GET /api/depreciation/asset/[id] - Get depreciation details for a specific asset
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const asset = await prisma.asset.findUnique({
      where: { id },
      select: {
        id: true,
        assetTag: true,
        name: true,
        purchasePrice: true,
        purchaseDate: true,
        depreciationMethod: true,
        usefulLifeYears: true,
        salvageValue: true,
        depreciationRate: true,
        currentBookValue: true,
        lastDepreciationDate: true,
      },
    });

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    if (!asset.purchasePrice || !asset.purchaseDate) {
      return NextResponse.json({
        asset,
        depreciation: null,
        message: 'Asset does not have purchase price or date',
      });
    }

    // Calculate current depreciation
    const depreciation = calculateDepreciation(
      asset.purchasePrice,
      asset.purchaseDate,
      asset.depreciationMethod || 'STRAIGHT_LINE',
      asset.usefulLifeYears || 5,
      asset.salvageValue || 0,
      asset.depreciationRate || undefined
    );

    return NextResponse.json({
      asset,
      depreciation: {
        ...depreciation,
        method: asset.depreciationMethod || 'STRAIGHT_LINE',
        usefulLifeYears: asset.usefulLifeYears || 5,
        salvageValue: asset.salvageValue || 0,
        depreciationPercentage:
          (depreciation.accumulatedDepreciation / asset.purchasePrice) * 100,
      },
    });
  } catch (error) {
    console.error('Error fetching asset depreciation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch asset depreciation' },
      { status: 500 }
    );
  }
}

// POST /api/depreciation/asset/[id] - Calculate and update depreciation for a specific asset
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id: string; role: string } | undefined;

    if (!user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only IT staff and admins can update depreciation
    if (!['IT_STAFF', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const { id } = await params;

    const result = await updateAssetDepreciation(id);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      message: 'Depreciation updated successfully',
      currentBookValue: result.currentBookValue,
    });
  } catch (error) {
    console.error('Error updating asset depreciation:', error);
    return NextResponse.json(
      { error: 'Failed to update asset depreciation' },
      { status: 500 }
    );
  }
}
