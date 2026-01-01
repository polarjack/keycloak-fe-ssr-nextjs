import { cookies } from 'next/headers';

const isProduction = process.env.NODE_ENV === 'production';

export interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'lax' | 'strict' | 'none';
  maxAge?: number;
  path?: string;
}

/**
 * Default cookie options for auth tokens
 */
const DEFAULT_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: isProduction, // Only use secure in production (HTTPS)
  sameSite: 'lax',
  path: '/',
};

/**
 * Set an auth cookie
 */
export async function setAuthCookie(
  name: string,
  value: string,
  maxAge?: number
) {
  const cookieStore = await cookies();

  cookieStore.set(name, value, {
    ...DEFAULT_COOKIE_OPTIONS,
    maxAge: maxAge || 60 * 60 * 24 * 7, // Default: 7 days
  });
}

/**
 * Get an auth cookie value
 */
export async function getAuthCookie(name: string): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(name)?.value;
}

/**
 * Delete an auth cookie
 */
export async function deleteAuthCookie(name: string) {
  const cookieStore = await cookies();
  cookieStore.delete(name);
}

/**
 * Set all auth tokens as cookies
 */
export async function setAuthTokens(tokens: {
  access_token: string;
  refresh_token: string;
  id_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
}) {
  // Set access token (expires based on expires_in from Keycloak)
  await setAuthCookie(
    'access_token',
    tokens.access_token,
    tokens.expires_in || 300 // Default 5 minutes
  );

  // Set refresh token (expires based on refresh_expires_in from Keycloak)
  await setAuthCookie(
    'refresh_token',
    tokens.refresh_token,
    tokens.refresh_expires_in || 1800 // Default 30 minutes
  );

  // Set ID token if present
  if (tokens.id_token) {
    await setAuthCookie(
      'id_token',
      tokens.id_token,
      tokens.expires_in || 300
    );
  }
}

/**
 * Get all auth tokens from cookies
 */
export async function getAuthTokens() {
  const accessToken = await getAuthCookie('access_token');
  const refreshToken = await getAuthCookie('refresh_token');
  const idToken = await getAuthCookie('id_token');

  return {
    accessToken,
    refreshToken,
    idToken,
  };
}

/**
 * Clear all auth cookies (logout)
 */
export async function clearAuthTokens() {
  await deleteAuthCookie('access_token');
  await deleteAuthCookie('refresh_token');
  await deleteAuthCookie('id_token');
}
