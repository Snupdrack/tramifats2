import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET() {
  const configs = await db.siteConfig.findMany();
  const map: Record<string, string> = {};
  configs.forEach(c => { map[c.key] = c.value; });
  return NextResponse.json({ success: true, data: map });
}

export async function PUT(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const configs: Record<string, string> = await request.json();
  for (const [key, value] of Object.entries(configs)) {
    await db.siteConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  return NextResponse.json({ success: true, data: { message: 'Configuración actualizada' } });
}
