import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, createToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { name, email, password, phone } = await request.json();
    
    if (!name || !email || !password) {
      return NextResponse.json({ success: false, error: 'Nombre, email y contraseña son requeridos' }, { status: 400 });
    }
    
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ success: false, error: 'El email ya está registrado' }, { status: 400 });
    }
    
    const hashed = await hashPassword(password);
    const user = await db.user.create({
      data: { name, email, password: hashed, phone },
      select: { id: true, email: true, name: true, role: true, balance: true },
    });
    
    const token = createToken(user.id, user.email);
    
    return NextResponse.json({ success: true, data: { user, token } });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Error interno';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
