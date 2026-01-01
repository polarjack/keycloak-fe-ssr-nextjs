import { NextRequest, NextResponse } from 'next/server';
import { getKeycloakEndpoints, getKeycloakConfig } from '@/lib/auth';
import { getAuthTokens, setAuthTokens, clearAuthTokens } from '@/lib/cookies';

export async function POST(request: NextRequest) {
  try {
    const { refreshToken } = await getAuthTokens();

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'No refresh token available' },
        { status: 401 }
      );
    }

    const { clientId, clientSecret } = getKeycloakConfig();
    const { token } = getKeycloakEndpoints();

    // Prepare refresh token request
    const refreshParams = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    });

    // Request new tokens from Keycloak
    const tokenResponse = await fetch(token, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: refreshParams.toString(),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      console.error('Token refresh failed:', errorData);

      // If refresh fails, clear all tokens (user needs to login again)
      await clearAuthTokens();

      return NextResponse.json(
        { error: 'Token refresh failed' },
        { status: 401 }
      );
    }

    const tokens = await tokenResponse.json();

    // Update cookies with new tokens
    await setAuthTokens({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      id_token: tokens.id_token,
      expires_in: tokens.expires_in,
      refresh_expires_in: tokens.refresh_expires_in,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Refresh error:', error);
    await clearAuthTokens();

    return NextResponse.json(
      { error: 'Failed to refresh token' },
      { status: 500 }
    );
  }
}
