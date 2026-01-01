# MPC MVP - Frontend (SSR)

Multi-Party Computation MVP frontend with Server-Side Rendering, built with Next.js 15 and custom Keycloak authentication.

## Tech Stack

- **Next.js 15.5.9** with Turbopack
- **React 19.1.0**
- **TypeScript 5**
- **Tailwind CSS 4** (with `@tailwindcss/postcss` plugin)
- **jose 6.1.3** for JWT verification
- **Custom SSR authentication** with Keycloak (OAuth2/OIDC)
- **pnpm** as package manager

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (install with `npm install -g pnpm`)
- Keycloak server (local or remote)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Configure Keycloak:
   ```bash
   cp .env.example .env.local
   ```

4. Edit `.env.local` with your Keycloak settings:
   ```env
   NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8080
   NEXT_PUBLIC_KEYCLOAK_REALM=master
   NEXT_PUBLIC_KEYCLOAK_CLIENT_ID=mpc-mvp-client
   KEYCLOAK_CLIENT_SECRET=your-client-secret-here
   NEXTAUTH_URL=http://localhost:3000
   ```

5. Configure your Keycloak client:
   - **Access Type**: `confidential` (required for SSR with client secret)
   - **Valid Redirect URIs**: `http://localhost:3000/api/auth/callback`
   - **Web Origins**: `http://localhost:3000`
   - Copy the generated **Client Secret** to your `.env.local` file

### Development

Run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Build

Build for production:

```bash
pnpm build
```

Start production server:

```bash
pnpm start
```

### Linting

Run ESLint:

```bash
pnpm lint
```

## Features

### Authentication (Custom SSR with Keycloak)

This project uses a **custom Server-Side Rendering (SSR) authentication** implementation with Keycloak, not Auth.js/NextAuth or Keycloak.js client library.

**Why Custom SSR?**
- Keycloak JWT tokens are the single source of truth (no dual-session management)
- Direct integration with backend services using Keycloak tokens
- Full control over token lifecycle and validation
- Server-side token verification using JWKS

**Features:**
- **SSO (Single Sign-On)** - Integrated with Keycloak via OAuth2/OIDC
- **Server-Side Token Verification** - JWT signature validation using Keycloak's JWKS
- **Automatic Token Refresh** - Middleware automatically refreshes expired tokens
- **HTTP-only Cookies** - Secure token storage (XSS protection)
- **Protected Routes** - Middleware-based route protection
- **Direct Token Access** - Use Keycloak tokens in Server Components

### Routes

- `/` - Home page (SSR)
  - **Unauthenticated users**: Shows "Sign In" button
  - **Authenticated users**: Automatically redirects to `/profile`
- `/profile` - Protected profile page (SSR, requires authentication)
  - Displays JWT tokens (access, refresh, ID tokens)
  - Shows decoded token payloads with syntax highlighting
  - Shows token expiration status (expired or valid with timestamp)
  - Manual token refresh button (tokens also auto-refresh via middleware)
  - Logout button (clears cookies and redirects to Keycloak logout)
- `/api/auth/login` - Initiates OAuth2 authorization code flow
- `/api/auth/callback` - Handles OAuth2 callback, exchanges code for tokens
- `/api/auth/logout` - Logout endpoint (requires ID token for Keycloak logout)
- `/api/auth/refresh` - Token refresh endpoint (uses refresh token)

## Project Structure

```
src/
  app/                          # Next.js App Router
    page.tsx                    # Home page (SSR)
    layout.tsx                  # Root layout
    globals.css                 # Global styles
    profile/                    # User profile (protected, SSR)
      page.tsx                  # Profile page (Server Component)
      components/
        TokenDisplay.tsx        # Token display component
        ProfileActions.tsx      # Refresh/logout buttons (Client Component)
    api/
      auth/
        login/route.ts          # OAuth2 authorization initiation
        callback/route.ts       # OAuth2 callback handler
        logout/route.ts         # Logout handler
        refresh/route.ts        # Token refresh handler
  lib/                          # Utilities
    auth.ts                     # JWT verification, JWKS, Keycloak endpoints
    cookies.ts                  # Cookie management (get, set, delete tokens)
  middleware.ts                 # Route protection and token validation
public/                         # Static assets
```

## Configuration

### Environment Variables

Required environment variables (set in `.env.local`):

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_KEYCLOAK_URL` | Keycloak server URL | `http://localhost:8080` |
| `NEXT_PUBLIC_KEYCLOAK_REALM` | Keycloak realm name | `master` |
| `NEXT_PUBLIC_KEYCLOAK_CLIENT_ID` | Client ID for this app | `mpc-mvp-client` |
| `KEYCLOAK_CLIENT_SECRET` | Client secret (server-side only) | `your-secret-here` |
| `NEXTAUTH_URL` | Base URL of the Next.js app | `http://localhost:3000` |

### Keycloak Client Configuration

Ensure your Keycloak client is configured with:
- **Access Type**: `confidential` (required for server-side authentication)
- **Standard Flow Enabled**: `ON`
- **Valid Redirect URIs**: `http://localhost:3000/api/auth/callback`
- **Web Origins**: `http://localhost:3000`
- Copy the generated **Client Secret** from the **Credentials** tab

## Development Notes

### Path Aliases

- `@/*` maps to `./src/*`
- Use this for all internal imports

### Tailwind CSS 4

This project uses Tailwind CSS v4:
- No `tailwind.config.ts` file
- Configuration via `@theme` directive in CSS files
- Uses CSS variables for theming

### Turbopack

All commands use Turbopack (Next.js's Rust-based bundler) for faster builds and hot reloading.

## Authentication Flow

This section explains the complete authentication flow using sequence diagrams.

### 1. Login Flow (OAuth2 Authorization Code Flow)

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant NextJS as Next.js App
    participant Middleware
    participant Keycloak

    User->>Browser: Click "Sign In" button
    Browser->>NextJS: GET /api/auth/login
    NextJS->>NextJS: Generate OAuth2 authorization URL
    Note over NextJS: scope: 'openid profile email'<br/>response_type: 'code'<br/>client_id: config
    NextJS->>Browser: Redirect to Keycloak
    Browser->>Keycloak: GET /auth (authorization endpoint)
    Keycloak->>User: Show login page
    User->>Keycloak: Enter credentials
    Keycloak->>Keycloak: Authenticate user
    Keycloak->>Browser: Redirect with authorization code
    Browser->>NextJS: GET /api/auth/callback?code=xxx
    NextJS->>Keycloak: POST /token (exchange code)
    Note over NextJS,Keycloak: grant_type: authorization_code<br/>code: xxx<br/>client_id: config<br/>client_secret: secret
    Keycloak->>NextJS: Return tokens (access, refresh, ID)
    NextJS->>NextJS: Store tokens in HTTP-only cookies
    Note over NextJS: Cookies: access_token,<br/>refresh_token, id_token
    NextJS->>Browser: Redirect to /profile
    Browser->>NextJS: GET /profile
    Middleware->>Middleware: Verify access token (JWKS)
    Note over Middleware: Check JWT signature<br/>Verify issuer<br/>Check expiration
    Middleware->>NextJS: Allow request
    NextJS->>Browser: Render profile page with tokens
```

### 2. Token Refresh Flow (Automatic via Middleware)

```mermaid
sequenceDiagram
    participant Browser
    participant Middleware
    participant NextJS as Next.js App
    participant Keycloak

    Browser->>NextJS: GET /profile
    NextJS->>Middleware: Request intercepted
    Middleware->>Middleware: Get access_token from cookies
    Middleware->>Middleware: Verify token (JWKS)
    Note over Middleware: JWT signature verification fails<br/>or token expired
    Middleware->>Middleware: Get refresh_token from cookies
    Middleware->>Middleware: Check refresh token not expired
    Middleware->>NextJS: POST /api/auth/refresh
    Note over Middleware,NextJS: Forward refresh_token cookie
    NextJS->>Keycloak: POST /token (refresh grant)
    Note over NextJS,Keycloak: grant_type: refresh_token<br/>refresh_token: xxx<br/>client_id: config<br/>client_secret: secret
    Keycloak->>NextJS: Return new tokens
    NextJS->>NextJS: Update HTTP-only cookies
    NextJS->>Middleware: Return new cookies (Set-Cookie headers)
    Middleware->>Middleware: Forward new cookies to browser
    Middleware->>NextJS: Continue to /profile
    NextJS->>Browser: Render profile page
    Note over Browser: New cookies stored automatically
```

### 3. Logout Flow (with Keycloak SSO Logout)

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant NextJS as Next.js App
    participant Keycloak

    User->>Browser: Click "Logout" button
    Browser->>NextJS: GET /api/auth/logout
    NextJS->>NextJS: Get id_token from cookies
    Note over NextJS: ID token required for<br/>Keycloak logout endpoint
    alt ID token exists
        NextJS->>NextJS: Build Keycloak logout URL
        Note over NextJS: Include id_token_hint parameter<br/>and post_logout_redirect_uri
        NextJS->>NextJS: Clear all auth cookies
        Note over NextJS: Delete: access_token,<br/>refresh_token, id_token
        NextJS->>Browser: Redirect to Keycloak logout
        Browser->>Keycloak: GET /logout?id_token_hint=xxx
        Keycloak->>Keycloak: Invalidate SSO session
        Keycloak->>Browser: Redirect to post_logout_redirect_uri
        Browser->>NextJS: GET / (home page)
    else ID token missing
        NextJS->>NextJS: Clear all auth cookies
        Note over NextJS: Skip Keycloak logout<br/>(session may be expired)
        NextJS->>Browser: Redirect to / (home page)
    end
    NextJS->>Browser: Show "Sign In" button
```

### 4. JWT Verification (Keycloak-specific)

```mermaid
sequenceDiagram
    participant Middleware
    participant Auth as auth.ts (verifyToken)
    participant JWKS as Keycloak JWKS Endpoint
    participant Jose as jose Library

    Middleware->>Auth: verifyToken(access_token)
    Auth->>JWKS: Fetch public keys (cached)
    Note over Auth,JWKS: GET /realms/{realm}/protocol/<br/>openid-connect/certs
    JWKS->>Auth: Return public keys (RSA)
    Auth->>Jose: jwtVerify(token, JWKS, options)
    Note over Auth,Jose: Options:<br/>- issuer: realm URL<br/>- NO audience check<br/>(Keycloak tokens have aud: "account")
    Jose->>Jose: Verify JWT signature (RSA)
    Jose->>Jose: Verify issuer matches realm
    Jose->>Jose: Check token not expired (exp claim)
    alt Verification successful
        Jose->>Auth: Return payload
        Auth->>Middleware: Return token payload
        Middleware->>Middleware: Allow request
    else Verification failed
        Jose->>Auth: Throw error
        Auth->>Auth: Log error
        Auth->>Middleware: Return null
        Middleware->>Middleware: Attempt token refresh or redirect to login
    end
```

### Key Implementation Notes

1. **No Audience Validation:**
   - Keycloak access tokens typically have `aud: "account"`, not the client ID
   - The `verifyToken()` function skips audience validation (intentional)
   - Security is maintained via signature + issuer + expiration checks

2. **ID Token Required for Logout:**
   - Keycloak's logout endpoint requires the `id_token_hint` parameter
   - The `openid` scope must be included in the login request to get an ID token
   - If ID token is missing, local logout still works (only clears cookies)

3. **Confidential Client:**
   - Uses `client_secret` for token exchange (server-side only)
   - More secure than public client (PKCE not required)
   - Secret never exposed to browser

4. **HTTP-only Cookies:**
   - All tokens stored in HTTP-only cookies (XSS protection)
   - Cookies are not accessible from JavaScript
   - Automatic CSRF protection via SameSite policy

## Backend Integration

You can use Keycloak tokens directly in Server Components to call backend APIs:

```typescript
// Server Component
import { getAuthTokens } from '@/lib/cookies';

export default async function DataPage() {
  const { accessToken } = await getAuthTokens();

  const response = await fetch('https://backend-api.com/data', {
    headers: { 'Authorization': `Bearer ${accessToken}` }
  });

  const data = await response.json();
  return <div>{/* render data */}</div>;
}
```

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Keycloak Documentation](https://www.keycloak.org/documentation)
- [OAuth2 Authorization Code Flow](https://oauth.net/2/grant-types/authorization-code/)
- [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html)
- [jose JWT Library](https://github.com/panva/jose)
- [Tailwind CSS v4](https://tailwindcss.com/docs)

## License

MIT
