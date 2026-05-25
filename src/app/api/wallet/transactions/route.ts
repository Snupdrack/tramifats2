import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 });

  const transactions = await db.transaction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return NextResponse.json({ success: true, data: transactions });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 });

  const body = await request.json();
  const { amount, type } = body;

  // Admin can add balance manually
  if (type === 'admin_topup' && user.role === 'admin') {
    const { userId, description } = body;
    if (!userId || !amount) return NextResponse.json({ success: false, error: 'Datos incompletos' }, { status: 400 });

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: amount } },
      });
      await tx.transaction.create({
        data: {
          userId,
          type: 'topup',
          amount,
          description: description || 'Recarga manual por administrador',
          status: 'completed',
        },
      });
    });

    return NextResponse.json({ success: true, data: { message: 'Saldo actualizado' } });
  }

  return NextResponse.json({ success: false, error: 'Operación no soportada' }, { status: 400 });
}
