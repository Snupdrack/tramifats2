import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 });

  const orders = await db.order.findMany({
    where: { userId: user.id },
    include: { service: { include: { category: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ success: true, data: orders });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ success: false, error: 'No autenticado' }, { status: 401 });

  const { serviceId, inputData } = await request.json();
  if (!serviceId) return NextResponse.json({ success: false, error: 'serviceId requerido' }, { status: 400 });

  const service = await db.service.findUnique({ where: { id: serviceId } });
  if (!service) return NextResponse.json({ success: false, error: 'Servicio no encontrado' }, { status: 404 });

  // Re-fetch user for latest balance
  const freshUser = await db.user.findUnique({ where: { id: user.id } });
  if (!freshUser || freshUser.balance < service.price) {
    return NextResponse.json({ success: false, error: 'Saldo insuficiente' }, { status: 400 });
  }

  const order = await db.$transaction(async (tx) => {
    // Deduct balance
    await tx.user.update({
      where: { id: user.id },
      data: { balance: { decrement: service.price } },
    });

    // Create transaction
    await tx.transaction.create({
      data: {
        userId: user.id,
        type: 'purchase',
        amount: -service.price,
        description: `Pedido: ${service.name}`,
        status: 'completed',
      },
    });

    // Create order
    return tx.order.create({
      data: {
        userId: user.id,
        serviceId,
        status: 'pending',
        inputData: JSON.stringify(inputData || {}),
        totalPrice: service.price,
      },
      include: { service: { include: { category: true } } },
    });
  });

  // Notify admin about new order
  const admins = await db.user.findMany({ where: { role: 'admin' }, select: { id: true } });
  if (admins.length > 0) {
    await db.notification.createMany({
      data: admins.map(a => ({
        userId: a.id,
        title: 'Nuevo Pedido',
        message: `${user.name} solicitó: ${service.name} ($${service.price})`,
        type: 'order',
        createdBy: user.id,
      })),
    });
  }

  return NextResponse.json({ success: true, data: order });
}
