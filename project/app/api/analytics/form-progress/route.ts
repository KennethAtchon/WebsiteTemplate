import { NextRequest, NextResponse } from 'next/server';
import { debugLog } from '@/shared/utils/debug';

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const progressData = JSON.parse(body);

    debugLog.info('Form progress metric received', {
      service: 'analytics',
      operation: 'form-progress'
    }, progressData);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    debugLog.error('Error processing form progress data', {
      service: 'analytics',
      operation: 'form-progress'
    }, error);

    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 200 });
}