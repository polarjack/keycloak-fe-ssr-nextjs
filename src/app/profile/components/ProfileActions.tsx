'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ProfileActions() {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleRefreshToken = async () => {
    setIsRefreshing(true);
    setRefreshMessage(null);

    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
      });

      if (response.ok) {
        setRefreshMessage({ type: 'success', text: 'Tokens refreshed successfully!' });
        // Refresh the page to show updated tokens
        router.refresh();
      } else {
        const data = await response.json();
        setRefreshMessage({ type: 'error', text: data.error || 'Failed to refresh tokens' });
      }
    } catch (error) {
      setRefreshMessage({ type: 'error', text: 'Network error occurred' });
    } finally {
      setIsRefreshing(false);

      // Clear message after 3 seconds
      setTimeout(() => setRefreshMessage(null), 3000);
    }
  };

  return (
    <div className="bg-foreground/5 rounded-lg p-6">
      <h2 className="text-xl font-semibold mb-4 text-foreground">Actions</h2>
      <div className="flex gap-4 flex-wrap">
        <button
          onClick={handleRefreshToken}
          disabled={isRefreshing}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors text-center"
        >
          {isRefreshing ? 'Refreshing...' : 'Refresh Tokens'}
        </button>
        <Link
          href="/api/auth/logout"
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-center"
        >
          Logout
        </Link>
      </div>

      {refreshMessage && (
        <div
          className={`mt-4 p-3 rounded-lg text-sm ${
            refreshMessage.type === 'success'
              ? 'bg-green-500/10 border border-green-500/30 text-green-600 dark:text-green-400'
              : 'bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400'
          }`}
        >
          {refreshMessage.text}
        </div>
      )}

      <p className="mt-4 text-sm text-foreground/60">
        Tokens are automatically refreshed by the middleware when needed.
      </p>
    </div>
  );
}
