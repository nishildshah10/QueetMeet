
import { NextResponse } from 'next/server';
import prisma from '@backend/lib/prisma';

export async function POST(request: Request) {
    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
        return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    // Check if user exists
    const existing = await prisma.user.findUnique({
        where: { email }
    });
    if (existing) {
        return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    // Create user
    // Note: In a real production app, you MUST hash passwords (e.g., bcrypt).
    // For this demo, we are storing as plain text as requested for simplicity.
    try {
        const user = await prisma.user.create({
            data: { name, email, password }
        });
        return NextResponse.json({ success: true, userId: user.id });
    } catch (err) {
        return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
    }
}
