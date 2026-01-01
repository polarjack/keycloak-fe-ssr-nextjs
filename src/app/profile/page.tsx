import Link from 'next/link';
import { getAuthTokens } from '@/lib/cookies';
import { decodeToken } from '@/lib/auth';
import { TokenDisplay } from './components/TokenDisplay';
import { ProfileActions } from './components/ProfileActions';

export default async function ProfilePage() {
  // Get tokens server-side (middleware already verified authentication)
  const { accessToken, refreshToken, idToken } = await getAuthTokens();

  // Decode tokens server-side
  const decodedAccessToken = accessToken ? decodeToken(accessToken) : null;
  const decodedRefreshToken = refreshToken ? decodeToken(refreshToken) : null;
  const decodedIdToken = idToken ? decodeToken(idToken) : null;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-foreground">Profile</h1>
          <Link
            href="/"
            className="text-sm text-foreground/60 hover:text-foreground transition-colors"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="space-y-6">
          {/* User Actions */}
          <ProfileActions />

          {/* Access Token */}
          <TokenDisplay
            token={accessToken || ''}
            decodedToken={decodedAccessToken}
            title="Access Token"
          />

          {/* Refresh Token */}
          <TokenDisplay
            token={refreshToken || ''}
            decodedToken={decodedRefreshToken}
            title="Refresh Token"
          />

          {/* ID Token (if available) */}
          {idToken && (
            <TokenDisplay
              token={idToken}
              decodedToken={decodedIdToken}
              title="ID Token"
            />
          )}
        </div>
      </div>
    </div>
  );
}
