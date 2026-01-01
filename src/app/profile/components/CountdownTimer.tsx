'use client';

import { useEffect, useState } from 'react';

interface CountdownTimerProps {
  expiresAt: number; // Unix timestamp in seconds
}

export function CountdownTimer({ expiresAt }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000); // Current time in seconds
      const diff = expiresAt - now;

      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft('EXPIRED');
        return;
      }

      setIsExpired(false);

      // Calculate hours, minutes, seconds
      const hours = Math.floor(diff / 3600);
      const minutes = Math.floor((diff % 3600) / 60);
      const seconds = diff % 60;

      if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      } else if (minutes > 0) {
        setTimeLeft(`${minutes}m ${seconds}s`);
      } else {
        setTimeLeft(`${seconds}s`);
      }
    };

    // Update immediately
    updateTimer();

    // Update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  return (
    <div
      className={`px-3 py-1 rounded-lg text-sm font-medium ${
        isExpired
          ? 'bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400'
          : 'bg-green-500/10 border border-green-500/30 text-green-600 dark:text-green-400'
      }`}
    >
      {isExpired ? '⏰ EXPIRED' : `⏱️ Expires in: ${timeLeft}`}
    </div>
  );
}
