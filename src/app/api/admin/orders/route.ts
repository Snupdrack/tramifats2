import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const orders = await db.order.findMany({
    include: { service: { include: { category: true } }, user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json({ success: true, data: orders });
}

export async function PATCH(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { id, status, resultData } = await request.json();
  if (!id || !status) return NextResponse.json({ success: false, error: 'ID y status requeridos' }, { status: 400 });

  const order = await db.order.update({
    where: { id },
    data: {
      status,
      ...(resultData && { resultData: JSON.stringify(resultData) }),
    },
    include: { service: true, user: true },
  });

  // If failed, refund
  if (status === 'failed') {
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: order.userId },
        data: { balance: { increment: order.totalPrice } },
      });
      await tx.transaction.create({
        data: {
          userId: order.userId,
          type: 'refund',
          amount: order.totalPrice,
          description: `Reembolso: ${order.service.name}`,
          status: 'completed',
        },
      });
    });
  }

  // Notify user about order status change
  const statusMessages: Record<string, string> = {
    completed: `Tu pedido "${order.service.name}" ha sido completado.`,
    processing: `Tu pedido "${order.service.name}" está siendo procesado.`,
    failed: `Tu pedido "${order.service.name}" falló. Se te reembolsó $${order.totalPrice} a tu saldo.`,
    cancelled: `Tu pedido "${order.service.name}" fue cancelado.`,
  };
  if (statusMessages[status]) {
    await db.notification.create({
      data: {
        userId: order.userId,
        title: `Pedido ${status === 'completed' ? 'Completado' : status === 'processing' ? 'En Proceso' : status === 'failed' ? 'Fallido' : 'Cancelado'}`,
        message: statusMessages[status],
        type: status === 'completed' ? 'info' : status === 'failed' ? 'alert' : 'order',
        createdBy: admin.id,
      },
    });
  }

  return NextResponse.json({ success: true, data: order });
}
