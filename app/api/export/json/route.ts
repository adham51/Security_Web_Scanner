import { NextRequest, NextResponse } from 'next/server';
import { getScan } from '@/lib/database';

export async function GET(request: NextRequest) {
  const scanId = request.nextUrl.searchParams.get('scanId');
  
  if (!scanId) {
    return NextResponse.json({ error: 'Missing scanId' }, { status: 400 });
  }

  const scan = getScan(scanId);
  
  if (!scan) {
    return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
  }

  return new NextResponse(JSON.stringify(scan, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="scan-${scanId}.json"`,
    },
  });
}

