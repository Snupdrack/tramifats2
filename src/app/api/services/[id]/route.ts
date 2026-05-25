import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = await db.service.findUnique({
    where: { id },
    include: { category: true, apiConfig: true },
  });
  if (!service) {
    return NextResponse.json({ success: false, error: 'Servicio no encontrado' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: service });
}
