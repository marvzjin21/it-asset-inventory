import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/accountability-forms - List all accountability forms with filtering
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const formType = searchParams.get('formType');
    const userId = searchParams.get('userId');
    const assetId = searchParams.get('assetId');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Build filter conditions
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};
    if (formType) where.formType = formType;
    if (userId) where.userId = userId;
    if (assetId) where.assetId = assetId;

    const user = session.user as { id: string; role: string };

    // If regular user, only show their own forms
    if (user.role === 'USER') {
      where.userId = user.id;
    }

    const [forms, total] = await Promise.all([
      prisma.accountabilityForm.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              employeeId: true,
              department: true,
            },
          },
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
              brand: true,
              model: true,
              serialNumber: true,
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.accountabilityForm.count({ where }),
    ]);

    return NextResponse.json({
      forms,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error) {
    console.error('Error fetching accountability forms:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accountability forms' },
      { status: 500 }
    );
  }
}

// POST /api/accountability-forms - Create new accountability form
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { formType, acknowledgment, signature, userId, assetId } = body;

    // Validate required fields
    if (!formType || !acknowledgment || !assetId) {
      return NextResponse.json(
        { error: 'Missing required fields: formType, acknowledgment, assetId' },
        { status: 400 }
      );
    }

    // Validate formType
    if (!['assignment', 'return'].includes(formType)) {
      return NextResponse.json(
        { error: 'formType must be either "assignment" or "return"' },
        { status: 400 }
      );
    }

    const sessionUser = session.user as { id: string; role: string };

    // Use provided userId or session user id
    const effectiveUserId = userId || sessionUser.id;

    // Check if user can create form for another user (IT_STAFF or ADMIN only)
    if (userId && userId !== sessionUser.id) {
      if (!['IT_STAFF', 'ADMIN'].includes(sessionUser.role)) {
        return NextResponse.json(
          { error: 'Only IT staff or admins can create forms for other users' },
          { status: 403 }
        );
      }
    }

    // Verify asset exists
    const asset = await prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: effectiveUserId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Create accountability form
    const form = await prisma.accountabilityForm.create({
      data: {
        formType,
        acknowledgment,
        signature: signature || null,
        userId: effectiveUserId,
        assetId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            employeeId: true,
            department: true,
          },
        },
        asset: {
          select: {
            id: true,
            assetTag: true,
            name: true,
            category: true,
            brand: true,
            model: true,
            serialNumber: true,
          },
        },
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_ACCOUNTABILITY_FORM',
        entity: 'AccountabilityForm',
        entityId: form.id,
        userId: sessionUser.id,
        details: {
          formType,
          assetTag: asset.assetTag,
          userName: user.name,
        },
      },
    });

    // Create notification for asset return
    if (formType === 'return') {
      await prisma.notification.create({
        data: {
          type: 'ASSET_RETURNED',
          title: 'Asset Returned',
          message: `${user.name} has returned ${asset.name} (${asset.assetTag})`,
          priority: 'NORMAL',
          userId: sessionUser.id,
          relatedEntity: 'asset',
          relatedEntityId: assetId,
          metadata: {
            assetTag: asset.assetTag,
            assetName: asset.name,
            userName: user.name,
            formId: form.id,
          },
        },
      });
    }

    return NextResponse.json(form, { status: 201 });
  } catch (error) {
    console.error('Error creating accountability form:', error);
    return NextResponse.json(
      { error: 'Failed to create accountability form' },
      { status: 500 }
    );
  }
}
