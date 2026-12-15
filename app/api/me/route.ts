
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@backend/lib/prisma';

export async function GET(request: Request) {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';

    if (isAdmin) {
        return NextResponse.json({
            id: 0,
            name: 'Admin',
            email: process.env.EMAIL_USER || 'admin',
            role: 'ADMIN',
        });
    }

    const userId = cookieStore.get('user_session')?.value;

    if (!userId) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
        where: { id: parseInt(userId) },
        select: { id: true, name: true, email: true, role: true }
    });

    if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(user);
}
