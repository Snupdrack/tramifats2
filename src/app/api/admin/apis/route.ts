import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const apis = await db.apiConfig.findMany({
    include: { _count: { select: { services: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: apis });
}

export async function POST(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { name, baseUrl, apiKey, headers } = await request.json();
  if (!name || !baseUrl) return NextResponse.json({ success: false, error: 'Nombre y URL son requeridos' }, { status: 400 });

  const api = await db.apiConfig.create({
    data: {
      name,
      baseUrl,
      apiKey: apiKey || null,
      headers: JSON.stringify(headers || {}),
    },
  });

  return NextResponse.json({ success: true, data: api });
}

export async function PUT(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { id, name, baseUrl, apiKey, headers, enabled } = await request.json();
  if (!id) return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });

  const api = await db.apiConfig.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(baseUrl && { baseUrl }),
      ...(apiKey !== undefined && { apiKey }),
      ...(headers && { headers: JSON.stringify(headers) }),
      ...(enabled !== undefined && { enabled }),
    },
  });

  return NextResponse.json({ success: true, data: api });
}

export async function DELETE(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { id } = await request.json();
  if (!id) return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });

  // Unlink services first
  await db.service.updateMany({ where: { apiConfigId: id }, data: { apiConfigId: null } });
  await db.apiConfig.delete({ where: { id } });

  return NextResponse.json({ success: true, data: { message: 'API eliminada' } });
}
