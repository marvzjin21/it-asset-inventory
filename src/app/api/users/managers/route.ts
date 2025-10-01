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

    // Only admins can access this endpoint for user management
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Get all users who can potentially be managers (IT_STAFF and ADMIN roles)
    const potentialManagers = await prisma.user.findMany({
      where: {
        isActive: true,
        role: {
          in: ['IT_STAFF', 'ADMIN']
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        role: true
      },
      orderBy: [
        { name: 'asc' },
        { email: 'asc' }
      ]
    })

    return NextResponse.json(potentialManagers)
  } catch (error) {
    console.error('Error fetching potential managers:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}