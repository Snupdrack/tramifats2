import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const users = await db.user.findMany({
    include: { _count: { select: { orders: true, payments: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: users });
}

export async function PUT(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { id, balance, role, name } = await request.json();
  if (!id) return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });

  const user = await db.user.update({
    where: { id },
    data: {
      ...(balance !== undefined && { balance }),
      ...(role && { role }),
      ...(name && { name }),
    },
  });

  return NextResponse.json({ success: true, data: user });
}
