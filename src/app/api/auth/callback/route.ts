import { NextRequest, NextResponse } from 'next/server';
import { getKeycloakEndpoints, getKeycloakConfig } from '@/lib/auth';
import { setAuthTokens } from '@/lib/cookies';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state'); // Contains redirect destination
    const error = searchParams.get('error');

    // Check for errors from Keycloak
    if (error) {
      console.error('OAuth error:', error);
      return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
    }

    // Validate authorization code
    if (!code) {
      return NextResponse.redirect(new URL('/?error=missing_code', request.url));
    }

    const { clientId, clientSecret } = getKeycloakConfig();
    const { token } = getKeycloakEndpoints();

    // Prepare token exchange request
    const baseUrl = process.env.NEXTAUTH_URL || request.nextUrl.origin;
    const callbackUrl = `${baseUrl}/api/auth/callback`;

    const tokenParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: callbackUrl,
      client_id: clientId,
      client_secret: clientSecret,
    });

    // Exchange authorization code for tokens
    const tokenResponse = await fetch(token, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenParams.toString(),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('Token exchange failed:', errorData);
      return NextResponse.redirect(new URL('/?error=token_exchange_failed', request.url));
    }

    const tokens = await tokenResponse.json();

    // Debug logging
    console.log('✅ Token Exchange Success:');
    console.log('  Has Access Token:', !!tokens.access_token);
    console.log('  Has Refresh Token:', !!tokens.refresh_token);
    console.log('  Has ID Token:', !!tokens.id_token);
    console.log('  Access Token expires in:', tokens.expires_in, 'seconds');
    console.log('  Refresh Token expires in:', tokens.refresh_expires_in, 'seconds');

    // Store tokens in HTTP-only cookies
    await setAuthTokens({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      id_token: tokens.id_token,
      expires_in: tokens.expires_in,
      refresh_expires_in: tokens.refresh_expires_in,
    });

    // Redirect to destination (from state parameter)
    const redirectTo = state || '/profile';
    return NextResponse.redirect(new URL(redirectTo, request.url));
  } catch (error) {
    console.error('Callback error:', error);
    return NextResponse.redirect(new URL('/?error=callback_failed', request.url));
  }
}
