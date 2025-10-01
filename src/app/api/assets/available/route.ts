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

    // Only IT staff and admins can view available assets for assignment
    if (!['IT_STAFF', 'ADMIN'].includes(session.user.role || '')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const availableAssets = await prisma.asset.findMany({
      where: {
        status: 'AVAILABLE'
      },
      select: {
        id: true,
        assetTag: true,
        name: true,
        category: true,
        type: true,
        brand: true,
        model: true,
        location: true
      },
      orderBy: { assetTag: 'asc' }
    })

    return NextResponse.json(availableAssets)
  } catch (error) {
    console.error('Error fetching available assets:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}