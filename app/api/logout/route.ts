
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
    const cookieStore = await cookies();
    cookieStore.delete('user_session');
    cookieStore.delete('admin_session');

    return NextResponse.json({ success: true });
}
