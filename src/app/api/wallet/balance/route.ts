import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET() {
  const balance = await db.siteConfig.findUnique({ where: { key: 'min_payment' } });
  const configs = await db.siteConfig.findMany();
  const configMap: Record<string, string> = {};
  configs.forEach(c => { configMap[c.key] = c.value; });
  return NextResponse.json({ success: true, data: configMap });
}
