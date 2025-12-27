import { NextRequest, NextResponse } from 'next/server';
import { getScan } from '@/lib/database';
import { generatePDF } from '@/lib/report-generator';

export async function GET(request: NextRequest) {
  const scanId = request.nextUrl.searchParams.get('scanId');
  
  if (!scanId) {
    return NextResponse.json({ error: 'Missing scanId' }, { status: 400 });
  }

  const scan = getScan(scanId);
  
  if (!scan) {
    return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
  }

  const pdfBuffer = generatePDF(scan);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="scan-${scanId}.pdf"`,
    },
  });
}

