import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const search = searchParams.get('search');

  const where: Record<string, unknown> = {};
  if (category && category !== 'all') where.categorySlug = category;
  if (search) where.name = { contains: search };

  const services = await db.service.findMany({
    where,
    include: { category: true, apiConfig: true },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: services });
}

export async function PUT(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { id, ...data } = await request.json();
  if (!id) return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });

  const service = await db.service.update({
    where: { id },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.price !== undefined && { price: data.price }),
      ...(data.deliveryTime && { deliveryTime: data.deliveryTime }),
      ...(data.active !== undefined && { active: data.active }),
      ...(data.apiConfigId && { apiConfigId: data.apiConfigId || null }),
      ...(data.apiEndpoint && { apiEndpoint: data.apiEndpoint }),
      ...(data.requiresData && { requiresData: data.requiresData }),
    },
    include: { category: true },
  });

  return NextResponse.json({ success: true, data: service });
}

export async function POST(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const data = await request.json();
  const service = await db.service.create({
    data: {
      name: data.name,
      slug: data.name.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, '-').replace(/^-|-$/g, ''),
      price: data.price || 0,
      deliveryTime: data.deliveryTime || '10-15 MIN',
      categorySlug: data.categorySlug,
      requiresData: data.requiresData || '[]',
    },
  });

  return NextResponse.json({ success: true, data: service });
}
