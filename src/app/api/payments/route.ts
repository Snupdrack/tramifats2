import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 });

  const payments = await db.payment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: payments });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 });

  const { amount, method, evidence } = await request.json();
  if (!amount || amount <= 0) return NextResponse.json({ success: false, error: 'Monto inválido' }, { status: 400 });
  if (amount < 250) return NextResponse.json({ success: false, error: 'La recarga mínima es de $250.00 MXN' }, { status: 400 });
  if (!evidence) return NextResponse.json({ success: false, error: 'Debes subir el comprobante de transferencia' }, { status: 400 });

  const reference = 'NXM-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();

  const payment = await db.payment.create({
    data: {
      userId: user.id,
      amount,
      method: method || 'transfer',
      reference,
      evidence: evidence || null,
      status: 'pending',
    },
  });

  return NextResponse.json({ success: true, data: payment });
}
