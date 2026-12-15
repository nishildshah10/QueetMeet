
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@backend/lib/prisma';

export async function GET(request: Request) {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';

    if (!isAdmin) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, role: true, createdAt: true }
    });

    return NextResponse.json(users);
}
