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

    const adminUser = await db.user.findUnique({ where: { id: payload.userId } });
    if (!adminUser || adminUser.role !== 'admin') return NextResponse.json({ success: false, error: 'Acceso denegado' }, { status: 403 });

    const { id } = await params;
    const data = await req.json();

    const updated = await db.user.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.role !== undefined && { role: data.role }),
        ...(data.balance !== undefined && { balance: data.balance }),
        ...(data.phone !== undefined && { phone: data.phone }),
      },
      select: {
        id: true, name: true, email: true, role: true, balance: true, phone: true, createdAt: true,
        _count: { select: { orders: true, payments: true, transactions: true } },
      },
    });

    return NextResponse.json({ success: true, data: updated });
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

    const adminUser = await db.user.findUnique({ where: { id: payload.userId } });
    if (!adminUser || adminUser.role !== 'admin') return NextResponse.json({ success: false, error: 'Acceso denegado' }, { status: 403 });

    const { id } = await params;
    if (id === payload.userId) {
      return NextResponse.json({ success: false, error: 'No puedes eliminar tu propia cuenta' }, { status: 400 });
    }

    await db.user.delete({ where: { id } });

    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error interno del servidor';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
