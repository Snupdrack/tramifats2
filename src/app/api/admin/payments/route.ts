import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const payments = await db.payment.findMany({
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: payments });
}

export async function PATCH(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { id, status } = await request.json();
  if (!id || !status) return NextResponse.json({ success: false, error: 'ID y status requeridos' }, { status: 400 });

  const payment = await db.payment.findUnique({ where: { id }, include: { user: true } });
  if (!payment) return NextResponse.json({ success: false, error: 'Pago no encontrado' }, { status: 404 });

  const updated = await db.payment.update({
    where: { id },
    data: {
      status,
      verifiedAt: status === 'verified' ? new Date() : null,
      verifiedBy: admin.id,
    },
  });

  // If verified, add balance to user
  if (status === 'verified') {
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: payment.userId },
        data: { balance: { increment: payment.amount } },
      });
      await tx.transaction.create({
        data: {
          userId: payment.userId,
          type: 'topup',
          amount: payment.amount,
          description: `Recarga verificada - Ref: ${payment.reference}`,
          reference: payment.reference,
          status: 'completed',
        },
      });
    });
    // Notify user
    await db.notification.create({
      data: {
        userId: payment.userId,
        title: 'Recarga Aprobada',
        message: `Tu recarga de $${payment.amount} ha sido verificada y agregada a tu saldo.`,
        type: 'info',
        createdBy: admin.id,
      },
    });
  } else if (status === 'rejected') {
    await db.notification.create({
      data: {
        userId: payment.userId,
        title: 'Recarga Rechazada',
        message: `Tu recarga de $${payment.amount} fue rechazada. Verifica los datos o contacta soporte.`,
        type: 'alert',
        createdBy: admin.id,
      },
    });
  }

  return NextResponse.json({ success: true, data: updated });
}
