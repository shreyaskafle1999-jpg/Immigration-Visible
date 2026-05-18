import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            ImmigrationVisible
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/pricing" className="text-slate-200 hover:text-white">
              Pricing
            </Link>
            <Link href="/auth/login" className="text-slate-200 hover:text-white">
              Log in
            </Link>
            <Link
              href="/auth/signup"
              className="rounded-md bg-amber px-4 py-2 font-medium text-navy hover:bg-amber/90"
            >
              Get Started Free
            </Link>
          </nav>
        </div>

        <section className="mx-auto max-w-4xl px-6 py-24 text-center">
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Is ChatGPT Recommending Your Immigration Firm?
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 sm:text-xl">
            Find out if potential clients are finding you — or your competitors —
            when they search for immigration help on AI.
          </p>
          <div className="mt-10 flex justify-center">
            <Link
              href="/auth/signup"
              className="rounded-md bg-amber px-8 py-4 text-lg font-semibold text-navy shadow-sm transition hover:bg-amber/90"
            >
              Get Started Free
            </Link>
          </div>
          <p className="mt-4 text-sm text-slate-400">
            14-day free trial. No credit card required.
          </p>
        </section>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <h3 className="text-lg font-semibold text-navy">Track every mention</h3>
            <p className="mt-2 text-slate-600">
              We query ChatGPT with the prompts your prospective clients are
              using to find an immigration attorney.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-navy">See your competitors</h3>
            <p className="mt-2 text-slate-600">
              Know which firms AI is recommending in your city and what's
              setting them apart.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-navy">Weekly reports</h3>
            <p className="mt-2 text-slate-600">
              A clear digest delivered to your inbox so you know exactly where
              you stand.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        &copy; {new Date().getFullYear()} ImmigrationVisible
      </footer>
    </main>
  );
}
