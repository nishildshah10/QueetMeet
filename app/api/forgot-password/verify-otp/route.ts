import { NextResponse } from 'next/server';
import { findUserByEmail, verifyPasswordResetOtp } from '@backend/services/passwordReset';

export async function POST(request: Request) {
    try {
        const { email, otp } = await request.json();
        const trimmedEmail = typeof email === 'string' ? email.trim() : '';
        const trimmedOtp = typeof otp === 'string' ? otp.trim() : '';

        const user = findUserByEmail(trimmedEmail);
        if (!user) {
            return NextResponse.json(
                { error: 'No registered account found with this email.' },
                { status: 404 }
            );
        }

        const verification = verifyPasswordResetOtp(user.email, trimmedOtp);
        if (!verification.valid) {
            return NextResponse.json({ error: verification.error }, { status: 400 });
        }

        return NextResponse.json({ success: true, message: 'OTP verified.' });
    } catch (err) {
        console.error('Error in verify-otp:', err);
        return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }
}
