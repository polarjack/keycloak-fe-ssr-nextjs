import { NextRequest, NextResponse } from 'next/server';
import { getKeycloakEndpoints } from '@/lib/auth';
import { getAuthTokens, clearAuthTokens } from '@/lib/cookies';

export async function GET(request: NextRequest) {
  try {
    // Get tokens before clearing them
    const { idToken } = await getAuthTokens();

    // Clear auth cookies
    await clearAuthTokens();

    const { logout } = getKeycloakEndpoints();

    // Build Keycloak logout URL
    const baseUrl = process.env.NEXTAUTH_URL || request.nextUrl.origin;
    const postLogoutRedirectUri = `${baseUrl}/`;

    const logoutUrl = new URL(logout);
    logoutUrl.searchParams.set('post_logout_redirect_uri', postLogoutRedirectUri);

    // Include id_token_hint for better logout experience
    if (idToken) {
      logoutUrl.searchParams.set('id_token_hint', idToken);
    }

    // Redirect to Keycloak logout, which will then redirect back to our app
    return NextResponse.redirect(logoutUrl.toString());
  } catch (error) {
    console.error('Logout error:', error);

    // Even if there's an error, clear cookies and redirect home
    await clearAuthTokens();
    return NextResponse.redirect(new URL('/', request.url));
  }
}
