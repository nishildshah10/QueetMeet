
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
    const { email, password } = await request.json();

    // 1. Check Admin Credentials (from .env)
    const adminEmail = process.env.EMAIL_USER;
    const adminPass = process.env.ADMIN_PASS || 'admin123';

    if (email === adminEmail && password === adminPass) {
        // Set admin cookie
        const cookieStore = await cookies();
        cookieStore.set('admin_session', 'true', { httpOnly: true, path: '/' });
        return NextResponse.json({ success: true, role: 'ADMIN' });
    }

    // 2. Check User Database
    const user = await prisma.user.findFirst({
        where: { email, password }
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
