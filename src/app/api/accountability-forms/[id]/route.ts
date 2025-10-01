import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/accountability-forms/[id] - Get single accountability form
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

    const form = await prisma.accountabilityForm.findUnique({
      where: { id },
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
            condition: true,
            status: true,
          },
        },
      },
    });

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    // Check permission - users can only view their own forms
    const user = session.user as { id: string; role: string };
    if (user.role === 'USER' && form.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(form);
  } catch (error) {
    console.error('Error fetching accountability form:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accountability form' },
      { status: 500 }
    );
  }
}

// DELETE /api/accountability-forms/[id] - Delete accountability form (ADMIN only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const user = session.user as { id: string; role: string };

    // Only admins can delete accountability forms
    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only admins can delete accountability forms' },
        { status: 403 }
      );
    }

    const form = await prisma.accountabilityForm.findUnique({
      where: { id },
      include: {
        asset: true,
        user: true,
      },
    });

    if (!form) {
      return NextResponse.json({ error: 'Form not found' }, { status: 404 });
    }

    await prisma.accountabilityForm.delete({
      where: { id },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'DELETE_ACCOUNTABILITY_FORM',
        entity: 'AccountabilityForm',
        entityId: id,
        userId: user.id,
        details: {
          formType: form.formType,
          assetTag: form.asset.assetTag,
          userName: form.user.name,
        },
      },
    });

    return NextResponse.json({ message: 'Form deleted successfully' });
  } catch (error) {
    console.error('Error deleting accountability form:', error);
    return NextResponse.json(
      { error: 'Failed to delete accountability form' },
      { status: 500 }
    );
  }
}
