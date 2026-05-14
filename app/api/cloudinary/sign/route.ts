import { NextRequest, NextResponse } from 'next/server';
import { signUploadParams } from '@/lib/cloudinary';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const folder = body?.folder ?? 'candle-options';
  return NextResponse.json(signUploadParams(folder));
}
