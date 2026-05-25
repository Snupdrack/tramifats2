import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const notifications = await db.notification.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return NextResponse.json({ success: true, data: notifications });
}

export async function POST(request: Request) {
  const admin = await getUserFromRequest(request);
  if (!admin || admin.role !== 'admin') return NextResponse.json({ success: false, error: 'Sin permisos' }, { status: 403 });

  const { title, message, type, userId } = await request.json();

  if (!title || !message) {
    return NextResponse.json({ success: false, error: 'Título y mensaje requeridos' }, { status: 400 });
  }

  // Send to a specific user
  if (userId) {
    const notification = await db.notification.create({
      data: {
        userId,
        title,
        message,
        type: type || 'info',
        createdBy: admin.id,
      },
    });
    return NextResponse.json({ success: true, data: notification, sent: 1 });
  }

  // Send to all users
  const users = await db.user.findMany({
    where: { role: 'customer' },
    select: { id: true },
  });

  const notifications = await db.notification.createMany({
    data: users.map(u => ({
      userId: u.id,
      title,
      message,
      type: type || 'announcement',
      createdBy: admin.id,
    })),
  });

  return NextResponse.json({ success: true, sent: notifications.count });
}
