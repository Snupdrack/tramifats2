import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

function getUser(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  try {
    return JSON.parse(Buffer.from(token, 'base64').toString('utf8')) as { userId: string; email: string };
  } catch {
    return null;
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getUser(req);
    if (!payload) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });

    const user = await db.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== 'admin') return NextResponse.json({ success: false, error: 'Acceso denegado' }, { status: 403 });

    const { id } = await params;
    const data = await req.json();

    const service = await db.service.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.active !== undefined && { active: data.active }),
        ...(data.deliveryTime !== undefined && { deliveryTime: data.deliveryTime }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.categorySlug !== undefined && { categorySlug: data.categorySlug }),
        ...(data.requiresData !== undefined && { requiresData: data.requiresData }),
        ...(data.apiConfigId !== undefined && { apiConfigId: data.apiConfigId || null }),
      },
      include: { category: true },
    });

    return NextResponse.json({ success: true, data: service });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error interno del servidor';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getUser(req);
    if (!payload) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });

    const user = await db.user.findUnique({ where: { id: payload.userId } });
    if (!user || user.role !== 'admin') return NextResponse.json({ success: false, error: 'Acceso denegado' }, { status: 403 });

    const { id } = await params;

    await db.service.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error interno del servidor';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
