import Link from "next/link";
import SignupForm from "./signup-form";

export default function SignupPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <main className="min-h-screen bg-white">
      <div className="bg-navy py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-white"
          >
            ImmigrationVisible
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold text-navy">Start your free trial</h1>
        <p className="mt-2 text-slate-600">
          14 days free. No credit card required.
        </p>

        {searchParams.error && (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {searchParams.error}
          </div>
        )}

        <SignupForm />

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-medium text-navy underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
