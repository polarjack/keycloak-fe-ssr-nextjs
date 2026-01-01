import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, isTokenExpired } from '@/lib/auth';

// Routes that require authentication
const PROTECTED_ROUTES = ['/profile'];

// Routes that should not be intercepted by middleware
const PUBLIC_ROUTES = ['/api/auth', '/'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes and auth API routes
  if (
    PUBLIC_ROUTES.some((route) => pathname.startsWith(route)) ||
    pathname.startsWith('/_next') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Check if route requires authentication
  const requiresAuth = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  if (!requiresAuth) {
    return NextResponse.next();
  }

  // Get tokens from cookies
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;

  // No access token - redirect to login
  if (!accessToken) {
    const loginUrl = new URL('/api/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Verify token
  const payload = await verifyToken(accessToken);

  // Token is valid - allow request
  if (payload) {
    return NextResponse.next();
  }

  // Token is invalid or expired - try to refresh
  if (refreshToken && !isTokenExpired(refreshToken)) {
    try {
      // Call refresh endpoint
      const baseUrl = process.env.NEXTAUTH_URL || request.nextUrl.origin;
      const refreshResponse = await fetch(`${baseUrl}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          Cookie: `refresh_token=${refreshToken}`,
        },
      });

      if (refreshResponse.ok) {
        // Refresh succeeded - get new cookies and continue request
        const response = NextResponse.next();

        // Copy new cookies from refresh response
        const setCookieHeaders = refreshResponse.headers.get('set-cookie');
        if (setCookieHeaders) {
          response.headers.set('set-cookie', setCookieHeaders);
        }

        return response;
      }
    } catch (error) {
      console.error('Token refresh failed in middleware:', error);
    }
  }

  // Refresh failed or no refresh token - redirect to login
  const loginUrl = new URL('/api/auth/login', request.url);
  loginUrl.searchParams.set('redirect', pathname);

  const response = NextResponse.redirect(loginUrl);

  // Clear invalid cookies
  response.cookies.delete('access_token');
  response.cookies.delete('refresh_token');
  response.cookies.delete('id_token');

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*|public).*)',
  ],
};
