import crypto from 'crypto';
import db from '@backend/services/db';

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

export interface RegisteredUser {
    id: number;
    name: string;
    email: string;
}

interface OtpRow {
    id: number;
    email: string;
    otp_hash: string;
    expires_at: number;
    attempts: number;
    used: number;
}

/** Ensures the password_reset_otps table exists in SQLite. */
export function ensurePasswordResetTable() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS password_reset_otps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            otp_hash TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            attempts INTEGER DEFAULT 0,
            used INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL
        )
    `);
}

/** Finds a registered user by email (case-insensitive). */
export function findUserByEmail(email: string): RegisteredUser | null {
    const normalized = email.trim();
    if (!normalized) return null;
    const row = db
        .prepare('SELECT id, name, email FROM User WHERE LOWER(email) = LOWER(?) LIMIT 1')
        .get(normalized) as RegisteredUser | undefined;
    return row ?? null;
}

function hashOtp(email: string, otp: string): string {
    return crypto
        .createHash('sha256')
        .update(`${email.toLowerCase()}:${otp.trim()}`)
        .digest('hex');
}

/** Generates a 6-digit OTP, invalidates prior active OTPs, and returns the plain OTP and record ID. */
export function createPasswordResetOtp(email: string): { otp: string; id: number } {
    ensurePasswordResetTable();
    const normalizedEmail = email.trim().toLowerCase();
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(normalizedEmail, otp);
    const now = Date.now();
    const expiresAt = now + OTP_EXPIRY_MS;

    db.prepare('UPDATE password_reset_otps SET used = 1 WHERE LOWER(email) = LOWER(?) AND used = 0').run(normalizedEmail);
    const result = db
        .prepare(
            'INSERT INTO password_reset_otps (email, otp_hash, expires_at, attempts, used, created_at) VALUES (?, ?, ?, 0, 0, ?)'
        )
        .run(normalizedEmail, otpHash, expiresAt, now);

    return { otp, id: Number(result.lastInsertRowid) };
}

/** Marks an OTP record as invalidated if email delivery fails. */
export function invalidateOtpById(id: number) {
    ensurePasswordResetTable();
    db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(id);
}

/** Verifies whether the latest active OTP for an email matches and has not expired. */
export function verifyPasswordResetOtp(
    email: string,
    otp: string
): { valid: true; otpRecordId: number } | { valid: false; error: string } {
    ensurePasswordResetTable();
    const normalizedEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!normalizedEmail || !/^\d{6}$/.test(cleanOtp)) {
        return { valid: false, error: 'Please enter a valid 6-digit OTP.' };
    }

    const record = db
        .prepare(
            'SELECT id, email, otp_hash, expires_at, attempts, used FROM password_reset_otps WHERE LOWER(email) = LOWER(?) AND used = 0 ORDER BY id DESC LIMIT 1'
        )
        .get(normalizedEmail) as OtpRow | undefined;

    if (!record) {
        return { valid: false, error: 'No active OTP found. Please request a new OTP.' };
    }

    if (Date.now() > record.expires_at) {
        db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(record.id);
        return { valid: false, error: 'OTP has expired. Please request a new OTP.' };
    }

    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
        db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(record.id);
        return { valid: false, error: 'Too many invalid attempts. Please request a new OTP.' };
    }

    const expectedHash = hashOtp(normalizedEmail, cleanOtp);
    if (record.otp_hash !== expectedHash) {
        const nextAttempts = record.attempts + 1;
        db.prepare('UPDATE password_reset_otps SET attempts = ?, used = ? WHERE id = ?').run(
            nextAttempts,
            nextAttempts >= MAX_VERIFY_ATTEMPTS ? 1 : 0,
            record.id
        );
        return { valid: false, error: 'Invalid OTP. Please check your email and try again.' };
    }

    return { valid: true, otpRecordId: record.id };
}

/** Marks a verified OTP record as used after password update. */
export function markOtpUsed(otpRecordId: number) {
    ensurePasswordResetTable();
    db.prepare('UPDATE password_reset_otps SET used = 1 WHERE id = ?').run(otpRecordId);
}
