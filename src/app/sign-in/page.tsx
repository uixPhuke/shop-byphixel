import Image from 'next/image';
import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const messages: Record<string, string> = {
  'check-email': 'Check your inbox to confirm your email address.',
  'auth-failed': 'We could not complete sign-in. Please try again.',
  'invalid-request': 'Enter a valid email and a password of at least 8 characters.',
  'provider-unavailable': 'Sign-in is being configured. Try email sign-in instead.',
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ message?: string; next?: string }> }) {
  const params = await searchParams;
  let signedIn = false;
  try {
    const supabase = await createSupabaseServerClient();
    signedIn = Boolean((await supabase.auth.getClaims()).data?.claims);
  } catch {
    // The page remains useful before environment credentials are added.
  }

  return (
    <main id="main-content" tabIndex={-1} className="grid min-h-screen bg-ink text-ivory lg:grid-cols-[1.1fr_0.9fr]">
      <section className="pixel-grid flex min-h-[40vh] flex-col justify-between p-6 md:p-10 lg:min-h-screen">
        <Link aria-label="byphixel home" href="/" className="block w-36"><Image src="/brand/byphixel-logo.webp" alt="byphixel" width={1080} height={500} priority className="h-auto w-full" /></Link>
        <div className="max-w-lg py-14">
          <p className="pixel-label mb-5 text-[10px] uppercase text-lime">A good place to begin</p>
          <h1 className="serif-display text-5xl leading-[0.98] tracking-[-0.04em] md:text-7xl">Your next<br />favorite thing<br /><span className="text-lime">is out there.</span></h1>
        </div>
        <p className="font-mono text-[10px] text-muted">BYPHIXEL / ACCOUNT ACCESS</p>
      </section>

      <section className="flex items-center justify-center border-t border-line px-5 py-14 lg:border-l lg:border-t-0 md:px-10">
        <div className="w-full max-w-md">
          <p className="pixel-label mb-3 text-[10px] uppercase text-lime">Account</p>
          <h2 className="mb-3 text-3xl tracking-tight">{signedIn ? 'You’re signed in.' : 'Welcome back.'}</h2>
          {signedIn ? (
            <form action="/api/auth/sign-out" method="post" className="mt-8">
              <button className="w-full bg-lime px-5 py-4 text-sm font-semibold text-ink transition-colors hover:bg-lime-soft">Sign out</button>
            </form>
          ) : (
            <>
              <p className="mb-8 text-sm leading-6 text-muted">Sign in to keep your finds close. Guest checkout stays open, too.</p>
              {params.message && messages[params.message] && <p role="status" className="mb-5 border border-line bg-olive px-4 py-3 text-sm text-ivory">{messages[params.message]}</p>}
              <a href={`/api/auth/google?next=${encodeURIComponent(params.next ?? '/')}`} className="mb-6 flex w-full items-center justify-center border border-line px-5 py-3.5 text-sm transition-colors hover:border-lime hover:text-lime focus-visible:border-lime">Continue with Google <span aria-hidden="true" className="ml-2">↗</span></a>
              <div className="mb-6 flex items-center gap-4 text-[10px] uppercase tracking-[0.14em] text-muted"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div>
              <form action="/api/auth/email" method="post" className="space-y-4">
                <input type="hidden" name="next" value={params.next ?? '/'} />
                <label className="block text-xs text-muted" htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="-mt-3 w-full border border-line bg-olive px-4 py-3.5 text-sm text-ivory placeholder:text-muted focus-visible:border-lime" placeholder="you@example.com" />
                <label className="block pt-2 text-xs text-muted" htmlFor="password">Password</label>
                <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} className="-mt-3 w-full border border-line bg-olive px-4 py-3.5 text-sm text-ivory placeholder:text-muted focus-visible:border-lime" placeholder="At least 8 characters" />
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <button name="intent" value="sign-in" className="bg-lime px-4 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-lime-soft">Sign in</button>
                  <button name="intent" value="sign-up" className="border border-line px-4 py-3.5 text-sm transition-colors hover:border-lime hover:text-lime">Create account</button>
                </div>
              </form>
            </>
          )}
          <p className="mt-7 text-xs leading-5 text-muted">No account needed to browse or check out as a guest.</p>
          <Link href="/" className="mt-8 inline-flex min-h-6 items-center text-xs text-muted underline decoration-line underline-offset-4 hover:text-lime">← Back to byphixel</Link>
        </div>
      </section>
    </main>
  );
}
