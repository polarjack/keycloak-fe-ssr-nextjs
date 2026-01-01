import { jwtVerify, createRemoteJWKSet, decodeJwt } from 'jose';

const KEYCLOAK_URL = process.env.NEXT_PUBLIC_KEYCLOAK_URL || 'http://localhost:8080';
const KEYCLOAK_REALM = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || 'master';
const KEYCLOAK_CLIENT_ID = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || 'mpc-mvp-client';
const KEYCLOAK_CLIENT_SECRET = process.env.KEYCLOAK_CLIENT_SECRET || '';

// Keycloak JWKS endpoint
const JWKS_URI = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/certs`;

// Create JWKS client (caches keys automatically)
const JWKS = createRemoteJWKSet(new URL(JWKS_URI));

export interface TokenPayload {
  exp?: number;
  iat?: number;
  sub?: string;
  preferred_username?: string;
  email?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  [key: string]: unknown;
}

/**
 * Verify JWT token signature and expiration using Keycloak's JWKS
 * Note: Keycloak access tokens often don't include the client ID in the 'aud' claim,
 * so we only verify the issuer and signature. This is secure because:
 * 1. The signature is verified using Keycloak's public keys (JWKS)
 * 2. The issuer is verified to match our Keycloak realm
 * 3. The token expiration is checked automatically by jose
 */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}`,
      // Skip audience validation for Keycloak access tokens
      // Keycloak access tokens typically have aud: "account" or other service accounts
    });

    return payload as TokenPayload;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * Decode JWT token without verification (useful for reading claims)
 */
export function decodeToken(token: string): TokenPayload | null {
  try {
    return decodeJwt(token) as TokenPayload;
  } catch (error) {
    console.error('Token decode failed:', error);
    return null;
  }
}

/**
 * Check if token is expired (without verifying signature)
 */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = decodeToken(token);
    if (!payload || !payload.exp) {
      return true;
    }

    // exp is in seconds, Date.now() is in milliseconds
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

/**
 * Get Keycloak OAuth2 endpoints
 */
export function getKeycloakEndpoints() {
  const baseUrl = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect`;

  return {
    authorization: `${baseUrl}/auth`,
    token: `${baseUrl}/token`,
    userinfo: `${baseUrl}/userinfo`,
    logout: `${baseUrl}/logout`,
    jwks: JWKS_URI,
  };
}

/**
 * Get Keycloak configuration
 */
export function getKeycloakConfig() {
  return {
    url: KEYCLOAK_URL,
    realm: KEYCLOAK_REALM,
    clientId: KEYCLOAK_CLIENT_ID,
    clientSecret: KEYCLOAK_CLIENT_SECRET,
  };
}
