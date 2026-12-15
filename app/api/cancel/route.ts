
import { NextResponse } from 'next/server';
import prisma from '@backend/lib/prisma';
import { sendCancellationEmail } from '@backend/services/email';

export async function POST(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const token = searchParams.get('token');

    if (!id || !token) {
        return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    const booking = await prisma.appointment.findFirst({
        where: { id: parseInt(id), cancellation_token: token }
    });

    if (!booking) {
        return NextResponse.json({ error: 'Invalid booking or token' }, { status: 404 });
    }

    if (booking.status === 'CANCELLED') {
        return NextResponse.json({ message: 'Already cancelled' });
    }

    await prisma.appointment.update({
        where: { id: parseInt(id) },
        data: { status: 'CANCELLED' }
    });

    try {
        await sendCancellationEmail(booking.email, booking.name, booking.date, booking.time, true);
    } catch (e) {
        console.error('Failed to send cancellation email', e);
    }

    return NextResponse.json({ success: true });
}
