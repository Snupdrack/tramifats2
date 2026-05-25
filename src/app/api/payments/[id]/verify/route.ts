import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

function getUser(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  try {
    return JSON.parse(Buffer.from(token, 'base64').toString('utf8')) as { userId: string; email: string };
  } catch {
    return null;
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getUser(req);
    if (!payload) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 });
    }

    const adminUser = await db.user.findUnique({ where: { id: payload.userId } });
    if (!adminUser || adminUser.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Acceso denegado' }, { status: 403 });
    }

    const { id } = await params;
    const { action } = await req.json();

    const payment = await db.payment.findUnique({ where: { id } });
    if (!payment) {
      return NextResponse.json({ success: false, error: 'Pago no encontrado' }, { status: 404 });
    }

    if (action === 'verify') {
      const result = await db.$transaction(async (tx) => {
        const updated = await tx.payment.update({
          where: { id },
          data: {
            status: 'verified',
            verifiedAt: new Date(),
            verifiedBy: payload.userId,
          },
        });

        // Add balance to user
        await tx.user.update({
          where: { id: payment.userId },
          data: { balance: { increment: payment.amount } },
        });

        await tx.transaction.create({
          data: {
            userId: payment.userId,
            type: 'topup',
            amount: payment.amount,
            description: `Recarga de saldo verificada - Ref: ${payment.reference}`,
            reference: payment.reference,
            status: 'completed',
          },
        });

        return updated;
      });

      return NextResponse.json({ success: true, data: result });
    } else if (action === 'reject') {
      const updated = await db.payment.update({
        where: { id },
        data: {
          status: 'rejected',
          verifiedAt: new Date(),
          verifiedBy: payload.userId,
        },
      });

      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json({ success: false, error: 'Acción no válida' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error interno del servidor';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
