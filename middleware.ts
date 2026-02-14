
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 1. Admin Authorization
    if (pathname.startsWith('/admin')) {
        const adminSession = request.cookies.get('admin_session');
        if (!adminSession) {
            return NextResponse.redirect(new URL('/', request.url));
        }
    }

    // 2. User Authorization (Booking page protected)
    // Since we merged everything to '/', we don't need to protect /book anymore.
    // '/' handles its own state (Login vs Book).

    return NextResponse.next();
}

export const config = {
    matcher: ['/admin/:path*'],
};
