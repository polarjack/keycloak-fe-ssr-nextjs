import { NextRequest, NextResponse } from 'next/server';
import { getKeycloakEndpoints, getKeycloakConfig } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const { clientId } = getKeycloakConfig();
    const { authorization } = getKeycloakEndpoints();

    // Get the callback URL
    const baseUrl = process.env.NEXTAUTH_URL || request.nextUrl.origin;
    const callbackUrl = `${baseUrl}/api/auth/callback`;

    // Get redirect destination (where to go after successful login)
    const searchParams = request.nextUrl.searchParams;
    const redirectTo = searchParams.get('redirect') || '/profile';

    // Build authorization URL (standard authorization code flow for confidential client)
    const authUrl = new URL(authorization);
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', callbackUrl);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid profile email');
    authUrl.searchParams.set('state', redirectTo); // Use state to track redirect destination

    // Debug logging
    console.log('🔐 OAuth2 Authorization Request:');
    console.log('  Authorization URL:', authorization);
    console.log('  Client ID:', clientId);
    console.log('  Redirect URI:', callbackUrl);
    console.log('  Full Auth URL:', authUrl.toString());

    // Redirect to Keycloak authorization endpoint
    return NextResponse.redirect(authUrl.toString());
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Failed to initiate login' },
      { status: 500 }
    );
  }
}
