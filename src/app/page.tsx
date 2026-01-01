import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthTokens } from "@/lib/cookies";
import { verifyToken } from "@/lib/auth";

export default async function Home() {
  // Check authentication server-side
  const { accessToken } = await getAuthTokens();
  let authenticated = false;

  if (accessToken) {
    const payload = await verifyToken(accessToken);
    authenticated = !!payload;
  }

  // Redirect authenticated users to profile
  if (authenticated) {
    redirect('/profile');
  }

  return (
    <div className="font-sans grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <h1 className="text-4xl font-bold text-foreground">MPC MVP</h1>
        <p className="text-lg text-foreground/80">
          Multi-Party Computation MVP with Keycloak Authentication
        </p>

        <div className="flex flex-col gap-4 w-full max-w-md">
          <p className="text-foreground/60">
            Please sign in to access your profile
          </p>
          <Link
            href="/api/auth/login"
            className="rounded-lg border border-solid border-transparent transition-colors flex items-center justify-center bg-foreground text-background hover:bg-[#383838] dark:hover:bg-[#ccc] font-medium text-sm sm:text-base h-12 px-6 w-full sm:w-auto"
          >
            Sign In
          </Link>
        </div>
      </main>

      <footer className="row-start-3 flex gap-[24px] flex-wrap items-center justify-center text-sm text-foreground/60">
        <p>MPC MVP - Keycloak Authentication Demo</p>
      </footer>
    </div>
  );
}
