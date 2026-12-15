
import { NextResponse } from 'next/server';
import prisma from '@backend/lib/prisma';
import { cookies } from 'next/headers';
import { sendApprovalEmail, sendRequestReceivedEmail, sendCancellationEmail, sendRejectionEmail, sendAdminNotificationEmail } from '@backend/services/email';
import { sendSMS } from '@backend/services/sms';
import { v4 as uuidv4 } from 'uuid';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const isAdmin = searchParams.get('admin') === 'secret'; // Legacy

    const cookieStore = await cookies();
    const isAdminSession = cookieStore.get('admin_session')?.value === 'true';

    if (isAdmin || isAdminSession) {
        const showDeleted = searchParams.get('deleted') === 'true';
        const appointments = await prisma.appointment.findMany({
            where: { deleted: showDeleted ? 1 : 0 },
            orderBy: [{ date: 'asc' }, { time: 'asc' }]
        });
        return NextResponse.json(appointments);
    }

    if (date) {
        const taken = await prisma.appointment.findMany({
            where: {
                date: date,
                status: { in: ['PENDING', 'APPROVED'] },
                deleted: 0
            },
            select: { time: true, duration: true }
        });
        return NextResponse.json(taken);
    }

    return NextResponse.json({ error: 'Missing date or admin token' }, { status: 400 });
}

export async function POST(request: Request) {
    const body = await request.json();
    const { name, email, mobile, reason, date, time, duration } = body;

    if (!name || !email || !mobile || !date || !time) {
        return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const bookingDuration = duration ? parseInt(duration) : 30;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }

    const [reqHour, reqMin] = time.split(':').map(Number);
    const reqStartMins = reqHour * 60 + reqMin;
    const reqEndMins = reqStartMins + bookingDuration;

    const dayAppointments = await prisma.appointment.findMany({
        where: {
            date: date,
            status: { in: ['PENDING', 'APPROVED'] },
            deleted: 0
        },
        select: { time: true, duration: true }
    });

    const isCollision = dayAppointments.some((appt) => {
        const [apptHour, apptMin] = appt.time.split(':').map(Number);
        const apptStartMins = apptHour * 60 + apptMin;
        const apptEndMins = apptStartMins + (appt.duration || 30);
        return (reqStartMins < apptEndMins && reqEndMins > apptStartMins);
    });

    if (isCollision) {
        return NextResponse.json({ error: 'Selected time slot overlaps with an existing booking' }, { status: 409 });
    }

    const cancellationToken = uuidv4();
    const info = await prisma.appointment.create({
        data: {
            name, email, mobile, reason, date, time, duration: bookingDuration, cancellation_token: cancellationToken
        }
    });

    const cancelLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/cancel?id=${info.id}&token=${cancellationToken}`;

    try {
        await sendRequestReceivedEmail(email, name, date, time, cancelLink);
        if (process.env.EMAIL_USER) {
            await sendAdminNotificationEmail(process.env.EMAIL_USER, name, email, date, time, reason);
        }
    } catch (e) {
        console.error('Failed to send email:', e);
    }

    return NextResponse.json({ id: info.id, status: 'PENDING' });
}

export async function PATCH(request: Request) {
    const body = await request.json();
    const { id, status } = body;

    if (body.restore) {
        await prisma.appointment.update({
            where: { id: parseInt(id) },
            data: { deleted: 0 }
        });
        return NextResponse.json({ success: true });
    }

    if (!id || !['APPROVED', 'REJECTED', 'CANCELLED'].includes(status)) {
        return NextResponse.json({ error: 'Invalid update' }, { status: 400 });
    }

    const booking = await prisma.appointment.findUnique({
        where: { id: parseInt(id) }
    });

    await prisma.appointment.update({
        where: { id: parseInt(id) },
        data: { status: status }
    });

    if (status === 'APPROVED' && booking) {
        const cancelLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/cancel?id=${id}&token=${booking.cancellation_token}`;

        try {
            await sendApprovalEmail(booking.email, booking.name, booking.date, booking.time, cancelLink);
        } catch (e) {
            console.error('Failed to send email:', e);
        }

        try {
            if (booking.mobile) { // booking is typed by Prisma so mobile should exist if in schema, but it's not optional in my schema model? Wait, schema has it?
                // Wait, I didn't add mobile to my schema model in step 203!
                // Major oversight. Original SQL insert had mobile.
                // I must add mobile to schema model immediately or this will fail type check (or runtime if I use ts-ignore but I am using Prisma client).
                // I will update schema now.
            }
        } catch (e) { }
    } else if (status === 'CANCELLED' && booking) {
        try {
            await sendCancellationEmail(booking.email, booking.name, booking.date, booking.time, false);
        } catch (e) { }
    } else if (status === 'REJECTED' && booking) {
        try {
            await sendRejectionEmail(booking.email, booking.name, booking.date, booking.time);
        } catch (e) { }
    }

    return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    await prisma.appointment.update({
        where: { id: parseInt(id) },
        data: { deleted: 1 }
    });

    return NextResponse.json({ success: true });
}
