
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@backend/lib/prisma';

export async function POST(request: Request) {
    const { email, password, userId, id, identifier } = await request.json();
    const loginIdentifier = String(email ?? userId ?? id ?? identifier ?? '').trim();

    if (!loginIdentifier || !password) {
        return NextResponse.json({ error: 'Missing credentials' }, { status: 400 });
    }

    // 1. Check Admin Credentials (from .env)
    const adminEmail = (process.env.EMAIL_USER || '').trim();
    const adminPass = process.env.ADMIN_PASS || 'admin123';

    if (adminEmail && loginIdentifier.toLowerCase() === adminEmail.toLowerCase() && password === adminPass) {
        // Set admin cookie
        const cookieStore = await cookies();
        cookieStore.set('admin_session', 'true', { httpOnly: true, path: '/' });
        return NextResponse.json({ success: true, role: 'ADMIN' });
    }

    // 2. Check User Database
    const numericId = /^\d+$/.test(loginIdentifier) ? parseInt(loginIdentifier, 10) : null;
    const user = await prisma.user.findFirst({
        where: {
            password,
            OR: [
                { email: loginIdentifier },
                ...(numericId !== null ? [{ id: numericId }] : []),
            ],
        }
    });

    if (user) {
        // Set user cookie
        const cookieStore = await cookies();
        cookieStore.set('user_session', user.id.toString(), { httpOnly: true, path: '/' });
        return NextResponse.json({ success: true, role: 'USER', userId: user.id });
    }

    // 3. Invalid
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
}
