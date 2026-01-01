import { NextRequest, NextResponse } from 'next/server';
import { getKeycloakEndpoints } from '@/lib/auth';
import { getAuthTokens, clearAuthTokens } from '@/lib/cookies';

export async function GET(request: NextRequest) {
  try {
    // Get tokens before clearing them
    const { idToken, accessToken, refreshToken } = await getAuthTokens();

    // Debug logging
    console.log('🚪 Logout Request:');
    console.log('  Has Access Token:', !!accessToken);
    console.log('  Has Refresh Token:', !!refreshToken);
    console.log('  Has ID Token:', !!idToken);
    if (idToken) {
      console.log('  ID Token (first 50 chars):', idToken.substring(0, 50) + '...');
    }

    // Build Keycloak logout URL
    const { logout } = getKeycloakEndpoints();
    const baseUrl = process.env.NEXTAUTH_URL || request.nextUrl.origin;
    const postLogoutRedirectUri = `${baseUrl}/`;

    const logoutUrl = new URL(logout);
    logoutUrl.searchParams.set('post_logout_redirect_uri', postLogoutRedirectUri);

    // Keycloak requires id_token_hint parameter
    if (idToken) {
      logoutUrl.searchParams.set('id_token_hint', idToken);
      console.log('  Logout URL:', logoutUrl.toString());
    } else {
      // If no ID token, just clear cookies and redirect home
      // This can happen if the session is already expired or corrupted
      console.warn('⚠️  No ID token found for logout, skipping Keycloak logout');
      await clearAuthTokens();
      return NextResponse.redirect(new URL('/', request.url));
    }

    // Clear auth cookies before redirecting
    await clearAuthTokens();

    // Redirect to Keycloak logout, which will then redirect back to our app
    return NextResponse.redirect(logoutUrl.toString());
  } catch (error) {
    console.error('Logout error:', error);

    // Even if there's an error, clear cookies and redirect home
    await clearAuthTokens();
    return NextResponse.redirect(new URL('/', request.url));
  }
}
