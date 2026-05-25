import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const search = searchParams.get('search');
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');

  const where: Record<string, unknown> = { active: true };

  if (category && category !== 'all') {
    where.categorySlug = category;
  }
  if (search) {
    where.name = { contains: search };
  }

  const [services, total] = await Promise.all([
    db.service.findMany({
      where,
      include: { category: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    db.service.count({ where }),
  ]);

  return NextResponse.json({
    success: true,
    data: { services, total, page, pages: Math.ceil(total / limit) },
  });
}
