import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  const categories = await db.category.findMany({
    where: { active: true },
    include: { _count: { select: { services: { where: { active: true } } } } },
    orderBy: { order: 'asc' },
  });
  return NextResponse.json({ success: true, data: categories });
}
