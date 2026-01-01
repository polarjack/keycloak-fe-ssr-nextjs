# SSR Migration Discussion & Architecture

**Date:** January 2, 2026
**Decision:** Migrate from CSR (Client-Side Rendering) to SSR (Server-Side Rendering) with Keycloak authentication

## Background

The project was initially set up as a Keycloak SSO demo using:
- **keycloak-js** library
- **Client-Side Rendering (CSR)** approach
- Client-side authentication and token management

## Problem Statement

We need to migrate to **Server-Side Rendering (SSR)** while maintaining full control over Keycloak's JWT tokens.

### Why Not Auth.js (NextAuth)?

Auth.js was considered but rejected because:

1. **Dual JWT Problem**: Auth.js creates its own JWT/session tokens even when using a Keycloak provider
2. **Synchronization Issues**: Having two separate session systems (Auth.js + Keycloak) causes:
   - Potential session state mismatches
   - Token lifecycle management conflicts
   - Complexity in keeping both systems in sync
3. **Backend Integration**: We need to use Keycloak's JWT tokens directly to communicate with self-implemented backend services
4. **Single Source of Truth**: Keycloak should be the only authority for authentication and token lifecycle

## Chosen Solution: Custom SSR Implementation

### Architecture Overview

Implement a custom SSR solution that:
- Handles OAuth2/OIDC authorization code flow with PKCE server-side
- Stores Keycloak's tokens (access token + refresh token) in secure HTTP-only cookies
- Uses Next.js middleware to verify tokens and protect routes
- Passes Keycloak's JWT directly to backend services
- Maintains Keycloak tokens as the **single source of truth**

### Benefits

✅ **Direct Token Control**: Keycloak's JWT is the only authentication token
✅ **SSR Compatible**: Tokens available in Server Components for data fetching
✅ **Security**: HTTP-only cookies prevent XSS attacks
✅ **Backend Integration**: Use Keycloak JWT directly with backend APIs
✅ **Lifecycle Management**: Keycloak fully controls token expiration and refresh
✅ **No Dependencies**: No third-party auth libraries creating their own sessions

### Implementation Components

#### 1. Server-Side OAuth2 Flow

```
/api/auth/login      - Initiates OAuth2 authorization code flow
/api/auth/callback   - Handles OAuth callback, exchanges code for tokens
/api/auth/logout     - Clears cookies and logs out from Keycloak
/api/auth/refresh    - Refreshes access token using refresh token
```

#### 2. Secure Cookie Management

- **HTTP-only cookies**: Prevent JavaScript access (XSS protection)
- **Secure flag**: HTTPS only in production
- **SameSite**: CSRF protection
- **Encrypted**: Optional encryption for additional security

Cookies stored:
- `access_token`: Keycloak's access token (JWT)
- `refresh_token`: Keycloak's refresh token
- `id_token`: Keycloak's ID token (optional)

#### 3. Next.js Middleware

- Runs on every request
- Verifies token validity (signature, expiration)
- Protects routes (e.g., `/profile`)
- Automatic token refresh if expired but refresh token is valid
- Redirects to login if unauthenticated

#### 4. Server Components

- Access tokens server-side via cookies
- Fetch data from backend APIs using Keycloak JWT
- No client-side token exposure

### Security Considerations

1. **PKCE (Proof Key for Code Exchange)**: Protects authorization code flow
2. **HTTP-only cookies**: Prevents XSS token theft
3. **Token verification**: Validate JWT signature and claims server-side
4. **HTTPS enforcement**: In production (secure cookies)
5. **CSRF protection**: SameSite cookie attribute

### Migration Path

**From (CSR):**
```
Browser → keycloak-js → Keycloak Server
         ↓
    React Context (client-side state)
```

**To (SSR):**
```
Browser → Next.js Server → Keycloak Server
         ↓
    HTTP-only Cookies → Next.js Middleware → Server Components
```

## Implementation Details

### Dependencies

```json
{
  "jose": "^5.x"  // JWT verification and PKCE utilities (modern, edge-compatible)
}
```

Note: Using `jose` instead of `jsonwebtoken` because:
- Edge runtime compatible (for middleware)
- Modern, actively maintained
- Built-in PKCE support
- Better TypeScript support

### File Structure

```
src/
  app/
    api/
      auth/
        login/route.ts        # Initiate OAuth flow with PKCE
        callback/route.ts     # Exchange code for tokens, set cookies
        logout/route.ts       # Clear cookies, logout from Keycloak
        refresh/route.ts      # Refresh access token
    page.tsx                  # Home page (SSR)
    profile/
      page.tsx                # Profile page (SSR, protected)
    layout.tsx                # Root layout (remove KeycloakProvider)
  lib/
    auth.ts                   # Token verification, JWKS fetching
    cookies.ts                # Cookie utilities (set, get, delete)
  middleware.ts               # Route protection, auto-refresh
```

### Environment Variables

```env
# Keycloak Configuration
NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8080
NEXT_PUBLIC_KEYCLOAK_REALM=master
NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=mpc-mvp-client

# Server-side only (not NEXT_PUBLIC_)
KEYCLOAK_CLIENT_SECRET=                    # If client is confidential
COOKIE_SECRET=                              # For cookie encryption (32+ chars)
NEXTAUTH_URL=http://localhost:3000         # Base URL of the app
```

### Keycloak Client Configuration

The Keycloak client must be configured as:
- **Access Type**: `public` (or `confidential` if using client secret)
- **Standard Flow Enabled**: `ON`
- **Valid Redirect URIs**: `http://localhost:3000/api/auth/callback`
- **Web Origins**: `http://localhost:3000`
- **PKCE**: `S256` (recommended for public clients)

## Token Flow

### 1. Login Flow

```
1. User clicks "Sign In"
2. Browser → GET /api/auth/login
3. Server generates PKCE code_verifier & code_challenge
4. Server stores code_verifier in temporary cookie
5. Server redirects to Keycloak authorize endpoint
6. User authenticates with Keycloak
7. Keycloak redirects to /api/auth/callback?code=...
8. Server retrieves code_verifier from cookie
9. Server exchanges code + code_verifier for tokens
10. Server stores tokens in HTTP-only cookies
11. Server redirects to /profile (or intended destination)
```

### 2. Authenticated Request Flow

```
1. Browser → GET /profile
2. Middleware intercepts request
3. Middleware reads access_token from cookie
4. Middleware verifies token (signature + expiration)
5. If valid → continue to page
6. If expired → attempt refresh with refresh_token
7. If refresh succeeds → update cookies, continue
8. If refresh fails → redirect to login
```

### 3. Token Refresh Flow

```
1. Access token expires
2. Middleware detects expiration
3. Middleware reads refresh_token from cookie
4. Server → POST to Keycloak token endpoint (grant_type=refresh_token)
5. Keycloak returns new access_token + refresh_token
6. Server updates cookies
7. Request continues with new token
```

### 4. Logout Flow

```
1. User clicks "Sign Out"
2. Browser → GET /api/auth/logout
3. Server reads tokens from cookies
4. Server redirects to Keycloak logout endpoint
5. Keycloak ends session
6. Keycloak redirects back to app
7. Server clears all auth cookies
8. Server redirects to home page
```

## Differences from CSR Implementation

| Aspect | CSR (keycloak-js) | SSR (Custom) |
|--------|-------------------|--------------|
| Token Storage | localStorage / memory | HTTP-only cookies |
| Token Access | Client-side JavaScript | Server-side only |
| OAuth Flow | Client-side redirect | Server-side route handlers |
| Route Protection | Client-side useEffect | Next.js middleware |
| Token Refresh | Client-side interval | Server-side on-demand |
| XSS Vulnerability | Higher (tokens in JS) | Lower (HTTP-only cookies) |
| SSR Support | No | Yes |
| API Calls | Client-side with token | Server-side with token |

## Backend Integration

With this architecture, you can:

1. **Server Components**: Access tokens in RSC, call backend APIs server-side
```typescript
// app/data/page.tsx (Server Component)
import { cookies } from 'next/headers';

export default async function DataPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  const response = await fetch('https://your-backend-api.com/data', {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });

  const data = await response.json();
  return <div>{/* render data */}</div>;
}
```

2. **API Routes**: Forward Keycloak JWT to backend services
```typescript
// app/api/proxy/route.ts
import { cookies } from 'next/headers';

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  // Forward to backend with Keycloak token
  const response = await fetch('https://backend.com/api/resource', {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });

  return response;
}
```

3. **Client Components**: Call your Next.js API routes (which use the token server-side)
```typescript
// No need to handle tokens client-side
const response = await fetch('/api/proxy');
const data = await response.json();
```

## Future Enhancements

1. **Token Encryption**: Encrypt cookies for additional security
2. **Session Management**: Add session store for revocation
3. **Multi-tenant**: Support multiple Keycloak realms
4. **Token Introspection**: Validate tokens with Keycloak introspection endpoint
5. **Backchannel Logout**: Handle Keycloak-initiated logout

## References

- [Keycloak OIDC Documentation](https://www.keycloak.org/docs/latest/securing_apps/#_oidc)
- [OAuth 2.0 PKCE](https://oauth.net/2/pkce/)
- [Next.js Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [jose Library](https://github.com/panva/jose)

## Decision Record

**Decision**: Implement custom SSR authentication instead of using Auth.js
**Rationale**: Maintain Keycloak JWT as single source of truth, avoid dual-session complexity
**Trade-offs**: More code to maintain vs. simpler architecture and full control
**Status**: Approved and implemented
