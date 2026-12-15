import { NextResponse } from 'next/server';
import prisma from '@backend/lib/prisma';
import {
    findUserByEmail,
    markOtpUsed,
    verifyPasswordResetOtp,
} from '@backend/services/passwordReset';

export async function POST(request: Request) {
    try {
        const { email, otp, newPassword } = await request.json();
        const trimmedEmail = typeof email === 'string' ? email.trim() : '';
        const trimmedOtp = typeof otp === 'string' ? otp.trim() : '';
        const passwordValue = typeof newPassword === 'string' ? newPassword : '';

        if (!passwordValue || passwordValue.length < 4) {
            return NextResponse.json(
                { error: 'Password must be at least 4 characters long.' },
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

        const verification = verifyPasswordResetOtp(user.email, trimmedOtp);
        if (!verification.valid) {
            return NextResponse.json({ error: verification.error }, { status: 400 });
        }

        await prisma.user.update({
            where: { id: user.id },
            data: { password: passwordValue },
        });

        markOtpUsed(verification.otpRecordId);

        return NextResponse.json({
            success: true,
            message: 'Password updated successfully. You can now sign in.',
        });
    } catch (err) {
        console.error('Error in reset-password:', err);
        return NextResponse.json(
            { error: 'Failed to update password. Please try again.' },
            { status: 500 }
        );
    }
}
