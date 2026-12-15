import { NextResponse } from 'next/server';
import {
    createPasswordResetOtp,
    findUserByEmail,
    invalidateOtpById,
} from '@backend/services/passwordReset';
import { sendPasswordResetOtpEmail } from '@backend/services/email';

export async function POST(request: Request) {
    try {
        const { email } = await request.json();
        const trimmedEmail = typeof email === 'string' ? email.trim() : '';

        if (!trimmedEmail || !trimmedEmail.includes('@')) {
            return NextResponse.json(
                { error: 'Please enter a valid registered email address.' },
                { status: 400 }
            );
        }

        const user = findUserByEmail(trimmedEmail);
        if (!user) {
            return NextResponse.json(
                { error: 'No registered account found with this email.' },
                { status: 404 }
            );
        }

        const { otp, id } = createPasswordResetOtp(user.email);

        try {
            await sendPasswordResetOtpEmail(user.email, user.name, otp);
        } catch (mailErr) {
            invalidateOtpById(id);
            console.error('Failed to send OTP email:', mailErr);
            return NextResponse.json(
                { error: 'Failed to send OTP email. Please try again later.' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            email: user.email,
            message: 'OTP sent to your registered email.',
        });
    } catch (err) {
        console.error('Error in send-otp:', err);
        return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }
}
