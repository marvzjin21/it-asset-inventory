import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { generateImportTemplate } from '@/lib/importHelpers';

// GET /api/assets/import/template - Get import template
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const format = searchParams.get('format') || 'json';

    const template = generateImportTemplate();

    if (format === 'json') {
      return NextResponse.json({
        template,
        fields: {
          required: ['name', 'category', 'type', 'condition'],
          optional: [
            'assetTag',
            'description',
            'brand',
            'model',
            'serialNumber',
            'status',
            'location',
            'purchaseDate',
            'purchasePrice',
            'currency',
            'warranty',
            'notes',
          ],
          enums: {
            category: ['COMPUTER', 'LAPTOP', 'MONITOR', 'PRINTER', 'PHONE', 'TABLET', 'ACCESSORY', 'NETWORK', 'SERVER', 'OTHER'],
            condition: ['NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'],
            status: ['AVAILABLE', 'ASSIGNED', 'IN_REPAIR', 'DISPOSED', 'LOST'],
          },
        },
      });
    } else if (format === 'csv') {
      // Generate CSV
      const headers = [
        'name',
        'description',
        'category',
        'type',
        'brand',
        'model',
        'serialNumber',
        'condition',
        'status',
        'location',
        'purchaseDate',
        'purchasePrice',
        'currency',
        'warranty',
        'notes',
      ];

      const csvRows = [
        headers.join(','),
        ...template.map((row) =>
          headers
            .map((header) => {
              const value = row[header as keyof typeof row] || '';
              // Escape quotes and wrap in quotes if contains comma
              const escaped = String(value).replace(/"/g, '""');
              return escaped.includes(',') || escaped.includes('\n')
                ? `"${escaped}"`
                : escaped;
            })
            .join(',')
        ),
      ];

      const csv = csvRows.join('\n');

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="asset-import-template.csv"',
        },
      });
    }

    return NextResponse.json({ error: 'Invalid format. Use json or csv.' }, { status: 400 });
  } catch (error) {
    console.error('Error generating template:', error);
    return NextResponse.json(
      { error: 'Failed to generate template' },
      { status: 500 }
    );
  }
}
