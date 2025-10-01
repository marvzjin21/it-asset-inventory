import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only IT staff and admins can view assets for repair
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const repairableAssets = await prisma.asset.findMany({
      where: {
        status: {
          in: ['AVAILABLE', 'ASSIGNED'] // Assets that can be repaired
        }
      },
      select: {
        id: true,
        assetTag: true,
        name: true,
        category: true,
        type: true,
        brand: true,
        model: true,
        status: true,
        location: true
      },
      orderBy: { assetTag: 'asc' }
    })

    return NextResponse.json(repairableAssets)
  } catch (error) {
    console.error('Error fetching repairable assets:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}