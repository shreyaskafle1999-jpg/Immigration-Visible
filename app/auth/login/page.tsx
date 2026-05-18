import Link from "next/link";
import { login } from "@/app/auth/actions";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string; notice?: string };
}) {
  const notice =
    searchParams.notice === "check_email"
      ? "Check your email to confirm your account, then log in."
      : null;
  return (
    <main className="min-h-screen bg-white">
      <div className="bg-navy py-6">
        <div className="mx-auto max-w-6xl px-6">
          <Link href="/" className="text-lg font-semibold tracking-tight text-white">
            ImmigrationVisible
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-md px-6 py-16">
        <h1 className="text-3xl font-bold text-navy">Log in</h1>
        <p className="mt-2 text-slate-600">
          Welcome back. Sign in to your dashboard.
        </p>

        {notice && (
          <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        {searchParams.error && (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {searchParams.error}
          </div>
        )}

        <form action={login} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 shadow-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-amber px-4 py-2.5 font-semibold text-navy hover:bg-amber/90"
          >
            Log in
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{" "}
          <Link href="/auth/signup" className="font-medium text-navy underline">
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}
